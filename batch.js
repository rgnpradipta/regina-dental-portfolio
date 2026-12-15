import {makeReveal} from './reveal.js?v=53';
const layouts={pair:'Twin Frame',stack:'Stacked Cards',slider:'Reveal Slider'};
const statuses={draft:'Draft',private:'Private',published:'Published'};
const $=id=>document.getElementById(id);
function el(tag,text,cls){
 const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;
}
function button(name,fn){
 const b=el('button',name);b.type='button';b.onclick=fn;return b;
}
function field(parent,label,values,value,change,max){
 const box=el('label',label),n=el(values?'select':max===250?'textarea':'input');
 if(values)for(const [v,name] of Object.entries(values))n.add(new Option(name,v));
 else n.maxLength=max;
 n.value=value;n.oninput=()=>change(n.value);box.append(n);parent.append(box);return n;
}
function image(p){
 if(!p)return el('div','Pilih foto','batch-empty');
 const img=el('img');img.alt='Dokumentasi';img.src=p.url;return img;
}
export function newCase(){return {id:crypto.randomUUID(),pics:[null,null],title_id:'',title_en:'',layout:'pair',category:'',status:'draft',note:''}}
export function distribute(rows,items){
 const slots=[];
 for(const r of rows)if(!r.started)r.pics.forEach((p,i)=>{if(!p)slots.push([r,i])});
 for(const item of items){
  if(!slots.length){const r=newCase();rows.push(r);slots.push([r,0],[r,1])}
  const [r,i]=slots.shift();r.pics[i]=item;
 }
}
export function mountBatch({c,isAdmin,assert,cleanImage,openCrop,exact,list,blocked}){
 const root=$('many'),fields=$('batch-fields'),single=document.querySelector('#work .layout'),input=$('batch-input'),consent=$('batch-consent');
 const rows=[];let locked=false,base=0,swap=null;
 const say=t=>$('batch-message').textContent=t;
 const pending=()=>rows.filter(r=>!r.done);
 const cats=()=>Object.fromEntries([...$('category').options].map(o=>[o.value,o.textContent]));
 function lock(v){
  locked=v;fields.disabled=v;
  for(const k of ['one-mode','many-mode','batch-save','batch-preview'])$(k).disabled=v;
 }
 async function run(fn){
  if(locked||blocked())return;
  lock(true);
  try{await fn()}catch(e){say(e.message||'Proses gagal. Coba lagi.')}finally{lock(false)}
 }
 async function nextOrder(){
  const data=assert(await c.from('clinical_cases').select('sort_order').order('sort_order',{ascending:false,nullsFirst:false}).limit(1));
  return data.length?Number(data[0].sort_order)+1:0;
 }
 function mode(many){
  if(locked||blocked())return;
  root.hidden=!many;single.hidden=many;
  $('one-mode').setAttribute('aria-pressed',String(!many));$('many-mode').setAttribute('aria-pressed',String(many));
  if(many){draw();if(!rows.length)run(async()=>{base=await nextOrder();draw()})}
 }
 $('one-mode').onclick=()=>mode(false);$('many-mode').onclick=()=>mode(true);
 window.addEventListener('beforeunload',e=>{if(locked||pending().length){e.preventDefault();e.returnValue=''}});
 function release(r){for(const p of r.pics)if(p)URL.revokeObjectURL(p.url)}
 function clear(){
  if(pending().length&&!confirm('Kosongkan formulir yang belum selesai? Data di server tidak dihapus.'))return;
  rows.forEach(release);rows.length=0;swap=null;consent.checked=false;say('');draw();mode(true)
 }
 $('batch-clear').onclick=clear;
 function allowed(){
  if(consent.checked)return true;
  say('Centang dulu konfirmasi anonimisasi dan izin.');consent.focus();return false;
 }
 async function read(file){
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||!file.size||file.size>26214400)throw Error('Gunakan JPG, PNG atau WebP hingga 25 MiB.');
  const url=URL.createObjectURL(file);
  try{const im=new Image();im.src=url;await im.decode();return {url,file,caption_id:'',caption_en:''}}
  catch{URL.revokeObjectURL(url);throw Error('Foto tidak bisa dibaca.')}
 }
 function add(items){
  if(!allowed()||!items.length)return;
  run(async()=>{
   const pics=[],bad=[];
   for(const [i,file] of items.entries()){
    say('Menyiapkan foto '+(i+1)+' / '+items.length);
    try{pics.push(await read(file))}catch{pics.push(null);bad.push(i+1)}
   }
   distribute(rows,pics);swap=null;draw();
   say(bad.length?'Foto nomor '+bad.join(', ')+' gagal dibaca. Isi slot kosong dengan JPG, PNG atau WebP hingga 25 MiB.':'Periksa pasangan foto dan isi judul setiap kasus.');
  })
 }
 $('batch-pick').onclick=()=>{if(allowed())input.click()};
 input.onchange=()=>{add([...input.files]);input.value=''};
 const drop=$('batch-drop');
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag-active')};
 drop.ondragleave=()=>drop.classList.remove('drag-active');
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag-active');if(!locked)add([...e.dataTransfer.files])};
 $('batch-add').onclick=()=>{rows.push(newCase());draw();$('batch-cards').lastChild.scrollIntoView({block:'start'})};
 function replace(r,i){
  if(!allowed())return;
  const picker=el('input');picker.type='file';picker.accept=input.accept;
  picker.onchange=()=>run(async()=>{
   if(!picker.files.length)return;
   const p=await read(picker.files[0]),old=r.pics[i];
   if(old){p.caption_id=old.caption_id;p.caption_en=old.caption_en;URL.revokeObjectURL(old.url)}
   r.pics[i]=p;swap=null;draw();say('Foto diperbarui. Cek kembali deskripsinya.');
  });picker.click();
 }
 function slot(r,i){
  const p=r.pics[i],box=el('div','','batch-slot'),bar=el('div','','batch-row');
  bar.append(el('strong',i?'After':'Before'),button(p?'Ganti foto':'Pilih foto',()=>replace(r,i)));
  if(p)bar.append(button('Crop / zoom',()=>run(async()=>{await openCrop(p,draw,say)})));
  if(p||swap)bar.append(button(swap?(swap.r===r&&swap.i===i?'Batal tukar':'Tukar ke sini'):'Tukar foto',()=>{
   if(!swap){swap={r,i};say('Pilih “Tukar ke sini” pada foto lain, termasuk di kasus berbeda.')}
   else{const s=swap;[s.r.pics[s.i],r.pics[i]]=[r.pics[i],s.r.pics[s.i]];swap=null;say('')}
   draw();
  }));
  box.append(bar,image(p));
  if(p)for(const lang of ['id','en'])field(box,'Deskripsi '+(i?'After':'Before')+' · '+lang.toUpperCase(),null,p['caption_'+lang],v=>p['caption_'+lang]=v,250);
  return box;
 }
 function draw(){
  const firstNew=Math.max(base,...rows.filter(r=>r.started).map(r=>r.order+1));
  let next=firstNew;
  const host=$('batch-cards');host.replaceChildren();
  const count=rows.reduce((n,r)=>n+r.pics.filter(Boolean).length,0);
  $('batch-count').textContent=rows.length+' kasus · '+count+' foto · '+(rows.length-pending().length)+' tersimpan';
  $('batch-save').textContent=rows.some(r=>r.started&&!r.done)?'Lanjutkan penyimpanan':'Simpan semua kasus';
  rows.forEach((r,index)=>{
   const card=el('article','','panel batch-card'+(r.done?' done':'')),head=el('div','','batch-row');
   head.append(el('h3','Kasus '+String(index+1).padStart(2,'0')),el('small','Urutan otomatis · '+(r.order??next++)));
   if(!r.started)head.append(button('Hapus formulir',()=>{
    if(!confirm('Hapus formulir ini dari daftar unggahan?'))return;
    release(r);rows.splice(index,1);swap=null;draw()
   }));
   card.append(head);host.append(card);
   if(r.started){
    card.append(el('strong',r.title_id||r.title_en),el('p',r.note,'batch-info'));
    if(r.done)return;
   }
   const form=el('fieldset');form.disabled=!!r.started;
   const meta=el('div','','batch-cols');
   field(meta,'Judul ID',null,r.title_id,v=>r.title_id=v,180).setAttribute('list','titles-id');
   field(meta,'Judul EN *',null,r.title_en,v=>r.title_en=v,180).setAttribute('list','titles-en');
   field(meta,'Kategori',cats(),r.category,v=>r.category=v);
   field(meta,'Documentation Layout',layouts,r.layout,v=>r.layout=v);
   const pair=el('div','','batch-cols');pair.append(slot(r,0),slot(r,1));
   const foot=el('div','','batch-row');
   foot.append(button('Tukar Before ↔ After',()=>{r.pics.reverse();swap=null;draw()}),button('ID → EN',()=>translate([r],'id','en')),button('EN → ID',()=>translate([r],'en','id')));
   field(foot,'Status',statuses,r.status,v=>r.status=v);
   form.append(meta,pair,foot);card.append(form)
  })
 }

 function translate(group,from,to){
  run(async()=>{
   const jobs=[];
   for(const r of group.filter(x=>!x.started)){
    for(const obj of [r,...r.pics.filter(Boolean)]){
     const key=obj===r?'title_':'caption_',source=obj[key+from].trim();
     if(source&&!obj[key+to].trim())jobs.push({obj,key,source});
    }
   }
   if(!jobs.length)return say('Isi bahasa sumber terlebih dahulu. Kolom yang sudah terisi tidak ditimpa.');
   let translator;
   try{
    let skipped=0;
    for(const [i,j] of jobs.entries()){
     say('Menerjemahkan '+(i+1)+' / '+jobs.length);
     let value=exact(j.source,from);
     if(value===null){
      if(!self.Translator)throw Error('Terjemahan lokal tidak tersedia. Gunakan Chrome yang mendukung penerjemah atau isi manual.');
      translator??=await self.Translator.create({sourceLanguage:from,targetLanguage:to});
      value=await translator.translate(j.source);
     }
     if(value?.trim()&&value.length<=(j.key==='title_'?180:250))j.obj[j.key+to]=value;
     else skipped++;
    }
    say('Periksa terjemahan sebelum menyimpan.'+(skipped?' '+skipped+' kolom perlu diisi manual.':''));
   }finally{translator?.destroy();draw()}
  })
 }
 $('batch-id').onclick=()=>translate(rows,'id','en');$('batch-en').onclick=()=>translate(rows,'en','id');
 $('batch-close').onclick=()=>$('batch-dialog').close();
 $('batch-preview').onclick=()=>{
  if(!rows.length)return say('Pilih foto terlebih dahulu.');
  const host=$('batch-review');host.replaceChildren();
  rows.forEach((r,i)=>{
   const card=el('article','','panel'),tray=el('div');
   card.append(el('p','Kasus '+(i+1)+' · '+(cats()[r.category]||'Tanpa kategori')+' · '+layouts[r.layout]+' · '+statuses[r.status]),tray);
   if(r.layout==='slider'&&r.pics.every(Boolean)){
    for(const p of r.pics){const layer=el('div','','rp-layer');layer.append(image(p));tray.append(layer)}
    makeReveal(tray,['Before','After']);
   }else if(r.layout==='stack'){
    tray.className='batch-stack';const pic=el('div'),nav=el('div','','batch-row');
    const show=i=>{pic.replaceChildren(image(r.pics[i]));[...nav.children].forEach((b,k)=>b.className=k===i?'primary':'')};
    nav.append(button('Before',()=>show(0)),button('After',()=>show(1)));tray.append(pic,nav);show(0)
   }else{tray.className='batch-cols';tray.append(...r.pics.map(image))}
   card.append(el('h3',r.title_id||r.title_en||'Belum ada judul'),el('small',r.title_en));
   r.pics.forEach((p,j)=>card.append(el('p',(j?'After':'Before')+' · '+(p?[p.caption_id,p.caption_en].filter(Boolean).join('\n')||'Tanpa deskripsi':'Foto belum dipilih'))));
   host.append(card);
  });
  $('batch-dialog').showModal();$('batch-dialog').scrollTop=0;
 };
 async function saveCase(r,progress){
  const table=()=>c.from('clinical_cases');
  const patch={title_id:r.title_id.trim(),title_en:r.title_en.trim(),category_id:r.category||null,documentation_layout:r.layout,sort_order:r.order,publication_confirmed:true,featured:false};
  const prior=assert(await table().select('id,status,cover_path').eq('id',r.id).maybeSingle());
  if(prior?.cover_path){
   if(prior.cover_path===r.pics[0].path&&prior.status===r.status)return;
   throw Error('Kasus berubah di sesi lain. Periksa Daftar kasus.');
  }
  if(prior&&prior.status!=='draft')throw Error('Status kasus berubah. Periksa Daftar kasus.');
  if(!prior)assert(await table().insert({...patch,id:r.id,status:'draft'}).select('id').single());
  const known=assert(await c.from('case_images').select('file_path,sort_order').eq('case_id',r.id));
  for(const [i,p] of r.pics.entries()){
   progress(i);
   const found=known.find(x=>x.sort_order===i);
   if(found){if(found.file_path!==p.path)throw Error('Urutan foto berubah. Periksa draft.');continue}
   if(!p.uploaded){
    const blob=await cleanImage(p.file);
    if(blob.size>10485760)throw Error('Hasil kompresi melebihi 10 MiB.');
    p.path??=r.id+'/'+crypto.randomUUID()+'-rp.jpg';
    const storage=c.storage.from('clinical-photos');
    const res=await storage.upload(p.path,blob,{contentType:'image/jpeg',upsert:false,cacheControl:'60'});
    if(res.error){
     if(Number(res.error.statusCode)!==409&&!/already exists|duplicate/i.test(res.error.message))throw res.error;
     assert(await storage.createSignedUrl(p.path,60));
    }
    p.uploaded=true;
   }
   assert(await c.from('case_images').insert({case_id:r.id,file_path:p.path,caption_en:p.caption_en.trim(),caption_id:p.caption_id.trim(),sort_order:i}).select('id').single());
  }
  assert(await table().update({...patch,cover_path:r.pics[0].path,status:r.status}).eq('id',r.id).eq('status','draft').select('id').single());
 }
 $('batch-save').onclick=()=>{
  const todo=pending();
  if(!todo.length)return say('Tidak ada kasus baru untuk disimpan.');
  if(!allowed())return;
  if(swap)return say('Selesaikan atau batalkan pertukaran foto dulu.');
  for(const r of todo){
   const i=rows.indexOf(r);
   const error=r.pics.some(p=>!p)?'Lengkapi foto Before dan After.':!r.title_en.trim()?'Isi Judul EN atau gunakan ID → EN.':'';
   if(error){say('Kasus '+(i+1)+' · '+error);$('batch-cards').children[i].scrollIntoView({block:'start'});return}
  }
  const published=todo.filter(r=>r.status==='published').length;
  if(published&&!confirm('Simpan '+todo.length+' kasus dan publikasikan '+published+' kasus yang ditandai Published? Pastikan semua pasangan foto dan izin sudah benar.'))return;
  run(async()=>{
   if(!await isAdmin(c))throw Error('Masuk sebagai admin terlebih dahulu.');
   let order=Math.max(await nextOrder(),...rows.map(r=>(r.order??-1)+1));
   for(const r of todo)r.order??=order++;
   if(todo.some(r=>r.order>9999))throw Error('Urutan kasus melebihi 9999. Periksa nomor urutan terakhir.');
   let failed=0;
   for(const [i,r] of todo.entries()){
    r.started=true;
    try{
     await saveCase(r,j=>say('Menyimpan kasus '+(i+1)+' / '+todo.length+' · foto '+(j+1)+' / 2'));
     r.done=true;r.note='Tersimpan · '+statuses[r.status];
    }catch(e){failed++;r.note='Belum selesai · '+(e.message||'Koneksi gagal')+'. Coba Lanjutkan penyimpanan. Periksa draft sebelum mengedit di halaman lain.'}
   }
   draw();say((todo.length-failed)+' kasus berhasil disimpan.'+(failed?' '+failed+' gagal. Jangan tutup halaman. Klik Lanjutkan penyimpanan.':' Buka Satu kasus untuk melihat daftar.'));
   try{await list()}catch{say('Penyimpanan selesai. Daftar kasus belum dapat dimuat ulang.')}
  })
 }
 draw();
}
