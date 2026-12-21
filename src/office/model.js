/* Copyright 2026 SimBizz. Licensed under Apache-2.0. */
export const TYPES = { document: 'Documents', presentation: 'Presentations', notebook: 'Notebooks', report: 'Reports', planner: 'Planner' };
export const BLOCKS = {
  document: ['heading','text','list','table','image'],
  presentation: ['heading','text','list','image','chart','diagram'],
  notebook: ['heading','text','list','image','checklist'],
  report: ['heading','text','list','table','image','chart','diagram','metric'],
  planner: ['heading','checklist','text']
};
const initial = { heading:'Heading', text:'', list:'', table:'Item,Value\nExample,10', image:'', chart:'Category,Value\nNorth,35\nSouth,22\nWest,28', diagram:'First step\nSecond step\nFinal step', metric:'Key metric\n100', checklist:'' };
export const uid = () => globalThis.crypto.randomUUID();
export function makeBlock(kind) {
  if (!(kind in initial) || !Object.hasOwn(initial,kind)) throw Error('Unknown block type');
  return { id:uid(), kind, text:initial[kind], image:'', caption:'', done:[] };
}
export function makePage(type, index=1) {
  return { id:uid(), title:type==='presentation'?'Slide '+index:type==='notebook'?'Page '+index:type==='report'?'Section '+index:type==='planner'?'List '+index:'Page '+index,
    blocks:[makeBlock(type==='planner'?'checklist':'text')] };
}
export function makeDocument(type) {
  if (!Object.hasOwn(TYPES,type)) throw Error('Unknown document type');
  return { id:uid(), type, title:'Untitled '+({document:'document',presentation:'presentation',notebook:'notebook',report:'report',planner:'plan'}[type]), modified:Date.now(), pages:[makePage(type)] };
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
  return doc;
}
export function encode(doc) { return JSON.stringify({ format:'sboffice',version:1,document:validateDocument(doc)},null,2); }
export function decode(text) {
  if(typeof text!=='string'||text.length>4000000) throw Error('File is too large');
  const value=JSON.parse(text);
  if(value?.format!=='sboffice'||value.version!==1) throw Error('Unsupported office file');
  const doc=validateDocument(value.document);
  // Only admit the expected fields and create fresh identities for an independent copy.
  return {id:uid(), type:doc.type,title:doc.title,modified:Date.now(),pages:doc.pages.map(p=>({id:uid(),title:p.title,blocks:p.blocks.map(b=>({id:uid(),kind:b.kind,text:b.text,image:b.image,caption:b.caption,done:[...b.done]}))}))};
}
export function chartRows(text) {
  return text.split(/\r?\n/).slice(0,101).map(l=>{ const i=l.lastIndexOf(','); return i<0?null:{label:l.slice(0,i).trim(),raw:l.slice(i+1).trim()}; }).filter(r=>r?.label&&r.raw!==''&&Number.isFinite(Number(r.raw))).map(r=>({label:r.label,value:Number(r.raw)}));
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
