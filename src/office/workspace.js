/* Copyright 2026 SimBizz. Licensed under Apache-2.0. */
import { TYPES, BLOCKS, makeDocument, makePage, makeBlock, load, save, encode, decode, chartRows, validImage, encodeWorkspace, decodeWorkspace, csvRows, csvString, mergeWorkspace } from './model.js';
import { exportDocx, exportPptx } from './exports.js';
import { drawingView, formRun, responsesCSV, calendarView, pdfViewer } from './extras.js';
import { parseGridMD, parseCSV, serializeGridMD, toCSV } from '../core/parser.js';
import { calculateWorkbook } from '../core/formula.js';
const $ = s=>document.querySelector(s);
const main=$('#main'), nav=$('#nav'), status=$('#status');
const icons={home:'⌂',document:'▤',grid:'▦',presentation:'▣',notebook:'▧',report:'▥',planner:'✓',form:'☷',whiteboard:'✎',calendar:'▦',pdf:'▱',spreadsheet:'▦'};
const descriptions={document:'Letters, articles and structured documents',grid:'Workbooks, formulas and GridMD source',presentation:'Slide decks and presentation mode',notebook:'Organize notes into pages',report:'Combine narrative, data and visuals',planner:'Simple task lists and checklists',form:'Design forms and collect local responses',whiteboard:'Sketch and diagram ideas',calendar:'Plan dates and events',pdf:'Read PDFs and keep separate notes',spreadsheet:'Workbooks, formulas and GridMD source'};
const colors={home:'#266d59',document:'#365ea9',spreadsheet:'#26764e',presentation:'#bd6537',notebook:'#7958a1',report:'#26787c',planner:'#b08229',form:'#356eab',whiteboard:'#a35a77',calendar:'#466d9a',pdf:'#b85656'};
const history=[];let historyAt=-1;let undoButton,redoButton;let docs=[], storageOK=true, filter='home', current=null, pageIndex=0, preview=false, slideIndex=0;
try{docs=load(localStorage)}catch(e){storageOK=false;status.textContent='Workspace unavailable — export before closing';}
let baseline=structuredClone(docs);
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;}
function button(text,fn,cls='',label){const b=el('button',cls,text);b.type='button';if(label)b.setAttribute('aria-label',label);b.addEventListener('click',fn);return b;}
function field(value,label,change,opts={}){const f=el(opts.area?'textarea':'input',opts.cls);f.value=value;f.setAttribute('aria-label',label);if(opts.area)f.rows=opts.rows||3;f.maxLength=opts.max||100000;f.addEventListener('input',()=>change(f.value));return f;}
function remember(doc){if(doc!==current)return;const snapshot=JSON.stringify(doc);if(history[historyAt]===snapshot)return;if(snapshot.length>1500000){history.length=0;historyAt=-1;return;}history.splice(historyAt+1);history.push(snapshot);if(history.length>25)history.shift();historyAt=history.length-1;updateHistory();}
function updateHistory(){if(undoButton)undoButton.disabled=historyAt<=0;if(redoButton)redoButton.disabled=historyAt>=history.length-1;}
function restoreHistory(delta){const target=historyAt+delta;if(target<0||target>=history.length)return;historyAt=target;const previous=current;current=JSON.parse(history[target]);docs[docs.indexOf(previous)]=current;pageIndex=Math.min(pageIndex,current.pages.length-1);persist();render();}
function persist(doc){if(doc){remember(doc);doc.modified=Date.now();}if(!storageOK)return;try{const remote=load(localStorage);docs=mergeWorkspace(baseline,docs,remote);save(localStorage,docs);baseline=structuredClone(docs);status.textContent='Saved on this device';}catch(error){status.textContent='Save blocked — export your file before reloading';console.warn(error.message);}}
function appURL(type,doc){const url=new URL('./office.html',location.href);if(type!=='home')url.searchParams.set('app',type);if(doc)url.searchParams.set('doc',doc.id);return url;}
function setRoute(type,doc){const url=appURL(type,doc);if(url.href!==location.href)window.history.pushState(null,'',url);}
function restoreRoute(){const q=new URLSearchParams(location.search),type=q.get('app');const doc=docs.find(x=>x.id===q.get('doc')&&x.type===type);if(doc&&doc.type!=='spreadsheet'){openDoc(doc,false);return;}go(Object.hasOwn(TYPES,type)?type:'home',false);}
function menu(label,items,cls=''){const detail=el('details','command-menu '+cls);const summary=el('summary','',label);const panel=el('div','menu-panel');panel.append(...items);detail.append(summary,panel);panel.addEventListener('click',e=>{if(e.target.closest('button,a'))detail.open=false;});return detail;}
document.addEventListener('click',e=>{document.querySelectorAll('details[open]').forEach(d=>{if(!d.contains(e.target))d.open=false;});});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.querySelectorAll('details[open]').forEach(d=>{d.open=false;d.querySelector('summary')?.focus();});}});
function go(type,route=true){filter=type;current=null;preview=false;if(route)setRoute(type);render();}
function openDoc(doc,route=true){if(doc.type==='spreadsheet'){location.href='./index.html?office='+encodeURIComponent(doc.id);return;}current=doc;filter=doc.type;pageIndex=0;preview=false;history.length=0;historyAt=-1;remember(doc);if(route)setRoute(doc.type,doc);render();}
function create(type){if(docs.length>=500){alert('Workspace limit reached. Export files before deleting old copies.');return;}const doc=makeDocument(type);docs.push(doc);persist(doc);openDoc(doc);}
function gridLink(cls,content){const a=el('a',cls,content);a.href='./index.html';return a;}
function renderNav(){nav.replaceChildren();for(const [key,label] of [['home','Home'],...Object.entries(TYPES)]){
  const b=button('',()=>{go(key);$('#app-switcher').open=false;},filter===key?'active':'');b.style.setProperty('--app-color',colors[key]);const icon=el('span','nav-icon',icons[key]);icon.setAttribute('aria-hidden','true');b.append(icon,el('span','',label));if(filter===key)b.setAttribute('aria-current','page');nav.append(b);
}}
function render(){renderNav();$('#active-app').textContent=filter==='home'?'Workspace':TYPES[filter];$('#new-window').href=appURL(filter).href;document.title='SimBizz Office'+(filter==='home'?'':' · '+TYPES[filter]);document.documentElement.style.setProperty('--accent',colors[filter]);document.body.dataset.app=filter;main.replaceChildren();if(current){preview?renderPreview():renderEditor()}else renderHome();}
function renderHome(){
 const head=el('div','page-head'), intro=el('div');intro.append(el('h1','',filter==='home'?'Your workspace':TYPES[filter]),el('p','',filter==='home'?'Create, organize and work locally.':descriptions[filter]));head.append(intro);
 if(filter!=='home')head.append(button('New '+({document:'document',presentation:'presentation',notebook:'notebook',report:'report',planner:'plan',form:'form',whiteboard:'board',calendar:'calendar',pdf:'PDF notes',spreadsheet:'workbook'}[filter]),()=>create(filter),'primary'));main.append(head);
 if(filter==='home'){const cards=el('div','cards');for(const key of ['document','spreadsheet','presentation','notebook','report','planner','form','whiteboard','calendar','pdf']){const c=button('',()=>go(key),'card');c.style.setProperty('--app-color',colors[key]);c.append(el('span','tile-icon',icons[key]),el('strong','',TYPES[key]),el('small','',descriptions[key]));cards.append(c)}main.append(cards);}
 const listHead=el('div','list-head'), files=el('div','files');listHead.append(el('h2','',filter==='home'?'Recent files':'Your files'),field('','Search files',v=>renderFiles(v),{max:200}));main.append(listHead,files);
 function renderFiles(q=''){files.replaceChildren();const matching=docs.filter(d=>(filter==='home'||d.type===filter)&&d.title.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>b.modified-a.modified);
 if(!matching.length){files.append(el('p','empty','No matching files. Create a new file to get started.'));return;}
 for(const d of matching){const row=el('div','file-row');const b=button('',()=>openDoc(d),'open');b.append(el('strong','',d.title||'Untitled'),el('small','',TYPES[d.type]+' · '+new Date(d.modified).toLocaleDateString()));const icon=el('span','tile-icon',icons[d.type]);icon.style.setProperty('--app-color',colors[d.type]);row.append(icon,b,button('Export',()=>download(d)),button('Delete',()=>{if(confirm('Delete this local file? Export a copy first if needed.')){docs=docs.filter(x=>x!==d);persist();renderFiles(q);}},'','Delete '+d.title));files.append(row)}}
 renderFiles();
}
function downloadData(data,name,type='application/octet-stream'){const a=el('a');const url=URL.createObjectURL(new Blob([data],{type}));a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}
function safeName(doc){return doc.title.replace(/[^\w -]/g,'_').slice(0,80)||'Untitled';}
function download(doc){try{downloadData(encode(doc),safeName(doc)+'.sboffice','application/json');}catch(e){alert(e.message)}}
function move(arr,i,j){if(j<0||j>=arr.length)return;[arr[i],arr[j]]=[arr[j],arr[i]];}
function renderEditor(){
 const d=current,p=d.pages[pageIndex];const header=el('div','editor-top'), actions=el('div','editor-actions');
 header.append(field(d.title,'File title',v=>{d.title=v;persist(d)},{cls:'title-input',max:200}));
 const previewAction=()=>{preview=true;slideIndex=pageIndex;render()};
 actions.append(button('← Files',()=>go(d.type)),button(d.type==='presentation'?'Present':'Preview',previewAction,'primary'));
 header.append(actions);main.append(header);
 const fileItems=[button('Export file',()=>download(d)),button('Export HTML',()=>exportHTML(d)),button('Print / PDF',()=>printDoc(d))];
 if(d.type==='form')fileItems.push(button('Responses CSV',()=>downloadData(responsesCSV(d),safeName(d)+'-responses.csv','text/csv')));
 if(d.type==='presentation')fileItems.push(button('PPTX (text)',()=>downloadData(exportPptx(d),safeName(d)+'.pptx','application/vnd.openxmlformats-officedocument.presentationml.presentation')));
 else if(['document','report','notebook'].includes(d.type))fileItems.push(button('DOCX (text/tables)',()=>downloadData(exportDocx(d),safeName(d)+'.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document')));
 undoButton=button('Undo',()=>restoreHistory(-1));redoButton=button('Redo',()=>restoreHistory(1));updateHistory();
 const bar=el('div','editor-menubar');bar.setAttribute('aria-label',TYPES[d.type]+' commands');main.append(bar);
 const insertItems=()=>BLOCKS[d.type].map(k=>button('+ '+k,()=>{if(p.blocks.length>=200)return alert('Block limit reached');p.blocks.push(makeBlock(k));persist(d);render()}));
 bar.append(menu('File',fileItems),menu('Edit',[undoButton,redoButton]),menu('Insert',insertItems()),menu('View',[button(d.type==='presentation'?'Presentation mode':'Reading view',previewAction)]));
 if(d.type==='pdf')main.append(pdfViewer());
 if(d.type==='calendar')main.append(calendarView(d));
 if(d.type==='form')main.append(button('Fill / preview form',()=>{preview=true;render()},'primary'));
 const grid=el('div','editor-grid'),pages=el('div','pages');d.pages.forEach((item,i)=>pages.append(button(item.title||'Untitled',()=>{pageIndex=i;render()},'page-tab'+(i===pageIndex?' active':''))));
 const kind=d.type==='presentation'?'slide':d.type==='report'?'section':d.type==='planner'?'list':'page';
 pages.append(button('+ Add '+kind,()=>{if(d.pages.length>=100)return alert('Page limit reached');d.pages.push(makePage(d.type,d.pages.length+1));pageIndex=d.pages.length-1;persist(d);render()},'primary'));
 const paper=el('article','paper '+d.type), pageActions=el('div','tools');
 const pageTitle=field(p.title,'Page title',v=>{p.title=v;pages.children[pageIndex].textContent=v||'Untitled';persist(d)},{cls:'page-title',max:200});paper.append(pageTitle);
 const left=button('Move earlier',()=>{move(d.pages,pageIndex,pageIndex-1);pageIndex--;persist(d);render()});left.disabled=pageIndex===0;
 const right=button('Move later',()=>{move(d.pages,pageIndex,pageIndex+1);pageIndex++;persist(d);render()});right.disabled=pageIndex===d.pages.length-1;
 const del=button('Remove '+kind,()=>{if(confirm('Remove this '+kind+'?')){d.pages.splice(pageIndex,1);pageIndex=Math.max(0,pageIndex-1);persist(d);render()}});del.disabled=d.pages.length===1;
 bar.append(menu(kind[0].toUpperCase()+kind.slice(1),[left,right,del]));
 p.blocks.forEach((b,i)=>paper.append(editBlock(d,p,b,i)));
const insert=el('div','insert-inline');insert.append(menu('+ Add content',insertItems()));paper.append(insert);
 grid.append(pages,paper);main.append(grid);
}
function editBlock(d,p,b,i){
 const wrap=el('section','block '+b.kind),head=el('div','block-head'),ctrl=el('div','controls');head.append(el('span','',b.kind));
 const up=button('↑',()=>{move(p.blocks,i,i-1);persist(d);render()},'','Move block up');up.disabled=i===0;
 const down=button('↓',()=>{move(p.blocks,i,i+1);persist(d);render()},'','Move block down');down.disabled=i===p.blocks.length-1;
 ctrl.append(up,down,button('×',()=>{if(confirm('Remove this block?')){p.blocks.splice(i,1);persist(d);render()}},'','Remove block'));head.append(ctrl);wrap.append(head);
 const previewArea=el('div','preview');const refresh=()=>previewArea.replaceChildren(renderBlock(b,()=>{persist(d);refresh()}));
 if(b.kind==='drawing'){wrap.append(drawingView(b,()=>persist(d)));return wrap;}
 if(b.kind==='divider'){wrap.append(el('hr'));return wrap;}
 if(b.kind==='image'){
   const f=el('input');f.type='file';f.accept='image/png,image/jpeg,image/webp,image/gif';f.setAttribute('aria-label','Upload image');f.addEventListener('change',()=>{const file=f.files[0];if(!file)return;if(file.size>1000000 || !/^image\/(png|jpeg|webp|gif)$/.test(file.type)){alert('Choose a PNG, JPEG, WebP or GIF under 1 MB.');return;}const reader=new FileReader();reader.onload=()=>{if(validImage(reader.result)){b.image=reader.result;persist(d);refresh()}else alert('Unsupported image')};reader.onerror=()=>alert('Could not read the image');reader.readAsDataURL(file)});
   wrap.append(f,field(b.caption,'Image caption / alternative text',v=>{b.caption=v;persist(d);refresh()},{max:500}),previewArea);refresh();return wrap;
 }
 const labels={text:'Text',heading:'Heading',list:'One list item per line',table:'Table (comma-separated rows)',chart:'Chart data (label,number per line)',diagram:'Diagram steps (one per line)',metric:'Metric label and value (two lines)',checklist:'Tasks (one per line)',quote:'Quotation',question:'Question (first line; choices on following lines)',event:'Date (YYYY-MM-DD), title, details (one per line)'};
 const label=labels[b.kind];const input=field(b.text,label,v=>{b.text=v;if(b.kind==='checklist')b.done=[];persist(d);refresh()},{area:true,rows:b.kind==='heading'?1:4});input.placeholder=label;wrap.append(input);
 if(['text','heading','quote'].includes(b.kind)){const bar=el('div','tools');const style=b.style||{weight:'normal',align:'left'};for(const [name,val] of [['Normal','normal'],['Bold','bold'],['Italic','italic']])bar.append(button(name,()=>{b.style={...style,weight:val};persist(d);render()}));for(const val of ['left','center','right'])bar.append(button('Align '+val,()=>{b.style={...style,align:val};persist(d);render()}));const format=menu('Format block',[...bar.children]);wrap.append(format);input.style.fontWeight=style.weight==='bold'?'bold':'normal';input.style.fontStyle=style.weight==='italic'?'italic':'normal';input.style.textAlign=style.align;}
 if(['table','chart'].includes(b.kind)){const chooser=el('input');chooser.type='file';chooser.accept='.csv';chooser.setAttribute('aria-label','Import CSV into '+b.kind);chooser.onchange=async()=>{const f=chooser.files[0];if(!f||f.size>100000)return alert('Choose a CSV smaller than 100 KB.');try{const data=await f.text();csvRows(data);b.text=data;input.value=data;persist(d);refresh();}catch(e){alert(e.message)}};const select=el('select');select.setAttribute('aria-label','Insert workbook snapshot');const op=el('option','','Select saved workbook sheet…');op.value='';select.append(op);for(const book of docs.filter(x=>x.type==='spreadsheet')){try{const w=calculateWorkbook(parseGridMD(book.pages[0].blocks[0].text));w.sheets.forEach((sh,i)=>{const option=el('option','',book.title+' / '+sh.name);option.value=book.id+'|'+i;select.append(option);});}catch{}}select.onchange=()=>{if(!select.value)return;const [id,i]=select.value.split('|'),book=docs.find(x=>x.id===id);const w=calculateWorkbook(parseGridMD(book.pages[0].blocks[0].text));b.text=toCSV(w.sheets[Number(i)]).slice(0,100000);input.value=b.text;persist(d);refresh();};wrap.append(chooser,select);}
 if(!['text','heading'].includes(b.kind)){wrap.append(previewArea);refresh();}
 return wrap;
}
function renderBlock(b,onCheck){
 const div=el('div','rendered '+b.kind);if(b.style){div.style.fontWeight=b.style.weight==='bold'?'bold':'normal';div.style.fontStyle=b.style.weight==='italic'?'italic':'normal';div.style.textAlign=b.style.align;}const lines=b.text.split(/\r?\n/);
 if(b.kind==='heading')div.append(el('h2','',b.text));
 else if(b.kind==='text')div.append(el('p','',b.text));
 else if(b.kind==='list'){const ul=el('ul');lines.filter(Boolean).forEach(x=>ul.append(el('li','',x)));div.append(ul);}
 else if(b.kind==='image'){if(b.image&&validImage(b.image)){const img=el('img');img.src=b.image;img.alt=b.caption||'Document image';div.append(img);if(b.caption)div.append(el('p','muted',b.caption))}}
 else if(b.kind==='table'){const table=el('table');try{csvRows(b.text).slice(0,200).forEach((row,i)=>{const tr=el('tr');row.slice(0,30).forEach(cell=>tr.append(el(i===0?'th':'td','',cell)));table.append(tr)});div.append(table);}catch(e){div.append(el('p','muted',e.message));}}
 else if(b.kind==='drawing')div.append(drawingView(b));
 else if(b.kind==='divider')div.append(el('hr'));
 else if(b.kind==='quote')div.append(el('blockquote','',b.text));
 else if(b.kind==='event'){div.append(el('strong','',lines[0]+' · '+(lines[1]||'Event')),el('p','',lines.slice(2).join('\n')));}
 else if(b.kind==='question'){div.append(el('strong','',lines[0]||'Question'),el('p','',lines.slice(1).join(' · ')||'Text response'));}
 else if(b.kind==='diagram'){const row=el('div','diagram');lines.filter(Boolean).forEach((x,i)=>{if(i)row.append(el('span','','→'));row.append(el('span','step',x))});div.append(row);}
 else if(b.kind==='metric'){const tile=el('div','metric');tile.append(el('span','',lines[0]||'Metric'),el('strong','',lines.slice(1).join(' ')));div.append(tile);}
 else if(b.kind==='chart'){const rows=chartRows(b.text), chart=el('div','chart');const lo=Math.min(0,...rows.map(r=>r.value)),hi=Math.max(0,...rows.map(r=>r.value)),scale=Math.max(Math.abs(lo),Math.abs(hi),1),min=lo/scale,range=hi/scale-min||1,zero=-min/range;
 for(const r of rows){const row=el('div','chart-row'),track=el('div','track'),bar=el('div','bar'+(r.value<0?' negative':''));const value=r.value/scale/range;bar.style.left=(Math.min(zero,zero+value)*100)+'%';bar.style.width=(Math.abs(value)*100)+'%';track.append(bar);row.append(el('span','',r.label),track,el('span','',String(r.value)));chart.append(row)}div.append(rows.length?chart:el('p','muted','Enter numeric chart data.'))}
 else if(b.kind==='checklist'){lines.slice(0,1000).forEach((line,i)=>{if(!line)return;const label=el('label','check'),check=el('input');check.type='checkbox';check.checked=b.done.includes(i);check.disabled=!onCheck;check.addEventListener('change',()=>{b.done=check.checked?[...new Set([...b.done,i])]:b.done.filter(n=>n!==i);onCheck?.()});label.append(check,el('span','',line));div.append(label)})}
 return div;
}
function pagePreview(d,p){const section=el('section','preview-page '+d.type);section.append(el('h2','',p.title));p.blocks.forEach(b=>section.append(renderBlock(b)));return section;}
function renderPreview(){const d=current,container=el('div','preview-mode'),controls=el('div','preview-controls');controls.append(button('← Edit',()=>{preview=false;pageIndex=d.type==='presentation'?slideIndex:pageIndex;render()}),button('Print / PDF',()=>printDoc(d)),el('strong','',d.title));
 if(d.type==='form'){container.append(controls,formRun(d,()=>persist(d)));}
 else if(d.type==='calendar'){container.append(controls,calendarView(d));}
 else if(d.type==='presentation'){const prev=button('Previous',()=>{slideIndex--;render()}),next=button('Next',()=>{slideIndex++;render()});prev.disabled=slideIndex===0;next.disabled=slideIndex===d.pages.length-1;controls.append(prev,el('span','',String(slideIndex+1)+' / '+d.pages.length),next);container.append(controls,pagePreview(d,d.pages[slideIndex]));}
 else{container.append(controls,...d.pages.map(p=>pagePreview(d,p)));}main.append(container);}
function exportHTML(d){const outer=el('main');outer.append(el('h1','',d.title),...d.pages.map(p=>pagePreview(d,p)));const title=el('title','',d.title);downloadData('<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width">'+title.outerHTML+'<style>body{font:16px system-ui;max-width:900px;margin:2rem auto;padding:1rem}section{margin:2rem 0}img,svg{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid #bbb;padding:6px}p{white-space:pre-wrap}.chart-row{display:grid;grid-template-columns:1fr 3fr 1fr;gap:8px}.track{position:relative;background:#eee;height:15px}.bar{position:absolute;height:100%;background:#176d5d}.bar.negative{background:#ac5040}.metric,.step{padding:8px;background:#e2f1e8}.diagram{display:flex;flex-wrap:wrap;gap:8px}.drawing-canvas{width:100%;border:1px solid #ddd}</style></head><body>'+outer.outerHTML+'</body></html>',safeName(d)+'.html','text/html');}
function printDoc(d){const out=$('#print-output');out.replaceChildren(el('h1','',d.title),...d.pages.map(p=>pagePreview(d,p)));window.print();}
$('#open-file').addEventListener('click',()=>$('#file').click());
$('#file').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{if(f.size>15000000)throw Error('File is too large');const text=await f.text();if(/\.(gridmd|csv)$/i.test(f.name)){const w=/\.csv$/i.test(f.name)?parseCSV(text,f.name):parseGridMD(text);if(w.diagnostics.some(x=>x.severity==='error'))throw Error('Invalid workbook');const doc=makeDocument('spreadsheet');doc.title=f.name.replace(/\.(gridmd|csv)$/i,'').slice(0,200);doc.pages[0].blocks[0].text=serializeGridMD(w);if(doc.pages[0].blocks[0].text.length>100000||docs.length>=500)throw Error('Workbook limit reached');docs.push(doc);persist(doc);go('spreadsheet');return;}const data=JSON.parse(text);if(data.format==='sboffice-workspace'){const imported=decodeWorkspace(text);if(docs.length+imported.length>500)throw Error('Workspace limit reached');if(!confirm('Import '+imported.length+' independent copies into your workspace?'))return;docs.push(...imported);persist();go('home');}else{if(docs.length>=500)throw Error('Workspace limit reached');const doc=decode(text);docs.push(doc);persist(doc);openDoc(doc);}}catch(err){alert('Could not import: '+err.message)}});
restoreRoute();
window.addEventListener('popstate',restoreRoute);

$('#backup').onclick=()=>{try{downloadData(encodeWorkspace(docs),'SimBizz-Office-backup.sboffice','application/json');}catch(e){alert(e.message)}};
window.addEventListener('storage',e=>{if(e.key!=='simbizz.office.v1')return;try{const remote=load(localStorage);const old=baseline.find(d=>d.id===current?.id),updated=remote.find(d=>d.id===current?.id);if(current&&JSON.stringify(old)!==JSON.stringify(updated)){storageOK=false;status.textContent='This file changed in another window — export your copy and reload';return;}docs=mergeWorkspace(baseline,docs,remote);baseline=structuredClone(remote);if(!current)render();}catch{storageOK=false;status.textContent='Workspace conflict — export your copy and reload';}});
