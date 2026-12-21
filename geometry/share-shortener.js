/* One-click optional shortening; the portable drawing is never truncated. */
((root,factory)=>{
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.GeometryShareShortener=api;
})(globalThis,()=>{
 const limit=8192,isGdLimit=5000;
 async function shorten(value,{signal,request=fetch}={}){
  if(typeof value!=='string'||value.length>limit)throw Error('Odkaz přesahuje limit služby (8 192 znaků).');
  let original;
  try{original=new URL(value);}catch{throw Error('Odkaz není platný.');}
  if(original.protocol!=='https:'||original.username||original.password||!['/math/geometry/','/math/geometry/index.html'].includes(original.pathname)||
     !/^#g2=[zj][A-Za-z0-9_-]+$/.test(original.hash))throw Error('Zkrátit lze jen platný odkaz na nákres.');
  const opts={headers:{Accept:'application/json'},credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal};
  async function json(url,body){
   // A URL-encoded POST is CORS-safelisted. Unlike a JSON POST it needs
   // no OPTIONS request, which a school network can refuse independently.
   const response=await request(url,body?{...opts,method:'POST',body:new URLSearchParams(body)}:opts);
   if(response.status===429)throw Error('Zkracovač má právě vyčerpaný limit. Dlouhý odkaz funguje dál.');
   if(!response.ok)throw Error('Služba odkaz nezkrátila. Dlouhý odkaz funguje dál.');
   return response.json();
  }
  let short,destination;
  if(value.length<=isGdLimit){
   const made=await json('https://is.gd/create.php',{format:'json',url:value});
   short=made?.shorturl;
   if(typeof short==='string'&&/^https:\/\/is\.gd\/[A-Za-z0-9_]{1,30}$/.test(short)){
    const lookup=new URL('https://is.gd/forward.php');
    lookup.search=new URLSearchParams({format:'json',shorturl:short}).toString();
    destination=(await json(lookup.href))?.url;
   }
  }else{
   const made=await json('https://spoo.me/',{url:value});
   if(typeof made?.short_url==='string'&&/^https?:\/\/spoo\.me\/[A-Za-z0-9_-]{1,32}$/.test(made.short_url))short=made.short_url.replace(/^http:/,'https:');
   destination=made?.original_url;
  }
  if(destination!==value||typeof short!=='string'||short.length>=value.length)
   throw Error('Služba nevrátila odkaz na celý nákres. Dlouhý odkaz funguje dál.');
  return short;
 }
 return {shorten,limit};
});
