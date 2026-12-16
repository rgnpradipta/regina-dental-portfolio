import {clientForPortfolio,isAdmin} from './profile-editor.js';
const $=id=>document.getElementById(id),node=(t,s)=>{const e=document.createElement(t);if(s)e.textContent=s;return e},say=s=>$('notice').textContent=s;
let c,record,choices={},dirty=false,busy=false;const valid=new Map();
window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
function check(r){if(r.error)throw r.error;return r.data}
async function boot(){
 c=await clientForPortfolio();if(!await isAdmin(c)){say('Login admin diperlukan.');const a=node('a',' Login');a.href='admin.html';$('notice').append(a);return}
 const [cats,rows,config]=await Promise.all([c.from('categories').select('id,name_en,name_id').eq('status','published').order('sort_order'),c.from('clinical_cases').select('id,category_id,title_en,title_id,sort_order,case_images(file_path,sort_order,caption_id,caption_en)').eq('status','published').eq('publication_confirmed',true).order('sort_order'),c.from('website_copy').select('id,settings').eq('content_key','clinical_highlight_covers').single()]);
 record=check(config);const categories=check(cats),cases=check(rows);choices={...(record.settings||{})};
 const all=[];
 for(const cat of categories){const pics=cases.filter(r=>r.category_id===cat.id).flatMap((r,i)=>(r.case_images||[]).sort((a,b)=>a.sort_order-b.sort_order).map((p,k)=>({p,r,i,k})));if(!pics.length){delete choices[cat.id];continue}
 valid.set(cat.id,new Set(pics.map(x=>x.p.file_path)));if(!valid.get(cat.id).has(choices[cat.id]))delete choices[cat.id];
 const group=node('section');group.className='panel hl-group';group.append(node('h2',cat.name_id||cat.name_en));const current=node('p');current.className='hl-current';group.append(current);
 const grid=node('div');grid.className='hl-grid';const buttons=[];
 function sync(){current.textContent=choices[cat.id]?'Foto pilihan manual':'Pemilihan otomatis';for(const [b,path] of buttons)b.setAttribute('aria-pressed',String((choices[cat.id]||'')===path))}
 function choose(path){if(busy)return;if(path)choices[cat.id]=path;else delete choices[cat.id];dirty=true;sync();say('Pilihan belum disimpan.')}
 const auto=node('button','Otomatis');auto.type='button';auto.className='hl-pick';auto.onclick=()=>choose('');buttons.push([auto,'']);grid.append(auto);
 for(const {p,r,i,k} of pics){const b=node('button');b.type='button';b.className='hl-pick';const img=node('img');img.alt='Foto '+(k+1);img.loading='lazy';b.append(img,node('strong','Kasus '+(i+1)+' · '+(k===0?'Before':k===1?'After':'Extra '+(k-1))),node('small',r.title_id||r.title_en));b.onclick=()=>choose(p.file_path);buttons.push([b,p.file_path]);grid.append(b);all.push([img,p.file_path])}
 group.append(grid);$('groups').append(group);sync();
 }
 $('work').hidden=false;say('Pilih foto yang ingin ditampilkan di homepage.');
 const storage=c.storage.from('clinical-photos');for(let i=0;i<all.length;i+=30){const batch=all.slice(i,i+30);try{const result=check(await storage.createSignedUrls(batch.map(x=>x[1]),300));const map=new Map(result.map(x=>[x.path,x.signedUrl]));for(const [img,path] of batch){if(map.get(path))img.src=map.get(path)}}catch{await Promise.all(batch.map(async([img,path])=>{const r=await storage.createSignedUrl(path,300);if(r.data?.signedUrl)img.src=r.data.signedUrl}))}}
}
$('save').onclick=async()=>{if(busy)return;busy=true;$('save').disabled=true;try{if(!await isAdmin(c))throw Error('Login ulang diperlukan.');const settings=Object.fromEntries(Object.entries(choices).filter(([id,path])=>valid.get(id)?.has(path)));check(await c.from('website_copy').update({settings}).eq('id',record.id).select('id').single());dirty=false;say('Pilihan foto homepage berhasil disimpan.')}catch(e){say('Gagal menyimpan: '+e.message)}finally{busy=false;$('save').disabled=false}};
boot().catch(e=>say('Gagal memuat pengaturan: '+e.message));
