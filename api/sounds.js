module.exports=async function(req,res){
if(req.method!=='GET')return res.status(405).json({error:'GET required'});
const token=process.env.FREESOUND_API_KEY;
if(!token)return res.status(503).json({error:'Sound library not configured. Set FREESOUND_API_KEY in Vercel.'});
const q=String(req.query.q||'').trim(),page=Number(req.query.page||1);
if(!q||q.length>100||!Number.isInteger(page)||page<1||page>100)return res.status(400).json({error:'Invalid search'});
try{
const params=new URLSearchParams({query:q,page:String(page),page_size:'30',filter:'license:"Creative Commons 0" duration:[0.1 TO 30]',fields:'id,name,url,previews,duration,license',sort:'score'});
const upstream=await fetch('https://freesound.org/apiv2/search/text/?'+params,{headers:{Authorization:'Token '+token},signal:AbortSignal.timeout(9000)});
if(!upstream.ok)return res.status(upstream.status===429?429:502).json({error:upstream.status===429?'Search limit reached. Try later.':upstream.status===401?'Freesound key invalid.':'Sound provider unavailable (HTTP '+upstream.status+').'});
const data=await upstream.json();
const results=(data.results||[]).filter(x=>x.previews?.['preview-hq-mp3']&&/creativecommons.org\/publicdomain\/zero\//.test(x.license||'')).map(x=>({title:x.name.replace(/\.[^.]+$/,''),mp3:x.previews['preview-hq-mp3'],url:x.url,license:'CC0',duration:x.duration,ext:'mp3',mime:'audio/mpeg'}));
res.setHeader('Cache-Control','public, s-maxage=120');
return res.status(200).json({results,next:!!data.next});
}catch{return res.status(502).json({error:'Sound provider connection failed.'})}
};