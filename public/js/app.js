const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
async function api(path,opt={}){const r=await fetch('/api'+path,{...opt,headers:{'x-app':'1',...opt.headers}});const j=await r.json().catch(()=>({}));if(r.status===401){location.href='/?error='+encodeURIComponent(j.error);}if(!r.ok)throw Error(j.error||'Error '+r.status);return j}
function route(){const id=location.hash.slice(1)||'home';document.querySelectorAll('section').forEach(s=>s.hidden=s.id!==id);document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+id))}
addEventListener('hashchange',route);route();
document.documentElement.className=localStorage.theme||'';
$('theme').onclick=()=>localStorage.theme=document.documentElement.classList.toggle('light')?'light':'';
$('target').value=localStorage.target||'preview';$('target').onchange=e=>localStorage.target=e.target.value;
$('logout').onclick=async()=>{await api('/auth/logout',{method:'POST'});location.href='/'};
api('/me').then(m=>$('account').textContent=$('conn').textContent=`Vercel terhubung${m.user?' sebagai '+m.user:''}${m.team?' (tim)':''}`).catch(e=>$('account').textContent=$('conn').textContent=e.message);
