const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('./share-shortener.js');
const original='https://bernio.cz/math/geometry/#g2=zTestPortablePayload_1234';
const alias='https://spoo.me/example123';
const ok=(short=alias,long=original)=>({ok:true,status:201,json:async()=>({short_url:short,long_url:long})});
test('portable drawing data is sent only in the explicitly called shortening POST',async()=>{
 const signal=new AbortController().signal;
 const result=await S.shorten(original,{signal,request:async(url,opts)=>{
  assert.equal(url,'https://spoo.me/api/v1/shorten');assert.equal(opts.signal,signal);
  assert.deepEqual(JSON.parse(opts.body),{long_url:original});
  assert.equal(opts.method,'POST');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');assert.equal(opts.referrerPolicy,'no-referrer');
  return ok();
 }});
 assert.equal(result,alias);
});
test('rejects invalid drawing or overlong data without any external request',async()=>{
 for(const bad of [original+'x'.repeat(S.limit),'javascript:alert(1)','http://bernio.cz/math/geometry/#g2=zabc','https://bernio.cz/math/geometry/#other','https://user@bernio.cz/math/geometry/#g2=zabc']){
  await assert.rejects(S.shorten(bad,{request:async()=>assert.fail('unexpected request')}),/limit|platn/);
 }
});
test('an untrusted short link or changed fragment is rejected, and quota is recoverable',async()=>{
 for(const response of [ok('https://spoo.me.evil.org/wrong'),ok(alias,original.split('#')[0]),{ok:false,status:429}]){
  await assert.rejects(S.shorten(original,{request:async()=>response}),/dlouhý odkaz funguje dál/i);
 }
});
