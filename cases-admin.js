import {makeReveal} from './reveal.js?v=53';
import {stampRP} from './rp-stamp.js?v=52';
import {clientForPortfolio,isAdmin} from './profile-editor.js';
const $=id=>document.getElementById(id), f=$('case-form'),fields=$('fields'),files=$('files'),notice=$('notice');let c,current=null,photos=[],busy=false,dirty=false;const keys=['title_en','title_id','description_en','description_id','category_id','status','documentation_layout'];
const layout=f.elements.documentation_layout;
const preview=$('reveal-preview');
const previewRange=makeReveal(preview,['Sebelum','Sesudah']);
previewRange.addEventListener('input',e=>e.stopPropagation());
f.addEventListener('reset',()=>{preview.style.setProperty('--split','50%');previewRange.value=50;previewRange.oninput()});
function previewSlider(){
 const extra=layout.value==='slider_extra',valid=(layout.value==='slider'&&photos.length===2||extra&&photos.length===3)&&photos.every(p=>p.url);
 preview.hidden=!valid;$('extra-preview-nav').hidden=!(valid&&extra);$('extra-preview').hidden=true;
 $('extra-preview-next').disabled=false;$('extra-preview-back').disabled=true;
 if(valid&&extra)$('extra-preview-img').src=photos[2].url;
 if(!preview.hidden)preview.querySelectorAll('img').forEach((pic,i)=>{if(pic.src!==photos[i].url)pic.src=photos[i].url});
}
function layoutHelp(){
 previewSlider();
 $('layout-help').textContent={
 classic:'Semua foto ditampilkan berurutan.',
 pair:'Dua foto berdampingan dalam bingkai terang.',
 stack:'Dua foto bertumpuk. Pengunjung dapat memilih Before atau After.',
 slider_extra:'Foto 1 = Before, foto 2 = After, foto 3 = dokumentasi tambahan. Klik panah kanan untuk melihat foto ketiga.',
 slider:'Gunakan dua foto dengan sudut dan rasio sama, lalu geser garis untuk membandingkan.',
 timeline:'Susun foto sesuai tahapan. Isi caption EN dan ID sebagai nama tahap.',
 carousel:'Susun foto sesuai urutan geser. Gunakan minimal 2 foto.',
 single:'Hanya foto cover ditampilkan. Foto lain tetap tersimpan dan dapat tetap diakses jika sudah dipublikasikan.'
 }[layout.value];
 for(const b of document.querySelectorAll('[data-design]'))b.setAttribute('aria-pressed',String(b.dataset.design===layout.value));
 if(['pair','stack','slider'].includes(layout.value))$('layout-help').textContent+=' Foto 1 = Before, foto 2 = After. Judul EN yang sama dalam satu kategori tampil di satu baris geser. Isi deskripsi popup pada masing-masing foto.';
}
for(const b of document.querySelectorAll('[data-design]'))b.onclick=()=>{layout.value=b.dataset.design;dirty=true;layoutHelp()};
$('extra-preview-next').onclick=()=>{preview.hidden=true;$('extra-preview').hidden=false;$('extra-preview-next').disabled=true;$('extra-preview-back').disabled=false};
 $('extra-preview-back').onclick=()=>{preview.hidden=false;$('extra-preview').hidden=true;$('extra-preview-next').disabled=false;$('extra-preview-back').disabled=true};
 layout.onchange=layoutHelp;layoutHelp();
const say=t=>notice.textContent=t;const fail=e=>e?.message||'Koneksi gagal';const bucket=()=>c.storage.from('clinical-photos');
function assert(r){if(r.error)throw r.error;return r.data}
async function categories(){const rows=assert(await c.from('categories').select('id,name_en,name_id').order('sort_order'));const select=$('category'),old=select.value;select.replaceChildren(new Option('Tanpa kategori',''));for(const r of rows)select.add(new Option(r.name_en+(r.name_id?' / '+r.name_id:''),r.id));select.value=old}
function clearPhotos(){for(const p of photos)if(p.url?.startsWith('blob:'))URL.revokeObjectURL(p.url);photos=[]}
function renderPhotos(){previewSlider();
 for(const choice of document.querySelectorAll('[data-design]'))choice.querySelectorAll('i').forEach((el,i)=>{el.style.backgroundImage=photos[i]?.url?'url('+JSON.stringify(photos[i].url)+')':''});
$('drop-status').textContent=photos.length?photos.length+' foto siap ditinjau. Klik Simpan kasus untuk menyimpan.':'Belum ada foto dipilih.';const host=$('photos');host.replaceChildren();photos.forEach((p,i)=>{const el=document.createElement('div');el.className='photo-row';const img=document.createElement('img');img.alt='Preview foto '+(i+1);if(p.url)img.src=p.url;el.append(img);const cropButton=document.createElement('button');cropButton.type='button';cropButton.className='crop-open';cropButton.textContent=p.cropState?'Edit crop / zoom':'Crop / zoom foto';cropButton.onclick=()=>openCrop(p);el.append(cropButton);for(const k of ['caption_en','caption_id']){const label=document.createElement('label');label.textContent=(i===0?'Deskripsi Before':i===1?'Deskripsi After':'Keterangan foto '+(i+1))+(k==='caption_en'?' · EN':' · ID');const input=document.createElement('textarea');input.rows=3;input.maxLength=250;input.value=p[k]||'';input.oninput=()=>{p[k]=input.value;dirty=true};label.append(input);el.append(label)}const cover=document.createElement('label');cover.className='check';const radio=document.createElement('input');radio.type='radio';radio.name='cover-pick';radio.checked=p.cover;radio.onchange=()=>{photos.forEach(x=>x.cover=x===p);dirty=true};cover.append(radio,document.createTextNode(' Cover'));el.append(cover);const actions=document.createElement('div');actions.className='photo-actions';for(const [label,fn] of [['↑',()=>{if(i>0)[photos[i-1],photos[i]]=[photos[i],photos[i-1]]}],['↓',()=>{if(i<photos.length-1)[photos[i+1],photos[i]]=[photos[i],photos[i+1]]}],['Lepaskan',()=>{if(p.url?.startsWith('blob:'))URL.revokeObjectURL(p.url);photos.splice(i,1);if(!photos.some(x=>x.cover)&&photos.length)photos[0].cover=true}]] ){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>{fn();dirty=true;renderPhotos()};actions.append(b)}el.append(actions);host.append(el)})}
// Local crop editor: no image leaves the browser before Save case.
async function openCrop(p,onApply=renderPhotos,onError=say){
 if(busy||fields.disabled)return;
 const dlg=$('crop-dialog'),cv=$('crop-canvas'),ctx=cv.getContext('2d'),zoom=$('crop-zoom'),ratio=$('crop-ratio'),msg=$('crop-message');
 busy=true;fields.disabled=true;let sourceURL,im=new Image(),active=false,drag=null;
 try{
 const source=p.cropSource||p.file||assert(await bucket().download(p.file_path));
 sourceURL=URL.createObjectURL(source);im.src=sourceURL;await im.decode();
 let z=1,cx=.5,cy=.5,sw=0,sh=0,sx=0,sy=0;
 // Signed orthogonal matrix in screen coordinates; compose each edit in visible orientation.
 let matrix=[1,0,0,1];
 if(Array.isArray(p.cropState?.matrix)&&p.cropState.matrix.length===4)matrix=p.cropState.matrix.slice();
 const oriented=document.createElement('canvas'),ox=oriented.getContext('2d');
 const tilt=$('crop-angle'),angleValue=$('crop-angle-value');
 let angle=p.cropState?.angle||0;
 tilt.value=String(angle);angleValue.textContent=angle.toFixed(1)+'°';
 function rotation(deg){const t=deg*Math.PI/180;return [Math.cos(t),Math.sin(t),-Math.sin(t),Math.cos(t)]}
 function combined(){const [a,b,c,d]=matrix,[e,f,g,h]=rotation(angle);return [e*a+g*b,f*a+h*b,e*c+g*d,f*c+h*d]}
 function setAngle(value){angle=Math.max(-180,Math.min(180,Number(value)||0));tilt.value=String(angle);angleValue.textContent=angle.toFixed(1)+'°';drag=null;orient();draw()}
 tilt.oninput=()=>setAngle(tilt.value);
 $('crop-angle-minus').onclick=()=>setAngle(Math.round((angle-1)*10)/10);
 $('crop-angle-plus').onclick=()=>setAngle(Math.round((angle+1)*10)/10);
 $('crop-angle-zero').onclick=()=>setAngle(0);
 function orient(){
 const [a,b,c,d]=combined(),w=im.naturalWidth,h=im.naturalHeight,scale=Math.min(1,2400/Math.max(w,h));
 const iw=Math.max(1,Math.round(w*scale)),ih=Math.max(1,Math.round(h*scale));
 oriented.width=Math.max(1,Math.ceil(Math.abs(a)*iw+Math.abs(c)*ih-1e-8));oriented.height=Math.max(1,Math.ceil(Math.abs(b)*iw+Math.abs(d)*ih-1e-8));
 ox.setTransform(a,b,c,d,oriented.width/2,oriented.height/2);
 ox.drawImage(im,-iw/2,-ih/2,iw,ih);ox.setTransform(1,0,0,1,0,0);
 }
 function transform(m){
 const [a,b,c,d]=matrix,[e,f,g,h]=m,px=cx-.5,py=cy-.5;
 if(e*h-f*g<0)angle=-angle;
 tilt.value=String(angle);angleValue.textContent=angle.toFixed(1)+'°';
 matrix=[e*a+g*b,f*a+h*b,e*c+g*d,f*c+h*d];cx=.5+e*px+g*py;cy=.5+f*px+h*py;
 drag=null;orient();draw();
 }
 orient();
 $('crop-rotate-left').onclick=()=>transform([0,-1,1,0]);
 $('crop-rotate-right').onclick=()=>transform([0,1,-1,0]);
 $('crop-flip-h').onclick=()=>transform([-1,0,0,1]);
 $('crop-flip-v').onclick=()=>transform([1,0,0,-1]);
 function draw(){
 const w=oriented.width,h=oriented.height,r=ratio.value==='original'?w/h:Number(ratio.value);
 const baseW=Math.min(w,h*r),baseH=baseW/r;sw=baseW/z;sh=baseH/z;
 sx=Math.max(0,Math.min(w-sw,cx*w-sw/2));sy=Math.max(0,Math.min(h-sh,cy*h-sh/2));cx=(sx+sw/2)/w;cy=(sy+sh/2)/h;
 cv.width=Math.max(1,Math.round(Math.min(720,460*r)));cv.height=Math.max(1,Math.round(cv.width/r));
 ctx.fillStyle='#fff';ctx.fillRect(0,0,cv.width,cv.height);ctx.drawImage(oriented,sx,sy,sw,sh,0,0,cv.width,cv.height);
 $('crop-percent').textContent=Math.round(z*100)+'%';
 }
 const defaultRatio=onApply!==renderPhotos||['pair','stack','slider','slider_extra'].includes(layout.value)?String(16/9):'original';function resetCrop(){matrix=[1,0,0,1];angle=0;tilt.value='0';angleValue.textContent='0.0°';orient();z=1;cx=cy=.5;zoom.value='1';ratio.value=defaultRatio;draw()}
 ratio.value=p.cropState?.ratio||defaultRatio;z=p.cropState?.z||1;cx=p.cropState?.cx??.5;cy=p.cropState?.cy??.5;zoom.value=String(z);
 zoom.oninput=()=>{z=Number(zoom.value);draw()};ratio.onchange=()=>{draw()};
 $('crop-minus').onclick=()=>{z=Math.max(1,z-.1);zoom.value=String(z);draw()};
 $('crop-plus').onclick=()=>{z=Math.min(4,z+.1);zoom.value=String(z);draw()};
 $('crop-reset').onclick=resetCrop;
 cv.onpointerdown=e=>{if(!active)return;cv.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,cx,cy,id:e.pointerId}};
 cv.onpointermove=e=>{if(!drag||drag.id!==e.pointerId)return;const b=cv.getBoundingClientRect();cx=drag.cx-(e.clientX-drag.x)/b.width*sw/oriented.width;cy=drag.cy-(e.clientY-drag.y)/b.height*sh/oriented.height;draw()};
 cv.onpointerup=cv.onpointercancel=cv.onlostpointercapture=()=>{drag=null};
 cv.onkeydown=e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;e.preventDefault();cx+=d[0]*sw/oriented.width*.04;cy+=d[1]*sh/oriented.height*.04;draw()};
 $('crop-cancel').onclick=()=>dlg.close();
 msg.textContent='Atur kemiringan bebas, putar atau balik foto, lalu geser dan zoom untuk crop. Sudut kosong akibat rotasi berwarna putih; zoom jika ingin menghilangkannya. Flip mengubah orientasi kiri/kanan atau atas/bawah; periksa agar dokumentasi klinis tidak menyesatkan.';
 $('crop-apply').disabled=false;
 $('crop-apply').onclick=async()=>{if(!active)return;$('crop-apply').disabled=true;$('crop-cancel').disabled=true;try{
 const out=document.createElement('canvas'),scale=Math.min(1,2400/Math.max(sw,sh));out.width=Math.max(1,Math.round(sw*scale));out.height=Math.max(1,Math.round(sh*scale));
 const oc=out.getContext('2d');oc.fillStyle='#fff';oc.fillRect(0,0,out.width,out.height);oc.drawImage(oriented,sx,sy,sw,sh,0,0,out.width,out.height);
 const blob=await new Promise((resolve,reject)=>out.toBlob(b=>b?resolve(b):reject(Error('Crop gagal')),'image/jpeg',.96));
 const newURL=URL.createObjectURL(blob);if(p.url?.startsWith('blob:'))URL.revokeObjectURL(p.url);p.cropSource=source;p.cropState={ratio:ratio.value,z,cx,cy,matrix:matrix.slice(),angle};p.file=blob;p.url=newURL;if(onApply===renderPhotos)dirty=true;dlg.close();onApply();
 }catch(e){msg.textContent=fail(e)}finally{$('crop-apply').disabled=false;$('crop-cancel').disabled=false}};
 dlg.oncancel=e=>{if($('crop-apply').disabled)e.preventDefault()};
 dlg.showModal();active=true;draw();await new Promise(resolve=>dlg.addEventListener('close',resolve,{once:true}));
 }catch(e){onError('Editor foto gagal: '+fail(e))}finally{active=false;drag=null;if(sourceURL)URL.revokeObjectURL(sourceURL);busy=false;fields.disabled=false}
}

const drop=$('drop');let selecting=false,dragDepth=0;
async function addFiles(items){if(busy||fields.disabled||selecting)return;if(!$('deidentified').checked){$('drop-status').textContent='Centang konfirmasi anonimisasi dan izin pasien terlebih dahulu.';say('Konfirmasi anonimisasi dan izin terlebih dahulu.');files.value='';return}if(!items.length)return;selecting=true;busy=true;fields.disabled=true;let added=0;const errors=[];try{for(const file of items){if(!['image/jpeg','image/png','image/webp'].includes(file.type)||!file.size||file.size>26214400){errors.push('Format atau ukuran file tidak valid');continue}const url=URL.createObjectURL(file);try{const image=new Image();image.src=url;await image.decode();photos.push({file,url,caption_en:'',caption_id:'',cover:!photos.length});added++;dirty=true}catch(e){URL.revokeObjectURL(url);errors.push('Foto tidak dapat dibaca')}}renderPhotos();const msg=added+' foto ditambahkan. '+photos.length+' foto dalam daftar.'+(errors.length?' '+errors.length+' file ditolak: gunakan JPG, PNG atau WebP maksimal 25 MiB.':'');$('drop-status').textContent=msg;say(msg)}finally{selecting=false;busy=false;fields.disabled=false;files.value=''}}
$('pick-files').onclick=()=>{if(busy||fields.disabled)return;if(!$('deidentified').checked){$('drop-status').textContent='Centang konfirmasi anonimisasi dan izin pasien terlebih dahulu.';return}files.click()};
files.onchange=()=>addFiles([...files.files]);
const isFileDrag=e=>Array.from(e.dataTransfer?.types||[]).includes('Files');
function clearDrag(){dragDepth=0;drop.classList.remove('drag-active');$('drop-title').textContent='Drag & drop foto di sini'}
drop.addEventListener('dragenter',e=>{if(!isFileDrag(e))return;e.preventDefault();dragDepth++;if(!busy&&!fields.disabled){drop.classList.add('drag-active');$('drop-title').textContent='Lepaskan foto di sini'}});
drop.addEventListener('dragover',e=>{if(!isFileDrag(e))return;e.preventDefault();e.dataTransfer.dropEffect=busy||fields.disabled?'none':'copy'});
drop.addEventListener('dragleave',e=>{if(!isFileDrag(e))return;dragDepth=Math.max(0,dragDepth-1);if(!dragDepth)clearDrag()});
drop.addEventListener('drop',e=>{e.preventDefault();clearDrag();addFiles([...e.dataTransfer.files])});
window.addEventListener('dragover',e=>{if(isFileDrag(e))e.preventDefault()});
window.addEventListener('drop',e=>{if(isFileDrag(e))e.preventDefault();clearDrag()});
function reset(){clearPhotos();current=null;f.reset();layoutHelp();$('form-title').textContent='Tambah kasus';dirty=false;renderPhotos()}
let caseListRows=[],caseListCategories=[],caseListOpen=new Set(),caseListInitialized=false;
function renderCaseList(){
 const host=$('list'),q=$('case-search').value.trim().toLocaleLowerCase('id'),status=$('case-status-filter').value;
 const groups=new Map(caseListCategories.map(x=>[x.id,{name:x.name_id||x.name_en,rows:[]}]));
 for(const row of caseListRows){const key=row.category_id||'none';if(!groups.has(key))groups.set(key,{name:key==='none'?'Tanpa kategori':'Kategori lainnya',rows:[]});groups.get(key).rows.push(row)}
 host.replaceChildren();let shown=0;
 for(const [key,g] of groups){const matches=g.rows.filter(r=>(!status||r.status===status)&&(!q||[r.title_en,r.title_id,g.name].some(v=>String(v||'').toLocaleLowerCase('id').includes(q))));if(!matches.length)continue;shown+=matches.length;
 const d=document.createElement('details');d.className='case-category';d.open=!!q||!!status||caseListOpen.has(key);
 const summary=document.createElement('summary'),name=document.createElement('strong'),count=document.createElement('span');name.textContent=g.name;count.className='category-count';count.textContent=matches.length+' kasus';summary.append(name,count);d.append(summary);
 d.ontoggle=()=>{if(!q&&!status){if(d.open)caseListOpen.add(key);else caseListOpen.delete(key)}};
 for(const row of matches){const el=document.createElement('div');el.className='case-row';const title=document.createElement('b');title.textContent=row.title_id||row.title_en;const meta=document.createElement('small');meta.textContent='Urutan '+row.sort_order+' · '+({published:'Published',draft:'Draft',private:'Private'}[row.status]||row.status)+(row.featured?' · Featured':'');const btn=document.createElement('button');btn.type='button';btn.textContent='Edit';btn.onclick=()=>{if(!busy&&(!dirty||confirm('Buang perubahan yang belum disimpan?')))edit(row.id).then(()=>{$('form-title').scrollIntoView({block:'center',behavior:'smooth'})}).catch(e=>say(fail(e)))};el.append(title,meta,btn);d.append(el)}host.append(d)
 }
 $('count').textContent=(shown===caseListRows.length?shown:shown+' / '+caseListRows.length)+' kasus';if(!shown){const p=document.createElement('p');p.className='hint';p.textContent='Tidak ada kasus yang cocok.';host.append(p)}
}
$('case-search').addEventListener('input',renderCaseList);$('case-status-filter').addEventListener('change',renderCaseList);
$('case-expand').onclick=()=>{for(const d of $('list').querySelectorAll('details'))d.open=true};
$('case-collapse').onclick=()=>{for(const d of $('list').querySelectorAll('details'))d.open=false};
async function list(){const rows=assert(await c.from('clinical_cases').select('id,title_en,title_id,status,featured,sort_order,category_id').order('sort_order').order('created_at',{ascending:false}));for(const lang of ['en','id']){
 const hints=$('titles-'+lang);
 hints.replaceChildren();
 const choices=lang==='en'?['Wisdom Tooth Extraction','Simple Tooth Extraction']:['Pencabutan Gigi Bungsu','Pencabutan Gigi Biasa'];
 for(const name of [...choices,...rows.map(r=>r['title_'+lang])])if(name&&![...hints.options].some(o=>o.value.toLowerCase()===name.toLowerCase()))hints.append(new Option(name,name));
}
 caseListRows=rows;caseListCategories=assert(await c.from('categories').select('id,name_en,name_id').order('sort_order'));
 if(!caseListInitialized){caseListInitialized=true;const first=rows[0];if(first)caseListOpen.add(first.category_id||'none')}
 renderCaseList();
}
async function edit(id){fields.disabled=true;try{reset();current=assert(await c.from('clinical_cases').select('*').eq('id',id).single());for(const k of keys)f.elements[k].value=current[k]??'';layoutHelp();f.elements.featured.checked=!!current.featured;f.elements.sort_order.value=current.sort_order||0;$('deidentified').checked=!!current.publication_confirmed;const rows=assert(await c.from('case_images').select('*').eq('case_id',id).order('sort_order'));for(const p of rows){const signed=await bucket().createSignedUrl(p.file_path,300);photos.push({...p,url:signed.data?.signedUrl,cover:p.file_path===current.cover_path})}if(photos.length&&!photos.some(p=>p.cover))photos[0].cover=true;$('form-title').textContent='Edit kasus';renderPhotos();dirty=false;say('Siap diedit.')}finally{fields.disabled=false}}
$('new').onclick=()=>{if(!dirty||confirm('Buang perubahan?'))reset()};f.addEventListener('input',()=>dirty=true);
$('add-category').onclick=async()=>{try{const en=$('category-en').value.trim(),id=$('category-id').value.trim();if(!en)throw Error('Isi kategori EN.');const r=assert(await c.from('categories').insert({name_en:en,name_id:id,status:'published'}).select('id').single());await categories();$('category').value=r.id;$('category-en').value='';$('category-id').value='';say('Kategori ditambahkan.')}catch(e){say(fail(e))}};
async function cleanImage(file){const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();const scale=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(im.naturalWidth*scale));canvas.height=Math.max(1,Math.round(im.naturalHeight*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(im,0,0,canvas.width,canvas.height);
 stampRP(ctx,canvas.width,canvas.height);
 return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Konversi foto gagal')),'image/jpeg',.92))}finally{URL.revokeObjectURL(url)}}
f.onsubmit=async e=>{e.preventDefault();if(busy)return;const patch={};for(const k of keys)patch[k]=f.elements[k].value.trim();patch.category_id=patch.category_id||null;patch.featured=f.elements.featured.checked;patch.sort_order=Number(f.elements.sort_order.value)||0;patch.publication_confirmed=$('deidentified').checked;if(patch.status==='published'&&layout.value!=='classic'){
 if(layout.value==='slider_extra'&&photos.length!==3)return say('Reveal Slider + Extra Photo membutuhkan tepat tiga foto.');
 if(['pair','stack','slider'].includes(layout.value)&&photos.length!==2)return say('Layout ini membutuhkan tepat dua foto. Pilih layout lain untuk mempertahankan semua foto.');
 if(photos.length<(layout.value==='single'?1:2))return say('Tambahkan foto sesuai layout atau pilih Single Image untuk satu foto.');
}if(!patch.title_en){say('Judul EN wajib diisi.');return}if((photos.some(p=>p.file)||patch.status==='published')&&!patch.publication_confirmed){say('Konfirmasi anonimisasi dan izin wajib.');return}if(patch.status==='published'&&!confirm('Publikasikan dokumentasi yang sudah dianonimkan dan diizinkan?'))return;busy=true;fields.disabled=true;let caseId=current?.id;try{if(!await isAdmin(c))throw Error('Login admin ulang.');const draft={...patch,status:'draft',featured:false};if(caseId)assert(await c.from('clinical_cases').update(draft).eq('id',caseId).select('id').single());else{const r=assert(await c.from('clinical_cases').insert(draft).select('id').single());caseId=r.id;current=r}for(let i=0;i<photos.length;i++){const p=photos[i];if(p.file){say('Mengunggah foto '+(i+1)+' / '+photos.length);const path=caseId+'/'+crypto.randomUUID()+'-rp.jpg';const blob=await cleanImage(p.file);if(blob.size>10485760)throw Error('Foto setelah kompresi melebihi batas penyimpanan 10 MiB. Kurangi resolusi foto.');assert(await bucket().upload(path,blob,{contentType:'image/jpeg',upsert:false,cacheControl:'60'}));let r;try{r=assert(await c.from('case_images').insert({case_id:caseId,file_path:path,caption_en:p.caption_en,caption_id:p.caption_id,sort_order:i}).select('id').single())}catch(e){throw Error('Foto terunggah tetapi metadata gagal disimpan: '+fail(e))}p.id=r.id;p.file_path=path;p.file=null}else assert(await c.from('case_images').update({caption_en:p.caption_en,caption_id:p.caption_id,sort_order:i}).eq('id',p.id).eq('case_id',caseId).select('id').single())}const existing=assert(await c.from('case_images').select('id,file_path').eq('case_id',caseId));for(const old of existing.filter(x=>!photos.some(p=>p.id===x.id)))assert(await c.from('case_images').delete().eq('id',old.id));patch.cover_path=(photos.find(p=>p.cover)||photos[0])?.file_path||null;assert(await c.from('clinical_cases').update(patch).eq('id',caseId).select('id').single());dirty=false;await edit(caseId);await list();say('Kasus berhasil disimpan.')}catch(e){say('Gagal menyelesaikan: '+fail(e)+'. Jika kasus sudah dibuat, tersimpan sebagai draft.');await list().catch(()=>{})}finally{busy=false;fields.disabled=false}};
// Local translation. No case text is sent to external translation services.
const dentalPairs=[
['Sebelum perawatan','Before treatment'],['Selama perawatan','During treatment'],['Setelah perawatan','After treatment'],['Sebelum','Before'],['Sesudah','After'],['Setelah','After'],['Kontrol','Follow-up'],['Restorasi komposit anterior','Anterior composite restoration'],['Restorasi komposit direk','Direct composite restoration'],['Perawatan saluran akar','Root canal treatment'],['Pencabutan gigi','Tooth extraction'],['Pembersihan karang gigi','Dental scaling'],['Gigi tiruan sebagian lepasan','Removable partial denture'],['Gigi tiruan lengkap','Complete denture'],['Radiografi periapikal','Periapical radiograph'],['Karies gigi','Dental caries'],['Restorasi','Restorative'],['Endodonsia','Endodontics'],['Prostodonsia','Prosthodontics'],['Periodonsia','Periodontics'],['Bedah mulut','Oral surgery'],['Kedokteran gigi anak','Pediatric dentistry'],['Preventif','Preventive'],['Gigi bungsu','Wisdom tooth'],['Pencabutan gigi bungsu','Wisdom Tooth Extraction'],['Pencabutan gigi biasa','Simple Tooth Extraction'],['Odontektomi','Odontectomy'],['Gigi bungsu berlubang','Carious wisdom tooth'],['Gigi impaksi','Impacted tooth'],['Gigi berlubang','Carious tooth'],['Sisa akar','Retained root'],['Gigi yang telah dicabut','Extracted tooth'],['Gigi berhasil dicabut','Tooth successfully extracted'],['Pasca pencabutan','Post-extraction'],['Sebelum pencabutan','Before extraction'],['Setelah pencabutan','After extraction'],['Penjahitan','Suturing'],['Anestesi lokal','Local anesthesia']];
const normalize=s=>s.trim().toLocaleLowerCase().replace(/[.!]$/,'');
function exact(text,from){const i=from==='id'?0:1;const pair=dentalPairs.find(p=>normalize(p[i])===normalize(text));return pair?pair[1-i]:null}
let translating=false;
function targets(from,to){const out=[];for(const k of ['title','description']){const source=f.elements[k+'_'+from],dest=f.elements[k+'_'+to];if(source.value.trim())out.push({value:source.value.trim(),old:dest.value,max:dest.maxLength,set:v=>dest.value=v})}const cat=$('category-'+from),dest=$('category-'+to);if(cat.value.trim())out.push({value:cat.value.trim(),old:dest.value,max:dest.maxLength,set:v=>dest.value=v});for(const p of photos){const key='caption_'+to,source=p['caption_'+from]||'';if(source.trim())out.push({value:source.trim(),old:p[key]||'',max:250,set:v=>p[key]=v})}return out}
function desktopTranslationAvailable(){return !/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)&&!(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)&&typeof self.Translator?.create==='function'}
async function translateJobs(jobs,from,to,report){
 if(!desktopTranslationAvailable()){report('Auto Translate hanya tersedia di Chrome desktop yang mendukung. Di HP, isi kolom bahasa secara manual.');return 0}
 let translator,applied=0;
 try{
 const results=[];
 if(jobs.some(j=>exact(j.value,from)===null)){
 const options={sourceLanguage:from,targetLanguage:to};
 if(await self.Translator.availability(options)==='unavailable')throw Error('Model bahasa tidak tersedia di browser ini.');
 report('Menyiapkan penerjemah Chrome desktop…');
 translator=await self.Translator.create({...options,monitor(m){m.addEventListener('downloadprogress',e=>report('Menyiapkan model '+Math.round(e.loaded*100)+'%'))}});
 }
 for(const [i,j] of jobs.entries()){report('Menerjemahkan '+(i+1)+' / '+jobs.length+'…');const value=exact(j.value,from)??await translator.translate(j.value);if(!value?.trim()||(j.max>0&&value.length>j.max))throw Error('Hasil kosong atau melebihi batas kolom.');results.push(value)}
 jobs.forEach((j,i)=>j.set(results[i]));applied=results.length;report(applied+' kolom diterjemahkan. Periksa hasilnya sebelum menyimpan.');
 }catch(e){report('Terjemahan belum berhasil: '+fail(e)+' Isi asli tetap aman.')}finally{translator?.destroy()}
 return applied;
}
async function translateAll(from,to){if(busy||translating)return;if(!desktopTranslationAvailable()){$('translate-status').textContent='Auto Translate hanya tersedia di Chrome desktop yang mendukung. Isi manual jika menggunakan HP.';return;}const jobs=targets(from,to);const overwrite=$('translate-overwrite').checked;if(overwrite&&jobs.some(j=>j.old.trim())&&!confirm('Ganti isi terjemahan yang sudah ada?'))return;const pending=jobs.filter(j=>overwrite||!j.old.trim());if(!pending.length){say('Isi bahasa sumber atau cek kolom tujuan.');return}translating=busy=true;fields.disabled=true;try{await translateJobs(pending,from,to,t=>{say(t);$('translate-status').textContent=t});dirty=true;renderPhotos()}catch(e){say(fail(e))}finally{translating=busy=false;fields.disabled=false}}
$('translate-en').onclick=()=>translateAll('id','en');$('translate-id').onclick=()=>translateAll('en','id');

window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
(async()=>{try{c=await clientForPortfolio();if(!await isAdmin(c)){location.replace('admin.html');return}$('gate').hidden=true;$('work').hidden=false;await categories();await list();initBatch();c.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){dirty=false;location.replace('admin.html')}})}catch(e){$('gate').hidden=false;$('gate').textContent='Gagal membuka editor: '+fail(e)}})();
function initBatch(){
 import('./batch.js?v=56').then(({mountBatch})=>mountBatch({c,isAdmin,assert,cleanImage,openCrop,exact,translateJobs,list,blocked:()=>busy||selecting||translating})).catch(()=>{$('many-mode').textContent='Muat ulang Upload Banyak Kasus';$('many-mode').onclick=()=>location.reload()});
}
