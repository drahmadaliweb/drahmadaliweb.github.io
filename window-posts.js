/* Rendering for Through the Window of Time.
   Post content is authored as one file per writing in /posts.
   posts-manifest.js is generated automatically for the browser. */
(() => {
  const posts = Array.isArray(window.windowOfTimePosts) ? window.windowOfTimePosts.slice() : [];
  const topicTaxonomy = window.ahmadAliTopicTaxonomy || {};
  const lang = document.documentElement.lang === 'bn' ? 'bn' : 'en';
  const locale = lang === 'bn' ? 'bn-BD' : 'en-GB';

  const copy = lang === 'bn' ? {
    latest: 'সর্বশেষ',
    read: 'পুরোটি পড়ুন',
    original: 'মূল লেখাটি পড়ুন',
    back: 'সব লেখা দেখুন',
    empty: 'এখনও কোনো লেখা যোগ করা হয়নি।',
    missing: 'লেখাটি পাওয়া যায়নি।',
    source: 'উৎস',
    noMatch: 'আপনার খোঁজ বা নির্বাচিত ফিল্টারের সঙ্গে মিলেছে এমন কোনো লেখা পাওয়া যায়নি।'
  } : {
    latest: 'Latest',
    read: 'View Full',
    original: 'View original',
    back: 'Back to all writings',
    empty: 'No writings have been added yet.',
    missing: 'This writing could not be found.',
    source: 'Source',
    noMatch: 'No writings matched your search or selected filters.'
  };

  function normalizeDate(value){
    const d = new Date(`${value || ''}T12:00:00`);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  posts.sort((a,b) => {
    const ad = normalizeDate(a.date)?.getTime() || 0;
    const bd = normalizeDate(b.date)?.getTime() || 0;
    return bd - ad;
  });

  function formatDate(value){
    const d = normalizeDate(value);
    if(!d) return '';
    return new Intl.DateTimeFormat(locale,{year:'numeric',month:'long',day:'numeric'}).format(d);
  }

  function localized(post){ return post?.[lang] || post?.en || post?.bn || {}; }
  function topicLabel(post){ const t=topicTaxonomy[post?.topic_slug]||{}; return lang==='bn' ? (t.bn||t.en||'') : (t.en||t.bn||''); }

  function slugify(text){
    return String(text || '')
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g,'')
      .replace(/[^a-z0-9\u0980-\u09ff]+/g,'-')
      .replace(/^-+|-+$/g,'')
      .slice(0,90);
  }

  function postId(post,index){
    if(post.id) return String(post.id);
    const base = slugify(post.en?.title || post.bn?.title || `post-${index+1}`) || `post-${index+1}`;
    return `${post.date || 'undated'}-${base}`;
  }

  function cleanPlainText(body){
    return String(body || '')
      .split(/\r?\n/)
      .map(s=>s.trim())
      .filter(Boolean)
      .filter(line=>!/^\*{3}(?:\s+\*{3})+$/u.test(line) && !/^<{3}.*>{3}$/u.test(line))
      .map(line=>line.replace(/^#\s*/u,''))
      .join(' ')
      .replace(/\s+/g,' ')
      .trim();
  }

  function excerpt(body,max=330){
    const text=cleanPlainText(body);
    if(text.length<=max) return text;
    const cut=text.slice(0,max);
    const stop=Math.max(cut.lastIndexOf('।'),cut.lastIndexOf('.'),cut.lastIndexOf(' '));
    return `${cut.slice(0,stop>180?stop:max).trim()}…`;
  }

  function facebookIcon(){
    const wrap=document.createElement('span');
    wrap.className='source-icon facebook-logo';
    wrap.setAttribute('aria-hidden','true');
    wrap.innerHTML='<svg viewBox="0 0 24 24" role="img"><circle cx="12" cy="12" r="12"></circle><path d="M13.6 20v-7h2.4l.36-2.73H13.6V8.53c0-.79.22-1.33 1.38-1.33h1.47V4.76c-.25-.03-1.13-.1-2.15-.1-2.13 0-3.59 1.3-3.59 3.69v1.92H8.3V13h2.41v7h2.89z"></path></svg>';
    return wrap;
  }

  function genericSourceIcon(){
    const wrap=document.createElement('span');
    wrap.className='source-icon generic-source-icon';
    wrap.setAttribute('aria-hidden','true');
    wrap.innerHTML='<svg viewBox="0 0 24 24"><path d="M5 4.5h14a1.5 1.5 0 0 1 1.5 1.5v12A1.5 1.5 0 0 1 19 19.5H5A1.5 1.5 0 0 1 3.5 18V6A1.5 1.5 0 0 1 5 4.5Zm1 3v1.5h7V7.5H6Zm0 4v1.5h12v-1.5H6Zm0 4v1.5h12v-1.5H6Zm9-8v1.5h3V7.5h-3Z"/></svg>';
    return wrap;
  }

  function sourceHost(url){
    try { return new URL(url, location.href).hostname.replace(/^www\./i,'').toLowerCase(); }
    catch { return ''; }
  }

  function isFacebookSource(src){
    const host=sourceHost(src?.url || '');
    return src?.type==='facebook' || host==='facebook.com' || host.endsWith('.facebook.com') || host==='fb.com' || host.endsWith('.fb.com');
  }

  function sourceName(src){
    if(src?.[lang==='bn'?'labelBn':'labelEn']) return src[lang==='bn'?'labelBn':'labelEn'];
    if(src?.label || src?.labelEn || src?.labelBn) return src.label || src.labelEn || src.labelBn;
    const host=sourceHost(src?.url || '');
    if(isFacebookSource(src)) return 'Facebook';
    return host || copy.source;
  }

  function sourceIcon(src){
    if(isFacebookSource(src)) return facebookIcon();
    if(!src?.url) return genericSourceIcon();

    const host=sourceHost(src.url);
    if(!host) return genericSourceIcon();

    const wrap=document.createElement('span');
    wrap.className='source-icon favicon-logo';
    wrap.setAttribute('aria-hidden','true');
    const img=document.createElement('img');
    img.alt='';
    img.loading='lazy';
    // Pull the publication/site favicon automatically from the source URL.
    img.src=`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;
    img.addEventListener('error',()=>wrap.replaceChildren(genericSourceIcon()));
    wrap.appendChild(img);
    return wrap;
  }

  function sourceLink(post,compact=false){
    const src=post.source || {};
    if(!src.url && !src.label) return null;
    const a=document.createElement(src.url ? 'a' : 'span');
    a.className=compact?'post-source-chip':'post-source-link';
    if(src.url){ a.href=src.url; a.target='_blank'; a.rel='noopener noreferrer'; }
    a.appendChild(sourceIcon(src));
    const label=document.createElement('span');
    label.textContent=sourceName(src);
    a.appendChild(label);
    return a;
  }

  function originalLogoLink(post){
    const src=post.source || {};
    if(!src.url) return null;
    const a=document.createElement('a');
    a.className='original-source-logo';
    a.href=src.url;
    a.target='_blank';
    a.rel='noopener noreferrer';
    const name=sourceName(src);
    a.setAttribute('aria-label',`${copy.original}: ${name}`);
    a.title=`${copy.original}: ${name}`;
    a.appendChild(sourceIcon(src));
    const label=document.createElement('span');
    label.className='original-source-text';
    label.textContent=copy.original;
    a.appendChild(label);
    const arrow=document.createElement('span');
    arrow.className='external-mark';
    arrow.textContent='↗';
    arrow.setAttribute('aria-hidden','true');
    a.appendChild(arrow);
    return a;
  }


  function safeSourceUrl(value){
    try {
      const url=new URL(value);
      return /^https?:$/.test(url.protocol) && !url.username && !url.password && !/\.\.\.|…/.test(decodeURIComponent(url.pathname)) ? url : null;
    } catch { return null; }
  }

  function additionalSources(post){
    const seen=new Set();
    const primary=safeSourceUrl(post?.source?.url);
    const key=url=>{const u=new URL(url.href);u.hash='';return u.href;};
    if(primary) seen.add(key(primary));
    const sources=(Array.isArray(post?.additionalSources)?post.additionalSources:[]).filter(src=>{
      const url=safeSourceUrl(src?.url);
      if(!url || seen.has(key(url))) return false;
      seen.add(key(url));
      return true;
    });
    const rank=src=>Number.isInteger(src.featuredOrder)&&src.featuredOrder>=1&&src.featuredOrder<=3?src.featuredOrder:Infinity;
    return sources.sort((a,b)=>{const x=rank(a),y=rank(b);return x===y?0:x<y?-1:1;});
  }

  function secondarySourceLink(src,compact=false){
    if(!src?.url) return null;
    const a=document.createElement('a');
    a.className=`${compact?'post-source-chip':'post-source-link'} secondary-source-link`;
    a.href=src.url;
    a.target='_blank';
    a.rel='noopener noreferrer';
    const name=sourceName(src);
    a.title=name;
    a.setAttribute('aria-label',`${lang==='bn'?'অতিরিক্ত প্রকাশনা':'Also published at'}: ${name}`);
    a.appendChild(sourceIcon(src));
    const label=document.createElement('span');
    label.textContent=name;
    a.appendChild(label);
    return a;
  }

  function secondarySourceGroup(post,compact=false){
    const sources=additionalSources(post);
    if(!sources.length) return null;
    const group=document.createElement('span');
    group.className='secondary-source-links';
    // Detail pages retain the complete source list.
    if(!compact){
      sources.forEach(src=>group.appendChild(secondarySourceLink(src,false)));
      return group;
    }
    const categories=new Map();
    for(const src of sources){
      const type=normalizedSourceType(src);
      if(!categories.has(type))categories.set(type,[]);
      categories.get(type).push(src);
    }
    for(const [type,items] of categories){
      const category=document.createElement('span');
      category.className='secondary-source-category';
      // The primary source counts towards its own category's three-link limit.
      const limit=post.source?.url && normalizedSourceType(post.source)===type ? 2 : 3;
      items.slice(0,limit).forEach(src=>category.appendChild(secondarySourceLink(src,true)));
      if(items.length>limit){
        const rest=document.createElement('span');
        rest.className='secondary-source-overflow';
        rest.id='extra-publications-'+postId(post,posts.indexOf(post))+'-'+type;
        rest.hidden=true;
        items.slice(limit).forEach(src=>rest.appendChild(secondarySourceLink(src,true)));
        const toggle=document.createElement('button');
        toggle.type='button';
        toggle.className='secondary-source-toggle';
        toggle.setAttribute('aria-controls',rest.id);
        const count=new Intl.NumberFormat(locale).format(items.length-limit);
        const label=typeLabels[type]||typeLabels.other;
        const update=()=>{
          toggle.setAttribute('aria-expanded',String(!rest.hidden));
          toggle.textContent=rest.hidden
            ? (lang==='bn'? `+${count} ${label} ▾` : `+${count} ${label} ▾`)
            : (lang==='bn'?`${label}: কম দেখুন ▴`:`${label}: Show less ▴`);
        };
        toggle.addEventListener('click',()=>{rest.hidden=!rest.hidden;update();});
        update();
        category.append(toggle,rest);
      }
      group.appendChild(category);
    }
    return group;
  }

  function renderBody(container,body){
    container.replaceChildren();
    String(body || '').split(/\r?\n/).forEach(raw=>{
      const line=raw.trim();
      if(!line) return;
      if(/^\*{3}(?:\s+\*{3})+$/u.test(line)||/^<{3}.*>{3}$/u.test(line)){
        const divider=document.createElement('div'); divider.className='post-divider'; divider.setAttribute('aria-hidden','true'); container.appendChild(divider); return;
      }
      if(/^(?:\d+|[০-৯]+)\.\s+/u.test(line)){
        const h=document.createElement('h3'); h.textContent=line; container.appendChild(h); return;
      }
      if(/^#\s*/u.test(line)){
        const p=document.createElement('p'); p.className='post-question'; p.textContent=line.replace(/^#\s*/u,''); container.appendChild(p); return;
      }
      const p=document.createElement('p'); p.textContent=line; container.appendChild(p);
    });
  }

  function detailHref(post,index){ return `writings/${encodeURIComponent(postId(post,index))}.html`; }

  function normalizedSourceType(src){
    const t=String(src?.type||'website').toLowerCase();
    return ['facebook','newspaper','magazine','blog','website','social','academic','institutional','video','other'].includes(t)?t:'other';
  }

  function sourceTypes(post){
    const sources=[post?.source,...(Array.isArray(post?.additionalSources)?post.additionalSources:[])].filter(Boolean);
    return [...new Set(sources.map(normalizedSourceType))];
  }
  const typeLabels=lang==='bn'?{
    all:'সব',facebook:'ফেসবুক',newspaper:'সংবাদপত্র',magazine:'সাময়িকী',blog:'ব্লগ',website:'ওয়েবসাইটের লেখা',social:'সামাজিক যোগাযোগমাধ্যম',academic:'একাডেমিক প্ল্যাটফর্ম',institutional:'প্রাতিষ্ঠানিক ওয়েবসাইট',video:'ভিডিও',other:'অন্যান্য'
  }:{
    all:'All',facebook:'Facebook',newspaper:'Newspaper',magazine:'Magazine',blog:'Blog',website:'Website essays',social:'Social media',academic:'Academic platform',institutional:'Institutional site',video:'Video',other:'Other'
  };

  const archive=document.getElementById('postsArchive');
  if(archive){
    if(!posts.length){ archive.textContent=copy.empty; return; }
    const filterHost=document.getElementById('writingFilters');
    const topicSelect=document.getElementById('writingTopicFilter');
    const searchInput=document.getElementById('writingSearch');
    const present=[...new Set(posts.flatMap(sourceTypes))];
    const presentTopicSlugs=[...new Set(posts.map(p=>p.topic_slug).filter(slug=>topicTaxonomy[slug]))];
    let activeType='all';
    let activeTopic='all';
    let searchQuery='';
    const normalizeSearch=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
    const matchesSearch=post=>{
      const q=normalizeSearch(searchQuery);
      if(!q) return true;
      const loc=localized(post);
      const hay=normalizeSearch([loc.title,loc.excerpt,loc.body,...[post.source,...additionalSources(post)].filter(Boolean).flatMap(src=>[src.label,src.labelEn,src.labelBn,sourceHost(src.url)])].filter(Boolean).join(' '));
      return q.split(/\s+/).filter(Boolean).every(token=>hay.includes(token));
    };
    if(searchInput){
      searchInput.addEventListener('input',()=>{searchQuery=searchInput.value||'';renderArchive();});
    }
    if(topicSelect){
      topicSelect.replaceChildren();
      const allOpt=document.createElement('option');allOpt.value='all';allOpt.textContent=lang==='bn'?'সব বিষয়':'All topics';topicSelect.appendChild(allOpt);
      presentTopicSlugs.forEach(slug=>{const opt=document.createElement('option');opt.value=slug;const t=topicTaxonomy[slug]||{};opt.textContent=lang==='bn'?(t.bn||t.en):(t.en||t.bn);topicSelect.appendChild(opt);});
      topicSelect.addEventListener('change',()=>{activeTopic=topicSelect.value||'all';renderArchive();});
    }

    function renderArchive(){
      archive.replaceChildren();
      const shown=posts.filter(p=>(activeType==='all'||sourceTypes(p).includes(activeType))&&(activeTopic==='all'||p.topic_slug===activeTopic)&&matchesSearch(p));
      if(!shown.length){const p=document.createElement('p');p.className='page-lead';p.textContent=copy.noMatch;archive.appendChild(p);return;}
      shown.forEach((post)=>{
        const index=posts.indexOf(post);
        const loc=localized(post);
        const card=document.createElement('article');
        card.className=`writing-card${index===0?' featured':''}`;

        const meta=document.createElement('div'); meta.className='writing-meta';
        if(index===0){ const latest=document.createElement('span'); latest.className='latest-chip'; latest.textContent=copy.latest; meta.appendChild(latest); }
        const date=document.createElement('time'); date.dateTime=post.date||''; date.textContent=formatDate(post.date); meta.appendChild(date);
        const topicText=topicLabel(post); if(topicText){ const topic=document.createElement('span'); topic.className='content-topic-chip'; topic.textContent=topicText; meta.appendChild(topic); }
        const src=sourceLink(post,true); if(src) meta.appendChild(src);
        const secondaryMeta=secondarySourceGroup(post,true); if(secondaryMeta) meta.appendChild(secondaryMeta);

        const title=document.createElement('h2');
        const titleLink=document.createElement('a'); titleLink.href=detailHref(post,index); titleLink.textContent=loc.title||''; title.appendChild(titleLink);
        const ex=document.createElement('p'); ex.className='writing-excerpt'; ex.textContent=loc.excerpt || excerpt(loc.body);
        const actions=document.createElement('div'); actions.className='writing-actions';
        const read=document.createElement('a'); read.className='read-full-link'; read.href=detailHref(post,index); read.textContent=`${copy.read} →`; actions.appendChild(read);
        if(post.source?.url){
          const original=originalLogoLink(post);
          if(original) actions.appendChild(original);
        }
        card.append(meta,title,ex,actions); archive.appendChild(card);
      });
    }

    if(filterHost){
      filterHost.replaceChildren();
      ['all',...present].forEach(type=>{
        const btn=document.createElement('button');btn.type='button';btn.className=`writing-filter-btn${type==='all'?' active':''}`;btn.dataset.type=type;btn.textContent=typeLabels[type]||type;
        btn.addEventListener('click',()=>{activeType=type;filterHost.querySelectorAll('.writing-filter-btn').forEach(b=>b.classList.toggle('active',b===btn));renderArchive();});
        filterHost.appendChild(btn);
      });
    }
    renderArchive();
  }

  const detail=document.getElementById('postDetail');
  if(detail){
    const params=new URLSearchParams(location.search);
    const staticId=document.querySelector('meta[name="content-id"]')?.content||'';
    const requested=staticId||params.get('id');
    const index=posts.findIndex((p,i)=>postId(p,i)===requested);
    const post=index>=0?posts[index]:null;
    if(!post){
      detail.innerHTML='';
      const p=document.createElement('p'); p.className='page-lead'; p.textContent=copy.missing;
      const back=document.createElement('a'); back.className='inline-arrow'; back.href='window-of-time.html'; back.textContent=`← ${copy.back}`;
      detail.append(p,back);
      return;
    }
    const loc=localized(post);
    const title=document.getElementById('postDetailTitle');
    const date=document.getElementById('postDetailDate');
    const topicSlot=document.getElementById('postDetailTopic');
    const sourceSlot=document.getElementById('postDetailSource');
    const body=document.getElementById('postDetailBody');
    if(title) title.textContent=loc.title||'';
    if(date){date.dateTime=post.date||''; date.textContent=formatDate(post.date);}
    if(topicSlot){topicSlot.textContent=topicLabel(post); topicSlot.hidden=!topicSlot.textContent;}
    if(sourceSlot){
      sourceSlot.classList.add('post-source-cluster');
      const nodes=[];
      const src=sourceLink(post,false); if(src)nodes.push(src);
      const extras=secondarySourceGroup(post,false); if(extras)nodes.push(extras);
      sourceSlot.replaceChildren(...nodes);
    }
    if(body) renderBody(body,loc.body);
    document.title=`${loc.title || 'Writing'} | ${lang==='bn'?'ড. আহমদ আলী':'Dr. Ahmad Ali'}`;

    const desc=document.querySelector('meta[name="description"]');
    if(desc) desc.setAttribute('content',excerpt(loc.body,155));

    if(!staticId)document.querySelectorAll('.language-switch a').forEach(a=>{
      const href=a.getAttribute('href');
      if(href) a.setAttribute('href',`${href}?id=${encodeURIComponent(requested)}`);
    });
  }
})();
