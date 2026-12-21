/* Copyright 2026 SimBizz. Licensed under Apache-2.0. */
import { TYPES, BLOCKS, makeDocument, makePage, makeBlock, load, save, encode, decode, chartRows, validImage } from './model.js';
const $ = s=>document.querySelector(s);
const main=$('#main'), nav=$('#nav'), status=$('#status');
const icons={home:'⌂',document:'▤',grid:'▦',presentation:'▣',notebook:'▧',report:'▥',planner:'✓'};
const descriptions={document:'Letters, articles and structured documents',grid:'Workbooks, formulas and GridMD source',presentation:'Slide decks and presentation mode',notebook:'Organize notes into pages',report:'Combine narrative, data and visuals',planner:'Simple task lists and checklists'};
let docs=[], storageOK=true, filter='home', current=null, pageIndex=0, preview=false, slideIndex=0;
try{docs=load(localStorage)}catch(e){storageOK=false;status.textContent='Workspace unavailable — export before closing';}
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function button(text,fn,cls='',label){const b=el('button',cls,text);b.type='button';if(label)b.setAttribute('aria-label',label);b.addEventListener('click',fn);return b;}
function field(value,label,change,opts={}){const f=el(opts.area?'textarea':'input',opts.cls);f.value=value;f.setAttribute('aria-label',label);if(opts.area)f.rows=opts.rows||3;f.maxLength=opts.max||100000;f.addEventListener('input',()=>change(f.value));return f;}
function persist(doc){if(doc)doc.modified=Date.now();if(!storageOK)return;try{save(localStorage,docs);status.textContent='Saved on this device'}catch{status.textContent='Local save failed — export your file';}}
function go(type){filter=type;current=null;preview=false;render();}
function openDoc(doc){current=doc;filter=doc.type;pageIndex=0;preview=false;render();}
function create(type){if(docs.length>=500){alert('Workspace limit reached. Export files before deleting old copies.');return;}const doc=makeDocument(type);docs.push(doc);persist(doc);openDoc(doc);}
function gridLink(cls,content){const a=el('a',cls,content);a.href='./index.html';return a;}
function renderNav(){nav.replaceChildren();for(const [key,label] of [['home','Home'],['document','Documents'],['grid','Spreadsheets'],['presentation','Presentations'],['notebook','Notebooks'],['report','Reports'],['planner','Planner']]){
  const b=key==='grid'?gridLink('',''):button('',()=>go(key),filter===key?'active':'');const icon=el('span','nav-icon',icons[key]);icon.setAttribute('aria-hidden','true');b.append(icon,el('span','',label));if(filter===key)b.setAttribute('aria-current','page');nav.append(b);
}}
function render(){renderNav();main.replaceChildren();if(current){preview?renderPreview():renderEditor()}else renderHome();}
function renderHome(){
 const head=el('div','page-head'), intro=el('div');intro.append(el('h1','',filter==='home'?'Your workspace':TYPES[filter]),el('p','',filter==='home'?'Create, organize and work locally.':descriptions[filter]));head.append(intro);
 if(filter!=='home')head.append(button('New '+({document:'document',presentation:'presentation',notebook:'notebook',report:'report',planner:'plan'}[filter]),()=>create(filter),'primary'));main.append(head);
 if(filter==='home'){const cards=el('div','cards');for(const key of ['document','grid','presentation','notebook','report','planner']){const c=key==='grid'?gridLink('card',''):button('',()=>create(key),'card');c.append(el('span','tile-icon',icons[key]),el('strong','',key==='grid'?'Spreadsheets':TYPES[key]),el('small','',descriptions[key]));cards.append(c)}main.append(cards);}
 const listHead=el('div','list-head'), files=el('div','files');listHead.append(el('h2','',filter==='home'?'Recent files':'Your files'),field('','Search files',v=>renderFiles(v),{max:200}));main.append(listHead,files);
 function renderFiles(q=''){files.replaceChildren();const matching=docs.filter(d=>(filter==='home'||d.type===filter)&&d.title.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>b.modified-a.modified);
 if(!matching.length){files.append(el('p','empty','No matching files. Create a new file to get started.'));return;}
 for(const d of matching){const row=el('div','file-row');const b=button('',()=>openDoc(d),'open');b.append(el('strong','',d.title||'Untitled'),el('small','',TYPES[d.type]+' · '+new Date(d.modified).toLocaleDateString()));row.append(el('span','tile-icon',icons[d.type]),b,button('Export',()=>download(d)),button('Delete',()=>{if(confirm('Delete this local file? Export a copy first if needed.')){docs=docs.filter(x=>x!==d);persist();renderFiles(q);}},'','Delete '+d.title));files.append(row)}}
 renderFiles();
}
function download(doc){try{const a=el('a');const url=URL.createObjectURL(new Blob([encode(doc)],{type:'application/json'}));a.href=url;a.download=(doc.title.replace(/[^\w -]/g,'_').slice(0,80)||'Untitled')+'.sboffice';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}catch(e){alert(e.message)}}
function move(arr,i,j){if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];}
function renderEditor(){
 const d=current,p=d.pages[pageIndex];const header=el('div','editor-top'), actions=el('div','editor-actions');
 header.append(field(d.title,'File title',v=>{d.title=v;persist(d)},{cls:'title-input',max:200}));
 actions.append(button('← Files',()=>go(d.type)),button('Export file',()=>download(d)),button(d.type==='presentation'?'Present':'Preview',()=>{preview=true;slideIndex=pageIndex;render()}),button('Print / PDF',()=>printDoc(d)));
 header.append(actions);main.append(header);
 const grid=el('div','editor-grid'),pages=el('div','pages');d.pages.forEach((item,i)=>pages.append(button(item.title||'Untitled',()=>{pageIndex=i;render()},'page-tab'+(i===pageIndex?' active':''))));
 const kind=d.type==='presentation'?'slide':d.type==='report'?'section':d.type==='planner'?'list':'page';
 pages.append(button('+ Add '+kind,()=>{if(d.pages.length>=100)return alert('Page limit reached');d.pages.push(makePage(d.type,d.pages.length+1));pageIndex=d.pages.length-1;persist(d);render()},'primary'));
 const paper=el('article','paper '+d.type), pageActions=el('div','tools');
 const pageTitle=field(p.title,'Page title',v=>{p.title=v;pages.children[pageIndex].textContent=v||'Untitled';persist(d)},{cls:'page-title',max:200});paper.append(pageTitle);
 const left=button('Move earlier',()=>{move(d.pages,pageIndex,pageIndex-1);pageIndex--;persist(d);render()});left.disabled=pageIndex===0;
 const right=button('Move later',()=>{move(d.pages,pageIndex,pageIndex+1);pageIndex++;persist(d);render()});right.disabled=pageIndex===d.pages.length-1;
 const del=button('Remove '+kind,()=>{if(confirm('Remove this '+kind+'?')){d.pages.splice(pageIndex,1);pageIndex=Math.max(0,pageIndex-1);persist(d);render()}});del.disabled=d.pages.length===1;
 pageActions.append(left,right,del);paper.append(pageActions);
 p.blocks.forEach((b,i)=>paper.append(editBlock(d,p,b,i)));
 const tools=el('div','tools');tools.append(el('span','muted','Insert:'));for(const k of BLOCKS[d.type])tools.append(button('+ '+k,()=>{if(p.blocks.length>=200)return alert('Block limit reached');p.blocks.push(makeBlock(k));persist(d);render()}));paper.append(tools);
 grid.append(pages,paper);main.append(grid);
}
function editBlock(d,p,b,i){
 const wrap=el('section','block '+b.kind),head=el('div','block-head'),ctrl=el('div','controls');head.append(el('span','',b.kind));
 const up=button('↑',()=>{move(p.blocks,i,i-1);persist(d);render()},'','Move block up');up.disabled=i===0;
 const down=button('↓',()=>{move(p.blocks,i,i+1);persist(d);render()},'','Move block down');down.disabled=i===p.blocks.length-1;
 ctrl.append(up,down,button('×',()=>{if(confirm('Remove this block?')){p.blocks.splice(i,1);persist(d);render()}},'','Remove block'));head.append(ctrl);wrap.append(head);
 const previewArea=el('div','preview');const refresh=()=>previewArea.replaceChildren(renderBlock(b,()=>{persist(d);refresh()}));
 if(b.kind==='image'){
   const f=el('input');f.type='file';f.accept='image/png,image/jpeg,image/webp,image/gif';f.setAttribute('aria-label','Upload image');f.addEventListener('change',()=>{const file=f.files[0];if(!file)return;if(file.size>1000000 || !/^image\/(png|jpeg|webp|gif)$/.test(file.type)){alert('Choose a PNG, JPEG, WebP or GIF under 1 MB.');return;}const reader=new FileReader();reader.onload=()=>{if(validImage(reader.result)){b.image=reader.result;persist(d);refresh()}else alert('Unsupported image')};reader.onerror=()=>alert('Could not read the image');reader.readAsDataURL(file)});
   wrap.append(f,field(b.caption,'Image caption / alternative text',v=>{b.caption=v;persist(d);refresh()},{max:500}),previewArea);refresh();return wrap;
 }
 const labels={text:'Text',heading:'Heading',list:'One list item per line',table:'Table (comma-separated rows)',chart:'Chart data (label,number per line)',diagram:'Diagram steps (one per line)',metric:'Metric label and value (two lines)',checklist:'Tasks (one per line)'};
 const label=labels[b.kind];const input=field(b.text,label,v=>{b.text=v;if(b.kind==='checklist')b.done=[];persist(d);refresh()},{area:true,rows:b.kind==='heading'?1:4});input.placeholder=label;wrap.append(input);
 if(!['text','heading'].includes(b.kind)){wrap.append(previewArea);refresh();}
 return wrap;
}
function renderBlock(b,onCheck){
 const div=el('div','rendered '+b.kind);const lines=b.text.split(/\r?\n/);
 if(b.kind==='heading')div.append(el('h2','',b.text));
 else if(b.kind==='text')div.append(el('p','',b.text));
 else if(b.kind==='list'){const ul=el('ul');lines.filter(Boolean).forEach(x=>ul.append(el('li','',x)));div.append(ul);}
 else if(b.kind==='image'){if(b.image&&validImage(b.image)){const img=el('img');img.src=b.image;img.alt=b.caption||'Document image';div.append(img);if(b.caption)div.append(el('p','muted',b.caption))}}
 else if(b.kind==='table'){const table=el('table');lines.slice(0,200).forEach(line=>{const tr=el('tr');line.split(',').slice(0,30).forEach(cell=>tr.append(el('td','',cell)));table.append(tr)});div.append(table);}
 else if(b.kind==='diagram'){const row=el('div','diagram');lines.filter(Boolean).forEach((x,i)=>{if(i)row.append(el('span','','→'));row.append(el('span','step',x))});div.append(row);}
 else if(b.kind==='metric'){const tile=el('div','metric');tile.append(el('span','',lines[0]||'Metric'),el('strong','',lines.slice(1).join(' ')));div.append(tile);}
 else if(b.kind==='chart'){const rows=chartRows(b.text), chart=el('div','chart');const lo=Math.min(0,...rows.map(r=>r.value)),hi=Math.max(0,...rows.map(r=>r.value)),scale=Math.max(Math.abs(lo),Math.abs(hi),1),min=lo/scale,range=hi/scale-min||1,zero=-min/range;
 for(const r of rows){const row=el('div','chart-row'),track=el('div','track'),bar=el('div','bar'+(r.value<0?' negative':''));const value=r.value/scale/range;bar.style.left=(Math.min(zero,zero+value)*100)+'%';bar.style.width=(Math.abs(value)*100)+'%';track.append(bar);row.append(el('span','',r.label),track,el('span','',String(r.value)));chart.append(row)}div.append(rows.length?chart:el('p','muted','Enter numeric chart data.'))}
 else if(b.kind==='checklist'){lines.slice(0,1000).forEach((line,i)=>{if(!line)return;const label=el('label','check'),check=el('input');check.type='checkbox';check.checked=b.done.includes(i);check.disabled=!onCheck;check.addEventListener('change',()=>{b.done=check.checked?[...new Set([...b.done,i])]:b.done.filter(n=>n!==i);onCheck?.()});label.append(check,el('span','',line));div.append(label)})}
 return div;
}
function pagePreview(d,p){const section=el('section','preview-page '+d.type);section.append(el('h2','',p.title));p.blocks.forEach(b=>section.append(renderBlock(b)));return section;}
function renderPreview(){const d=current,container=el('div','preview-mode'),controls=el('div','preview-controls');controls.append(button('← Edit',()=>{preview=false;pageIndex=d.type==='presentation'?slideIndex:pageIndex;render()}),button('Print / PDF',()=>printDoc(d)),el('strong','',d.title));
 if(d.type==='presentation'){const prev=button('Previous',()=>{slideIndex--;render()}),next=button('Next',()=>{slideIndex++;render()});prev.disabled=slideIndex===0;next.disabled=slideIndex===d.pages.length-1;controls.append(prev,el('span','',String(slideIndex+1)+' / '+d.pages.length),next);container.append(controls,pagePreview(d,d.pages[slideIndex]));}
 else{container.append(controls,...d.pages.map(p=>pagePreview(d,p)));}main.append(container);}
function printDoc(d){const out=$('#print-output');out.replaceChildren(el('h1','',d.title),...d.pages.map(p=>pagePreview(d,p)));window.print();}
$('#open-file').addEventListener('click',()=>$('#file').click());
$('#file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>4000000)throw Error('File is too large');if(docs.length>=500)throw Error('Workspace limit reached');const doc=decode(await f.text());docs.push(doc);persist(doc);openDoc(doc);}catch(err){alert('Could not import: '+err.message)}});
render();
