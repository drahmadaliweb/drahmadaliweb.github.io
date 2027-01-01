(()=>{
const cfg=window.AHMAD_ALI_REVIEW_CONFIG||{}, supabaseUrl=(cfg.supabaseUrl||'').replace(/\/$/,''), key=cfg.publishableKey||'';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let session=JSON.parse(sessionStorage.getItem('aaAdminSession')||'null'), type='book', editing=null, locale='bn';
const data=()=>({book:window.ahmadAliBookDetails||[],post:window.windowOfTimePosts||[],article:window.ahmadAliSelectedArticles||[],publication:window.ahmadAliPublications||[],update:window.ahmadAliUpdates||[]})[type]||[];
function setData(t,items){if(t==='book')window.ahmadAliBookDetails=items;else if(t==='post')window.windowOfTimePosts=items;else if(t==='article')window.ahmadAliSelectedArticles=items;else if(t==='publication')window.ahmadAliPublications=items;else if(t==='update')window.ahmadAliUpdates=items}
async function refreshType(){const j=await call({action:'list',contentType:type});setData(type,j.items||[]);renderList()}
const labels={book:['Books','বই'],post:['Posts','পোস্ট'],article:['Selected Articles','নির্বাচিত প্রবন্ধ'],publication:['Publications','প্রকাশনা'],update:['Updates','আপডেট']};
function msg(el,text,ok=false){el.textContent=text;el.className='msg '+(ok?'ok':'error')}
async function authFetch(path,opt={}){opt.headers={...(opt.headers||{}),apikey:key,Authorization:`Bearer ${session?.access_token||''}`};let r=await fetch(supabaseUrl+path,opt);if(r.status===401&&session?.refresh_token){const rr=await fetch(`${supabaseUrl}/auth/v1/token?grant_type=refresh_token`,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:session.refresh_token})});if(rr.ok){session=await rr.json();sessionStorage.setItem('aaAdminSession',JSON.stringify(session));opt.headers.Authorization=`Bearer ${session.access_token}`;r=await fetch(supabaseUrl+path,opt)}}return r}
async function call(payload){const r=await authFetch('/functions/v1/site-admin',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});const j=await r.json().catch(()=>({}));if(!r.ok||!j.ok)throw new Error(j.error||`Request failed (${r.status})`);return j}
async function login(email,password){if(!supabaseUrl||!key)throw new Error('Supabase URL/publishable key is missing in reviews-config.js.');const r=await fetch(`${supabaseUrl}/auth/v1/token?grant_type=password`,{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({email,password})});const j=await r.json();if(!r.ok)throw new Error(j.msg||j.error_description||'Login failed.');session=j;sessionStorage.setItem('aaAdminSession',JSON.stringify(j));return await call({action:'whoami'})}
function logout(){session=null;sessionStorage.removeItem('aaAdminSession');$('#appPanel').hidden=true;$('#loginPanel').hidden=false;$('#logoutBtn').hidden=true}
function idFor(t){const d=new Date().toISOString().slice(0,10),rnd=Math.random().toString(36).slice(2,8);return t==='post'?`${d}-post-${rnd}`:t==='article'?`${d}-article-${rnd}`:t==='update'?`${d}-update-${rnd}`:t==='publication'?`publication-${Date.now().toString().slice(-9)}`:`book-${Date.now().toString().slice(-9)}`}
function val(n){return $('#contentForm').elements[n]?.value?.trim?.()??''} function check(n){return !!$('#contentForm').elements[n]?.checked}
function field(n,l,v='',t='text',req=false){return `<label>${l}${req?' *':''}<input name="${n}" type="${t}" value="${esc(v)}" ${req?'required':''}></label>`}
function area(n,l,v='',cls=''){return `<label>${l}<textarea name="${n}" class="${cls}">${esc(v)}</textarea></label>`}
function select(n,l,opts,v=''){return `<label>${l}<select name="${n}">${opts.map(([x,y])=>`<option value="${esc(x)}" ${String(x)===String(v)?'selected':''}>${esc(y)}</option>`).join('')}</select></label>`}
function topics(v){return select('topic_slug','Topic / বিষয়',Object.entries(window.ahmadAliTopicTaxonomy||{}).map(([s,o])=>[s,`${o.bn} — ${o.en}`]),v)}
function commonId(item){const id=item?.id||idFor(type);return `<fieldset class="fieldset"><legend>Record</legend><label>ID *<input name="id" type="text" value="${esc(id)}" required ${item?.id?'readonly':''}></label><p class="small">ID is the permanent file identifier. It is locked after publishing.</p></fieldset>`}
/* Additional publication links — platform-agnostic featured ranking. */
const extraSourceTypes=[['facebook','Facebook'],['newspaper','Newspaper / news portal'],['magazine','Magazine'],['blog','Blog'],['website','Website'],['social','Social media'],['academic','Academic platform'],['institutional','Institutional website'],['video','Video platform'],['other','Other']];
const knownPlatforms={
  'facebook.com':['Facebook','ফেসবুক','facebook'],'fb.com':['Facebook','ফেসবুক','facebook'],'linkedin.com':['LinkedIn','লিংকডইন','social'],'x.com':['X','এক্স','social'],'twitter.com':['X','এক্স','social'],'youtube.com':['YouTube','ইউটিউব','video'],'youtu.be':['YouTube','ইউটিউব','video'],'researchgate.net':['ResearchGate','রিসার্চগেট','academic'],'academia.edu':['Academia.edu','একাডেমিয়া','academic'],'medium.com':['Medium','মিডিয়াম','blog'],'substack.com':['Substack','সাবস্ট্যাক','blog'],
  'kalerkantho.com':['Kaler Kantho','কালের কণ্ঠ','newspaper'],'daily-sun.com':['Daily Sun','ডেইলি সান','newspaper'],'news24bd.tv':['News24','নিউজ২৪','newspaper'],'karatoa.com.bd':['Karatoa','করতোয়া','newspaper'],'thenewsofbangladesh.com':['The News of Bangladesh','','newspaper'],'janobani.com':['Janobani','জনবাণী','newspaper'],'bd-pratidin.com':['Bangladesh Pratidin','বাংলাদেশ প্রতিদিন','newspaper'],'banglanews24.com':['Banglanews24','বাংলানিউজ২৪','newspaper'],'banglardak.com.bd':['Banglar Dak','বাংলার ডাক','newspaper'],'bhorerdarpan.com':['Bhorer Darpan','ভোরের দর্পণ','newspaper'],'71sangbad.com':['71 Sangbad','৭১ সংবাদ','newspaper'],'andolonerbazardigital.com':['Andoloner Bazar','আন্দোলনের বাজার','newspaper'],'khaborpatuakhali.com':['Khabor Patuakhali','খবর পটুয়াখালী','newspaper'],'northxpress.news':['North Xpress','','newspaper'],'dailydestinybd.com':['Daily Destiny','ডেইলি ডেসটিনি','newspaper'],'sangbadbela.com':['Sangbad Bela','সংবাদ বেলা','newspaper'],'ekusheysangbad.com':['Ekushey Sangbad','একুশে সংবাদ','newspaper'],'khoborsangjog.com':['Khobor Sangjog','খবর সংযোগ','newspaper'],'observerbd.com':['The Daily Observer','দ্য ডেইলি অবজারভার','newspaper'],'cholomansongbad.com':['Choloman Songbad','চলমান সংবাদ','newspaper'],'janaterkantha.com':['Janater Kantha','জনতার কণ্ঠ','newspaper'],'dailygazipur.com':['Daily Gazipur','ডেইলি গাজীপুর','newspaper'],'mukhopotro.com':['Mukhopotro','মুখপত্র','newspaper'],'muktotathya.com':['Muktotathya','মুক্ততথ্য','newspaper']
};
function parsePublicationUrl(value){
  try {
    const u=new URL(value);
    if(!/^https?:$/.test(u.protocol)||u.username||u.password||/\.\.\.|…/.test(decodeURIComponent(u.pathname)))return null;
    return u;
  }catch{return null}
}
function publicationKey(value){
  const u=parsePublicationUrl(value);
  if(!u)return '';
  u.hash='';
  if(u.search==='?')u.search='';
  return u.href;
}
function detectedPlatform(url){
  const u=parsePublicationUrl(url);
  const host=u?.hostname.replace(/^www\./,'')||'';
  const match=Object.keys(knownPlatforms).find(domain=>host===domain||host.endsWith('.'+domain));
  const [label,labelBn,type]=knownPlatforms[match]||[host,'','website'];
  return {url,label,labelBn,type};
}
function additionalLinkRow(kind,src={}){
  if(kind==='post'){
    const types=extraSourceTypes.some(([t])=>t===src.type)||!src.type?extraSourceTypes:[...extraSourceTypes,[src.type,src.type]];
    return '<div class="additional-link-row" data-additional-row="post">'+
      '<div class="source-edit-fields">'+
        select('extraSourceType','Source type',types,src.type||'website')+
        field('extraSourceLabel','Source name (EN / default)',src.labelEn||src.label||'')+
        field('extraSourceBn','উৎসের নাম (বাংলা)',src.labelBn||'')+
        field('extraSourceUrl','Publication URL',src.url||'','url')+
      '</div><div class="source-row-actions">'+
        select('extraFeaturedOrder','Highlight position',[['','Not featured'],['1','1 — First'],['2','2 — Second'],['3','3 — Third']],src.featuredOrder||'')+
        '<button type="button" class="additional-link-remove" data-additional-remove>Remove</button></div>'+
      '<p class="small source-row-warning" aria-live="polite"></p></div>';
  }
  return '<div class="additional-link-row" data-additional-row="article"><div class="three">'+
      field('extraSourceBn','উৎস (বাংলা)',src.labelBn||'')+
      field('extraSourceEn','Source (EN)',src.labelEn||'')+
      field('extraSourceUrl','URL',src.url||'','url')+
    '</div><button type="button" class="additional-link-remove" data-additional-remove>Remove</button></div>';
}
function additionalLinksEditor(kind,sources=[]){
  const rows=(Array.isArray(sources)?sources:[]).map(src=>additionalLinkRow(kind,src)).join('');
  const note=kind==='post'
    ? 'Choose up to three highlight positions. Remaining slots are filled in list order; extra links expand on the public archive.'
    : 'The primary source above remains first. Additional sources are shown as text links after it.';
  return '<div class="additional-links-editor"><div class="additional-links-head"><div><strong>Additional publication links</strong><p class="small">'+note+'</p></div>'+
    '<button type="button" data-additional-add="'+kind+'">+ Add another link</button></div>'+
    (kind==='post'?'<details class="source-bulk"><summary>Bulk add publication URLs</summary><label>Paste one URL per line (plain links or Markdown links)<textarea data-source-bulk placeholder="https://example.com/article"></textarea></label><button type="button" data-bulk-add>Add URLs</button><p class="small" data-bulk-status role="status"></p></details><div class="source-preview"><strong>Archive preview</strong><div data-source-preview></div></div>':'')+
    '<div class="additional-links-rows" data-additional-rows="'+kind+'">'+rows+'</div></div>';
}
function postSourceRows(form){return [...form.querySelectorAll('[data-additional-row="post"]')]}
function rowValue(row,name){return row.querySelector('[name="'+name+'"]')?.value?.trim()||''}
function refreshSourcePreview(form){
  const preview=form.querySelector('[data-source-preview]');
  if(!preview)return;
  const primary=form.querySelector('[name="sourceUrl"]')?.value||'';
  const seen=new Set([publicationKey(primary)].filter(Boolean));
  const sources=[];
  for(const row of postSourceRows(form)){
    const url=rowValue(row,'extraSourceUrl'),key=publicationKey(url);
    const label=rowValue(row,'extraSourceLabel')||rowValue(row,'extraSourceBn')||detectedPlatform(url).label;
    const rank=Number(rowValue(row,'extraFeaturedOrder'))||Infinity;
    const warning=row.querySelector('.source-row-warning');
    warning.textContent=!url?'':!key?'Invalid or truncated URL. Enter a complete HTTP(S) link.':seen.has(key)?'Duplicate publication URL. Remove or correct it.':'';
    if(key&&!seen.has(key)){sources.push({label,rank});seen.add(key)}
  }
  sources.sort((a,b)=>a.rank===b.rank?0:a.rank<b.rank?-1:1);
  preview.replaceChildren();
  const chip=(label,primary=false)=>{
    const span=document.createElement('span');span.className='source-preview-chip'+(primary?' primary-source-preview':'');span.textContent=label;preview.append(span);
  };
  const name=form.querySelector('[name="sourceLabel"]')?.value;
  if(name||primary)chip(name||detectedPlatform(primary).label,true);
  sources.slice(0,3).forEach(src=>chip(src.label));
  if(sources.length>3)chip('+'+(sources.length-3)+' publications');
}
function bindAdditionalLinks(){
  const form=$('#contentForm');
  form.onclick=e=>{
    const add=e.target.closest('[data-additional-add]');
    if(add){
      const kind=add.dataset.additionalAdd;
      const host=form.querySelector('[data-additional-rows="'+kind+'"]');
      if(host)host.insertAdjacentHTML('beforeend',additionalLinkRow(kind,{}));
    }
    const remove=e.target.closest('[data-additional-remove]');
    if(remove)remove.closest('[data-additional-row]')?.remove();
    if(e.target.closest('[data-bulk-add]')){
      const input=form.querySelector('[data-source-bulk]');
      const host=form.querySelector('[data-additional-rows="post"]');
      const status=form.querySelector('[data-bulk-status]');
      const seen=new Set([publicationKey(form.querySelector('[name="sourceUrl"]')?.value),...postSourceRows(form).map(row=>publicationKey(rowValue(row,'extraSourceUrl')))].filter(Boolean));
      const urls=(input.value.match(/https?:\/\/[^\s<>\[\]")]+/gi)||[]).map(x=>x.replace(/[?,.;]+$/,''));
      let added=0,duplicates=0,invalid=[];
      for(const url of urls){
        const key=publicationKey(url);
        if(!key){invalid.push(url);continue}
        if(seen.has(key)){duplicates++;continue}
        seen.add(key);host.insertAdjacentHTML('beforeend',additionalLinkRow('post',detectedPlatform(url)));added++;
      }
      status.textContent=added+' added; '+duplicates+' duplicates skipped; '+invalid.length+' invalid URLs.'+(urls.length?'':' No URLs found.');
      if(urls.length)input.value=invalid.join('\n');
    }
    refreshSourcePreview(form);
  };
  form.onchange=e=>{
    if(e.target.name==='extraFeaturedOrder'&&e.target.value){
      // A position is unique. Reassigning a position clears its previous owner.
      postSourceRows(form).forEach(row=>{
        const other=row.querySelector('[name="extraFeaturedOrder"]');
        if(other!==e.target&&other.value===e.target.value)other.value='';
      });
    }
    refreshSourcePreview(form);
  };
  form.oninput=()=>refreshSourcePreview(form);
  refreshSourcePreview(form);
}
function collectAdditionalSources(kind){
  const form=$('#contentForm');
  if(kind!=='post')return [...form.querySelectorAll('[data-additional-row="article"]')].map(row=>({labelBn:rowValue(row,'extraSourceBn'),labelEn:rowValue(row,'extraSourceEn'),url:rowValue(row,'extraSourceUrl')})).filter(src=>src.url);
  const seen=new Set([publicationKey(form.querySelector('[name="sourceUrl"]')?.value)].filter(Boolean));
  const ranks=new Set();
  const out=[];
  for(const row of postSourceRows(form)){
    const url=rowValue(row,'extraSourceUrl'),label=rowValue(row,'extraSourceLabel'),labelBn=rowValue(row,'extraSourceBn'),rank=Number(rowValue(row,'extraFeaturedOrder'));
    if(!url&&!label&&!labelBn&&!rank)continue;
    const key=publicationKey(url);
    if(!key)throw new Error('Enter a complete HTTP(S) URL for '+(label||labelBn||'each additional publication')+'.');
    if(seen.has(key))throw new Error('Duplicate publication URL: '+url);
    if(rank&&(![1,2,3].includes(rank)||ranks.has(rank)))throw new Error('Each highlight position must be unique (1–3).');
    seen.add(key);if(rank)ranks.add(rank);
    out.push({type:rowValue(row,'extraSourceType')||'website',label:label||detectedPlatform(url).label,...(labelBn?{labelBn}:{}),url,...(rank?{featuredOrder:rank}:{})});
  }
  return out;
}

function bookForm(b={}){const m=b.meta||{},e=b.en||{},n=b.bn||{},media=b.media||{},pub=(b.links||[]).find(x=>/^publisher/i.test(x.label||''));return commonId(b)+`<fieldset class="fieldset"><legend>Book status</legend><div class="three">${select('status','Status',[['published','Published'],['thesis','Thesis / Dissertation'],['forthcoming','Forthcoming']],b.status||'published')}${field('category','Category',b.category||'')}${select('series','Series',[['','None'],['bidat','Bid‘ah'],['usulul-iman','Usul al-Iman'],['zubdatul-bayan','Zubdat al-Bayan']],b.series||'')}</div></fieldset><fieldset class="fieldset"><legend>বাংলা</legend>${field('bn_title','শিরোনাম',n.title||'','text',true)}${field('bn_coverTitle','প্রচ্ছদে প্রদর্শিত শিরোনাম (ঐচ্ছিক)',n.coverTitle||'')}${field('bn_subtitle','উপশিরোনাম',n.subtitle||'')}${area('bn_summary','বই পরিচিতি / সারসংক্ষেপ',n.summary||'')}</fieldset><fieldset class="fieldset"><legend>English</legend>${field('en_title','Title',e.title||'','text',true)}${field('en_coverTitle','Cover title (optional)',e.coverTitle||'')}${field('en_original','Original / alternate title',e.originalTitle||n.title||'')}${field('en_subtitle','Subtitle',e.subtitle||'')}${area('en_summary','Description / Summary',e.summary||'')}</fieldset><fieldset class="fieldset"><legend>Thesis / dissertation details</legend><p class="small">Use these fields for a thesis or dissertation; leave them blank for ordinary books.</p><div class="two">${field('workType','Type',m.workType||'')}${field('workTypeBn','ধরন',m.workTypeBn||'')}${field('institution','Institution',m.institution||'')}${field('institutionBn','প্রতিষ্ঠান',m.institutionBn||'')}${field('degreeYear','Degree year',m.degreeYear||'')}</div></fieldset><fieldset class="fieldset"><legend>Publication details</legend><div class="two">${field('publisher','Publisher',m.publisher||'')}${field('publisherBn','প্রকাশক',m.publisherBn||'')}${field('publicationYear','Publication year',m.publicationYear||'')}${field('isbn','ISBN',m.isbn||'')}${field('edition','Edition',m.edition||'')}${field('editionBn','সংস্করণ',m.editionBn||'')}${field('pages','Pages',m.pages||'')}${field('binding','Binding',m.binding||'')}${field('bindingBn','বাঁধাই',m.bindingBn||'')}${field('country','Country',m.country||'')}${field('countryBn','দেশ',m.countryBn||'')}${field('language','Language',m.language||'')}${field('languageBn','ভাষা',m.languageBn||'')}</div></fieldset><fieldset class="fieldset"><legend>Links & media</legend>${field('rokomariUrl','Rokomari URL',b.rokomariUrl||'','url')}${field('publisherUrl','Publisher URL',pub?.url||'','url')}${field('preview','Preview URL',media.preview||'','url')}${field('pdfUrl','Existing PDF URL/path',media.pdf||'')}${field('audioUrl','Audiobook URL/path',media.audio?.[0]?.url||'')}${field('audioTitle','Audiobook title',media.audio?.[0]?.title||'')}<div class="two">${field('coverFile','Upload/replace cover','','file')}${field('pdfFile','Upload small PDF (max 6 MB)','','file')}</div><p class="small">Large PDFs should be hosted externally and pasted into the PDF URL field.</p></fieldset>`}
function postForm(p={}){
  return commonId(p)+`<fieldset class="fieldset"><legend>Post</legend>
    <div class="two">${field('date','Date',p.date||new Date().toISOString().slice(0,10),'date',true)}${topics(p.topic_slug||'islamic-thought-philosophy')}</div>
    <div class="three">${select('sourceType','Primary source type',extraSourceTypes,p.source?.type||'facebook')}${field('sourceLabel','Primary source label',p.source?.label||'Facebook')}${field('sourceUrl','Primary source URL',p.source?.url||'','url')}</div>
    ${additionalLinksEditor('post',p.additionalSources||[])}
  </fieldset>
  <fieldset class="fieldset"><legend>বাংলা</legend>${field('bn_title','শিরোনাম',p.bn?.title||'','text',true)}${area('bn_body','সম্পূর্ণ লেখা',p.bn?.body||'','body-text')}</fieldset>
  <fieldset class="fieldset"><legend>English</legend>${field('en_title','Title',p.en?.title||'','text',true)}${area('en_body','Full text',p.en?.body||'','body-text')}</fieldset>`;
}
function articleForm(a={}){
  return commonId(a)+`<fieldset class="fieldset"><legend>Article</legend>
    <div class="two">${field('date','Date',a.date||new Date().toISOString().slice(0,10),'date',true)}${topics(a.topic_slug||'islamic-thought-philosophy')}</div>
    ${field('sourceUrl','Primary source URL',a.source?.url||'','url')}
    ${additionalLinksEditor('article',a.additionalSources||[])}
  </fieldset>
  <fieldset class="fieldset"><legend>বাংলা</legend>${field('bn_title','শিরোনাম',a.bn?.title||'','text',true)}${field('bn_dateLabel','তারিখ প্রদর্শন',a.bn?.dateLabel||'')}${field('sourceBn','প্রধান উৎস',a.source?.labelBn||'')}${area('bn_excerpt','সংক্ষিপ্ত পরিচিতি',a.bn?.excerpt||'')}${area('bn_body','সম্পূর্ণ প্রবন্ধ',a.bn?.body||'','body-text')}</fieldset>
  <fieldset class="fieldset"><legend>English</legend>${field('en_title','Title',a.en?.title||'','text',true)}${field('en_dateLabel','Display date',a.en?.dateLabel||'')}${field('sourceEn','Primary source',a.source?.labelEn||'')}${area('en_excerpt','Excerpt',a.en?.excerpt||'')}${area('en_body','Full article',a.en?.body||'','body-text')}</fieldset>`;
}
function publicationForm(p={}){return commonId(p)+`<fieldset class="fieldset"><legend>Publication type</legend><div class="three">${select('pubType','Type',[['research','Research article/paper'],['arabic','Arabic publication'],['edited','Edited work'],['translation','Translation']],p.type||'research')}${field('order','Display order',p.order||999,'number')}${field('language','Language',p.language||'Bengali')}</div><div class="two">${field('dateLabelEn','Date label (EN)',p.dateLabelEn||'')}${field('dateLabelBn','তারিখ (বাংলা)',p.dateLabelBn||'')}</div></fieldset><fieldset class="fieldset"><legend>Titles</legend>${field('titleEn','English title',p.titleEn||'')}${field('titleBn','বাংলা শিরোনাম',p.titleBn||'')}${field('titleAr','العنوان العربي',p.titleAr||'')}${field('originalTitleBn','Original Bengali title shown under English title',p.originalTitleBn||'')}</fieldset><fieldset class="fieldset"><legend>Bibliographic details</legend><div class="two">${field('sourceEn','Journal/source (EN)',p.sourceEn||'')}${field('sourceBn','জার্নাল/উৎস',p.sourceBn||'')}${field('sourceAr','المصدر',p.sourceAr||'')}${field('volume','Volume',p.volume||'')}${field('issue','Issue',p.issue||'')}${field('pages','Pages',p.pages||'')}${field('publisherEn','Publisher (EN)',p.publisherEn||'')}${field('publisherBn','প্রকাশক',p.publisherBn||'')}${field('issueDateEn','Original issue date (EN)',p.issueDateEn||'')}${field('issueDateBn','মূল সংখ্যা প্রকাশকাল',p.issueDateBn||'')}${field('onlineDateEn','OJS/online date (EN)',p.onlineDateEn||'')}${field('onlineDateBn','OJS/অনলাইন প্রকাশকাল',p.onlineDateBn||'')}</div>${area('detailsEn','Additional citation/details (EN)',p.detailsEn||'')}${area('detailsBn','অতিরিক্ত বিবরণ (বাংলা)',p.detailsBn||'')}${area('notesEn','Notes (EN)',p.notesEn||'')}${area('notesBn','নোট (বাংলা)',p.notesBn||'')}</fieldset><fieldset class="fieldset"><legend>Links</legend>${field('articleUrl','Article URL',p.articleUrl||'','url')}${field('doi','DOI URL',p.doi||'','url')}${field('pdfUrl','PDF URL/path',p.pdfUrl||'')}${field('otherUrl','Other URL',p.otherUrl||'','url')}${field('pubPdfFile','Upload small PDF (max 6 MB)','','file')}</fieldset>`}
function updateForm(u={}){return commonId(u)+`<fieldset class="fieldset"><legend>Update</legend><div class="two">${field('date','Date',u.date||new Date().toISOString().slice(0,10),'date',true)}${field('href','Link / page',u.href||'')}</div></fieldset><fieldset class="fieldset"><legend>বাংলা</legend>${field('bn_title','শিরোনাম',u.bn?.title||'','text',true)}${area('bn_summary','বিবরণ',u.bn?.summary||'')}</fieldset><fieldset class="fieldset"><legend>English</legend>${field('en_title','Title',u.en?.title||'','text',true)}${area('en_summary','Summary',u.en?.summary||'')}</fieldset>`}
function renderForm(item){
  editing=item||null;
  $('#editorPanel').hidden=false;
  $('#editorTitle').textContent=(item?'Edit ':'Add ')+(labels[type]?.[0]||type);
  $('#contentForm').innerHTML=({book:bookForm,post:postForm,article:articleForm,publication:publicationForm,update:updateForm}[type])(item||{})+`<div class="form-actions"><button type="button" id="cancelBtn">Cancel</button><button class="primary" type="submit">Save & publish</button></div>`;
  $('#cancelBtn').onclick=()=>$('#editorPanel').hidden=true;
  bindAdditionalLinks();
}
function displayTitle(x){if(type==='book')return x.bn?.title||x.en?.title||x.id;if(type==='post'||type==='article')return x.bn?.title||x.en?.title||x.id;if(type==='publication')return x.titleBn||x.titleEn||x.titleAr||x.id;if(type==='update')return x.bn?.title||x.en?.title||x.id;return x.id}
function renderList(){const q=$('#listSearch').value.toLowerCase();const list=data().filter(x=>displayTitle(x).toLowerCase().includes(q)||String(x.id||'').includes(q));$('#sectionTitle').textContent=`${labels[type][0]} / ${labels[type][1]}`;document.querySelectorAll('#typeNav button').forEach(b=>b.classList.toggle('active',b.dataset.type===type));$('#contentList').innerHTML=list.map(x=>`<div class="content-row"><div><strong>${esc(displayTitle(x))}</strong><small>${esc(x.id||'')} ${x.date?' · '+esc(x.date):''}</small></div><div class="row-actions"><button data-edit="${esc(x.id)}">Edit</button><button class="danger" data-del="${esc(x.id)}">Delete</button></div></div>`).join('')||'<p>No items found.</p>';document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>renderForm(data().find(x=>x.id===b.dataset.edit)));document.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>removeItem(b.dataset.del))}
async function fileBase64(file){if(!file)return null;if(file.size>6*1024*1024)throw new Error('File is larger than 6 MB. Use an external URL for large PDFs.');return await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.onerror=rej;r.readAsDataURL(file)})}
async function upload(file,id,kind,contentType='book'){if(!file)return '';const ext=(file.name.split('.').pop()||'bin').toLowerCase();const base64=await fileBase64(file);const j=await call({action:'upload',contentType,id,kind,ext,base64});return j.path}
function makeData(){const id=val('id');if(type==='book'){const old=editing||{},coverFile=$('#contentForm').elements.coverFile.files[0],pdfFile=$('#contentForm').elements.pdfFile.files[0];return {id,uploads:{coverFile,pdfFile},data:{id,order:Number(old.order||999),status:val('status'),rokomariId:old.rokomariId||'',category:val('category'),series:val('series')||null,rokomariUrl:val('rokomariUrl'),links:val('publisherUrl')?[{label:'Publisher',labelBn:'প্রকাশক',url:val('publisherUrl')}]:[],en:{title:val('en_title'),...(val('en_coverTitle')?{coverTitle:val('en_coverTitle')}:{}),originalTitle:val('en_original'),subtitle:val('en_subtitle'),summary:val('en_summary')},bn:{title:val('bn_title'),...(val('bn_coverTitle')?{coverTitle:val('bn_coverTitle')}:{}),subtitle:val('bn_subtitle'),summary:val('bn_summary')},meta:{...(val('workType')?{workType:val('workType')}:{}) ,...(val('workTypeBn')?{workTypeBn:val('workTypeBn')}:{}) ,...(val('institution')?{institution:val('institution')}:{}) ,...(val('institutionBn')?{institutionBn:val('institutionBn')}:{}) ,...(val('degreeYear')?{degreeYear:val('degreeYear')}:{}) ,publisher:val('publisher'),publisherBn:val('publisherBn'),publicationYear:val('publicationYear'),isbn:val('isbn'),edition:val('edition'),editionBn:val('editionBn'),pages:val('pages'),binding:val('binding'),bindingBn:val('bindingBn'),country:val('country'),countryBn:val('countryBn'),language:val('language'),languageBn:val('languageBn')},media:{cover:old.media?.cover||null,preview:val('preview')||null,pdf:val('pdfUrl')||old.media?.pdf||null,audio:val('audioUrl')?[{title:val('audioTitle')||'Audiobook',titleBn:val('audioTitle')||'অডিওবুক',url:val('audioUrl')}]:[]}}}}
if(type==='post'){const additionalSources=collectAdditionalSources('post');return{id,data:{id,date:val('date'),topic_slug:val('topic_slug'),source:{type:val('sourceType'),label:val('sourceLabel'),url:val('sourceUrl')},...(additionalSources.length?{additionalSources}:{}),bn:{title:val('bn_title'),body:val('bn_body')},en:{title:val('en_title'),body:val('en_body')}}};}
if(type==='article'){const additionalSources=collectAdditionalSources('article');return{id,data:{id,date:val('date'),topic_slug:val('topic_slug'),source:{labelBn:val('sourceBn'),labelEn:val('sourceEn'),url:val('sourceUrl')},...(additionalSources.length?{additionalSources}:{}),bn:{title:val('bn_title'),dateLabel:val('bn_dateLabel'),excerpt:val('bn_excerpt'),body:val('bn_body')},en:{title:val('en_title'),dateLabel:val('en_dateLabel'),excerpt:val('en_excerpt'),body:val('en_body')}}};}
if(type==='publication'){const d={};['pubType','order','language','dateLabelEn','dateLabelBn','titleEn','titleBn','titleAr','originalTitleBn','sourceEn','sourceBn','sourceAr','volume','issue','pages','publisherEn','publisherBn','issueDateEn','issueDateBn','onlineDateEn','onlineDateBn','detailsEn','detailsBn','notesEn','notesBn','articleUrl','doi','pdfUrl','otherUrl'].forEach(k=>d[k]=val(k));d.type=d.pubType;delete d.pubType;d.order=Number(d.order||999);d.id=id;return{id,uploads:{pubPdfFile:$('#contentForm').elements.pubPdfFile.files[0]},data:d};}
return{id,data:{id,date:val('date'),href:val('href'),en:{title:val('en_title'),summary:val('en_summary')},bn:{title:val('bn_title'),summary:val('bn_summary')}}}}
async function save(e){e.preventDefault();const sm=$('#saveMsg');sm.textContent='Saving…';sm.className='msg';try{const pack=makeData();if(type==='book'){if(pack.uploads.coverFile)pack.data.media.cover=await upload(pack.uploads.coverFile,pack.id,'cover','book');if(pack.uploads.pdfFile)pack.data.media.pdf=await upload(pack.uploads.pdfFile,pack.id,'pdf','book')}if(type==='publication'&&pack.uploads.pubPdfFile)pack.data.pdfUrl=await upload(pack.uploads.pubPdfFile,pack.id,'pdf','publication');const j=await call({action:'save',contentType:type,id:pack.id,data:pack.data});setData(type,j.items||[]);renderList();msg(sm,'Published to GitHub. The website will update after GitHub Pages finishes deploying.',true)}catch(err){msg(sm,err.message)}}
async function removeItem(id){if(!confirm(`Delete ${displayTitle(data().find(x=>x.id===id)||{id})}?`))return;try{const j=await call({action:'delete',contentType:type,id});setData(type,j.items||[]);renderList();alert('Deleted from GitHub. The website will update after GitHub Pages finishes deploying.');}catch(e){alert(e.message)}}
$('#loginForm').onsubmit=async e=>{e.preventDefault();try{const r=await login(e.target.email.value,e.target.password.value);$('#loginPanel').hidden=true;$('#appPanel').hidden=false;$('#logoutBtn').hidden=false;$('#adminIdentity').textContent=r.email;await refreshType()}catch(err){msg($('#loginMsg'),err.message)}};$('#logoutBtn').onclick=logout;$('#contentForm').onsubmit=save;$('#addBtn').onclick=()=>renderForm(null);$('#closeEditor').onclick=()=>$('#editorPanel').hidden=true;$('#listSearch').oninput=renderList;document.querySelectorAll('#typeNav button').forEach(b=>b.onclick=async()=>{type=b.dataset.type;$('#editorPanel').hidden=true;try{await refreshType()}catch(e){alert(e.message);renderList()}});$('#langBtn').onclick=()=>{locale=locale==='bn'?'en':'bn';document.documentElement.lang=locale};
(async()=>{if(session){try{const r=await call({action:'whoami'});$('#loginPanel').hidden=true;$('#appPanel').hidden=false;$('#logoutBtn').hidden=false;$('#adminIdentity').textContent=r.email;await refreshType()}catch{logout()}}})();
})();
