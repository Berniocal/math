const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('./share-shortener.js');
const original='https://bernio.cz/math/geometry/#g2=zTestPortablePayload_1234';
const alias='https://is.gd/example123';
const ok=answer=>({ok:true,status:200,json:async()=>answer});
test('is.gd shortening needs no browser preflight and verifies the returned original',async()=>{
 const signal=new AbortController().signal;
 const calls=[];
 const result=await S.shorten(original,{signal,request:async(url,opts)=>{
  calls.push(opts.method||'GET');assert.equal(opts.signal,signal);
  assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');assert.equal(opts.referrerPolicy,'no-referrer');
  assert.equal(opts.headers['Content-Type'],undefined);
  if(opts.body){
   assert.equal(url,'https://is.gd/create.php'); assert.ok(opts.body instanceof URLSearchParams);
   assert.equal(opts.body.get('url'),original);return ok({shorturl:alias});
  }
  assert.equal(new URL(url).searchParams.get('shorturl'),alias);return ok({url:original});
 }});
 assert.equal(result,alias);assert.deepEqual(calls,['POST','GET']);
});
test('long links use the same simple form transport with the larger provider',async()=>{
 const value=original+'x'.repeat(6500);
 const result=await S.shorten(value,{request:async(url,opts)=>{
  assert.equal(url,'https://spoo.me/');assert.equal(opts.method,'POST');
  assert.equal(opts.body.get('url'),value);
  return ok({original_url:value,short_url:'http://spoo.me/example123'});
 }});
 assert.equal(result,'https://spoo.me/example123');
});
test('rejects invalid drawing or overlong data without any external request',async()=>{
 for(const bad of [original+'x'.repeat(S.limit),'javascript:alert(1)','http://bernio.cz/math/geometry/#g2=zabc','https://bernio.cz/math/geometry/#other','https://user@bernio.cz/math/geometry/#g2=zabc']){
  await assert.rejects(S.shorten(bad,{request:async()=>assert.fail('unexpected request')}),/limit|platn/);
 }
});
test('an untrusted short link or changed fragment is rejected, and quota is recoverable',async()=>{
 for(const response of [ok({shorturl:'https://is.gd.evil.org/wrong'}),{ok:false,status:429}]){
  await assert.rejects(S.shorten(original,{request:async()=>response}),/dlouhý odkaz funguje dál/i);
 }
 await assert.rejects(S.shorten(original,{request:async(u,o)=>o.body?ok({shorturl:alias}):ok({url:original.split('#')[0]})}),/dlouhý odkaz funguje dál/i);
});
