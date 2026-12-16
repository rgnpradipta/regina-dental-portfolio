import {clientForPortfolio,isAdmin} from './profile-editor.js';
const defaults={"location":"Palangkaraya, Indonesia","alma_en":"Maranatha Christian University","alma_id":"Universitas Kristen Maranatha","alma_sub_en":"Faculty of Dentistry · 2019–2026","alma_sub_id":"Fakultas Kedokteran Gigi · 2019–2026","alma_detail_en":"Professional Dental Degree · 2023–2026\nBachelor of Dentistry · 2019–2023","alma_detail_id":"Profesi Dokter Gigi · 2023–2026\nSarjana Kedokteran Gigi · 2019–2023","exp_en":"Hospital & Community","exp_id":"Rumah Sakit & Komunitas","exp_sub_en":"RSU Pakuwon · Puskesmas Tanjungsari","exp_sub_id":"RSU Pakuwon · Puskesmas Tanjungsari","exp_detail_en":"PIDGI Period II · June–December 2026\nRSU Pakuwon\nPuskesmas Tanjungsari","exp_detail_id":"PIDGI Periode II · Juni–Desember 2026\nRSU Pakuwon\nPuskesmas Tanjungsari","interest_en":"Areas of interest","interest_id":"Bidang minat","interest_sub_en":"","interest_sub_id":""};const form=document.getElementById('overview-form'),fields=document.getElementById('overview-fields'),gate=document.getElementById('gate'),notice=document.getElementById('notice');let client,row,busy=false,dirty=false,translating=false;
async function load(){client=await clientForPortfolio();if(!await isAdmin(client))throw Error('Akses admin diperlukan. Login melalui admin.html.');const r=await client.from('website_copy').select('id,settings,status').eq('content_key','home_professional_overview').maybeSingle();if(r.error)throw r.error;if(!r.data)throw Error('Pengaturan belum tersedia.');row=r.data;for(const k of Object.keys(defaults))form.elements[k].value=typeof row.settings?.[k]==='string'?row.settings[k]:defaults[k];gate.hidden=true;form.hidden=false;fields.disabled=false;dirty=false}
form.addEventListener('input',()=>dirty=true);window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
form.onsubmit=async e=>{e.preventDefault();if(busy||translating||!row)return;const settings={...row.settings};delete settings.interest_detail_en;delete settings.interest_detail_id;for(const k of Object.keys(defaults))settings[k]=form.elements[k].value.trim();if(!confirm('Publikasikan informasi profesional ini?'))return;busy=true;fields.disabled=true;try{if(!await isAdmin(client))throw Error('Sesi admin tidak valid.');const r=await client.from('website_copy').update({settings,status:'published'}).eq('id',row.id).select('id,settings,status').single();if(r.error)throw r.error;row=r.data;dirty=false;notice.textContent='Informasi berhasil disimpan.'}catch(e){notice.textContent='Gagal menyimpan: '+e.message}finally{busy=false;fields.disabled=false}};
load().catch(e=>{gate.textContent=e.message+' ';const a=document.createElement('a');a.href='admin.html';a.textContent='Login ↗';gate.append(a)});


/* Translation only runs on an explicit section button click. */
const models=new Map(),versions=new Map();
const buttons=[...form.querySelectorAll('[data-translate]')];
const supported=()=>!/iPhone|iPad|iPod|Android/i.test(navigator.userAgent)&&!(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)&&typeof self.Translator?.create==='function';
const report=(section,text)=>document.getElementById('translation-'+section).textContent=text;
const revision=k=>versions.get(k)||0;
function bump(k){versions.set(k,revision(k)+1)}
form.addEventListener('input',e=>{if(Object.hasOwn(defaults,e.target.name))bump(e.target.name)});
async function model(from,to,section){
  const key=from+'-'+to;
  if(!models.has(key)){
    const options={sourceLanguage:from,targetLanguage:to};
    const promise=(async()=>{
      if(await self.Translator.availability(options)==='unavailable')throw Error('Model bahasa tidak tersedia.');
      return self.Translator.create({...options,monitor(m){m.addEventListener('downloadprogress',e=>report(section,'Menyiapkan model bahasa '+Math.round(e.loaded*100)+'%'))}});
    })();
    models.set(key,promise);promise.catch(()=>models.delete(key));
  }
  return models.get(key);
}
async function translateSection(section,from){
  if(busy||translating||!row)return;
  if(!supported()){report(section,'Terjemahan tersedia di Chrome desktop yang mendukung. Kolom tetap dapat diisi manual.');return}
  const to=from==='en'?'id':'en';
  const jobs=Object.keys(defaults).filter(k=>k.startsWith(section+'_')&&k.endsWith('_'+from)).map(k=>{
    const target=k.replace(/_(en|id)$/,'_'+to);
    return {k,target,value:form.elements[k].value.trim(),old:form.elements[target].value,sourceVersion:revision(k),targetVersion:revision(target)};
  }).filter(j=>j.value);
  if(!jobs.length){report(section,'Isi kolom '+from.toUpperCase()+' terlebih dahulu.');return}
  if(jobs.some(j=>j.old.trim())&&!confirm('Ganti terjemahan '+to.toUpperCase()+' pada bagian ini saja?'))return;
  translating=true;
  const save=form.querySelector('button[type=submit]');
  save.disabled=true;buttons.forEach(b=>b.disabled=true);
  try{
    report(section,'Menerjemahkan '+from.toUpperCase()+' → '+to.toUpperCase()+'…');
    const translator=await model(from,to,section);
    const results=[];
    for(const j of jobs){
      const value=await translator.translate(j.value);
      const dest=form.elements[j.target];
      if(!value?.trim()||(dest.maxLength>0&&value.length>dest.maxLength))throw Error('Hasil kosong atau melebihi batas kolom.');
      results.push({...j,value});
    }
    let count=0;
    for(const j of results){
      const dest=form.elements[j.target];
      if(revision(j.k)!==j.sourceVersion||revision(j.target)!==j.targetVersion||dest.value!==j.old)continue;
      dest.value=j.value;bump(j.target);dirty=true;count++;
    }
    report(section,count===jobs.length?'Terjemahan selesai. Periksa hasil sebelum menyimpan.':count?'Sebagian kolom diterjemahkan; perubahan manual tetap dipertahankan.':'Tidak ada perubahan; kolom telah diedit selama proses.');
  }catch(e){report(section,'Terjemahan belum berhasil: '+e.message+' Isi asli tetap aman.')}
  finally{translating=false;save.disabled=false;buttons.forEach(b=>b.disabled=false)}
}
for(const button of buttons)button.onclick=()=>translateSection(button.dataset.translate,button.dataset.from);
if(!supported()){
  buttons.forEach(b=>b.disabled=true);
  for(const section of ['alma','exp','interest'])report(section,'Terjemahan tersedia di Chrome desktop yang mendukung. Kolom tetap dapat diisi manual.');
}
