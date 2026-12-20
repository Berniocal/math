/* Plain-text annotations with explicit, safe formatting and vector layout. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.GeometryNotes=api;})(typeof globalThis==='object'?globalThis:this,function(){
'use strict';
const maxText=2000,maxNotes=45;
const clean=text=>String(text).replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b-\u001f]/g,'').slice(0,maxText);
const color=(value,fallback)=>typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value)?value:fallback;
const bounded=(value,min,max,fallback)=>Number.isFinite(Number(value))&&String(value).trim()!==''?Math.min(max,Math.max(min,Number(value))):fallback;
const style=(r={})=>({size:bounded(r.size,10,52,16),color:color(r.color,'#17263e'),bold:r.bold===true,...(r.italic===true?{italic:true}:{}),script:r.script==='sup'||r.script==='sub'?r.script:''});
function tokens(runs){
 const out=[];
 for(const raw of Array.isArray(runs)?runs:[]){if(typeof raw?.text!=='string')continue;
  const s=style(raw),key=JSON.stringify(s);
  for(const char of clean(raw.text)){out.push({char,...s,key});if(out.length>=maxText)return out;}
 }
 return out;
}
function runsFrom(chars){
 const rows=[];let prior=null;
 for(const {char,key,...s} of chars){if(key===prior)rows.at(-1).text+=char;else{rows.push({text:char,...s});prior=key;}}
 return rows;
}
function formatAt(runs,start,end=start){
 const chars=tokens(runs),lo=Math.min(start,end),hi=Math.max(start,end);
 let offset=0,previous=null;
 for(const c of chars){
  const next=offset+c.char.length;
  if(lo===hi?next>lo:offset<hi&&next>lo)return style(lo===hi?previous||c:c);
  previous=c;offset=next;
 }
 return style(previous||undefined);
}
function updateText(runs,text,edit){
 const next=[...clean(text)],old=tokens(runs);let first=0,tail=0;
 const prior=old.map(c=>c.char).join(''),after=next.join('');
 if(prior===after)return runs;
 // A beforeinput selection disambiguates edits beside repeated characters
 // with different styles. Fall back for IME corrections or native undo.
 if(edit&&edit.start===edit.end&&prior.length>after.length&&edit.type?.startsWith('delete')){
  const count=prior.length-after.length;
  edit=edit.type.endsWith('Backward')?{...edit,start:Math.max(0,edit.start-count)}:{...edit,end:Math.min(prior.length,edit.end+count)};
 }
 if(edit&&after.startsWith(prior.slice(0,edit.start))&&after.endsWith(prior.slice(edit.end))&&after.length>=prior.length-(edit.end-edit.start)){
  first=[...prior.slice(0,edit.start)].length;tail=[...prior.slice(edit.end)].length;
 }else{
  while(first<old.length&&first<next.length&&old[first].char===next[first])first++;
  while(tail<old.length-first&&tail<next.length-first&&old[old.length-1-tail].char===next[next.length-1-tail])tail++;
 }
 const s=style(edit?.style||old[first-1]||old[first]),key=JSON.stringify(s);
 return runsFrom([...old.slice(0,first),...next.slice(first,next.length-tail).map(char=>({char,...s,key})),...old.slice(old.length-tail)]);
}
function format(runs,start,end,change){
 const chars=tokens(runs),lo=Math.min(start,end),hi=Math.max(start,end);
 if(lo===hi)return runs;
 let offset=0;
 const selected=chars.filter(c=>{const left=offset;offset+=c.char.length;return left<hi&&offset>lo;});
 if(!selected.length)return runs;
 const patch=typeof change==='function'?change(selected):change;
 for(const c of selected){const next=style({...c,...patch});Object.assign(c,next,{key:JSON.stringify(next)});}
 return runsFrom(chars);
}
function box(raw={}){
 return {width:bounded(raw.width,90,760,300),height:bounded(raw.height,24,600,36),
  background:color(raw.background,null),borderWidth:bounded(raw.borderWidth,0,10,0),
  borderColor:color(raw.borderColor,'#637592')};
}
function valid(notes){
 return Array.isArray(notes)&&notes.length<=maxNotes&&notes.every(n=>n&&/^n\d{1,9}$/.test(n.id)&&[n.x,n.y].every(v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<1e7)&&
  typeof n.left==='boolean'&&Array.isArray(n.runs)&&n.runs.length<=maxText&&n.runs.every(r=>typeof r?.text==='string')&&
  n.runs.reduce((sum,r)=>sum+r.text.length,0)<=maxText)&&new Set(notes.map(n=>n.id)).size===notes.length;
}
function normalize(notes){return Array.isArray(notes)?notes.map(n=>({...box(n),id:n.id,x:n.x,y:n.y,left:n.left,runs:runsFrom(tokens(n.runs))})):[];}
function layout(note,width,measure){
 const chars=tokens(note.runs),lines=[];let line=[],lineWidth=0;
 const advance=c=>measure(c.char==='\t'?'    ':c.char,c.font,c.bold,c.italic);
 function push(row){lines.push(row);}
 for(const raw of chars){
  if(raw.char==='\n'){push(line);line=[];lineWidth=0;continue;}
  const c={...raw,char:raw.char==='\t'?'    ':raw.char,font:raw.script?raw.size*.72:raw.size};
  c.width=advance(c);
  if(line.length&&lineWidth+c.width>width){
   let boundary=line.length;while(boundary&& !/^\s+$/.test(line[boundary-1].char))boundary--;
   if(boundary){push(line.slice(0,boundary-1));line=line.slice(boundary);lineWidth=line.reduce((s,x)=>s+x.width,0);}
   else{push(line);line=[];lineWidth=0;}
   if(lineWidth+c.width>width&&line.length){push(line);line=[];lineWidth=0;}
   if(!line.length&&/^\s+$/.test(c.char))continue;
  }
  line.push(c);lineWidth+=c.width;
 }
 push(line);const fragments=[];let y=0;
 for(const row of lines){
  const px=row.reduce((n,c)=>Math.max(n,c.size),16),baseline=y+px;
  let last=null,x=0;
  for(const c of row){
   if(last?.key===c.key)last.text+=c.char;
   else{last={key:c.key,x,y:baseline+(c.script==='sup'?-c.size*.32:c.script==='sub'?c.size*.23:0),text:c.char,font:c.font,bold:c.bold,color:c.color,...(c.italic?{italic:true}:{})};fragments.push(last);}
   x+=c.width;
  }
  y+=px*1.35;
 }
 return {fragments,height:y};
}
return {maxText,maxNotes,clean,style,formatAt,updateText,format,box,valid,normalize,layout};
});
