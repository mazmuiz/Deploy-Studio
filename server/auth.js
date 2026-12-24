const crypto=require('crypto');
const key=()=>{const s=process.env.SESSION_SECRET;if(!s||s.length<32)throw Error('SESSION_SECRET minimal 32 karakter');return crypto.createHash('sha256').update(s).digest()};
const seal=o=>{const iv=crypto.randomBytes(12),c=crypto.createCipheriv('aes-256-gcm',key(),iv),d=Buffer.concat([c.update(JSON.stringify(o)),c.final()]);return Buffer.concat([iv,c.getAuthTag(),d]).toString('base64url')};
const open=t=>{try{const b=Buffer.from(t,'base64url'),d=crypto.createDecipheriv('aes-256-gcm',key(),b.subarray(0,12));d.setAuthTag(b.subarray(12,28));const o=JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]));return o.exp>Date.now()?o:null}catch{return null}};
const read=(req,n)=>(req.headers.cookie||'').split('; ').find(c=>c.startsWith(n+'='))?.slice(n.length+1);
const opts=ms=>({httpOnly:true,sameSite:'lax',secure:(process.env.APP_URL||'').startsWith('https'),path:'/',maxAge:ms});
function routes(app){
 app.get('/api/auth/login',(req,res)=>{const state=crypto.randomBytes(16).toString('hex');res.cookie('state',state,opts(6e5));res.redirect(`https://vercel.com/integrations/${process.env.VERCEL_INTEGRATION_SLUG}/new?state=${state}`)});
 app.get('/api/auth/callback',async(req,res)=>{try{
  const {code,state}=req.query;if(!code||!state||state!==read(req,'state'))throw Error('state tidak cocok');
  const r=await fetch('https://api.vercel.com/v2/oauth/access_token',{method:'POST',body:new URLSearchParams({client_id:process.env.VERCEL_CLIENT_ID,client_secret:process.env.VERCEL_CLIENT_SECRET,code,redirect_uri:process.env.APP_URL+'/api/auth/callback'})});
  const j=await r.json();if(!r.ok||!j.installation_id)throw Error(j.error_description||'Pertukaran code gagal');
  res.cookie('session',seal({iid:j.installation_id,team:j.team_id||null,exp:Date.now()+6048e5}),opts(6048e5));res.clearCookie('state');res.redirect('/dashboard.html');
 }catch(e){res.redirect('/?error='+encodeURIComponent(e.message))}});
 app.post('/api/auth/logout',(req,res)=>{res.clearCookie('session');res.json({ok:true})});
}
const guard=(req,res,next)=>{req.session=open(read(req,'session')||'');if(!req.session)return res.status(401).json({error:'Silakan login'});if(req.method!=='GET'&&req.headers['x-app']!=='1')return res.status(403).json({error:'Permintaan ditolak'});next()};
module.exports={routes,guard};
