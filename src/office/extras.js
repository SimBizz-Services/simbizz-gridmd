/* Copyright 2026 SimBizz. Apache-2.0. */
import {drawingStrokes,formQuestions,events,csvString} from './model.js';
const SVG='http://www.w3.org/2000/svg';
const E=(tag,txt)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n;};
const B=(txt,fn)=>{const n=E('button',txt);n.type='button';n.onclick=fn;return n;};
export function drawingView(block,change){
 const container=E('div');const svg=document.createElementNS(SVG,'svg');svg.setAttribute('viewBox','0 0 1000 560');svg.setAttribute('class','drawing-canvas');svg.setAttribute('aria-label','Whiteboard drawing');svg.setAttribute('role','img');
 let strokes=drawingStrokes(block.text),active=null;
 const paint=()=>{svg.replaceChildren();for(const stroke of [...strokes,...(active?[active]:[])]){const n=document.createElementNS(SVG,'polyline');n.setAttribute('points',stroke.map(p=>p.join(',')).join(' '));n.setAttribute('fill','none');n.setAttribute('stroke','#176d5d');n.setAttribute('stroke-width','4');n.setAttribute('stroke-linecap','round');n.setAttribute('stroke-linejoin','round');svg.append(n);}};
 const store=()=>{const text=JSON.stringify(strokes);if(text.length>100000){strokes.pop();alert('Drawing limit reached; add another drawing block.');}block.text=JSON.stringify(strokes);change();paint();};
 if(change){svg.style.touchAction='none';const point=e=>{const r=svg.getBoundingClientRect();return [Math.round(Math.max(0,Math.min(1000,(e.clientX-r.left)/r.width*1000))),Math.round(Math.max(0,Math.min(560,(e.clientY-r.top)/r.height*560)))];};
 svg.addEventListener('pointerdown',e=>{if(active||strokes.length>=300)return;svg.setPointerCapture(e.pointerId);active=[point(e)];paint();});svg.addEventListener('pointermove',e=>{if(active&&svg.hasPointerCapture(e.pointerId)&&active.length<1000){active.push(point(e));paint();}});const finish=e=>{if(!active||!svg.hasPointerCapture(e.pointerId))return;if(active.length===1)active.push(active[0]);strokes.push(active);active=null;store();};svg.addEventListener('pointerup',finish);svg.addEventListener('pointercancel',e=>{active=null;paint();});container.append(B('Undo stroke',()=>{strokes.pop();store()}),B('Clear drawing',()=>{if(confirm('Clear drawing?')){strokes=[];store()}}));}
 container.append(svg);paint();return container;
}
export function formRun(doc,save){
 const panel=E('section');panel.className='product-panel';panel.append(E('h2','Fill form'));
 const form=E('form'),questions=formQuestions(doc).slice(0,200),fields=[];
 if(!questions.length){panel.append(E('p','Add a question block to collect responses.'));return panel;}
 for(const q of questions){const label=E('label',q.label),input=E(q.options.length?'select':'input');input.required=true;input.setAttribute('aria-label',q.label);if(q.options.length){const empty=E('option','Select an option');empty.value='';input.append(empty);for(const choice of q.options){const item=E('option',choice);item.value=choice;input.append(item);}}else input.maxLength=10000;label.append(input);form.append(label);fields.push(input);}
 const submit=E('button','Save response');submit.type='submit';submit.className='primary';const feedback=E('p');feedback.setAttribute('role','status');form.append(submit,feedback);panel.append(form);
 const count=E('p',String(doc.responses?.length||0)+' local responses');panel.append(count);
 form.onsubmit=e=>{e.preventDefault();doc.responses??=[];if(doc.responses.length>=1000){feedback.textContent='Response limit reached. Export responses first.';return;}doc.responses.push({at:Date.now(),answers:questions.map((q,i)=>({label:q.label,value:fields[i].value}))});save();count.textContent=doc.responses.length+' local responses';feedback.textContent='Response recorded on this device.';form.reset();};
 return panel;
}
export function responsesCSV(doc){return csvString([['Submitted','Question','Answer'],...(doc.responses||[]).flatMap(r=>r.answers.map(a=>[new Date(r.at).toISOString(),a.label,a.value].map(v=>/^[=+\-@\t\r]/.test(v)?"'"+v:v)))]);}
export function calendarView(doc){
 const panel=E('section');panel.className='product-panel';let month=new Date();month.setDate(1);
 const body=E('div'),title=E('h2');const redraw=()=>{title.textContent=month.toLocaleDateString(undefined,{month:'long',year:'numeric'});body.replaceChildren();const grid=E('div');grid.className='calendar-grid';for(const day of ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'])grid.append(E('strong',day));for(let i=0;i<month.getDay();i++)grid.append(E('span',''));const count=new Date(month.getFullYear(),month.getMonth()+1,0).getDate(),all=events(doc);
 for(let d=1;d<=count;d++){const box=E('div',String(d));box.className='calendar-day';const date=String(month.getFullYear())+'-'+String(month.getMonth()+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');for(const event of all.filter(x=>x.date===date)){const label=E('small',event.title);label.title=event.details;box.append(label);}grid.append(box);}body.append(grid);};
 const move=n=>{month.setMonth(month.getMonth()+n);redraw()};const controls=E('div');controls.className='tools';controls.append(B('Previous month',()=>move(-1)),title,B('Next month',()=>move(1)));panel.append(controls,body);redraw();return panel;
}
export function pdfViewer(){
 const panel=E('section');panel.className='product-panel';panel.append(E('h2','Local PDF viewer'),E('p','Choose a PDF to read alongside your notes. The PDF itself is not saved in the workspace; your notes are.'));
 const file=E('input');file.type='file';file.accept='application/pdf,.pdf';file.setAttribute('aria-label','Open PDF');const view=E('div');panel.append(file,view);let url;
 file.onchange=()=>{if(url)URL.revokeObjectURL(url);view.replaceChildren();const f=file.files[0];if(!f)return;if(f.type!=='application/pdf'&&!f.name.toLowerCase().endsWith('.pdf'))return;url=URL.createObjectURL(new Blob([f],{type:'application/pdf'}));const frame=E('iframe');frame.title='Local PDF';frame.src=url;frame.className='pdf-frame';const link=E('a','Open PDF in a new tab');link.href=url;link.target='_blank';link.rel='noopener noreferrer';view.append(link,frame);};
 return panel;
}
