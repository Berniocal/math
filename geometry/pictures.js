/* Local raster pictures in editable drawings. No external or active SVG source. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryPictures=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const maxPictures=6,maxSourceLength=190000,maxFileBytes=20*1024*1024;
const finite=v=>typeof v==='number'&&Number.isFinite(v);
function valid(list){
 return Array.isArray(list)&&list.length<=maxPictures&&new Set(list.map(p=>p?.id)).size===list.length&&list.every(p=>p&&/^i[1-9]\d{0,7}$/.test(p.id)&&
  [p.x,p.y].every(v=>finite(v)&&Math.abs(v)<1e7)&&finite(p.width)&&p.width>=.001&&p.width<=2000&&finite(p.height)&&p.height>0&&p.height<=5000&&
  typeof p.name==='string'&&p.name.length<=100&&typeof p.src==='string'&&p.src.length<=maxSourceLength&&
  /^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(p.src));
}
function normalize(list){return Array.isArray(list)?list.map(({id,x,y,width,height,name,src})=>({id,x,y,width,height,name,src})):[];}
function resized(p,width){const ratio=p.height/p.width,w=Math.max(.001,Math.min(2000,5000/ratio,width));return {width:w,height:w*ratio};}
async function fromFile(file){
 if(!file?.size||file.size>maxFileBytes||!/^(image\/(jpeg|png|webp))?$/.test(file.type)||(!file.type&&!/\.(jpe?g|png|webp)$/i.test(file.name)))
  throw Error('Vyber obrázek JPG, PNG nebo WebP do 20 MB.');
 const url=URL.createObjectURL(file),img=new Image();
 try{
  img.src=url;await img.decode();
  if(!img.naturalWidth||!img.naturalHeight||img.naturalWidth*img.naturalHeight>44000000)throw Error('Obrázek je příliš velký.');
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
  for(const max of [1200,960,760,560,400]){
   const factor=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight));
   canvas.width=Math.max(1,Math.round(img.naturalWidth*factor));canvas.height=Math.max(1,Math.round(img.naturalHeight*factor));
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
   const src=canvas.toDataURL('image/jpeg',.84);
   if(src.length<=maxSourceLength)return {src,name:String(file.name).slice(0,100),ratio:canvas.height/canvas.width};
  }
  throw Error('Obrázek se nepodařilo zmenšit.');
 }finally{URL.revokeObjectURL(url);}
}
return {valid,normalize,resized,fromFile,maxPictures};
});
