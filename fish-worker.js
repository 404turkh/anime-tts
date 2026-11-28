// Server-side Fish Audio handler for the separate Harambro Studio Worker.
// Never put the provider key or Studio password into Git or frontend code.
export async function fishTTS(request,env){
 const json=(error,status)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
 if(request.method!=='POST')return json('Method not allowed',405);
 if(request.headers.get('Origin')!=='https://harambro5.com')return json('Forbidden',403);
 if(!env.FISH_API_KEY||!env.STUDIO_ACCESS_PASSWORD)return json('Studio is not configured',503);
 const supplied=request.headers.get('X-Studio-Password')||'';
 if(!supplied||supplied.length>128)return json('Incorrect Studio password',401);
 const encoder=new TextEncoder(),hash=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(s)));
 const [a,b]=await Promise.all([hash(supplied),hash(env.STUDIO_ACCESS_PASSWORD)]);let diff=0;for(let i=0;i<a.length;i++)diff|=a[i]^b[i];if(diff)return json('Incorrect Studio password',401);
 if(!request.headers.get('Content-Type')?.startsWith('application/json'))return json('Invalid request',415);
 const raw=await request.text();if(raw.length>12000)return json('Request too large',413);
 let p;try{p=JSON.parse(raw);}catch{return json('Invalid JSON',400);}
 const text=typeof p?.text==='string'?p.text.trim():'';
 if(!text||text.length>2000)return json('Enter 1–2000 characters',400);
 try{
  const upstream=await fetch('https://api.fish.audio/v1/tts',{method:'POST',headers:{Authorization:'Bearer '+env.FISH_API_KEY,'Content-Type':'application/json',model:'s2.1-pro-free'},body:JSON.stringify({text,reference_id:'0dfcb12204c54dd6beb2d7f89822e76e',format:'mp3'}),redirect:'manual'});
  if(upstream.status>=300&&upstream.status<400)return json('Fish Audio returned an unexpected redirect (HTTP '+upstream.status+').',502);
  if(!upstream.ok){const messages={401:'Fish Audio API key rejected.',402:'Free model is unavailable for this account; no paid fallback enabled.',403:'Voice or free model access denied.',429:'Fish Audio rate limit reached.'};return json(messages[upstream.status]||('Fish Audio returned HTTP '+upstream.status),upstream.status>=400&&upstream.status<=599?upstream.status:502);}
  const type=upstream.headers.get('Content-Type')||'';if(!type.includes('audio/')&&!type.includes('application/octet-stream'))return json('Unexpected Fish Audio response',502);
  return new Response(upstream.body,{headers:{'Content-Type':'audio/mpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
 }catch(e){console.error('Fish Audio transport failure',e?.name||'Error');return json('Fish Audio connection failed ('+(e?.name==='TypeError'?'network or request error':'transport error')+').',502);}
}
