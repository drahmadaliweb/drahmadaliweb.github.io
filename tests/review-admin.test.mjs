import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {manageReview,reviewData} from '../supabase/functions/site-admin/reviews.ts';
const base='https://project.example';
const payload={book_id:'book-1',book_title:'Book',name:'Reader',email:'test@example.com',review:'Original visible text',review_en:'English',source:'website',source_url:'',source_language:'bn',source_date:'',external_review_id:'',approved:true,review_original:'tampered',is_duplicate:false,ai_translation_consent:true,id:3};
const response=(rows,headers={})=>new Response(JSON.stringify(rows),{headers:{'content-type':'application/json',...headers}});
test('review queues are status scoped and paginated',async()=>{
  const mock=async(url,opts)=>{assert.equal(url.pathname,'/rest/v1/book_reviews');assert.equal(url.searchParams.get('approved'),'eq.false');assert.equal(url.searchParams.get('limit'),'51');assert.equal(url.searchParams.get('offset'),'50');assert.equal(opts.headers.Authorization,'Bearer server-key');return response(Array.from({length:51},(_,i)=>({id:i})),{'content-range':'50-100/127'})};
  const result=await manageReview({action:'review-list',approved:false,page:1},base,'server-key',mock);
  assert.equal(result.items.length,50);assert.equal(result.hasMore,true);assert.equal(result.total,127);
});
test('approve and edit updates only one scoped row and never rewrites original or consent',async()=>{
  const mock=async(url,opts)=>{assert.equal(url.searchParams.get('id'),'eq.3');assert.equal(url.searchParams.get('approved'),'eq.false');assert.equal(opts.method,'PATCH');const body=JSON.parse(opts.body);assert.equal(body.approved,true);assert.equal(body.review,payload.review);for(const field of ['id','review_original','created_at','is_duplicate','ai_translation_consent'])assert.equal(Object.hasOwn(body,field),false);return response([{id:3,approved:true}])};
  assert.equal((await manageReview({action:'review-save',id:'3',expectedApproved:false,approved:true,data:payload},base,'server-key',mock)).item.approved,true);
});
test('unpublish changes approval status without changing ID',async()=>{
  await manageReview({action:'review-save',id:3,expectedApproved:true,approved:false,data:payload},base,'server-key',async(url,opts)=>{assert.equal(url.searchParams.get('approved'),'eq.true');assert.equal(JSON.parse(opts.body).approved,false);return response([{id:3,approved:false}])});
});
test('deletion is targeted and stale records are refused',async()=>{
  const action={action:'review-delete',id:'3',expectedApproved:true};
  await manageReview(action,base,'server-key',async(url,opts)=>{assert.equal(url.searchParams.get('id'),'eq.3');assert.equal(url.searchParams.get('approved'),'eq.true');assert.equal(opts.method,'DELETE');return response([{id:3}])});
  await assert.rejects(manageReview(action,base,'server-key',async()=>response([])),/changed or was removed/);
  await assert.rejects(manageReview({...action,id:'3,4'},base,'server-key',async()=>{throw Error('must not call')}),/Invalid review ID/);
});
test('invalid text, dates, sources and unsafe URLs are rejected',()=>{
  for(const mod of [{name:''},{review:'a'},{source:'other'},{source_url:'javascript:alert(1)'},{source_date:'2026-02-31'},{source_language:'x'},{email:'invalid'}]) assert.throws(()=>reviewData({...payload,...mod}));
});
test('review actions are dispatched after existing admin authentication; UI has no service secret',()=>{
  const edge=fs.readFileSync(new URL('../supabase/functions/site-admin/index.ts',import.meta.url),'utf8');
  assert.ok(edge.indexOf('const user=await authUser(req)')<edge.indexOf("if(['review-list'"));
  assert.match(edge,/admin_users\?user_id=eq\./);
  const html=fs.readFileSync(new URL('../admin/index.html',import.meta.url),'utf8');
  assert.match(html,/data-review-status="pending"/);assert.match(html,/data-review-status="published"/);
  const ui=fs.readFileSync(new URL('../admin/review-manager.js',import.meta.url),'utf8');
  assert.doesNotMatch(ui,/SERVICE_ROLE|GITHUB_TOKEN/);
});
