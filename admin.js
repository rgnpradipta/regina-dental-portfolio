import {mountEditor} from './profile-editor.js';
import {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY} from './supabase-config.js';
const $=id=>document.getElementById(id);
const form=$('login'), workspace=$('workspace'), logout=$('logout'), status=$('status'), submit=form.querySelector('button');
function message(s,error=false){status.textContent=s;status.dataset.error=String(error)}
let client, busy=false, editor=null;
function render(signed,admin){form.hidden=signed;workspace.hidden=!admin;logout.hidden=!signed;if(!admin){$('account').textContent='';editor?.dispose();editor=null;$('profile-editor').replaceChildren()}}
async function check(){
 render(false,false);form.hidden=true;
 const {data:{session},error:sessionError}=await client.auth.getSession();
 if(sessionError)throw sessionError;
 if(!session){render(false,false);message('Masuk dengan akun admin website.');return}
 const {data:{user},error}=await client.auth.getUser();
 if(error||!user){render(true,false);message('Sesi tidak dapat diverifikasi. Logout lalu login kembali.',true);return}
 const {data,error:roleError}=await client.from('access_permissions').select('role').eq('user_id',user.id).eq('role','admin').maybeSingle();
 if(roleError){render(true,false);message('Verifikasi hak akses gagal. Silakan logout dan coba lagi.',true);return}
 if(!data){render(true,false);message('Akun ini tidak memiliki akses admin.',true);return}
 render(true,true);$('account').textContent=user.email||'';message('Login berhasil. Membuka Portfolio Studio...');
 location.replace(new URL('studio.html',location.href).href);
}
async function run(fn){if(busy)return;busy=true;submit.disabled=true;logout.disabled=true;try{await fn()}catch(e){workspace.hidden=true;message('Terjadi gangguan koneksi atau sesi. Muat ulang halaman dan coba lagi.',true)}finally{busy=false;submit.disabled=false;logout.disabled=false}}
form.addEventListener('submit',e=>{e.preventDefault();run(async()=>{message('Memeriksa akun...');const {error}=await client.auth.signInWithPassword({email:$('email').value.trim(),password:$('password').value});$('password').value='';if(error){message('Login gagal. Periksa email dan password akun admin.',true);return}await check()})});
logout.addEventListener('click',()=>run(async()=>{workspace.hidden=true;const {error}=await client.auth.signOut({scope:'local'});if(error){message('Logout gagal. Coba kembali.',true);return}render(false,false);form.reset();message('Logout berhasil.');}));
(async()=>{try{const {createClient}=await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.89.0/+esm');client=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});await check();client.auth.onAuthStateChange((event)=>{if(event==='SIGNED_OUT'){render(false,false);message('Sesi berakhir. Silakan login kembali.')}else if(event==='TOKEN_REFRESHED'&&!busy){setTimeout(()=>run(check),0)}})}catch(e){render(false,false);form.hidden=true;message('Koneksi Supabase gagal dimuat. Muat ulang halaman.',true)}})();