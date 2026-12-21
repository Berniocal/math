/* Explicit, optional short aliases for portable Geometry links. */
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.GeometryShareShortener=api;
})(globalThis,()=>{
 const limit=8192,endpoint='https://spoo.me/api/v1/shorten';
 async function shorten(value,{signal,request=fetch}={}){
  if(typeof value!=='string'||value.length>limit)throw Error('Odkaz přesahuje limit služby (8 192 znaků).');
  let original;
  try{original=new URL(value);}catch{throw Error('Odkaz není platný.');}
  if(original.protocol!=='https:'||original.username||original.password||!['/math/geometry/','/math/geometry/index.html'].includes(original.pathname)||
     !/^#g2=[zj][A-Za-z0-9_-]+$/.test(original.hash))throw Error('Zkrátit lze jen platný odkaz na nákres.');
  const result=await request(endpoint,{
   method:'POST',headers:{Accept:'application/json','Content-Type':'application/json'},
   body:JSON.stringify({long_url:value}),credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal
  });
  if(result.status===429)throw Error('Služba má právě vyčerpaný limit. Dlouhý odkaz funguje dál.');
  if(!result.ok)throw Error('Služba odkaz nezkrátila. Dlouhý odkaz funguje dál.');
  const answer=await result.json(),short=answer?.short_url;
  if(answer?.long_url!==value||typeof short!=='string'||!/^https:\/\/spoo\.me\/[A-Za-z0-9_-]{1,32}$/.test(short)||short.length>=value.length)
   throw Error('Služba nevrátila odkaz na celý nákres. Dlouhý odkaz funguje dál.');
  return short;
 }
 return {shorten,limit};
});
