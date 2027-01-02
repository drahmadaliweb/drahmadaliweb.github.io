/* Admin-only review moderation. Requests use the existing authenticated site-admin endpoint. */
(()=>{
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const sourceOptions=[['website','Website'],['rokomari','Rokomari'],['facebook','Facebook'],['bdbooks','BDBooks'],['goodreads','Goodreads'],['iqaamah','Iqaamah']];
  const languageOptions=[['','Not specified'],['bn','Bengali'],['en','English'],['mixed','Mixed']];
  const fields=['book_id','book_title','name','email','review','review_en','source','source_url','external_review_id','source_language','source_date'];
  const label=(key,title,value,kind='text',attrs='')=>`<label>${title}<input name="${key}" type="${kind}" value="${esc(value)}" ${attrs}></label>`;
  const area=(key,title,value,attrs='')=>`<label>${title}<textarea name="${key}" rows="6" ${attrs}>${esc(value)}</textarea></label>`;
  const select=(key,title,value,options)=>`<label>${title}<select name="${key}">${options.map(([v,t])=>`<option value="${esc(v)}" ${v===String(value??'')?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  const fmtDate=value=>value?new Date(value).toLocaleString():'—';
  const countWords=value=>(String(value||'').trim().match(/\S+/gu)||[]).length;
  const reviewTitle=r=>r.book_title||r.book_id||'Unknown book';
  function create(call){
    const $=s=>document.querySelector(s);
    const panel=$('#reviewPanel'),list=$('#reviewList'),editor=$('#reviewEditor'),form=$('#reviewForm');
    const status=$('#reviewStatus'),saveStatus=$('#reviewSaveStatus');
    let active=false,approved=false,page=0,rows=[],hasMore=false,editing=null,generation=0,busy=false,total=null;
    const message=(el,value,kind='')=>{el.textContent=value;el.className='msg'+(kind?' '+kind:'')};
    function setBusy(value){busy=value;form.querySelectorAll('button').forEach(b=>b.disabled=value);$('#reviewClose').disabled=value;}
    function close(){editing=null;editor.hidden=true;form.replaceChildren();message(saveStatus,'');}
    function hide(){generation++;active=false;panel.hidden=true;rows=[];list.replaceChildren();close();busy=false;}
    function show(next){generation++;active=true;approved=next;page=0;rows=[];busy=false;close();panel.hidden=false;$('#reviewSearch').value='';return load();}
    function render(){
      const q=$('#reviewSearch').value.trim().toLocaleLowerCase();
      const shown=rows.filter(r=>[r.name,r.book_title,r.book_id,r.review,r.review_en,r.source,r.id].some(v=>String(v??'').toLocaleLowerCase().includes(q)));
      list.innerHTML=shown.length?shown.map(r=>`<article class="review-admin-row">
        <div class="review-admin-row-head"><div><strong>${esc(r.name)}</strong><small>${esc(reviewTitle(r))} · ${esc(r.source||'website')} · ${esc(fmtDate(r.created_at))}</small></div>
        <div class="row-actions"><button type="button" data-review-edit="${esc(r.id)}">${approved?'Edit':'Review'}</button><button type="button" class="danger" data-review-delete="${esc(r.id)}">Delete</button></div></div>
        <p class="review-admin-excerpt">${esc(r.review||r.review_en||'')}</p>${r.is_duplicate?'<span class="review-admin-flag">Possible duplicate</span>':''}
      </article>`).join(''):'<p class="small">No reviews match this page.</p>';
      list.querySelectorAll('[data-review-edit]').forEach(b=>b.onclick=()=>open(rows.find(r=>String(r.id)===b.dataset.reviewEdit)));
      list.querySelectorAll('[data-review-delete]').forEach(b=>b.onclick=()=>remove(rows.find(r=>String(r.id)===b.dataset.reviewDelete)));
      $('#reviewPage').textContent='Page '+(page+1)+(total==null?'':' · '+total+' reviews');
      $('#reviewPrev').disabled=page===0;
      $('#reviewNext').disabled=!hasMore;
    }
    async function load(){
      const token=++generation;
      close();list.replaceChildren();message(status,'Loading reviews…');
      $('#reviewPrev').disabled=true;$('#reviewNext').disabled=true;
      $('#reviewHeading').textContent=approved?'Published reviews / প্রকাশিত রিভিউ':'Pending reviews / অপেক্ষমাণ রিভিউ';
      $('#reviewDescription').textContent=approved?'Edit published reviews, return them to moderation, or permanently delete them.':'Edit submissions and approve them for publication, or delete unwanted submissions.';
      try{
        const result=await call({action:'review-list',approved,page});
        if(!active||token!==generation)return false;
        rows=result.items||[];hasMore=!!result.hasMore;total=result.total??null;
        if(page>0&&!rows.length){page--;return load();}
        render();message(status,'');return true;
      }catch(e){if(active&&token===generation)message(status,e.message,'error');return false;}
    }
    function open(r){
      if(!r||busy)return;
      editing=r;editor.hidden=false;message(saveStatus,'');
      $('#reviewEditorTitle').textContent='Review #'+r.id+' · '+(r.approved?'Published':'Pending');
      const available=Array.isArray(window.ahmadAliBookDetails)?window.ahmadAliBookDetails:[];
      const books=available.map(b=>[String(b.id),b.bn?.title||b.en?.title||b.id]);
      if(!books.some(([id])=>id===r.book_id))books.unshift([r.book_id,reviewTitle(r)+' (existing record)']);
      form.innerHTML=`<fieldset class="fieldset"><legend>Reviewer and book</legend><div class="two">
        ${label('name','Reviewer name *',r.name,'text','required maxlength="100"')}
        ${label('email','Email (private)',r.email,'email','maxlength="320"')}
        </div>${select('book_id','Book *',r.book_id,books)}
        ${label('book_title','Stored book title',r.book_title)}
        <p class="small">Submitted: ${esc(fmtDate(r.created_at))} · ${r.is_duplicate?'Flagged as a possible duplicate':'Not flagged as a duplicate'}</p></fieldset>
        <fieldset class="fieldset"><legend>Review text</legend>
        ${area('review','Review / বাংলা *',r.review,'required maxlength="10000" minlength="2"')}
        ${area('review_en','English review / translation',r.review_en,'maxlength="10000"')}
        <p id="reviewWordCount" class="small"></p>
        ${area('original_readonly','Original submission (read-only)',r.review_original,'readonly')}
        <p class="small">Translation consent: ${r.ai_translation_consent===true?'Granted':r.ai_translation_consent===false?'Not granted':'Not recorded'} (read-only)</p>
        </fieldset><fieldset class="fieldset"><legend>Publication source</legend><div class="two">
        ${select('source','Source',r.source,sourceOptions)}
        ${select('source_language','Source language',r.source_language,languageOptions)}
        ${label('source_date','Original publication date',r.source_date,'date')}
        ${label('external_review_id','External review ID',r.external_review_id)}
        </div>${label('source_url','Source URL',r.source_url,'url')}</fieldset>
        <div class="form-actions"><button type="button" data-close-review>Cancel</button>
        ${r.approved?'<button type="button" data-unpublish>Unpublish</button><button type="submit" class="primary" value="published">Save changes</button>':'<button type="submit" value="draft">Save pending edits</button><button class="primary" type="submit" value="approve">Approve and Publish</button>'}</div>`;
      form.querySelector('[data-close-review]').onclick=close;
      const unpublish=form.querySelector('[data-unpublish]');
      if(unpublish)unpublish.onclick=()=>{if(confirm('Unpublish this review and return it to the pending queue?'))save(false);};
      form.elements.book_id.onchange=()=>{const book=books.find(([id])=>id===form.elements.book_id.value);if(book)form.elements.book_title.value=book[1];};
      const wordCount=()=>{const n=countWords(form.elements.review.value),en=countWords(form.elements.review_en.value);$('#reviewWordCount').textContent='Review: '+n+' words · English: '+en+' words. The public Reader Reviews page requires 40 words; shorter approved reviews may still appear on individual book pages.';};
      form.elements.review.oninput=wordCount;form.elements.review_en.oninput=wordCount;wordCount();
      editor.scrollIntoView({behavior:'smooth',block:'nearest'});
    }
    async function save(target){
      if(!editing||busy||!form.reportValidity())return;
      const current=editing,token=generation;
      const data=Object.fromEntries(fields.map(key=>[key,form.elements[key].value]));
      setBusy(true);message(saveStatus,'Saving…');
      try{
        await call({action:'review-save',id:String(current.id),expectedApproved:!!current.approved,approved:target,data});
        if(!active||token!==generation)return;
        setBusy(false);
        if(!await load())return;
        message(status,target?(current.approved?'Published review updated.':'Review approved and published.'):(current.approved?'Review unpublished and returned to pending.':'Pending edits saved.'),'ok');
      }catch(e){if(active&&token===generation){message(saveStatus,e.message,'error');setBusy(false);}}
    }
    async function remove(r){
      if(!r||busy||!confirm('Permanently delete this review by '+r.name+'? This cannot be undone.'))return;
      const token=generation;
      busy=true;message(status,'Deleting review…');
      try{
        await call({action:'review-delete',id:String(r.id),expectedApproved:!!r.approved});
        if(!active||generation!==token)return;
        busy=false;if(await load())message(status,'Review deleted.','ok');
      }catch(e){if(active&&token===generation){message(status,e.message,'error');busy=false;}}
    }
    form.onsubmit=e=>{e.preventDefault();save(editing?.approved===true||e.submitter?.value==='approve');};
    $('#reviewClose').onclick=()=>{if(!busy)close();};
    $('#reviewSearch').oninput=()=>{if(active)render();};
    $('#reviewPrev').onclick=()=>{if(!busy&&page>0){page--;load();}};
    $('#reviewNext').onclick=()=>{if(!busy&&hasMore){page++;load();}};
    $('#reviewReload').onclick=()=>{if(!busy)load();};
    return {show,hide};
  }
  window.AAReviewManager={create};
})();
