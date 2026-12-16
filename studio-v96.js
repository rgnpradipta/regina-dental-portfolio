import {clientForPortfolio,isAdmin,profile,photoURL} from './profile-editor.js';
const $=id=>document.getElementById(id),f=$('editor'),fields=$('fields'),canvas=$('canvas'),ctx=canvas.getContext('2d'),portrait=$('portrait'),notice=$('notice');
let client,row,source=null,objectURL='',lang='en',busy=false,dirty=false,selection=0,rotation=0,photoChanged=false,photoOrigin=null;
const keys=['full_name','profession_en','profession_id','bio_en','status'];
function say(t,kind=''){notice.textContent=t;notice.className=kind}
function errorText(e){return [e?.message,e?.code,e?.details].filter(Boolean).join(' · ')||'Koneksi gagal'}
function release(){if(objectURL)URL.revokeObjectURL(objectURL);objectURL='';source=null}

function renderCrop(){
  const z=Number($('zoom').value),tilt=Number($('tilt').value),angle=(rotation+tilt)*Math.PI/180;
  const W=canvas.width,H=canvas.height,c=Math.cos(angle),s=Math.sin(angle);
  // Project the portrait frame onto the rotated source axes: no blank corners.
  const halfX=(Math.abs(c)*W+Math.abs(s)*H)/2,halfY=(Math.abs(s)*W+Math.abs(c)*H)/2;
  const scale=Math.max(halfX*2/source.naturalWidth,halfY*2/source.naturalHeight)*z;
  const w=source.naturalWidth*scale,h=source.naturalHeight*scale;
  const mx=Math.max(0,w/2-halfX),my=Math.max(0,h/2-halfY);
  const dx=(Number($('x').value)/50-1),dy=(Number($('y').value)/50-1);
  // Use quarter-turn orientation to keep sliders aligned with the visible photo.
  const q=rotation*Math.PI/180,px=-(Math.cos(q)*dx+Math.sin(q)*dy)*mx,py=-(-Math.sin(q)*dx+Math.cos(q)*dy)*my;
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,W,H);ctx.fillStyle='#eee';ctx.fillRect(0,0,W,H);ctx.save();
  ctx.translate(W/2,H/2);ctx.rotate(angle);ctx.drawImage(source,px-w/2,py-h/2,w,h);ctx.restore();
  $('zoomout').textContent=z.toFixed(2)+'×';$('tiltout').textContent=tilt+'°';$('rotationout').textContent=rotation+'°';
}
function preview(){
  $('namePreview').textContent=f.elements.full_name.value||'drg. Regina Pradipta';
  $('rolePreview').textContent=f.elements['profession_'+lang].value||(lang==='en'?'General Dentist':'Dokter Gigi Umum');
  $('bioPreview').textContent=f.elements.bio_en.value;$('badge').textContent=f.elements.status.value;
  $('crop').hidden=!source||f.elements.remove.checked;
  $('editstored').hidden=!row?.photo_path||!!source||f.elements.remove.checked;
  if(f.elements.remove.checked){canvas.hidden=true;portrait.hidden=false;portrait.src='portrait-placeholder.svg';return}
  if(source){renderCrop();canvas.hidden=false;portrait.hidden=true}
  else{canvas.hidden=true;portrait.hidden=false;portrait.src=portrait.dataset.saved||'portrait-placeholder.svg'}
}
function resetCrop(){rotation=0;$('tilt').value=0;$('zoom').value=1;$('x').value=50;$('y').value=photoOrigin==='file'?35:50;preview()}
function clearPhotoEdit(){selection++;release();photoChanged=false;photoOrigin=null;$('file').value='';$('crop').hidden=true;preview()}
async function load(){
  fields.disabled=true;$('retry').hidden=true;say('Memuat profil...');
  if(!await isAdmin(client))throw Error('Akses admin tidak tersedia. Login ulang.');
  row=await profile(client);if(!row)throw Error('Profil tidak ditemukan.');
  for(const k of keys)f.elements[k].value=row[k]??'';
  f.elements.remove.checked=false;portrait.dataset.saved='';clearPhotoEdit();
  if(row.photo_path){try{portrait.dataset.saved=await photoURL(client,row.photo_path)}catch(e){say('Foto tersimpan tidak dapat dimuat: '+errorText(e),'error')}}
  dirty=false;fields.disabled=false;preview();if(!notice.className)say('Siap diedit.');
}
async function openPhoto(blob,origin){
  const seq=++selection,url=URL.createObjectURL(blob);
  try{
    const im=new Image();im.src=url;await im.decode();
    if(seq!==selection){URL.revokeObjectURL(url);return false}
    release();objectURL=url;source=im;photoOrigin=origin;photoChanged=origin==='file';
    f.elements.remove.checked=false;resetCrop();
    if(photoChanged)dirty=true;
    say('Foto siap. Atur crop, zoom, kemiringan atau rotasi sebelum simpan.');
    return true;
  }catch(e){URL.revokeObjectURL(url);throw e}
}
async function choose(file){
  if(!file||busy)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10485760||!file.size){say('Gunakan JPG, PNG atau WebP maksimal 10 MiB.','error');return}
  busy=true;fields.disabled=true;
  try{await openPhoto(file,'file')}catch(e){say('File foto tidak dapat dibaca.','error')}
  finally{busy=false;fields.disabled=false}
}
$('editstored').onclick=async()=>{
  if(busy||!row?.photo_path)return;
  busy=true;fields.disabled=true;say('Memuat foto tersimpan...');
  try{
    if(!await isAdmin(client))throw Error('Sesi admin tidak valid. Login ulang.');
    const {data,error}=await client.storage.from('profile-assets').download(row.photo_path);
    if(error)throw error;if(!data?.size)throw Error('Foto tersimpan kosong.');
    await openPhoto(data,'saved');
  }catch(e){say('Foto tersimpan tidak dapat diedit: '+errorText(e),'error')}
  finally{busy=false;fields.disabled=false}
};
$('file').onchange=()=>choose($('file').files[0]);
$('drop').ondragover=e=>e.preventDefault();
$('drop').ondrop=e=>{e.preventDefault();choose(e.dataTransfer.files[0])};
const cropControls=new Set(['zoom','x','y','tilt']);
f.addEventListener('input',e=>{if(e.target.id==='file')return;if(cropControls.has(e.target.id)&&source)photoChanged=true;dirty=true;preview()});
function changedCrop(){if(!source||busy)return;photoChanged=true;dirty=true;preview()}
$('resetcrop').onclick=()=>{if(!source||busy)return;resetCrop();changedCrop()};
$('rotateleft').onclick=()=>{if(!source||busy)return;rotation=(rotation+270)%360;changedCrop()};
$('rotateright').onclick=()=>{if(!source||busy)return;rotation=(rotation+90)%360;changedCrop()};
$('cancelcrop').onclick=()=>{if(busy)return;clearPhotoEdit();dirty=keys.some(k=>f.elements[k].value!==(row[k]??''))||f.elements.remove.checked;say('Edit foto dibatalkan.')};
for(const l of ['en','id'])$(l).onclick=()=>{lang=l;$('en').setAttribute('aria-pressed',String(l==='en'));$('id').setAttribute('aria-pressed',String(l==='id'));preview()};
async function reload(){if(busy)return;if(dirty&&!confirm('Buang perubahan yang belum disimpan?'))return;try{await load()}catch(e){say(errorText(e),'error');$('retry').hidden=false}}
$('reload').onclick=reload;$('retry').onclick=reload;
f.onsubmit=async e=>{e.preventDefault();if(busy||!row)return;const patch={};for(const k of keys)patch[k]=f.elements[k].value.trim();if(!patch.full_name){say('Nama wajib diisi.','error');return}if(patch.status==='published'&&!confirm('Publikasikan profil termasuk foto dan kolom kontak yang tersimpan?'))return;busy=true;fields.disabled=true;let newPath=null,committed=false;try{if(!await isAdmin(client))throw Error('Sesi admin tidak valid. Login ulang.');if(f.elements.remove.checked)patch.photo_path=null;else if(source&&photoChanged){say('Mengunggah hasil edit foto...');renderCrop();const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));if(!blob)throw Error('Crop tidak dapat disimpan.');newPath='portraits/'+crypto.randomUUID()+'.jpg';const up=await client.storage.from('profile-assets').upload(newPath,blob,{contentType:'image/jpeg',upsert:false,cacheControl:'60'});if(up.error)throw up.error;patch.photo_path=newPath}say('Menyimpan profil...');const r=await client.from('profiles').update(patch).eq('id',row.id).select('id').single();if(r.error)throw r.error;committed=true;dirty=false;await load();say('Perubahan berhasil disimpan.','success')}catch(e){if(newPath&&!committed)try{const current=await profile(client);if(current&&current.photo_path!==newPath)await client.storage.from('profile-assets').remove([newPath])}catch(_){}say((committed?'Data tersimpan, tetapi preview gagal dimuat: ':'Gagal menyimpan: ')+errorText(e),'error')}finally{busy=false;fields.disabled=false}};
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});$('logout').onclick=async()=>{if(busy)return;if(dirty&&!confirm('Logout dan buang perubahan?'))return;const r=await client.auth.signOut({scope:'local'});if(r.error){say(errorText(r.error),'error');return}dirty=false;location.href='admin.html'};
(async()=>{try{client=await clientForPortfolio();if(!await isAdmin(client)){ $('gate').textContent='Silakan login sebagai admin terlebih dahulu. ';const a=document.createElement('a');a.href='admin.html';a.textContent='Login ↗';$('gate').append(a);return}$('gate').hidden=true;$('work').hidden=false;$('logout').hidden=false;await load();client.auth.onAuthStateChange(event=>{if(event==='SIGNED_OUT'){dirty=false;location.href='admin.html'}})}catch(e){$('gate').hidden=false;$('gate').textContent='Gagal membuka editor: '+errorText(e);$('retry').hidden=false;say(errorText(e),'error')}})();