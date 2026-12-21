/* Copyright 2026 SimBizz. Licensed under Apache-2.0. */
export const TYPES = { document: 'Documents', presentation: 'Presentations', notebook: 'Notebooks', report: 'Reports', planner: 'Planner', form:'Forms', whiteboard:'Whiteboard', calendar:'Calendar', pdf:'PDF Studio', spreadsheet:'Spreadsheets' };
export const BLOCKS = {
  document: ['heading','text','list','table','image','quote','divider'],
  presentation: ['heading','text','list','image','chart','diagram','metric','table'],
  notebook: ['heading','text','list','image','checklist','table','quote'],
  report: ['heading','text','list','table','image','chart','diagram','metric','quote','divider'],
  planner: ['heading','checklist','text','event'],
  form:['heading','text','question'], whiteboard:['heading','drawing','diagram','text','image'], calendar:['event','heading','text'], pdf:['heading','text','checklist'], spreadsheet:['gridmd']
};
const initial = { heading:'Heading', text:'', list:'', table:'Item,Value\nExample,10', image:'', chart:'Category,Value\nNorth,35\nSouth,22\nWest,28', diagram:'First step\nSecond step\nFinal step', metric:'Key metric\n100', checklist:'', quote:'', divider:'', question:'Question', drawing:'[]', event:'2026-12-21\nEvent title\nDetails', gridmd:'@sheet "Sheet1"\n\n| Column 1 | Column 2 |\n| --- | --- |\n| | |\n' };
export const uid = () => globalThis.crypto.randomUUID();
export function makeBlock(kind) {
  if (!(kind in initial) || !Object.hasOwn(initial,kind)) throw Error('Unknown block type');
  return { id:uid(), kind, text:kind==='event'?new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10)+'\nEvent title\nDetails':initial[kind], image:'', caption:'', done:[] };
}
export function makePage(type, index=1) {
  return { id:uid(), title:type==='presentation'?'Slide '+index:type==='notebook'?'Page '+index:type==='report'?'Section '+index:type==='planner'?'List '+index:'Page '+index,
    blocks:[makeBlock(({planner:'checklist',form:'question',whiteboard:'drawing',calendar:'event',spreadsheet:'gridmd'})[type]||'text')] };
}
export function makeDocument(type) {
  if (!Object.hasOwn(TYPES,type)) throw Error('Unknown document type');
  return { id:uid(), type, title:'Untitled '+({document:'document',presentation:'presentation',notebook:'notebook',report:'report',planner:'plan',form:'form',whiteboard:'board',calendar:'calendar',pdf:'PDF notes',spreadsheet:'workbook'}[type]), modified:Date.now(), pages:[makePage(type)] };
}
const string = (value, max) => typeof value==='string' && value.length<=max;
export function validImage(value) {
  return value==='' || (string(value,1500000) && /^data:image\/(png|jpeg|webp|gif);base64,[a-zA-Z0-9+/]+={0,2}$/.test(value));
}
export function validateDocument(doc) {
  if (!doc || !Object.hasOwn(TYPES,doc.type) || !string(doc.id,128) || !doc.id || !string(doc.title,200) || !Number.isFinite(doc.modified) || !Array.isArray(doc.pages) || !doc.pages.length || doc.pages.length>100) throw Error('Invalid office document');
  const ids=new Set([doc.id]);
  for(const p of doc.pages) {
    if(!p || !string(p.id,128) || !p.id || ids.has(p.id) || !string(p.title,200) || !Array.isArray(p.blocks) || p.blocks.length>200) throw Error('Invalid page');
    ids.add(p.id);
    for(const b of p.blocks) {
      if(!b || !string(b.id,128) || !b.id || ids.has(b.id) || !BLOCKS[doc.type].includes(b.kind) || !string(b.text,100000) || !validImage(b.image) || !string(b.caption,500) || !Array.isArray(b.done) || b.done.length>1000 || b.done.some(n=>!Number.isInteger(n)||n<0||n>=1000)) throw Error('Invalid block');
      ids.add(b.id);
    }
  }
  if(doc.type==='spreadsheet' && (doc.pages.length!==1 || doc.pages[0].blocks.length!==1 || doc.pages[0].blocks[0].kind!=='gridmd')) throw Error('Invalid workbook container');
  if(doc.responses!==undefined && (doc.type!=='form'||!Array.isArray(doc.responses)||doc.responses.length>1000||doc.responses.some(r=>!r||!Number.isFinite(r.at)||!Array.isArray(r.answers)||r.answers.length>200||r.answers.some(a=>!a||!string(a.label,500)||!string(a.value,10000)))))throw Error('Invalid form responses');
  for(const p of doc.pages)for(const b of p.blocks)if(b.style!==undefined&&(!b.style||!['normal','bold','italic'].includes(b.style.weight)||!['left','center','right'].includes(b.style.align)))throw Error('Invalid block style');
  return doc;
}
export function encode(doc) { return JSON.stringify({ format:'sboffice',version:2,document:validateDocument(doc)},null,2); }
export function decode(text) {
  if(typeof text!=='string'||text.length>4000000) throw Error('File is too large');
  const value=JSON.parse(text);
  if(value?.format!=='sboffice'||![1,2].includes(value.version)) throw Error('Unsupported office file');
  const doc=validateDocument(value.document);
  // Only admit the expected fields and create fresh identities for an independent copy.
  return {id:uid(), type:doc.type,title:doc.title,modified:Date.now(),pages:doc.pages.map(p=>({id:uid(),title:p.title,blocks:p.blocks.map(b=>({id:uid(),kind:b.kind,text:b.text,image:b.image,caption:b.caption,done:[...b.done],...(b.style?{style:{weight:b.style.weight,align:b.style.align}}:{})}))})),...(doc.responses?{responses:doc.responses.map(r=>({at:r.at,answers:r.answers.map(a=>({label:a.label,value:a.value}))}))}:{})};
}
export function chartRows(text) {
  try{return csvRows(text).slice(0,101).map(row=>({label:row.slice(0,-1).join(',').trim(),raw:(row.at(-1)||'').trim()})).filter(r=>r.label&&r.raw!==''&&Number.isFinite(Number(r.raw))).map(r=>({label:r.label,value:Number(r.raw)}));}catch{return [];}
}
export function load(storage) {
  const raw=storage.getItem('simbizz.office.v1');
  if(!raw) return [];
  const docs=JSON.parse(raw);
  if(!Array.isArray(docs)||docs.length>500) throw Error('Invalid workspace');
  const ids=new Set();
  return docs.map(d=>{validateDocument(d);if(ids.has(d.id))throw Error('Duplicate document');ids.add(d.id);return d;});
}
export function save(storage,docs) { storage.setItem('simbizz.office.v1',JSON.stringify(docs)); }

// Full workspace archives use the same versioned native document schema.
export function encodeWorkspace(docs) {
  if(!Array.isArray(docs)||docs.length>500)throw Error('Invalid workspace');
  return JSON.stringify({format:'sboffice-workspace',version:1,documents:docs.map(validateDocument)});
}
export function decodeWorkspace(text) {
  if(typeof text!=='string'||text.length>15000000)throw Error('Backup is too large');
  const value=JSON.parse(text);
  if(value?.format!=='sboffice-workspace'||value.version!==1||!Array.isArray(value.documents)||value.documents.length>500)throw Error('Invalid workspace backup');
  return value.documents.map(doc=>decode(JSON.stringify({format:'sboffice',version:2,document:doc})));
}
export function csvRows(text) {
  const rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<text.length;i++){let c=text[i];if(quoted){if(c==='"'&&text[i+1]==='"'){cell+='"';i++;}else if(c==='"')quoted=false;else cell+=c;}
    else if(c==='"'&&!cell)quoted=true;else if(c===','){row.push(cell);cell='';}else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell='';}else cell+=c;}
  if(quoted)throw Error('Unclosed quoted CSV field');if(cell||row.length)rows.push([...row,cell]);return rows;
}
export function csvString(rows) {
  return rows.map(row=>row.map(v=>{const s=String(v??'');return '"'+s.replaceAll('"','""')+'"';}).join(',')).join('\r\n');
}
export function formQuestions(doc) {
  return doc.pages.flatMap(p=>p.blocks.filter(b=>b.kind==='question').map(b=>{const [label,...options]=b.text.split(/\r?\n/);return {id:b.id,label:label.trim().slice(0,500)||'Question',options:options.map(x=>x.trim()).filter(Boolean).slice(0,100)};}));
}
export function drawingStrokes(text) {
  try{const data=JSON.parse(text);if(!Array.isArray(data)||data.length>300)return [];return data.filter(s=>Array.isArray(s)&&s.length>=2&&s.length<=1000&&s.every(p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1000)));}catch{return [];}
}
export function events(doc) {
  return doc.pages.flatMap(p=>p.blocks.filter(b=>b.kind==='event').map(b=>{const [date,title,...details]=b.text.split(/\r?\n/);return {date,title:title||'Event',details:details.join('\n')};})).filter(e=>/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&!Number.isNaN(Date.parse(e.date))).sort((a,b)=>a.date.localeCompare(b.date));
}

// Merge distinct document changes across windows, rejecting divergent edits
// to the same file. Callers retain their unsaved copy if a conflict occurs.
export function mergeWorkspace(base,local,remote){
  const index=arr=>new Map(arr.map(d=>[d.id,d]));
  const b=index(base),l=index(local),r=index(remote),same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
  const merged=[];
  for(const id of new Set([...r.keys(),...l.keys(),...b.keys()])){
    const before=b.get(id),mine=l.get(id),theirs=r.get(id);
    const localChanged=!same(before,mine),remoteChanged=!same(before,theirs);
    if(localChanged&&remoteChanged&&!same(mine,theirs))throw Error('The same file changed in another window');
    const value=localChanged?mine:same(mine,theirs)?mine:theirs;
    if(value)merged.push(value);
  }
  if(merged.length>500)throw Error('Workspace limit reached');
  return merged;
}
