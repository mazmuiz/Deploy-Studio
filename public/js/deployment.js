let current,timer;
const END=['READY','ERROR','CANCELED'];
const say=t=>$('status').textContent=t;
async function deploy(p,btn){
 const target=$('target').value;
 if(!confirm(`Deploy "${p.name}" sebagai ${target}?`))return;
 btn.disabled=true;location.hash='deploys';clearTimeout(timer);current=null;$('log').textContent='';$('result').innerHTML='';
 try{
  const files=[];
  for(const[i,f]of p.files.entries()){say(`Mengunggah ${i+1}/${p.files.length}: ${f.path}`);$('bar').value=(i+1)/p.files.length*60;const r=await api('/files',{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:f.data});files.push({file:f.path,...r})}
  const d=await api('/deployments',post({name:p.name,files,target,build:p.files.some(f=>f.path==='package.json')}));
  p.history.push(d.id);await tx('readwrite',s=>s.put(p));render();watch(d.id);
 }catch(e){say('Gagal: '+e.message)}finally{btn.disabled=false}
}
const post=b=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});
async function watch(id){
 clearTimeout(timer);current=id;
 try{
  const d=await api('/deployments/'+id);if(current!==id)return;
  const s=d.readyState,done=END.includes(s);
  say(s==='READY'?'✅ Deployment berhasil':s==='ERROR'?'❌ '+(d.errorMessage||'Deployment gagal'):'Status: '+s);
  $('bar').value=done?100:80;$('cancel').hidden=done;
  const ev=await api(`/deployments/${id}/logs`).catch(e=>[{text:'Log belum tersedia: '+e.message}]);if(current!==id)return;
  $('log').textContent=(Array.isArray(ev)?ev:[]).map(x=>x.text||x.payload?.text).filter(Boolean).join('\n');$('log').scrollTop=1e9;
  $('result').innerHTML=`<p>${esc(d.name)}<br>ID: ${esc(d.id)}<br>${new Date(d.createdAt).toLocaleString('id')}</p>${s==='READY'?`<a href="https://${esc(d.url)}" target="_blank" rel="noopener">https://${esc(d.url)}</a>`:''}`;
  if(done)history_();else timer=setTimeout(watch,3000,id);
 }catch(e){say(e.message+' (mencoba lagi)');if(current===id)timer=setTimeout(watch,8000,id)}
}
async function history_(){
 try{
  const{deployments:d}=await api('/deployments');const st=x=>x.readyState||x.state;
  $('nOk').textContent=d.filter(x=>st(x)==='READY').length;$('nErr').textContent=d.filter(x=>st(x)==='ERROR').length;
  const days=[...Array(7)].map((_,i)=>{const day=new Date(Date.now()-(6-i)*864e5).toDateString();return d.filter(x=>new Date(x.created).toDateString()===day).length});
  $('chart').innerHTML=days.map(n=>`<div style="height:${n/Math.max(1,...days)*100}%">${n||''}</div>`).join('');
  $('history').innerHTML=d.map(x=>`<div class="row"><span>${esc(x.name)}, ${esc(st(x))}, ${esc(x.target||'preview')}<br>${new Date(x.created).toLocaleString('id')}</span><button class="btn" data-log="${esc(x.uid)}">Log</button><button class="btn" data-re="${esc(x.uid)}" data-name="${esc(x.name)}" data-target="${esc(x.target||'preview')}">Redeploy</button></div>`).join('')||'<p>Belum ada deployment.</p>';
 }catch(e){$('history').textContent=e.message}
}
$('history').onclick=async e=>{const{log,re,name,target}=e.target.dataset;try{
 if(log)watch(log);
 if(re&&confirm(`Redeploy ${name} (${target})?`)){e.target.disabled=true;watch((await api('/deployments',post({deploymentId:re,name,target}))).id)}
 if(log||re)scrollTo(0,0)}catch(x){say(x.message)}};
$('cancel').onclick=async()=>{try{await api(`/deployments/${current}/cancel`,{method:'PATCH'});watch(current)}catch(e){say(e.message)}};
$('copy').onclick=()=>navigator.clipboard.writeText($('log').textContent).then(()=>say('Log disalin'));
$('reload').onclick=history_;history_();
