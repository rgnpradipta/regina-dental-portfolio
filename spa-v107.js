import {cropSettings,applyHighlightCrop} from './highlight-crop.js';
import {makeReveal} from './reveal.js?v=53';
import {stampRP} from './rp-stamp.js?v=52';
import {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY} from './supabase-config.js';
const views=[...document.querySelectorAll('main[data-view]')],$=(root,s)=>root.querySelector(s),reduce=matchMedia('(prefers-reduced-motion: reduce)');
const routes=['home','cases','cv','contact'],files={home:'index.html',cases:'cases.html',cv:'cv.html',contact:'contact.html'},titles={home:'drg. Regina Pradipta | Dental Portfolio',cases:'Clinical Cases | Regina Dental Portfolio',cv:'CV | drg. Regina Pradipta',contact:'Contact | drg. Regina Pradipta'};
const base=new URL('./',location.href);function route(url){const p=new URL(url,base);if(p.origin!==base.origin||!p.pathname.startsWith(base.pathname))return null;const tail=p.pathname.slice(base.pathname.length);return tail===''?'home':routes.find(k=>files[k]===tail)||null}
let current=route(location.href)||'home',lang='en',dark=false,observer,renderGeneration=0;
try{lang=sessionStorage.getItem('portfolio-language')==='id'?'id':'en';dark=sessionStorage.getItem('portfolio-dark')==='1'}catch(e){}
const groups=[...document.querySelectorAll('.public-nav,.bottom')], indicators=groups.map(g=>{const i=document.createElement('span');i.className='route-indicator';i.setAttribute('aria-hidden','true');g.prepend(i);g.classList.add('has-indicator');return [g,i]});
function move(g,i,a){if(!a||!g.offsetWidth)return;const r=a.getBoundingClientRect(),b=g.getBoundingClientRect();i.style.width=r.width+'px';i.style.height=r.height+'px';i.style.transform='translate('+(r.left-b.left)+'px,'+(r.top-b.top)+'px)';i.classList.add('ready')}
function updateNav(){for(const [g,i] of indicators){let active;for(const a of g.querySelectorAll('a')){if(route(a.href)===current){active=a;a.setAttribute('aria-current','page')}else a.removeAttribute('aria-current')}move(g,i,active)}}
for(const [g,i] of indicators){for(const a of g.querySelectorAll('a')){a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')move(g,i,a)});a.addEventListener('focus',()=>move(g,i,a))}g.addEventListener('pointerleave',updateNav);g.addEventListener('focusout',e=>{if(!g.contains(e.relatedTarget))updateNav()});if('ResizeObserver'in window)new ResizeObserver(updateNav).observe(g)}
function translations(){document.documentElement.lang=lang;document.querySelectorAll('[data-en][data-id]').forEach(e=>e.textContent=e.dataset[lang]);document.getElementById('lang').textContent=lang.toUpperCase();document.body.classList.toggle('dark',dark);document.getElementById('theme').textContent=dark?'☀':'☾';try{sessionStorage.setItem('portfolio-language',lang);sessionStorage.setItem('portfolio-dark',dark?'1':'0')}catch(e){}}
document.getElementById('lang').onclick=()=>{lang=lang==='en'?'id':'en';translations();renderOverview();if(caseData){renderCases();renderFeatured()}updateNav()};document.getElementById('theme').onclick=()=>{dark=!dark;translations()};
let routeAnimation=0,scrollPositions=new Map(),transitionAnimations=[];const mobile=matchMedia('(max-width:600px)');
function cancelMotion(){for(const a of transitionAnimations)a.cancel();transitionAnimations=[];for(const v of views){v.classList.remove('route-leaving');v.removeAttribute('inert');v.removeAttribute('aria-hidden');v.hidden=v.dataset.view!==current;v.style.removeProperty('position');v.style.removeProperty('top');v.style.removeProperty('left');v.style.removeProperty('width');v.style.removeProperty('pointer-events')}}
function animate(view,direction=1){observer?.disconnect();for(const el of view.querySelectorAll('.progressive-in,.route-will-reveal,.route-revealed,.motion-piece'))el.classList.remove('progressive-in','route-will-reveal','route-revealed','motion-piece');view.classList.remove('route-enter');if(reduce.matches)return;
const selectors={home:'.hero .eyebrow,.hero h1,.hero .role,.hero p,.hero .degree,.portrait,.home-location,.prof-grid,#cases,footer',cases:'.eyebrow,#heading,#lead,#case-status,#case-grid',cv:'.cv-top,.cv-heading,.cv-paper h2,.cv-paper p,.cv-paper article',contact:'.contact-hero .eyebrow,.contact-hero h1,.contact-hero p,.contact-card,.contact-note,footer'};
const els=[...view.querySelectorAll(selectors[view.dataset.view])].filter(x=>!x.hidden);if('IntersectionObserver'in window)observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.remove('route-will-reveal');e.target.classList.add('route-revealed');observer.unobserve(e.target)}},{threshold:0,rootMargin:'0px 0px 45px 0px'});
let n=0;for(const el of els){if(el.getBoundingClientRect().top<innerHeight+40||!observer){el.style.setProperty('--step',Math.min(n++,mobile.matches?4:7)*(mobile.matches?32:45)+'ms');el.style.setProperty('--flow-x',direction*(mobile.matches?3:5)+'px');el.classList.add('motion-piece')}else{el.classList.add('route-will-reveal');observer.observe(el)}}}
function show(next,{push=false,scroll=true,focus=false,url=null}={}){if(!routes.includes(next))return;const previous=current,old=views.find(v=>v.dataset.view===previous),view=views.find(v=>v.dataset.view===next),changed=next!==previous,seq=++routeAnimation;const direction=routes.indexOf(next)>=routes.indexOf(previous)?1:-1;cancelMotion();if(changed)scrollPositions.set(previous,window.scrollY);if(push){const destination=new URL(url||files[next],base);if(destination.href!==location.href)history.pushState({route:next},'',destination.href)}current=next;document.title=titles[next];updateNav();
const swap=()=>{for(const v of views)v.hidden=v!==view;if(scroll)window.scrollTo({top:0,behavior:'instant'});else if(changed)window.scrollTo({top:scrollPositions.get(next)||0,behavior:'instant'});animate(view,direction);if(focus){view.tabIndex=-1;view.focus({preventScroll:true})}document.getElementById('route-status').textContent=titles[next];if(next==='cases'){if(caseData)applyCaseRouteCategory();loadCases()}if(next==='cv'||next==='home')refreshProfile()};
if(changed&&!reduce.matches&&typeof old.animate==='function'&&!old.hidden){const rect=old.getBoundingClientRect();swap();old.hidden=false;old.classList.add('route-leaving');Object.assign(old.style,{position:'fixed',top:rect.top+'px',left:rect.left+'px',width:rect.width+'px',pointerEvents:'none'});old.setAttribute('inert','');old.setAttribute('aria-hidden','true');const out=old.animate([{opacity:1,transform:'translateX(0)'},{opacity:0,transform:'translateX('+(-direction*(mobile.matches?6:12))+'px)'}],{duration:mobile.matches?145:210,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});transitionAnimations.push(out);out.finished.catch(()=>{}).then(()=>{if(seq!==routeAnimation)return;old.hidden=true;old.classList.remove('route-leaving');old.removeAttribute('inert');old.removeAttribute('aria-hidden');cancelMotion()})}else swap();
}
document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a||e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target||a.hasAttribute('download'))return;const u=new URL(a.href);const next=route(u);if(!next||u.hash)return;e.preventDefault();if(next!==current||u.search!==location.search)show(next,{push:true,focus:true,url:u});else window.scrollTo({top:0,behavior:reduce.matches?'instant':'smooth'})});
window.addEventListener('popstate',()=>show(route(location.href)||'home',{scroll:false,focus:true}));
const home=views.find(v=>v.dataset.view==='home'),cases=views.find(v=>v.dataset.view==='cases'),cv=views.find(v=>v.dataset.view==='cv'),contact=views.find(v=>v.dataset.view==='contact');
const rpArrowMarkup="<svg class=\"rp-arrow-icon\" viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.7\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M6 18L18 6M7 6H18V17\"/></svg>";function rpArrowWrap(el){el.insertAdjacentHTML('beforeend',rpArrowMarkup);return el}function rpArrowLabel(en,id){const wrap=document.createElement('span');wrap.append(bilingual(node('span'),en,id));return rpArrowWrap(wrap)}
const node=(tag,t)=>{const e=document.createElement(tag);if(t)e.textContent=t;return e},bilingual=(el,en,id)=>{el.dataset.en=en||'';el.dataset.id=id||en||'';el.textContent=el.dataset[lang];return el};
const track=$(home,'#track');$(home,'#prev').onclick=()=>track.scrollBy({left:-track.clientWidth*.48,behavior:reduce.matches?'instant':'smooth'});$(home,'#next').onclick=()=>track.scrollBy({left:track.clientWidth*.48,behavior:reduce.matches?'instant':'smooth'});

let clientPromise,profilePromise,profileTime=0,casePromise,caseData=null,contactPromise,settings={};
function client(){if(!clientPromise)clientPromise=import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/+esm').then(({createClient})=>createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'portfolio-public-readonly'}})).catch(e=>{clientPromise=null;throw e});return clientPromise}
async function signed(bucket,path){if(!path)return '';const c=await client(),r=await c.storage.from(bucket).createSignedUrl(path,300);return r.data?.signedUrl||''}
async function refreshProfile(){if(profilePromise&&Date.now()-profileTime<240000)return profilePromise;profileTime=Date.now();profilePromise=(async()=>{try{const c=await client(),r=await c.from('profiles').select('full_name,profession_en,profession_id,bio_en,bio_id,photo_path').eq('status','published').order('created_at').limit(1).maybeSingle();if(r.error)throw r.error;const p=r.data;if(!p)return;const name=$(home,'.hero h1');if(p.full_name)name.textContent=p.full_name.replace(/^drg\.?\s*/i,'').replace(/\s*,?\s*drg\.?\s*$/i,'').trim().replace(/\.$/,'')+'.';if(p.profession_en||p.profession_id)bilingual($(home,'.role'),p.profession_en||'General Dentist',p.profession_id||'Dokter Gigi Umum');const bio=$(home,'.hero p');bio.textContent=p.bio_en?.trim()||bio.textContent;bio.removeAttribute('data-en');bio.removeAttribute('data-id');bio.lang='en';bio.translate=false;if(p.photo_path){const url=await signed('profile-assets',p.photo_path);if(url){const image=$(home,'.portrait img');image.fetchPriority='high';image.loading='eager';image.src=url;image.alt=p.full_name;const cp=$(cv,'.cv-photo');cp.src=url;cp.hidden=false;await image.decode().catch(()=>{})}}}catch(e){profilePromise=null;console.warn('Profile unavailable')}})();return profilePromise}
function applyContact(){const email=typeof settings.email==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.email)?settings.email:'',ig=typeof settings.instagram==='string'&&/^[A-Za-z0-9_.]{1,30}$/.test(settings.instagram)?settings.instagram:'';const a=$(home,'.contact-links a'),b=$(home,'#instagram-link'),ce=$(contact,'#email'),ci=$(contact,'#instagram');for(const x of [a,ce].filter(Boolean)){x.hidden=!email;if(email)x.href='mailto:'+email;else x.removeAttribute('href')}$(contact,'#email-address').textContent=email;for(const x of [b,ci].filter(Boolean)){x.hidden=!ig;if(ig)x.href='https://www.instagram.com/'+ig+'/';else x.removeAttribute('href')}if(ig){const el=$(contact,'#instagram-address');delete el.dataset.en;delete el.dataset.id;el.textContent='@'+ig}$(cv,'#download').textContent=settings.cv_path?'Download CV PDF ↓':'Save as PDF / Print ↓'}
async function loadContact(){if(!contactPromise)contactPromise=(async()=>{try{const c=await client(),r=await c.from('website_copy').select('settings').eq('content_key','public_contact_cv').eq('status','published').maybeSingle();if(r.error)throw r.error;settings=r.data?.settings||{};applyContact()}catch(e){contactPromise=null;$(contact,'#contact-status').textContent='Contact details could not be loaded.'}})();return contactPromise}
$(cv,'#download').onclick=async()=>{if(!settings.cv_path){window.print();return}const button=$(cv,'#download');button.disabled=true;try{const c=await client(),r=await c.storage.from('documents').createSignedUrl(settings.cv_path,300,{download:'CV-Regina-Pradipta.pdf'});if(r.error)throw r.error;location.href=r.data.signedUrl}catch(e){window.print()}finally{button.disabled=false}};
async function loadCases(){if(casePromise)return casePromise;casePromise=(async()=>{try{const c=await client(),[a,b]=await Promise.all([c.from('clinical_cases').select('id,title_en,title_id,description_en,description_id,category_id,cover_path,documentation_layout,featured,case_images(file_path,sort_order,caption_en,caption_id)').eq('status','published').eq('publication_confirmed',true).order('sort_order'),c.from('categories').select('id,name_en,name_id').eq('status','published').order('sort_order')]);if(a.error||b.error)throw a.error||b.error;caseData={rows:a.data||[],categories:(b.data||[]).filter(x=>!['restorative dentistry','preventive dentistry'].includes((x.name_en||'').trim().toLowerCase()))};const filter=$(cases,'#filter');for(const x of caseData.categories)filter.add(new Option(x.name_en+' / '+(x.name_id||x.name_en),x.id));setCaseRouteCategory(false);await initialHighlightSettings;renderFeatured();renderCases()}catch(e){casePromise=null;$(cases,'#case-status').textContent='Unable to load cases / Kasus tidak dapat dimuat.'}})();return casePromise}
const tr=(r,k)=>r[k+'_'+lang]||r[k+'_en']||'';
const photoRequests=new Map(),photoQueue=new Map();let photoFlush=null;
async function flushPhotos(){
 photoFlush=null;const batch=[...photoQueue.entries()];photoQueue.clear();
 if(!batch.length)return;
 try{
 const c=await client(),storage=c.storage.from('clinical-photos');
 const result=await storage.createSignedUrls(batch.map(([path])=>path),300);
 if(result.error)throw result.error;
 const urls=new Map((result.data||[]).map(x=>[x.path,x.signedUrl||null]));
 for(const [path,resolve] of batch)resolve(urls.get(path)||null);
 }catch(e){
 await Promise.all(batch.map(async ([path,resolve])=>{try{resolve(await signed('clinical-photos',path)||null)}catch{resolve(null)}}));
 }
}
function photoURLFor(path){
 if(!path)return Promise.resolve(null);
 const old=photoRequests.get(path);
 if(old&&old.until>Date.now())return old.request;
 const request=new Promise(resolve=>{photoQueue.set(path,resolve);if(photoFlush===null)photoFlush=setTimeout(flushPhotos,0)});
 photoRequests.set(path,{request,until:Date.now()+240000});
 request.then(url=>{if(!url&&photoRequests.get(path)?.request===request)photoRequests.delete(path)});
 return request;
}
function renderRevealPreview(article,row,index,firstInGroup){
 const en=lang==='en',photos=[...row.case_images].sort((a,b)=>a.sort_order-b.sort_order),extra=photos.length===3;
 const labels=en?['Before','After']:['Sebelum','Sesudah'];
 const cover=node('button');cover.type='button';cover.className='rp-static-cover';
 cover.setAttribute('aria-label',en?'View before and after comparison':'Lihat perbandingan sebelum dan sesudah');
 const stage=node('div');stage.className='rp-static-stage';
 const img=node('img');img.alt=labels[0];img.decoding='async';if(firstInGroup)img.fetchPriority='high';else img.loading='lazy';
 const tag=node('span',labels[0]);tag.className='rp-label';
 const expand=rpArrowWrap(node('span'));expand.className='rp-expand';
 stage.append(img,tag,expand);const foot=node('div');foot.className='rp-static-foot';foot.append(rpArrowWrap(node('strong',en?'View comparison':'Lihat perbandingan')),node('small',photos.length+(en?' photos':' foto')));cover.append(stage,foot);article.append(cover);article.classList.add('rp-preview-card');
 async function fill(host,p,image,visibleLabel){
  const old=host.querySelector('.rp-local-stamp');old?.remove();
  const url=await photoURLFor(p.file_path);if(!url)throw Error('Photo unavailable');image.src=url;await image.decode();
  if(!p.file_path.endsWith('-rp.jpg')){const mark=node('canvas');mark.className='rp-local-stamp';mark.width=1280;mark.height=720;stampRP(mark.getContext('2d'),1280,720);host.append(mark)}
  image.classList.add('ready');if(visibleLabel)visibleLabel.hidden=false;
 }
 let coverPending=false;
 async function loadCover(){if(coverPending||img.classList.contains('ready'))return;coverPending=true;try{await fill(stage,photos[0],img)}catch{tag.textContent=en?'Photo unavailable':'Foto belum tersedia'}finally{coverPending=false}}
 if(firstInGroup&&current==='cases'||!('IntersectionObserver' in window))loadCover();else{const obs=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){obs.disconnect();loadCover()}},{rootMargin:'900px'});obs.observe(cover)}
 article.rpPrepare=loadCover;
 cover.onclick=()=>{
  const modal=node('dialog');modal.className='rp-light rp-reveal-modal';modal.setAttribute('aria-label',tr(row,'title'));
  const close=node('button','×');close.type='button';close.className='rp-close';close.setAttribute('aria-label',en?'Close':'Tutup');close.onclick=()=>modal.close();
  const title=node('h3',tr(row,'title')),compare=node('div');compare.className='rp-modal-frame';
  const layers=photos.slice(0,2).map((p,i)=>{const layer=node('div');layer.className='rp-layer';const picture=node('img');picture.alt=labels[i];layer.append(picture);compare.append(layer);return {layer,picture,p}});
  const range=makeReveal(compare,labels);range.disabled=true;
  for(let i=0;i<2;i++){const label=node('span',labels[i]);label.className='rp-modal-label '+(i?'after':'before');compare.append(label)}
  const extraStage=node('div');extraStage.className='rp-modal-frame rp-modal-extra';extraStage.hidden=true;const extraImg=node('img');extraImg.alt=en?'Additional documentation':'Dokumentasi tambahan';extraStage.append(extraImg);
  const info=node('div');info.className='rp-modal-info';info.setAttribute('aria-live','polite');
  const status=node('small',en?'Loading photos…':'Memuat foto…');status.setAttribute('role','status');
  modal.append(close,title,compare);if(extra)modal.append(extraStage);modal.append(status,info);
  let page=0,extraReady=false,extraPending=false,compareReady=false,comparePending=false;
  const back=node('button','←'),next=node('button','→'),count=node('span','1 / 2');back.type=next.type='button';back.setAttribute('aria-label',en?'Comparison':'Perbandingan');next.setAttribute('aria-label',en?'Extra photo':'Foto tambahan');
  function captions(){info.replaceChildren();const ids=page?[2]:[0,1];for(const i of ids){const text=tr(photos[i],'caption')||photos[i].caption_id||'';if(text){const block=node('div');block.append(node('strong',i===2?(en?'Additional documentation':'Dokumentasi tambahan'):labels[i]),node('p',text));info.append(block)}}}
  async function loadComparison(){if(comparePending||compareReady)return;comparePending=true;status.textContent=en?'Loading photos…':'Memuat foto…';try{await Promise.all(layers.map(x=>fill(x.layer,x.p,x.picture)));compareReady=true;range.disabled=false;if(page===0)status.textContent=''}catch{if(page===0)status.textContent=en?'Could not load comparison. Tap to retry.':'Gagal memuat perbandingan. Ketuk untuk mencoba lagi.'}finally{comparePending=false}}
  async function loadExtra(){if(extraReady||extraPending)return;extraPending=true;status.textContent=en?'Loading photo…':'Memuat foto…';try{await fill(extraStage,photos[2],extraImg);extraReady=true;if(page===1)status.textContent=''}catch{if(page===1)status.textContent=en?'Could not load photo. Tap to retry.':'Gagal memuat foto. Ketuk untuk mencoba lagi.'}finally{extraPending=false}}
  status.onclick=()=>page?loadExtra():loadComparison();
  function show(n){page=n;compare.hidden=n===1;extraStage.hidden=n===0;back.disabled=n===0;next.disabled=n===1;count.textContent=(n+1)+' / 2';status.textContent='';captions();if(n===1)loadExtra();else loadComparison()}
  if(extra){const nav=node('div');nav.className='rp-switch';nav.append(back,count,next);modal.append(nav);back.onclick=()=>show(0);next.onclick=()=>show(1)}
  modal.onclick=e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}};
  modal.onclose=()=>{modal.remove();cover.focus({preventScroll:true})};
  document.body.append(modal);modal.showModal();show(0);
 };
}
function renderPair(article,row,index,firstInGroup=false){
 if(['slider','slider_extra'].includes(row.documentation_layout))return renderRevealPreview(article,row,index,firstInGroup);
 const type=row.documentation_layout,en=lang==='en',extra=type==='slider_extra',labels=en?['Before','After']:['Sebelum','Sesudah'];if(extra)labels.push(en?'Extra Photo':'Foto Tambahan');
 const photos=[...row.case_images].sort((a,b)=>a.sort_order-b.sort_order);

 article.classList.add('rp-box','rp-'+(extra?'slider':type));
 const tray=node('div');tray.className='rp-tray';article.append(tray);
 const panels=[],buttons=[],loaders=[];
 const stack=type==='stack',slider=type==='slider'||extra;
 let active=0;
 function choose(k){
  active=k;
  panels.forEach((p,i)=>{p.classList.toggle('top-card',i===k);p.inert=i!==k});
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(k===i)));
 }
 function controls(host,fn){
  const nav=node('div');nav.className='rp-switch';host.append(nav);
  return labels.map((label,i)=>{const b=node('button',label);b.type='button';b.onclick=()=>fn(i);nav.append(b);return b});
 }
 function focusPhoto(k){
  const modal=node('dialog');modal.className='rp-light';modal.setAttribute('aria-label',tr(row,'title'));
  const close=node('button','×');close.type='button';close.className='rp-close';close.setAttribute('aria-label',en?'Close':'Tutup');close.onclick=()=>modal.close();
  const stage=node('div');stage.className='rp-big';modal.append(close,stage);
  const switches=controls(modal,show);
  const detail=node('p');detail.setAttribute('aria-live','polite');modal.append(detail);
  function show(i){
   k=i;detail.textContent=tr(photos[k],'caption')||photos[k].caption_id||'';detail.hidden=!detail.textContent;switches.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===k)));
   loaders[k]?.();
   const original=panels[k].querySelector('img');
   if(!original?.classList.contains('ready')){
    stage.replaceChildren(node('span',en?'Loading…':'Memuat…'));
    const retry=()=>{if(modal.open&&i===k)show(i)};
    if(original)panels[k].addEventListener('settled',retry,{once:true});
    else {const b=node('button',en?'Retry':'Muat ulang');b.onclick=()=>{panels[k].click();show(k)};stage.replaceChildren(b)}
    return;
   }
   const pic=original.cloneNode();pic.style.transform='none';stage.replaceChildren(pic);
   if(!photos[k].file_path.endsWith('-rp.jpg'))stamp(stage,original);
  }
  modal.onkeydown=e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft')show((k+(e.key==='ArrowRight'?1:-1)+photos.length)%photos.length)};
  modal.onclick=e=>{if(e.target===modal){const b=modal.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)modal.close()}};
  modal.onclose=()=>{modal.remove();if(stack)choose(k)};
  document.body.append(modal);modal.showModal();show(k);
 }
 function stamp(host,source){
  const mark=node('canvas'),scale=Math.min(1,1440/Math.max(source.naturalWidth,source.naturalHeight));
  mark.width=Math.max(1,Math.round(source.naturalWidth*scale));mark.height=Math.max(1,Math.round(source.naturalHeight*scale));
  if(host.classList.contains('rp-shot')){mark.width=1280;mark.height=720}mark.className='rp-mark';mark.setAttribute('aria-hidden','true');
  stampRP(mark.getContext('2d'),mark.width,mark.height);host.append(mark);
 }
 photos.forEach(({file_path:path},i)=>{
  const frame=node('button'),label=node('span',labels[i]),expand=rpArrowWrap(node('span'));
  frame.type='button';frame.className='rp-shot';label.className='rp-label';expand.className='rp-expand';expand.setAttribute('aria-hidden','true');
  frame.setAttribute('aria-label',(en?'Enlarge ':'Perbesar ')+labels[i]);
  panels.push(frame);if(!extra||i<2)tray.append(frame);
  if(slider&&(!extra||i<2)){frame.classList.add('rp-layer');frame.inert=true;}
  frame.onpointermove=e=>{
   if(slider||reduce.matches||e.pointerType!=='mouse')return;
   const b=frame.getBoundingClientRect(),x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;
   frame.style.setProperty('--rx',(-y*8)+'deg');frame.style.setProperty('--ry',(x*9)+'deg');
  };
  frame.onpointerleave=()=>{frame.style.removeProperty('--rx');frame.style.removeProperty('--ry')};
  let loading=false;
  async function display(){
   if(loading||frame.querySelector('img.ready'))return;loading=true;
   const pic=node('img');pic.alt=labels[i];pic.decoding='async';if(index===0)pic.fetchPriority='high';else if(firstInGroup)pic.fetchPriority='auto';
   frame.onclick=null;frame.replaceChildren(pic,label);frame.setAttribute('aria-busy','true');
   try{
    const url=await photoURLFor(path);if(!url)throw Error();
    pic.src=url;await pic.decode();
    if(type==='pair'&&pic.naturalHeight>pic.naturalWidth){
     const backdrop=node('span');backdrop.className='rp-soft-fill';backdrop.setAttribute('aria-hidden','true');
     backdrop.style.backgroundImage='url('+JSON.stringify(pic.src)+')';
     frame.prepend(backdrop);frame.classList.add('rp-pair-portrait');
    }
    pic.classList.add('ready');frame.append(expand);
    if(!path.endsWith('-rp.jpg')||pic.naturalWidth/pic.naturalHeight<1.63||pic.naturalWidth/pic.naturalHeight>2.25)stamp(frame,pic);
    frame.onclick=()=>focusPhoto(i);
   }catch{
    photoRequests.delete(path);frame.replaceChildren(label,node('span',en?'Retry':'Muat ulang'));frame.onclick=display;
   }finally{loading=false;frame.removeAttribute('aria-busy');frame.dispatchEvent(new Event('settled'))}
  }
  loaders.push(display);
  frame.append(label);frame.onclick=display;
  if(firstInGroup&&current==='cases'||!('IntersectionObserver' in window))display();
  else{
   const watch=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){watch.disconnect();display()}},{rootMargin:'900px'});
   watch.observe(frame);
  }
 });
 article.rpPrepare=()=>Promise.allSettled(loaders.map(load=>load()));
 if(stack){buttons.push(...controls(article,choose));choose(0)}

}
function imageFor(path,alt,eager=false){const image=node('img');image.alt=alt;image.loading=eager?'eager':'lazy';image.decoding='async';if(eager)image.fetchPriority='auto';image.rpReady=photoURLFor(path).then(u=>{if(!u)return;image.src=u;if(eager)return image.decode().catch(()=>{})}).catch(()=>{});return image}
let highlightChoices={};
async function loadHighlights(){try{const c=await client(),r=await c.from('website_copy').select('settings').eq('content_key','clinical_highlight_covers').eq('status','published').maybeSingle();if(!r.error)highlightChoices=r.data?.settings||{}}catch{}}
function renderFeatured(){
 const note=$(home,'#cases .note');track.replaceChildren();track.classList.add('clinical-highlights');
 for(const category of caseData.categories){
 const rows=caseData.rows.filter(r=>r.category_id===category.id);
 const candidates=rows.filter(r=>r.cover_path||r.case_images?.length);
 if(!candidates.length)continue;
 const framing=cropSettings(highlightChoices[category.id]);const manual=framing.path;const selected=manual&&candidates.find(r=>r.case_images?.some(p=>p.file_path===manual));const chosen=selected||candidates.find(r=>r.featured)||candidates[0];
 const pictures=[...(chosen.case_images||[])].sort((a,b)=>a.sort_order-b.sort_order);
 const path=selected?manual:(chosen.cover_path||pictures[1]?.file_path||pictures[0]?.file_path);
 if(!path)continue;
 const a=node('a');a.className='case highlight-case';a.href='cases.html?category='+encodeURIComponent(category.id);
 const art=node('div');art.className='art';const photo=imageFor(path,tr(chosen,'title'),true);photo.alt=tr(chosen,'title');art.append(photo);
 photo.addEventListener('load',()=>{
 if(!photo.naturalWidth||!photo.naturalHeight)return;
 applyHighlightCrop(photo,selected?framing:{});
 if(!art.querySelector('canvas')){const mark=node('canvas');mark.className='highlight-stamp';mark.width=1280;mark.height=720;stampRP(mark.getContext('2d'),1280,720);art.append(mark)}
 photo.classList.add('highlight-ready');
 },{once:true});
 const count=node('span');count.className='highlight-count';bilingual(count,rows.length+(rows.length===1?' case':' cases'),rows.length+' kasus');art.append(count);
 const body=node('div');body.className='highlight-body';body.append(bilingual(node('b'),category.name_en,category.name_id),bilingual(node('small'),chosen.title_en,chosen.title_id),rpArrowLabel('Explore cases','Lihat kasus'));a.append(art,body);track.append(a);
 }
 note.hidden=track.children.length>0;bilingual(note,'No published clinical photos yet.','Belum ada foto klinis yang dipublikasikan.');
}

function showDocs(host,r,photos){
 const mode=r.documentation_layout,en=lang==='en';
 if(!photos.length||!['carousel','timeline','single'].includes(mode))return false;
 const caption=p=>tr(p,'caption'),img=p=>imageFor(p.file_path,caption(p)||tr(r,'title'));
 const fig=node('figure'),box=node('div'),cap=node('figcaption'),nav=node('div');
 fig.append(box,cap,nav);host.append(fig);
 cap.setAttribute('aria-live','polite');
 nav.style.cssText='display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:8px';
 function button(label,action){
  const b=node('button',label);b.type='button';b.onclick=action;
  b.style.cssText='border:1px solid #839989;background:transparent;color:inherit;border-radius:18px;padding:7px 12px;cursor:pointer;font:inherit;font-size:13px;overflow-wrap:anywhere';
  nav.append(b);return b;
 }
 if(mode==='single'||photos.length===1){
  const p=photos.find(x=>x.file_path===r.cover_path)||photos[0];
  box.append(img(p));cap.textContent=caption(p);return true;
 }

 let i=0;const timeline=mode==='timeline',controls=[];
 function select(j){
  i=(j+photos.length)%photos.length;
  const p=photos[i];box.replaceChildren(img(p));
  cap.textContent=(i+1)+' / '+photos.length+'  '+caption(p);
  controls.forEach((b,k)=>{b.setAttribute('aria-pressed',String(k===i));b.style.background=k===i?'#486b57':'transparent';b.style.color=k===i?'white':'inherit'});
 }
 if(timeline)photos.forEach((p,j)=>controls.push(button((j+1)+' · '+(caption(p)||(en?'Stage':'Tahap')+' '+(j+1)),()=>select(j))));
 else{
  button(en?'← Previous':'← Sebelumnya',()=>select(i-1));button(en?'Next →':'Berikutnya →',()=>select(i+1));
  let x;box.ontouchstart=e=>x=e.touches[0].clientX;
  box.ontouchend=e=>{const d=e.changedTouches[0].clientX-x;if(Math.abs(d)>45)select(i-Math.sign(d))};
 }
 select(0);return true;
}
function groupByProcedure(rows){
 const groups=new Map();
 for(const row of rows){
  const normalize=s=>String(s||'').normalize('NFKC').replace(/[\u200b-\u200d\ufeff]/g,'').trim().replace(/\s+/g,' ').toLowerCase().replace(/[.!]+$/,'').trim();
  const name=(row.title_en||row.title_id||'').trim().replace(/\s+/g,' ');
  const en=normalize(row.title_en),idn=normalize(row.title_id),key=en||idn;
  const wisdom=/^(?:wisdom (?:tooth|teeth) extraction|extraction of wisdom (?:tooth|teeth))(?: \(odontectomy\))?$/.test(en)||/^(?:pencabutan gigi bungsu|ekstraksi gigi bungsu)$/.test(idn);
  const simple=/^simple (?:tooth |teeth )?extraction$/.test(en)||/^(?:pencabutan|ekstraksi) gigi biasa$/.test(idn);
  const kind=wisdom?'wisdom':simple?'simple':'other';
  // Explicit procedure families share a rail even when category differs.
  const id=kind==='other'?'other|'+row.category_id+'|'+key:kind;
  const title=wisdom?(lang==='en'?'Wisdom Tooth Extraction':'Pencabutan Gigi Bungsu'):simple?(lang==='en'?'Simple Tooth Extraction':'Pencabutan Gigi Biasa'):(tr(row,'title')||name);
  if(!groups.has(id))groups.set(id,{title,rows:[],kind,category:row.category_id});
  groups.get(id).rows.push(row);
 }
 const result=[...groups.values()];
 const w=result.find(g=>g.kind==='wisdom'),s=result.find(g=>g.kind==='simple');
 if(w&&s){result.splice(result.indexOf(s),1);result.splice(result.indexOf(w)+1,0,s)}
 return result;
}
function procedureRow(host,group){
 const section=node('section'),head=node('div'),title=node('h2',group.title),rail=node('div');
 section.className='proc-row';head.className='proc-head';rail.className='proc-rail';
 section.setAttribute('aria-label',group.title);head.append(title);section.append(head,rail);host.append(section);
 const count=group.rows.length;
 if(count<2)return rail;
 rail.classList.add('proc-scrollable');
 const en=lang==='en',prev=node('button','←'),next=node('button','→'),position=node('span');
 position.setAttribute('aria-live',reduce.matches?'polite':'off');position.setAttribute('aria-atomic','true');
 head.append(position,prev,next);
 rail.tabIndex=0;rail.setAttribute('role','group');rail.setAttribute('aria-label',group.title);
 let active=0,target=0,timer,drag=null,suppressClick=false,clickTimer;
 const firstDelay=1400,cycleDelay=3000;
 let started=false,hovered=false,touching=false,direction=1,nextAt=Date.now()+firstDelay,prepared=-1,prepareAt=0;
 const delay=()=>{nextAt=Date.now()+(started?cycleDelay:firstDelay)};
 section.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovered=true;delay()}});
 section.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hovered=false;delay()}});
 rail.addEventListener('touchstart',()=>{touching=true;delay()},{passive:true});
 for(const event of ['touchend','touchcancel'])rail.addEventListener(event,()=>{touching=false;delay()},{passive:true});
 section.addEventListener('focusin',delay);
 section.addEventListener('focusout',delay);
 rail.addEventListener('wheel',delay,{passive:true});
 function autoTick(){
  if(!section.isConnected){clearInterval(autoTimer);return}
  const rect=rail.getBoundingClientRect(),visible=Math.min(rect.bottom,innerHeight)-Math.max(rect.top,0);
  const focused=section.contains(document.activeElement)&&document.activeElement?.matches(':focus-visible');
  const launch=document.getElementById('rp-launch');const opening=launch&&getComputedStyle(launch).display!=='none'&&getComputedStyle(launch).visibility!=='hidden';
  if(current!=='cases'||document.hidden||reduce.matches||opening||hovered||touching||drag||focused||document.querySelector('dialog[open]')||!rect.width||visible<Math.min(rect.height*.55,220)||rail.children.length<count){
   delay();return;
  }
  if(active===count-1)direction=-1;else if(active===0)direction=1;
  const upcoming=clamp(active+direction);
  if(prepared!==upcoming){
   prepared=upcoming;prepareAt=Date.now();rail.children[upcoming]?.rpPrepare?.();
  }
  if(Date.now()<nextAt)return;
  const candidate=rail.children[upcoming];
  if(Date.now()-prepareAt<12000&&(candidate?.querySelector('[aria-busy="true"]')||candidate?.querySelector('.rp-static-stage img:not(.ready)')))return;
  go(upcoming);
 }
 const autoTimer=setInterval(autoTick,250);
 const clamp=n=>Math.max(0,Math.min(count-1,n));
 const offset=i=>Math.min(Math.max(0,rail.scrollWidth-rail.clientWidth),Math.max(0,(rail.children[i]?.offsetLeft||0)-(rail.firstElementChild?.offsetLeft||0)));
 function nearest(){let best=0;for(let i=1;i<count;i++)if(Math.abs(offset(i)-rail.scrollLeft)<Math.abs(offset(best)-rail.scrollLeft))best=i;return best}
 function paint(i){active=i;position.textContent=(i+1)+' / '+count;prev.disabled=i===0;next.disabled=i===count-1}
 function go(n){started=true;delay();target=clamp(n);clearTimeout(timer);rail.scrollTo({left:offset(target),behavior:reduce.matches?'instant':'smooth'})}
 for(const [b,dir,label] of [[prev,-1,en?'Previous case':'Kasus sebelumnya'],[next,1,en?'Next case':'Kasus berikutnya']]){
  b.type='button';b.setAttribute('aria-label',label+' · '+group.title);b.onclick=()=>go(target+dir);
 }
 rail.onkeydown=e=>{if(e.target!==rail||!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();go(target+(e.key==='ArrowRight'?1:-1))};
 rail.onscroll=()=>{delay();const i=nearest();if(i!==active)paint(i);clearTimeout(timer);if(!drag?.moved)timer=setTimeout(()=>target=active,180)};
 // Touch/trackpad use native scrolling. Mouse drags work even when starting on a photo.
 rail.addEventListener('pointerdown',e=>{
  if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('input,textarea,select,a,summary'))return;
  clearTimeout(clickTimer);suppressClick=false;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:rail.scrollLeft,start:nearest(),moved:false};
 });
 rail.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved){if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(dy))return;
   drag.moved=true;clearTimeout(timer);rail.classList.add('proc-dragging');rail.setPointerCapture(e.pointerId);
  }
  e.preventDefault();rail.scrollLeft=drag.left-dx;
 });
 function finish(e){
  if(!drag||drag.id!==e.pointerId)return;
  const d=drag;drag=null;
  if(!d.moved)return;
  suppressClick=true;clearTimeout(clickTimer);clickTimer=setTimeout(()=>suppressClick=false,350);
  rail.classList.remove('proc-dragging');
  const dx=e.clientX-d.x;let n=nearest();
  if(e.type==='pointerup'&&Math.abs(dx)>40&&n===d.start)n=clamp(d.start-Math.sign(dx));
  go(n);
 }
 rail.addEventListener('pointerup',finish);rail.addEventListener('pointercancel',finish);rail.addEventListener('lostpointercapture',finish);
 rail.addEventListener('pointerleave',()=>{if(!drag?.moved)drag=null});
 rail.addEventListener('dragstart',e=>e.preventDefault());
 rail.addEventListener('click',e=>{if(suppressClick&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation();suppressClick=false}},true);
 paint(0);return rail;
}
function categoryIcon(item){const n=(item.name_en||'').toLowerCase();let paths;
if(!item.id)paths='<rect x="6" y="6" width="11" height="11" rx="2"/><rect x="23" y="6" width="11" height="11" rx="2"/><rect x="6" y="23" width="11" height="11" rx="2"/><rect x="23" y="23" width="11" height="11" rx="2"/>';
else if(n.includes('prostho'))paths='<path d="M4 21C0 6 10 8 20 10C30 8 40 6 36 21M5 20Q20 12 35 20"/>'+[5,11,17,23,29].map(x=>'<rect x="'+x+'" y="18" width="6" height="11" rx="3"/>').join('');
else if(n.includes('conservative'))paths='<path d="M19 10C6 1 2 13 8 24C11 33 14 38 17 29L20 24L23 29C26 38 30 29 33 19"/><path d="M29 3Q30 10 37 11Q30 12 29 19Q28 12 21 11Q28 10 29 3Z"/>';
else if(n.includes('surgery'))paths='<path d="M13 23Q20 19 27 23C32 27 25 38 23 34L20 29L17 34C14 38 8 26 13 23Z"/><path d="M17 3Q10 11 20 18L31 27M23 3Q30 11 20 18L9 27"/><circle cx="20" cy="10" r="2"/>';
else if(n.includes('periodont'))paths='<path d="M20 9C7 0 4 14 10 23C13 35 16 36 18 26L20 23L22 26C24 36 27 35 30 23C36 14 33 0 20 9Z"/><path d="M2 27Q6 22 11 25M29 25Q34 22 38 27"/>';
else if(n.includes('pediatric')||n.includes('paediatric'))paths='<path d="M24 27C14 34 3 25 4 15C5 3 19 1 26 10L27 17M5 13Q13 14 17 6M12 19h.3M21 19h.3M13 23q4 4 8 0"/><path d="M29 23Q20 17 20 26C21 32 24 38 26 34L29 29L32 34C35 38 39 23 35 22Q32 20 29 23Z" fill="var(--bg)"/>';
else paths='<path d="M20 9C7 0 4 14 10 23C13 35 16 36 18 26L20 23L22 26C24 36 27 35 30 23C36 14 33 0 20 9Z"/>';
const icon=document.createElementNS('http://www.w3.org/2000/svg','svg');icon.setAttribute('viewBox','0 0 40 40');icon.setAttribute('aria-hidden','true');icon.setAttribute('class','category-icon');icon.innerHTML=paths;return icon}
function setCaseRouteCategory(render=true){if(!caseData)return;const filter=$(cases,'#filter'),requested=new URL(location.href).searchParams.get('category')||'';const value=caseData.categories.some(x=>x.id===requested)?requested:'';if(filter.value!==value){filter.value=value;if(render)renderCases()}}
function applyCaseRouteCategory(){setCaseRouteCategory(true)}
function updateCaseCategoryURL(value){if(current!=='cases')return;const url=new URL(location.href);if(value)url.searchParams.set('category',value);else url.searchParams.delete('category');if(url.href!==location.href)history.replaceState({route:'cases'},'',url.href)}
function syncCategoryNavigation(){const list=$(cases,'#category-list'),filter=$(cases,'#filter');if(!list||!caseData)return;const entries=[{id:'',name_en:'All Cases',name_id:'Semua Kasus'},...caseData.categories];const signature=JSON.stringify(entries.map(x=>x.id));if(list.dataset.signature!==signature){list.replaceChildren();for(const item of entries){const b=node('button');b.type='button';b.dataset.category=item.id;if(item.id)b.append(categoryIcon(item));b.append(node('span'));b.onclick=()=>{if(filter.value===item.id)return;filter.value=item.id;updateCaseCategoryURL(item.id);renderCases()};list.append(b)}list.dataset.signature=signature}for(const [i,b] of Array.from(list.children).entries()){b.querySelector('span').textContent=tr(entries[i],'name');b.setAttribute('aria-pressed',String(b.dataset.category===filter.value))}const active=Array.from(list.children).find(b=>b.dataset.category===filter.value);if(active){list.style.setProperty('--category-index',Array.from(list.children).indexOf(active));if(current==='cases'&&matchMedia('(max-width:760px)').matches){const target=active.offsetLeft-list.offsetLeft-(list.clientWidth-active.offsetWidth)/2;list.scrollTo({left:Math.max(0,target),behavior:reduce.matches?'instant':'smooth'})}}}
function renderCases(){if(!caseData)return;syncCategoryNavigation();const seq=++renderGeneration,host=$(cases,'#case-grid'),filter=$(cases,'#filter').value;host.replaceChildren();const rows=caseData.rows.filter(r=>!filter||r.category_id===filter);bilingual($(cases,'#heading'),'Clinical Cases.','Kasus Klinis.');bilingual($(cases,'#lead'),'Selected clinical documentation and treatment outcomes.','Dokumentasi klinis dan hasil perawatan pilihan.');$(cases,'#case-status').textContent=rows.length?'':lang==='en'?'No published cases yet.':'Belum ada kasus yang dipublikasikan.';let serial=0;for(const group of groupByProcedure(rows)){const rail=procedureRow(host,group);for(const r of group.rows){const i=serial++;const a=node('article');a.setAttribute('aria-label',group.title);if(!reduce.matches&&current==='cases'){a.classList.add('progressive-in');a.style.setProperty('--step',Math.min(i,6)*50+'ms')}if((['pair','stack','slider'].includes(r.documentation_layout)&&r.case_images?.length===2)||(r.documentation_layout==='slider_extra'&&r.case_images?.length===3)){if(['slider','slider_extra'].includes(r.documentation_layout))renderRevealPreview(a,r,i,r===group.rows[0]);else renderPair(a,r,i,r===group.rows[0]);rail.append(a);continue}if(r.cover_path)a.append(imageFor(r.cover_path,tr(r,'title')));const cat=caseData.categories.find(x=>x.id===r.category_id);if(cat)a.append(node('small',tr(cat,'name')));a.append(node('p',tr(r,'description')));const details=node('details');details.append(node('summary',lang==='en'?'View documentation':'Lihat dokumentasi'));details.addEventListener('toggle',async()=>{if(!details.open||details.dataset.loaded)return;details.dataset.loaded='1';try{const c=await client(),q=await c.from('case_images').select('file_path,caption_en,caption_id,sort_order').eq('case_id',r.id).order('sort_order');if(q.error)throw q.error;if(seq!==renderGeneration)return;if(showDocs(details,r,q.data||[]))return;for(const p of q.data||[]){const fig=node('figure');fig.append(imageFor(p.file_path,tr(p,'caption')||'Clinical documentation'),node('figcaption',tr(p,'caption')));details.append(fig)}if(!q.data?.length)details.append(node('p',lang==='en'?'No additional images.':'Tidak ada foto tambahan.'))}catch(e){delete details.dataset.loaded;details.append(node('p','Unable to load images.'))}});a.append(details);rail.append(a)}}}
$(cases,'#filter').onchange=()=>{updateCaseCategoryURL($(cases,'#filter').value);renderCases()};
const initialHighlightSettings=loadHighlights();translations();history.replaceState({route:current},'',location.href);show(current,{scroll:false});loadContact();const initialProfile=refreshProfile(),initialCases=loadCases();Promise.allSettled([initialProfile,initialCases]).then(async()=>{if(current==='home'){await Promise.allSettled([...track.querySelectorAll('img')].map(img=>img.rpReady))}else if(current==='cases'){const until=Date.now()+1800;while(Date.now()<until){const imgs=[...document.querySelectorAll('#case-grid article img')].filter(img=>{const b=img.getBoundingClientRect();return b.width>0&&b.top<innerHeight&&b.bottom>0});if(imgs.length&&imgs.every(img=>img.complete&&img.naturalWidth>0))break;await new Promise(r=>setTimeout(r,100))}}}).finally(()=>window.rpReleaseOpening?.());

const overviewDefaults={location:"Palangkaraya, Indonesia",alma_en:"Maranatha Christian University",alma_id:"Universitas Kristen Maranatha",alma_sub_en:"Faculty of Dentistry · 2019–2026",alma_sub_id:"Fakultas Kedokteran Gigi · 2019–2026",alma_detail_en:"Professional Dental Degree · 2023–2026\nBachelor of Dentistry · 2019–2023",alma_detail_id:"Profesi Dokter Gigi · 2023–2026\nSarjana Kedokteran Gigi · 2019–2023",exp_en:"Hospital & Community",exp_id:"Rumah Sakit & Komunitas",exp_sub_en:"RSU Pakuwon · Puskesmas Tanjungsari",exp_sub_id:"RSU Pakuwon · Puskesmas Tanjungsari",exp_detail_en:"PIDGI Period II · June–December 2026\nRSU Pakuwon\nPuskesmas Tanjungsari",exp_detail_id:"PIDGI Periode II · Juni–Desember 2026\nRSU Pakuwon\nPuskesmas Tanjungsari",interest_en:"Areas of interest",interest_id:"Bidang minat",interest_sub_en:"",interest_sub_id:""};
let overview={...overviewDefaults};const professionalDialog=document.getElementById('professional-dialog');let professionalTrigger=null,closing=false;
function renderOverview(){const loc=document.getElementById('home-location-text');loc.textContent=overview.location;for(const k of ['alma','exp','interest']){const card=home.querySelector('[data-prof="'+k+'"]');card.querySelector('.prof-value').textContent=overview[k+'_'+lang]||'';const small=card.querySelector('small'),sub=overview[k+'_sub_'+lang]||'';small.textContent=sub;if(k==='alma'){const m=sub.match(/^(.*?)(?:\s*[·•]\s*|\s+)(\d{4}\s*[–—-]\s*\d{4})\s*$/s);if(m){small.textContent=m[1].trim();const sep=node('span',' · ');sep.className='alma-year-sep';const year=node('span',m[2].replace(/\s*[–—-]\s*/,'–'));year.className='alma-year';small.append(sep,year)}}}}
async function loadOverview(){try{const c=await client(),r=await c.from('website_copy').select('settings').eq('content_key','home_professional_overview').eq('status','published').maybeSingle();if(r.error)throw r.error;for(const k of Object.keys(overviewDefaults))if(typeof r.data?.settings?.[k]==='string')overview[k]=r.data.settings[k];renderOverview()}catch(e){console.warn('Overview unavailable')}}
function closeProfessional(){if(!professionalDialog.open||closing)return;closing=true;professionalDialog.classList.remove('open');setTimeout(()=>{professionalDialog.close();closing=false;professionalTrigger?.focus({preventScroll:true})},reduce.matches?0:320)}
for(const card of home.querySelectorAll('button[data-prof]'))card.onclick=()=>{if(professionalDialog.open)return;professionalTrigger=card;const k=card.dataset.prof;professionalDialog.querySelector('.prof-modal-label').textContent=card.querySelector('.prof-label').textContent;professionalDialog.querySelector('h2').textContent=overview[k+'_'+lang];professionalDialog.querySelector('.prof-modal-sub').textContent=overview[k+'_sub_'+lang];professionalDialog.querySelector('.prof-detail').textContent=overview[k+'_detail_'+lang]||(lang==='en'?'Details will be updated.':'Detail akan diperbarui.');professionalDialog.showModal();requestAnimationFrame(()=>requestAnimationFrame(()=>professionalDialog.classList.add('open')))};
professionalDialog.querySelector('.prof-close').onclick=closeProfessional;professionalDialog.addEventListener('cancel',e=>{e.preventDefault();closeProfessional()});professionalDialog.addEventListener('click',e=>{if(e.target===professionalDialog){const b=professionalDialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeProfessional()}});
renderOverview();loadOverview();
