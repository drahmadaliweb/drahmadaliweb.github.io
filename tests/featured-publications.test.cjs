/* Dependency-free regression test for the archive and admin logic.
   Run: node --test tests/featured-publications.test.cjs */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const frontend=fs.readFileSync(path.join(root,'window-posts.js'),'utf8');
const admin=fs.readFileSync(path.join(root,'admin/admin.js'),'utf8');
class Node{
  constructor(tag){this.tag=tag;this.children=[];this.attributes={};this.hidden=false;this.textContent='';this.listeners={}}
  append(...items){this.children.push(...items)}
  appendChild(item){this.append(item);return item}
  setAttribute(k,v){this.attributes[k]=v}
  addEventListener(k,v){this.listeners[k]=v}
}
const fixtures=Array.from({length:24},(_,i)=>({type:i<8?'newspaper':i<16?'website':'video',label:'Source '+i,labelBn:'উৎস '+i,url:'https://example.com/'+i}));
fixtures[12].featuredOrder=1;fixtures[6].featuredOrder=2;fixtures[4].featuredOrder=3;
function frontendContext(lang){
  const ctx={URL,Intl,location:{href:'https://example.com'},lang,locale:lang==='bn'?'bn-BD':'en-GB',copy:{source:'Source'},
     document:{createElement:t=>new Node(t)},posts:[],postId:p=>p.id,sourceIcon:()=>new Node('icon'),isFacebookSource:()=>false,sourceHost:u=>new URL(u).hostname};
  vm.createContext(ctx);
  vm.runInContext(frontend.slice(frontend.indexOf('  function safeSourceUrl'),frontend.indexOf('  function renderBody'))+'\n'+frontend.slice(frontend.indexOf('  function sourceName'),frontend.indexOf('  function sourceIcon'))+'\n'+frontend.slice(frontend.indexOf('  function normalizedSourceType'),frontend.indexOf('  const archive='))+'\nthis.api={additionalSources,secondarySourceGroup,sourceName,sourceTypes}',ctx);
  return ctx;
}
const post={id:'post-1',source:{type:'facebook',label:'Original',url:'https://example.com/orig'},additionalSources:fixtures};
test('archive expands each category independently and keeps all detail links, both languages',()=>{
  for(const lang of ['en','bn']){
    const {api}=frontendContext(lang);
    const group=api.secondarySourceGroup(post,true);
    assert.equal(group.children.length,3);
    const controls=new Set();
    for(const category of group.children){
      assert.equal(category.children.length,5);
      const button=category.children[3],overflow=category.children[4];
      assert.equal(button.attributes['aria-expanded'],'false');
      assert.equal(overflow.hidden,true);
      assert.equal(overflow.children.length,5);
      controls.add(button.attributes['aria-controls']);
    }
    assert.equal(controls.size,3);
    const [one,two]=group.children;
    one.children[3].listeners.click();
    assert.equal(one.children[4].hidden,false);
    assert.equal(two.children[4].hidden,true);
    one.children[3].listeners.click();
    assert.equal(one.children[4].hidden,true);
    assert.equal(api.secondarySourceGroup(post,false).children.length,24);
  }
});
test('primary source counts towards its category and small categories need no toggle',()=>{
  const {api}=frontendContext('en');
  const p={...post,source:{...post.source,type:'newspaper'},additionalSources:fixtures.slice(0,8)};
  const category=api.secondarySourceGroup(p,true).children[0];
  assert.equal(category.children.length,4);
  assert.equal(category.children[3].children.length,6);
  const small={...p,additionalSources:fixtures.slice(0,2)};
  assert.equal(api.secondarySourceGroup(small,true).children[0].children.length,2);
});
test('truncated legacy links do not remove the post from its publication filter',()=>{
  const {api}=frontendContext('en');
  const p={...post,additionalSources:[{type:'newspaper',url:'https://example.com/.../broken'}]};
  assert.equal(api.additionalSources(p).length,0);
  assert.equal(Array.from(api.sourceTypes(p)).includes('newspaper'),true);
});
test('legacy records and empty/invalid/duplicate URLs are handled',()=>{
  const {api}=frontendContext('en');
  const legacy={id:'legacy',additionalSources:[{label:'Old',url:'https://example.org/a'}]};
  assert.equal(api.secondarySourceGroup(legacy,true).children.length,1);
  assert.equal(api.secondarySourceGroup({id:'empty'},true),null);
  const copy={...post,additionalSources:[...fixtures,{url:'javascript:alert(1)'},{url:'https://example.org/.../broken'},{url:fixtures[0].url+'#part'},{url:post.source.url}]};
  assert.equal(api.additionalSources(copy).length,24);
  assert.equal(api.sourceName({label:'Legacy label'}),'Legacy label');
});
function adminContext(rows){
  const form={querySelectorAll:()=>rows,querySelector:()=>({value:'https://example.org/original'})};
  const ctx={URL,$:()=>form};vm.createContext(ctx);
  vm.runInContext(admin.slice(admin.indexOf('const extraSourceTypes='),admin.indexOf('function bookForm'))+'\nthis.api={parsePublicationUrl,detectedPlatform,collectAdditionalSources}',ctx);return ctx.api;
}
function row(source){
  const vals={extraSourceUrl:source.url,extraSourceLabel:source.label,extraSourceBn:source.labelBn,extraSourceType:source.type,extraFeaturedOrder:source.featuredOrder};
  return {querySelector:q=>({value:String(vals[q.match(/name="(.*)"/)[1]]??'')})};
}
test('admin saves rank and Bengali label without changing existing additionalSources schema',()=>{
  const api=adminContext(fixtures.map(row));
  const data=api.collectAdditionalSources('post');
  assert.equal(data.length,24);assert.equal(data[12].featuredOrder,1);assert.equal(data[4].featuredOrder,3);assert.equal(data[0].labelBn,fixtures[0].labelBn);assert.equal(data[0].featuredOrder,undefined);
  assert.equal(api.detectedPlatform('https://bangla.daily-sun.com/article').label,'Daily Sun');
  assert.equal(api.detectedPlatform('https://linkedin.com/posts/1').type,'social');
  assert.equal(api.detectedPlatform('https://arbitrary-platform.example/post').label,'arbitrary-platform.example');
  assert.equal(api.parsePublicationUrl('https://example.com/...'),null);
  assert.equal(api.parsePublicationUrl('javascript:alert(1)'),null);
});
test('admin refuses duplicate links, incomplete links and duplicate ranks',()=>{
  assert.throws(()=>adminContext([row(fixtures[0]),row(fixtures[0])]).collectAdditionalSources('post'),/Duplicate publication URL/);
  assert.throws(()=>adminContext([row({label:'Bad',url:'https://example.com/...'})]).collectAdditionalSources('post'),/complete HTTP/);
  assert.throws(()=>adminContext([row({...fixtures[0],featuredOrder:1}),row({...fixtures[1],featuredOrder:1})]).collectAdditionalSources('post'),/highlight position/);
});
