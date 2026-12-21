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
