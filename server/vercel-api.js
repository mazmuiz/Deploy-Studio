const cache=new Map();
async function token(iid){
 const c=cache.get(iid);if(c&&c.exp>Date.now()+3e5)return c.t;
 const basic=Buffer.from(process.env.VERCEL_CLIENT_ID+':'+process.env.VERCEL_CLIENT_SECRET).toString('base64');
 const r=await fetch('https://api.vercel.com/v2/oauth/access_token',{method:'POST',headers:{Authorization:'Basic '+basic},body:new URLSearchParams({grant_type:'client_credentials',installation_id:iid})});
 const j=await r.json();if(!r.ok)throw Object.assign(Error(j.error_description||j.error||'Gagal mengambil token'),{status:401});
 cache.set(iid,{t:j.access_token,exp:Date.now()+j.expires_in*1000});return j.access_token;
}
async function vercel(s,path,{method='GET',body,headers={}}={}){
 const u=new URL('https://api.vercel.com'+path);if(s.team)u.searchParams.set('teamId',s.team);
 const r=await fetch(u,{method,body,headers:{Authorization:'Bearer '+await token(s.iid),...headers}});
 const j=await r.json().catch(()=>({}));
 if(!r.ok)throw Object.assign(Error(j.error?.message||'Vercel API '+r.status),{status:r.status});
 return j;
}
module.exports=vercel;
