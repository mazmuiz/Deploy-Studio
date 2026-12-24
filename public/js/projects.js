const db=new Promise((ok,no)=>{const r=indexedDB.open('studio',1);r.onupgradeneeded=()=>r.result.createObjectStore('p',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,fn)=>{const t=(await db).transaction('p',mode),r=fn(t.objectStore('p'));return new Promise((ok,no)=>{t.oncomplete=()=>ok(r.result);t.onerror=()=>no(t.error)})};
let projects=[];
const OK=/\.(html?|css|js|mjs|json|txt|xml|svg|png|jpe?g|gif|webp|ico|woff2?|ttf|pdf|mp4|webm|map|webmanifest)$/i;
async function add(list){try{
 let files=[];
 for(const f of list){
  if(/\.zip$/i.test(f.name)){if(f.size>5e7)throw Error('ZIP maksimal 50 MB');const z=await JSZip.loadAsync(f);for(const e of Object.values(z.files))if(!e.dir)files.push({path:e.name,data:await e.async('blob')})}
  else files.push({path:f.name,data:f});
 }
 files=files.filter(f=>!/(^|\/)(\.|__MACOSX|node_modules)/.test(f.path));
 const root=files[0]?.path.split('/')[0]+'/';if(files.every(f=>f.path.startsWith(root)))files.forEach(f=>f.path=f.path.slice(root.length));
 const bad=files.find(f=>!OK.test(f.path)||f.data.size>4e6||f.path.includes('..'));
 if(bad)throw Error('File ditolak (tipe atau ukuran > 4 MB): '+bad.path);
 if(!files.some(f=>f.path==='index.html'||f.path==='package.json'))throw Error('Butuh index.html atau package.json di root');
 const name=prompt('Nama proyek',list[0].name.replace(/\.\w+$/,''));if(!name)return;
 await tx('readwrite',s=>s.put({id:crypto.randomUUID(),name:slug(name),files,at:Date.now(),history:[]}));await render();
}catch(e){alert(e.message)}}
const slug=n=>n.toLowerCase().replace(/[^a-z0-9._-]+/g,'-').replace(/-{3,}/g,'--').slice(0,90);
async function render(){
 projects=(await tx('readonly',s=>s.getAll())).sort((a,b)=>b.at-a.at);
 const q=$('search').value.toLowerCase();
 $('list').innerHTML=projects.filter(p=>p.name.includes(q)).map(p=>`<div class="card wide" data-id="${p.id}"><h2>${esc(p.name)}</h2><p>${p.files.length} file, ${p.history.length} deployment, ${new Date(p.at).toLocaleDateString('id')}</p>${['deploy:Deploy','view:Pratinjau','rename:Ubah nama','del:Hapus'].map(a=>{const[k,l]=a.split(':');return`<button class="btn" data-a="${k}">${l}</button>`}).join(' ')}</div>`).join('')||'<p class="wide">Belum ada proyek. Unggah file di atas.</p>';
 $('nP').textContent=projects.length;
 $('recent').innerHTML=projects.slice(0,4).map(p=>`<div class="row"><span>${esc(p.name)}</span><a href="#projects">Deploy cepat</a></div>`).join('')||'<a href="#projects">Unggah proyek pertama</a>';
 const e=await navigator.storage?.estimate();if(e)$('store').textContent=(e.usage/1e6).toFixed(1)+' MB';
}
async function preview(p){
 const get=n=>p.files.find(f=>f.path===n.replace(/^\.?\//,''));
 const doc=new DOMParser().parseFromString(await get('index.html')?.data.text()||'Tidak ada index.html','text/html');
 for(const el of doc.querySelectorAll('link[rel=stylesheet],script[src]')){const f=get(el.getAttribute('href')||el.getAttribute('src'));if(!f)continue;const n=doc.createElement(el.tagName==='LINK'?'style':'script');n.textContent=await f.data.text();if(el.defer||el.type==='module')doc.body.append(n),el.remove();else el.replaceWith(n)}
 $('frame').srcdoc=doc.documentElement.outerHTML;$('pv').hidden=false;$('pv').scrollIntoView();
}
$('list').onclick=async e=>{const a=e.target.dataset.a;if(!a)return;const p=projects.find(x=>x.id===e.target.closest('[data-id]').dataset.id);
 if(a==='view')return preview(p);
 if(a==='deploy')return deploy(p,e.target);
 if(a==='rename'){const n=prompt('Nama baru',p.name);if(!n)return;p.name=slug(n);await tx('readwrite',s=>s.put(p))}
 if(a==='del'){if(!confirm('Hapus proyek dari browser ini?'))return;await tx('readwrite',s=>s.delete(p.id))}
 render()};
$('pick').onchange=e=>{add([...e.target.files]);e.target.value=''};
$('search').oninput=render;
['dragover','dragleave','drop'].forEach(t=>$('drop').addEventListener(t,e=>{e.preventDefault();$('drop').classList.toggle('over',t==='dragover');if(t==='drop')add([...e.dataTransfer.files])}));
render();
