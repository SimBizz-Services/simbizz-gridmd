import test from 'node:test';
import assert from 'node:assert/strict';
import { TYPES, BLOCKS, makeDocument, makeBlock, encode, decode, chartRows, load, save, validImage } from '../src/office/model.js';
test('each module round-trips native files with independent identities',()=>{
 for(const type of Object.keys(TYPES)){
  const doc=makeDocument(type);doc.pages[0].blocks=BLOCKS[type].map(makeBlock);
  const copy=decode(encode(doc));
  assert.equal(copy.type,doc.type);assert.equal(copy.title,doc.title);assert.notEqual(copy.id,doc.id);
  assert.deepEqual(copy.pages[0].blocks.map(b=>b.kind),BLOCKS[type]);
  assert.notEqual(copy.pages[0].id,doc.pages[0].id);
 }
});
test('local workspace persistence preserves all files and rejects corruption',()=>{
 let raw;const storage={getItem:()=>raw,setItem:(_,v)=>{raw=v}};
 const docs=[makeDocument('report'),makeDocument('notebook')];save(storage,docs);assert.deepEqual(load(storage),docs);raw='invalid';assert.throws(()=>load(storage));
});
test('invalid file versions, block types and remote image sources are rejected',()=>{
 const doc=makeDocument('report');assert.throws(()=>decode('{"format":"sboffice","version":2}'));
 doc.pages[0].blocks[0].kind='script';assert.throws(()=>encode(doc));
 assert.equal(validImage('https://example.com/image.png'),false);assert.equal(validImage('data:image/svg+xml;base64,abcd'),false);
 assert.equal(validImage('data:image/png;base64,abcd'),true);
});
test('chart rows omit malformed and empty values while retaining signs and zero',()=>{
 assert.deepEqual(chartRows('Name,Value\nIncome,10\nCost,-5\nZero,0\nEmpty,\nBad,NaN'),[{label:'Income',value:10},{label:'Cost',value:-5},{label:'Zero',value:0}]);
});
import {encodeWorkspace,decodeWorkspace,csvRows,csvString,formQuestions,drawingStrokes,events} from '../src/office/model.js';
import {exportDocx,exportPptx,exportXlsx,zip,xml} from '../src/office/exports.js';
import {parseGridMD} from '../src/core/parser.js';
import {calculateWorkbook} from '../src/core/formula.js';
test('legacy v1 and new v2 archives import without losing native data',()=>{
 const old=makeDocument('document');const copy=decode(JSON.stringify({format:'sboffice',version:1,document:old}));assert.equal(copy.type,'document');
 const form=makeDocument('form');form.responses=[{at:1,answers:[{label:'Name',value:'Ada'}]}];
 const workbook=makeDocument('spreadsheet');const restored=decodeWorkspace(encodeWorkspace([form,workbook]));assert.equal(restored[0].responses[0].answers[0].value,'Ada');assert.notEqual(restored[1].id,workbook.id);
 assert.throws(()=>decode(JSON.stringify({format:'sboffice',version:3,document:old})));
});
test('native CSV data preserves quoted commas, newlines, quotes and negative numbers',()=>{
 const rows=[['Label','Value'],['A, B','-3'],['"Quotes"','line\nbreak']];assert.deepEqual(csvRows(csvString(rows)),rows);assert.deepEqual(chartRows(csvString(rows.slice(0,2))),[{label:'A, B',value:-3}]);assert.throws(()=>csvRows('"open'));
});
test('form questions, drawing points and calendar events are bounded',()=>{
 const form=makeDocument('form');form.pages[0].blocks[0].text='Preferred option\nA\nB';assert.deepEqual(formQuestions(form)[0].options,['A','B']);
 assert.deepEqual(drawingStrokes('[[[1,2],[3,4]],[[1,2],[3,-4]]]'),[[[1,2],[3,4]]]);assert.deepEqual(drawingStrokes('broken'),[]);
 const cal=makeDocument('calendar');cal.pages[0].blocks[0].text='2026-12-21\nReview\nNotes';assert.equal(events(cal)[0].title,'Review');
});
test('Open XML files have ZIP signatures, escaped text and expected parts',()=>{
 const doc=makeDocument('document');doc.pages[0].blocks[0].text='A & <B>';const decodeBytes=x=>new TextDecoder().decode(x);
 const d=exportDocx(doc);assert.equal(new DataView(d.buffer).getUint32(0,true),0x04034b50);assert.match(decodeBytes(d),/word\/document.xml/);assert.match(decodeBytes(d),/A &amp; &lt;B&gt;/);
 const p=exportPptx(makeDocument('presentation'));assert.match(decodeBytes(p),/ppt\/slides\/slide1.xml/);
 const w=exportXlsx(calculateWorkbook(parseGridMD('@sheet "Sheet1"\n\n| A | B |\n| --- | --- |\n| 2 | =A2*3 |\n')));assert.match(decodeBytes(w),/<c r="B2"><v>6<\/v><\/c>/);assert.doesNotMatch(decodeBytes(w),/<f>/);
});
import {mergeWorkspace} from '../src/office/model.js';
test('workspace merges edits to different documents without overwrites',()=>{
 const a=makeDocument('document'),b=makeDocument('report');
 const baseline=[a,b],local=structuredClone(baseline),remote=structuredClone(baseline);
 local[0].title='Window one';remote[1].title='Window two';
 const merged=mergeWorkspace(baseline,local,remote);
 assert.equal(merged.find(d=>d.id===a.id).title,'Window one');
 assert.equal(merged.find(d=>d.id===b.id).title,'Window two');
 remote[0].title='Conflict';assert.throws(()=>mergeWorkspace(baseline,local,remote),/same file/);
});
