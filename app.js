// SPDX-License-Identifier: GPL-3.0-or-later
const $=id=>document.getElementById(id);
const c=$('stage'),a=$('audio'),v=$('video');let g=c.getContext('2d');
let result,audioURL,videoURL,recording=false,busy=false,mode='idle',start=0,frame=0,originalMP3=null,dialogueCues=[],actorGaze=0,actorBlinkSeed=0,actorMouthShape=0;
function status(s){$('status').textContent=s;}
const agarPreset=[
 ['A',"Hey! Did you know you can still get old skins in Agar.io?"],
 ['B',"Really? I thought those skins were gone forever!"],
 ['A',"Some skins are no longer available in the regular shop, but there's a way to bring them back."],
 ['B',"Wait, you can actually get them again?"],
 ['A',"Yes! You can use a special userscript with Tampermonkey."],
 ['B',"How do I set it up?"],
 ['A',"First, visit HaramBro and download the Tampermonkey IPA using the download option."],
 ['B',"Got it. What should I do next?"],
 ['A',"Open the Scripts section on HaramBro and find the Agar.io script."],
 ['B',"Then I add it to Tampermonkey, right?"],
 ['A',"Exactly. Add the script and make sure it's enabled."],
 ['B',"And after that, I just open Agar.io?"],
 ['A',"That's right! Go back to Agar.io and you'll see the special interface."],
 ['B',"What can I do there?"],
 ['A',"You can browse skins that are no longer listed in the regular shop."],
 ['B',"Can I really purchase them, or can I only preview them?"],
 ['A',"You can actually purchase them again! Select an old skin and open its purchase window."],
 ['B',"That's amazing. Are there payment options?"],
 ['A',"Yes. The available payment options appear in the purchase window."],
 ['B',"So these are real purchase options, not just a visual preview?"],
 ['A',"Exactly. The script brings back the option to purchase those classic skins."],
 ['B',"Where can I find the download and the script?"],
 ['A',"Visit HaramBro.com. You'll find the Tampermonkey IPA download and the Agar.io script there. Enjoy your classic skins!"]
];
const isAgarPreset=new URLSearchParams(location.search).get('preset')==='agar-old-skins';
let dialogueRows=(isAgarPreset?agarPreset:[['A',''],['B','']]).map(([speaker,text])=>({speaker,text,manual:false,seconds:''}));
function selectedCharacterName(speaker){
 const select=$(speaker==='B'?'characterB':'character');
 return (select.selectedOptions[0]?.textContent||'Karakter').split(' · ')[0].trim();
}
function characterLabel(speaker){return selectedCharacterName(speaker)+' · '+(speaker==='A'?'Sol':'Sağ');}
function updateDialogueNames(){
 if(!$('dialogueEditor'))return;
 for(const select of $('dialogueRows').querySelectorAll('select')){
  for(const option of select.options)option.textContent=characterLabel(option.value);
 }
 $('addLeft').textContent='+ '+selectedCharacterName('A');$('addRight').textContent='+ '+selectedCharacterName('B');
}
function clearDialogueTiming(){
 $('timingPreview').hidden=true;
 $('timingOutput').value='';
 for(const el of $('dialogueRows').querySelectorAll('.dialogue-actual')){el.hidden=true;el.textContent='';}
}
function lockDialogueEditor(){
 const lock=busy||recording;
 for(const el of $('dialogueEditor').querySelectorAll('button,input,textarea,select'))el.disabled=lock||el.dataset.unavailable==='1';
}
function renderDialogueRows(){
 const root=$('dialogueRows');root.replaceChildren();
 const element=(tag,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;return el;};
 const button=(text,cls,handler,disabled=false)=>{const el=element('button',cls);el.type='button';el.textContent=text;el.dataset.unavailable=disabled?'1':'0';el.onclick=()=>{if(!busy&&!recording)handler();};return el;};
 dialogueRows.forEach((row,i)=>{
  const card=element('div','dialogue-row'),top=element('div','dialogue-row-top'),index=element('span','dialogue-row-index');
  index.textContent=String(i+1).padStart(2,'0');const select=element('select');select.setAttribute('aria-label',(i+1)+'. konuşmanın karakteri');
  for(const speaker of ['A','B']){const opt=element('option');opt.value=speaker;opt.textContent=characterLabel(speaker);select.append(opt);}select.value=row.speaker;
  select.onchange=()=>{row.speaker=select.value;clearDialogueTiming();};top.append(index,select);
  const area=element('textarea');area.rows=2;area.maxLength=2000;area.placeholder='İngilizce repliği yaz…';area.value=row.text;area.setAttribute('aria-label',(i+1)+'. konuşma metni');
  area.oninput=()=>{row.text=area.value;clearDialogueTiming();};
  const tools=element('div','dialogue-tools'),manual=element('div','dialogue-manual'),label=element('label'),input=element('input');
  input.id='dialogue-start-'+i;input.type='number';input.min='0';input.max='599.999';input.step='0.001';input.inputMode='decimal';input.placeholder='0.0';input.value=row.seconds;label.htmlFor=input.id;label.textContent='Başlangıç (saniye)';
  manual.append(label,input);manual.hidden=!row.manual;
  input.oninput=()=>{row.seconds=input.value;clearDialogueTiming();};
  const time=button(row.manual?'Zaman: Manuel':'Zaman: Otomatik','dialogue-time',()=>{row.manual=!row.manual;if(row.manual&&row.seconds==='')row.seconds='0';clearDialogueTiming();renderDialogueRows();if(row.manual)$('dialogue-start-'+i).focus();});
  time.setAttribute('aria-pressed',String(row.manual));
  const move=(delta)=>{[dialogueRows[i],dialogueRows[i+delta]]=[dialogueRows[i+delta],dialogueRows[i]];clearDialogueTiming();renderDialogueRows();};
  const up=button('↑','',()=>move(-1),i===0),down=button('↓','',()=>move(1),i===dialogueRows.length-1);
  up.setAttribute('aria-label','Konuşmayı yukarı taşı');down.setAttribute('aria-label','Konuşmayı aşağı taşı');
  const remove=button('Sil','dialogue-remove',()=>{dialogueRows.splice(i,1);clearDialogueTiming();renderDialogueRows();},dialogueRows.length===1);
  remove.setAttribute('aria-label',(i+1)+'. konuşmayı sil');tools.append(time,up,down,remove);
  const actual=element('span','dialogue-actual');actual.hidden=true;card.append(top,area,tools,manual,actual);root.append(card);
 });
 $('dialogueCount').textContent=dialogueRows.length+' konuşma';
 $('addLeft').dataset.unavailable=$('addRight').dataset.unavailable='0';
 updateDialogueNames();lockDialogueEditor();
}
function addDialogueRow(speaker){
 if(busy||recording)return;
 dialogueRows.push({speaker,text:'',manual:false,seconds:''});clearDialogueTiming();renderDialogueRows();$('dialogueRows').lastElementChild.querySelector('textarea').focus();
}
function collectDialogueRows(rows,target){
 if(!rows.length)throw Error('En az bir konuşma ekle.');
 let prev=-1;
 return rows.map((r,i)=>{
  const text=r.text.trim();if(!text)throw Error((i+1)+'. konuşmanın metnini yaz.');
  let at=null;
  if(r.manual){
   if(String(r.seconds).trim()==='')throw Error((i+1)+'. konuşmanın başlangıç süresini gir.');
   at=Number(r.seconds);if(!Number.isFinite(at)||at<0||at>=600)throw Error((i+1)+'. konuşma: 0 ile 600 saniye arasında bir başlangıç gir.');
   if(at<=prev||(i>0&&at===0))throw Error((i+1)+'. konuşmanın zamanı önceki konuşmalardan sonra olmalı.');
   if(target!==null&&at>=target)throw Error((i+1)+'. konuşmanın zamanı toplam süreden önce olmalı.');
   prev=at;
  }
  return {speaker:r.speaker,text,at};
 });
}
function showDialogueTiming(cues){
 const els=$('dialogueRows').querySelectorAll('.dialogue-actual');
 els.forEach((el,i)=>{const q=cues[i];el.hidden=!q;el.textContent=q?'Gerçek süre: '+timeLabel(q.start)+' – '+timeLabel(q.end):'';});
}
$('addLeft').onclick=()=>addDialogueRow('A');$('addRight').onclick=()=>addDialogueRow('B');

function buttons(){for(const id of ['wav','mp3','preview','export'])$(id).disabled=busy||!result||recording;lockDialogueEditor();$('generate').disabled=busy||recording;$('script').disabled=busy||recording;$('sample').disabled=busy||recording;if($('targetDuration'))$('targetDuration').disabled=busy||recording;$('upload').disabled=recording;$('audioImport').disabled=busy||recording;$('studioPassword').disabled=busy||recording;$('avatarDemo').disabled=busy||recording;for(const tile of $('avatarGallery').querySelectorAll('button'))tile.disabled=recording||busy;$('galleryTarget').disabled=recording||busy;$('stop').disabled=mode==='idle'&&!recording;for(const id of ['character','position','size','emotion','motion','mouth','blink','bounce','tilt','mirror','effects','offsetX','offsetY','dual','sceneMode','characterB','emotionB','faceIn','reactions','subtitles','gap','nameA','nameB','sizeB','spacing','backgroundMode','alphaFps','alphaResolution','voiceA','voiceB'])$(id).disabled=recording||busy;}
for(const id of ['size','motion','mouth','offsetX','offsetY','sizeB','spacing','gap'])$(id).oninput=()=>{$(id+'Out').value=$(id).value;draw(currentTime());};
$('sample').onclick=()=>{if($('sceneMode').value==='dialogue'){ $('targetDuration').value='';dialogueRows=[['A','Hey! Am I cute?'],['B','Of course you are!'],['A','Really?!'],['B',"Yeah... when you're sleeping."],['A',"HEYYY! You're so mean!"],['B','Hehehe! Love you too!']].map(([speaker,text])=>({speaker,text,manual:false,seconds:''}));clearDialogueTiming();renderDialogueRows();}else $('script').value="Hey there! I hope your day is full of little happy moments. Remember to smile!";};
for(const id of ['character','position','emotion','emotionB','characterB','blink','bounce','tilt','mirror','effects','faceIn','reactions','subtitles','nameA','nameB'])$(id).onchange=()=>{updateGallery();draw(currentTime());};
function download(blob,name){let u=URL.createObjectURL(blob),el=document.createElement('a');el.href=u;el.download=name;document.body.append(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}
function wav(){let samples=result.samples,rate=result.sampleRate,buf=new ArrayBuffer(44+samples.length*2),d=new DataView(buf);function str(p,s){for(let i=0;i<s.length;i++)d.setUint8(p+i,s.charCodeAt(i));}str(0,'RIFF');d.setUint32(4,36+samples.length*2,true);str(8,'WAVE');str(12,'fmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,rate,true);d.setUint32(28,rate*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);str(36,'data');d.setUint32(40,samples.length*2,true);for(let i=0;i<samples.length;i++)d.setInt16(44+i*2,samples[i],true);return new Blob([buf],{type:'audio/wav'});}
function amplitude(t){if(!result||t<0||t>=result.duration)return 0;let i=Math.floor(t*result.sampleRate),n=Math.floor(result.sampleRate*.045),sum=0,count=0;for(let k=i;k<Math.min(i+n,result.samples.length);k+=4){let x=result.samples[k]/32768;sum+=x*x;count++;}return Math.min(1,Math.sqrt(sum/Math.max(1,count))*8);}
function ellipse(x,y,rx,ry,fill,stroke='#392a4d',w=3){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke();}}
function path(fill,points,stroke='#392a4d'){g.beginPath();points(g);g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=3;g.lineJoin='round';g.stroke();}
function originalHead(cx,cy,size,t,amp,key=$('character').value){
 g.save();g.translate(cx,cy);g.scale(size/220,size/220);
 const mint=key==='mika',hair=mint?'#66c9bb':'#9781dc',shadow=mint?'#3c928d':'#6851af',eye=mint?'#247f80':'#6548b6',ribbon=mint?'#ffcc70':'#ee91ba';
 // Fixed character anchor.
 ellipse(-73,43,27,50,shadow);ellipse(73,43,27,50,shadow);ellipse(0,-8,88,91,hair);
 ellipse(-75,12,15,20,'#ffdfd0');ellipse(75,12,15,20,'#ffdfd0');ellipse(0,15,77,72,'#ffe4d5');
 path(hair,p=>{p.moveTo(-85,7);p.quadraticCurveTo(-110,-85,-29,-94);p.quadraticCurveTo(54,-112,85,-37);p.lineTo(83,19);p.quadraticCurveTo(53,1,39,-42);p.quadraticCurveTo(17,-5,-22,-20);p.lineTo(-12,-43);p.quadraticCurveTo(-44,-5,-85,7);});
 path(shadow,p=>{p.moveTo(-79,-7);p.quadraticCurveTo(-93,37,-64,65);p.lineTo(-52,26);p.lineTo(-58,-17);});
 path(hair,p=>{p.moveTo(77,-9);p.quadraticCurveTo(96,40,64,65);p.lineTo(56,22);p.lineTo(60,-18);});
 path(ribbon,p=>{p.moveTo(0,-78);p.quadraticCurveTo(-52,-115,-48,-69);p.quadraticCurveTo(-39,-51,0,-73);p.quadraticCurveTo(48,-113,48,-68);p.quadraticCurveTo(39,-51,0,-78);});
 ellipse(0,-76,10,9,'#fff0ad');
 let blink=shouldBlink(t);
 for(let x of [-31,31]){if(blink){g.beginPath();g.moveTo(x-15,9);g.quadraticCurveTo(x,19,x+15,9);g.lineWidth=4;g.strokeStyle='#392a4d';g.stroke();}else{ellipse(x,12,18,24,'white');ellipse(x,16,13,19,eye);ellipse(x,17,7,12,'#312347',null);ellipse(x-5,7,5,7,'white',null);ellipse(x+6,22,3,3,'white',null);}}
 ellipse(-50,41,12,6,'#f3a2a9',null);ellipse(50,41,12,6,'#f3a2a9',null);
 if(amp>.12){ellipse(0,49,11+amp*6,5+amp*13,'#71394d');ellipse(0,54+amp*4,8,3+amp*3,'#f78c9e',null);}else{g.beginPath();g.moveTo(-9,48);g.quadraticCurveTo(0,56,9,48);g.lineWidth=3;g.strokeStyle='#71394d';g.stroke();}
 g.restore();
}


// Individual character rigs, with different silhouettes, proportions and rendering styles.
// All artwork is generated from local canvas paths; no photo backgrounds or remote assets.
function stroke(color,width,fn){g.beginPath();fn(g);g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.stroke();}
function shape(color,fn,edge='#59444f',width=2.5){g.beginPath();fn(g);g.closePath();g.fillStyle=color;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=width;g.lineJoin='round';g.stroke();}}
function shouldBlink(t){if(!$('blink').checked||t<=0)return false;const period=actorBlinkSeed===2?5.17:3.83,phase=actorBlinkSeed===2?1.64:.21;const x=(t+phase)%period;return x>period-.14;}
function soft(x,y,rx,ry,a,b,edge=null){let q=g.createRadialGradient(x-rx*.3,y-ry*.5,1,x,y,Math.max(rx,ry));q.addColorStop(0,a);q.addColorStop(1,b);ellipse(x,y,rx,ry,q,edge,2);}
function bow(x,y,color,s=1){g.save();g.translate(x,y);g.scale(s,s);shape(color,p=>{p.moveTo(0,0);p.quadraticCurveTo(-32,-27,-34,-4);p.quadraticCurveTo(-36,23,0,6);p.quadraticCurveTo(35,23,34,-4);p.quadraticCurveTo(32,-27,0,0);});ellipse(0,1,8,8,color,'#59444f',1.7);g.restore();}
function star(x,y,s,color){shape(color,p=>{for(let i=0;i<10;i++){let a=-Math.PI/2+i*Math.PI/5,r=i%2?s*.43:s;let X=x+Math.cos(a)*r,Y=y+Math.sin(a)*r;i?p.lineTo(X,Y):p.moveTo(X,Y);}},null);}
function expression(t,x){let e=$('emotion').value;return shouldBlink(t)||e==='happy'||(e==='wink'&&x<0);}
function talk(x,y,amp,style='soft',s=1){
 let e=$('emotion').value;let z=Math.max(amp,e==='surprised'?.35:0);
 g.save();g.translate(x,y);g.scale(s,s);
 if(z>.085){
  const w=style==='tiny'?5:style==='wide'?13:9;let ht=3+z*11;
  ellipse(0,0,w+z*4,ht,'#69404b','#6c4650',1.2);
  if(z>.35)ellipse(0,ht*.43,w*.6,ht*.35,'#f0a1ac',null);
 }else if(style==='cat'){stroke('#6c4e57',2.4,p=>{p.moveTo(-10,-2);p.quadraticCurveTo(-5,7,0,0);p.quadraticCurveTo(5,7,10,-2);});}
 else stroke('#775360',2.4,p=>{p.moveTo(-8,-1);p.quadraticCurveTo(0,6,8,-1);});
 g.restore();
}
function eye(x,y,w,h,color,t,kind='sparkle'){
 if(expression(t,x)){stroke('#503c49',Math.max(2,w*.19),p=>{p.moveTo(x-w,y);p.quadraticCurveTo(x,y+( $('emotion').value==='happy'?-h*.7:h*.32),x+w,y);});return;}
 if(kind==='dot'){ellipse(x,y,w,h,'#59424d',null);ellipse(x-w*.22,y-h*.3,w*.23,h*.25,'#fff8e9',null);return;}
 ellipse(x,y,w,h,'#fffaf5','#614653',1.8);
 let grad=g.createLinearGradient(x,y-h,x,y+h);grad.addColorStop(0,'#46354c');grad.addColorStop(.48,color);grad.addColorStop(1,'#f7d8e3');
 ellipse(x+actorGaze*w*.13,y+1,w*.78,h*.88,grad,null);ellipse(x+actorGaze*w*.16,y-h*.08,w*.38,h*.59,'#423447',null);
 ellipse(x-w*.28,y-h*.45,w*.30,h*.32,'#fff',null);ellipse(x+w*.3,y+h*.46,w*.15,h*.14,'#fff',null);
 stroke('#503c49',2.7,p=>{p.moveTo(x-w-2,y-h*.13);p.quadraticCurveTo(x,y-h*1.7,x+w+2,y-h*.13);});
}
function cheeks(x,y,s=1){for(let d of [-1,1]){soft(d*x,y,14*s,8*s,'#f5b4bf','#ffe9df');if($('emotion').value==='shy')for(let i=0;i<3;i++)stroke('#d990a4',1.3,p=>{p.moveTo(d*x-7+i*5,y-3);p.lineTo(d*x-9+i*5,y+3);});}}
// Honey: a delicate, tall manga portrait, pointed chin, asymmetrical fringe and lacy maid bonnet.
function honey(t,a){
 const e='#67524b',hair='#ddc4a4',dark='#a48871',skin='#fff0e5';
 shape(dark,p=>{p.moveTo(-65,-65);p.bezierCurveTo(-102,-20,-104,74,-63,103);p.lineTo(63,103);p.bezierCurveTo(104,66,91,-40,58,-69);},e,2);
 shape('#65534e',p=>{p.moveTo(-29,52);p.quadraticCurveTo(-70,59,-85,104);p.lineTo(85,104);p.quadraticCurveTo(70,59,29,52);},e,2);
 shape('#fff9ef',p=>{p.moveTo(-31,56);p.lineTo(0,77);p.lineTo(31,56);p.lineTo(23,98);p.lineTo(-23,98);},e,1.7);
 ellipse(0,57,17,25,skin,e,1.6);
 shape(skin,p=>{p.moveTo(-60,-36);p.bezierCurveTo(-71,2,-53,40,-13,66);p.quadraticCurveTo(0,75,15,65);p.bezierCurveTo(57,41,68,9,58,-39);p.quadraticCurveTo(0,-69,-60,-36);},e,2);
 shape(hair,p=>{p.moveTo(-77,8);p.bezierCurveTo(-99,-64,-50,-91,7,-87);p.bezierCurveTo(82,-91,101,-31,73,46);p.quadraticCurveTo(56,20,49,-43);p.quadraticCurveTo(35,7,4,27);p.quadraticCurveTo(11,-1,3,-29);p.quadraticCurveTo(-15,7,-31,13);p.lineTo(-23,-43);p.quadraticCurveTo(-53,-1,-77,8);},e,2);
 shape(hair,p=>{p.moveTo(-70,-36);p.quadraticCurveTo(-91,14,-62,71);p.quadraticCurveTo(-38,52,-52,15);},e,1.8);
 shape(hair,p=>{p.moveTo(66,-35);p.quadraticCurveTo(91,16,63,85);p.quadraticCurveTo(42,49,54,12);},e,1.8);
 for(const x of [-42,-24,24,47])stroke('#f4e2c8',3,p=>{p.moveTo(x,-68);p.quadraticCurveTo(x+10,-50,x-4,-28);});
 for(let i=0;i<8;i++){let u=-Math.PI+i*Math.PI/7;g.save();g.translate(Math.cos(u)*61,Math.sin(u)*34-50);g.rotate(u+Math.PI/2);ellipse(0,0,13,8,'#fffdf7',e,1.5);g.restore();}
 for(const d of [-1,1]){g.save();g.translate(d*54,-65);g.rotate(d*.35);bow(0,0,'#6f554b',.55);g.restore();}
 eye(-25,19,17,14,'#ae826a',t);eye(26,19,16,14,'#ae826a',t);
 cheeks(41,36,.85);talk(0,49,a,'tiny',.85);bow(0,80,'#59484a',.68);
}
// Momo: tiny full-body super-deformed idol, strawberry hair buns, little waving hand.
function momo(t,a){
 const e='#805367',pink='#f1a6c5',cream='#fff1e7';
 for(const d of [-1,1]){ellipse(d*25,89,13,16,'#f4b0c7',e,2.5);ellipse(d*25,100,17,8,'#c26b9e',e,2);}
 shape('#ef93bd',p=>{p.moveTo(-19,43);p.quadraticCurveTo(-42,56,-48,87);p.quadraticCurveTo(0,101,48,87);p.quadraticCurveTo(42,56,19,43);},e,2.5);
 for(const d of [-1,1]){g.save();g.translate(d*31,61);g.rotate(d*(.7+(a*.35)));ellipse(0,0,9,22,cream,e,2);ellipse(0,-18,11,8,cream,e,1.8);g.restore();}
 for(const d of [-1,1]){soft(d*65,-34,29,30,'#ffdce9','#df8eb7',e);bow(d*64,-31,'#fff1a7',.45);}
 soft(0,-23,75,64,'#ffe2ed',pink,e);ellipse(0,-5,65,53,cream,e,2.5);
 shape(pink,p=>{p.moveTo(-70,-18);p.quadraticCurveTo(-77,-80,0,-88);p.quadraticCurveTo(76,-77,70,-17);p.quadraticCurveTo(50,-15,38,-38);p.lineTo(26,-13);p.lineTo(10,-34);p.lineTo(-9,-13);p.lineTo(-22,-36);p.quadraticCurveTo(-48,-10,-70,-18);},e,2);
 for(const d of [-1,1]){ellipse(d*29,2,18,24,'#fff',e,2);eye(d*29,3,16,22,'#d979ab',t);}
 cheeks(45,24,.85);talk(0,34,a,'wide',.8);
 star(17,-67,11,'#fff4ae');bow(0,56,'#fff5ba',.42);
}
// Yuki: round plush kitten mascot, not a recolored human head.
function yuki(t,a){
 const e='#6b7290',fur='#eff1fc';
 for(const d of [-1,1])shape(fur,p=>{p.moveTo(d*36,-49);p.quadraticCurveTo(d*52,-110,d*81,-99);p.quadraticCurveTo(d*94,-79,d*85,-34);},e,3);
 for(const d of [-1,1])shape('#eab7cb',p=>{p.moveTo(d*52,-53);p.lineTo(d*74,-86);p.lineTo(d*77,-48);},null);
 soft(0,9,94,72,'#fff','#d9dff4',e);ellipse(0,36,59,36,'#fff8f0',null);
 for(const d of [-1,1]){ellipse(d*75,71,21,21,fur,e,2.5);ellipse(d*75,74,9,6,'#f4bdcd',null);if(expression(t,d))stroke(e,4,p=>{p.moveTo(d*35-12,1);p.quadraticCurveTo(d*35,-13,d*35+12,1);});else eye(d*35,0,17,22,'#7d9dd2',t);}
 ellipse(0,22,7,5,'#cc94aa',null);cheeks(61,28,1);talk(0,37,a,'cat',1.1);
 for(const d of [-1,1])for(let k=0;k<2;k++)stroke('#a2a8c1',2,p=>{p.moveTo(d*57,21+k*11);p.lineTo(d*85,16+k*17);});
}
// Cocoa: floppy-eared puppy in an oversized caramel hoodie, sleepy bead eyes.
function cocoa(t,a){
 const e='#78594c',hood='#c69172',cream='#fff2df';
 for(const d of [-1,1]){g.save();g.translate(d*70,-27);g.rotate(d*.27);soft(0,11,24,53,'#b98769','#855b47',e);g.restore();}
 shape(hood,p=>{p.moveTo(-42,49);p.quadraticCurveTo(-78,66,-63,96);p.quadraticCurveTo(0,111,63,96);p.quadraticCurveTo(78,66,42,49);},e,2.5);
 soft(0,-10,80,72,'#e9c6a2',hood,e);soft(0,3,61,52,'#fff9e9',cream,e);
 for(const d of [-1,1]){if(expression(t,d))stroke(e,3,p=>{p.moveTo(d*24-9,-1);p.quadraticCurveTo(d*24,-8,d*24+9,-1);});else eye(d*24,1,7,13,'#6c4940',t,'dot');}
 ellipse(0,18,8,5,'#79504b',null);talk(0,30,a,'cat',.8);cheeks(40,20,.75);
 ellipse(-40,79,18,12,cream,e,2);ellipse(40,79,18,12,cream,e,2);bow(0,65,'#e7aaac',.52);
}
// Sora: tall long-eared mochi rabbit, asymmetrical flopping ears and tiny scarf.
function sora(t,a){
 const e='#75879e',fur='#eaf6ff';
 for(const d of [-1,1]){g.save();g.translate(d*34,-55);g.rotate(d===-1?-.23:(.55+a*.15));soft(0,-25,17,42,'#fff','#c7dfef',e);ellipse(0,-26,8,32,'#f4c1d4',null);g.restore();}
 soft(0,57,56,45,'#fff','#d4e7f5',e);
 soft(0,5,81,60,'#fff','#d7eaf9',e);
 for(const d of [-1,1]){ellipse(d*37,79,22,12,fur,e,2);eye(d*29,0,13,19,'#7faad1',t,'dot');}
 cheeks(48,20,1);ellipse(0,20,5,3,'#d99eb4',null);talk(0,31,a,'tiny',1);
 shape('#eeaac4',p=>{p.moveTo(-47,49);p.quadraticCurveTo(0,62,47,49);p.lineTo(39,63);p.quadraticCurveTo(0,76,-41,63);},e,1.6);bow(25,65,'#eeaac4',.55);
}
// Hana: ink-and-pastel miniature witch with a big pointed hat, angular manga eyes.
function hana(t,a){
 const e='#40374d',hair='#555068';
 shape('#55506d',p=>{p.moveTo(-50,10);p.quadraticCurveTo(-96,52,-71,98);p.quadraticCurveTo(-27,96,0,75);p.quadraticCurveTo(30,102,76,97);p.quadraticCurveTo(87,45,50,9);},e,2.5);
 shape('#746386',p=>{p.moveTo(-30,57);p.quadraticCurveTo(-65,69,-72,103);p.lineTo(72,103);p.quadraticCurveTo(65,69,30,57);},e,2.5);
 shape('#fff0e9',p=>{p.moveTo(-49,-10);p.quadraticCurveTo(-58,32,-27,57);p.quadraticCurveTo(0,76,26,58);p.quadraticCurveTo(61,35,49,-10);},e,2.2);
 shape(hair,p=>{p.moveTo(-59,8);p.quadraticCurveTo(-72,-47,-13,-49);p.quadraticCurveTo(65,-59,59,13);p.lineTo(37,1);p.lineTo(24,-22);p.lineTo(7,13);p.lineTo(-10,-15);p.lineTo(-34,9);},e,2);
 shape('#56516d',p=>{p.moveTo(-59,-32);p.quadraticCurveTo(-43,-81,11,-110);p.quadraticCurveTo(19,-81,57,-33);},e,2.5);
 shape('#a495bf',p=>{p.moveTo(-48,-55);p.quadraticCurveTo(0,-43,42,-53);p.lineTo(55,-37);p.quadraticCurveTo(0,-24,-57,-37);},e,1.5);
 ellipse(0,-32,96,19,'#605778',e,2.5);star(14,-62,14,'#ffe4a5');bow(0,70,'#ed9bb5',.65);
 eye(-23,22,16,13,'#b88cbe',t);eye(23,22,16,13,'#b88cbe',t);cheeks(37,41,.8);talk(0,50,a,'tiny',.9);
}
// Piko: intentionally pixel-art robot mascot; geometric LED mouth and eyes.
function piko(t,a){
 const e='#394961';g.save();g.imageSmoothingEnabled=false;
 function rect(x,y,w,h,color){g.fillStyle=color;g.fillRect(x,y,w,h);}
 function pixelbox(x,y,w,h,col){rect(x+8,y,w-16,h,e);rect(x,y+8,w,h-16,e);rect(x+8,y+8,w-16,h-16,col);}
 pixelbox(-61,48,122,48,'#adb9db');pixelbox(-89,-66,178,125,'#e3e8fa');pixelbox(-73,-45,146,91,'#4d5b79');
 rect(-5,-90,10,24,e);pixelbox(-17,-107,34,24,'#f7bdc9');
 for(const d of [-1,1]){pixelbox(d*88-11,-25,22,48,'#9eb6e0');let X=d*31;if(expression(t,d)){rect(X-12,0,24,5,'#b9f5e3');}else{rect(X-10,-18,20,29,'#aff6e5');rect(X-6,-15,6,8,'#fff');}rect(X-11,24,22,6,'#f6b6c8');}
 if(a>.08){let h=5+Math.round(a*4)*5;rect(-15,14,30,h,'#bef9ed');}else rect(-10,17,20,5,'#bef9ed');
 star(0,72,11,'#fff5c0');g.restore();
}
// Mochi: a floating squishy little ghost, no head/body boundary and very simple linework.
function mochi(t,a){
 const e='#a99cbe',x=Math.sin(t*3)*a*3;
 g.save();g.translate(0,x);
 let grad=g.createLinearGradient(0,-83,0,90);grad.addColorStop(0,'#fffdfd');grad.addColorStop(1,'#e5d9f6');
 shape(grad,p=>{p.moveTo(-90,20);p.bezierCurveTo(-99,-62,-55,-90,0,-91);p.bezierCurveTo(66,-94,101,-48,89,25);p.quadraticCurveTo(108,59,75,77);p.quadraticCurveTo(55,91,39,69);p.quadraticCurveTo(18,103,-5,78);p.quadraticCurveTo(-29,104,-49,79);p.quadraticCurveTo(-92,103,-90,20);},e,3);
 for(const d of [-1,1]){ellipse(d*69,32,15,10,'#f7c6d7',null);if(expression(t,d))stroke('#736384',3.5,p=>{p.moveTo(d*32-10,2);p.quadraticCurveTo(d*32,-9,d*32+10,2);});else ellipse(d*32,0,9,16,'#736384',null);}
 talk(0,27,a,'wide',1);star(58,-54,14,'#fff0b4');g.restore();
}

// Yukkuri-inspired hand-drawn head sprites. Separate hair, face, eyes and mouth layers.
// No screenshots or downloaded sprite assets are used.
function yFace(t,a,kind){
 const witch=kind==='marisa',ink='#302329',skin='#ffdfc6',hair=witch?'#e7bf3b':'#211e24',shadow=witch?'#aa7e1c':'#101015';
 const cy=witch?31:17;
 g.save();g.translate(0,cy);
 if(witch){
  for(let d of [-1,1]){
   shape(hair,p=>{p.moveTo(d*45,-49);p.bezierCurveTo(d*83,-43,d*82,5,d*96,37);p.quadraticCurveTo(d*82,32,d*80,43);p.quadraticCurveTo(d*101,58,d*94,75);p.lineTo(d*50,75);p.quadraticCurveTo(d*44,50,d*47,-20);},ink,2.2);
   for(let i=0;i<3;i++)stroke(shadow,2,p=>{p.moveTo(d*(51+i*9),-18);p.quadraticCurveTo(d*(52+i*9),16,d*(70+i*7),67);});
  }
 }else{
  shape(hair,p=>{p.moveTo(-74,-43);p.bezierCurveTo(-97,-12,-87,40,-88,66);p.lineTo(-67,49);p.lineTo(-74,73);p.lineTo(-48,54);p.quadraticCurveTo(0,67,48,54);p.lineTo(74,73);p.lineTo(67,49);p.lineTo(88,66);p.bezierCurveTo(89,12,97,-12,74,-43);},ink,2.2);
 }
 ellipse(0,7,70,57,skin,ink,2.1);
 const blush='#efa99f';ellipse(-47,24,15,6,blush,null);ellipse(47,24,15,6,blush,null);
 if($('emotion').value==='shy'){ellipse(-48,24,19,10,'#ef959d',null);ellipse(48,24,19,10,'#ef959d',null);}
 for(const d of [-1,1]){
  const x=d*25,yy=3,closed=expression(t,x),wide=$('emotion').value==='surprised';
  if(closed){stroke(ink,3,p=>{p.moveTo(x-12,yy);p.quadraticCurveTo(x,yy-10,x+12,yy);});}
  else {
   shape('#fff9f1',p=>{p.moveTo(x-15,yy-7);p.quadraticCurveTo(x,yy-16,x+15,yy-7);p.lineTo(x+13,yy+12);p.quadraticCurveTo(x,yy+19,x-13,yy+12);},ink,1.5);
   const iris=witch?'#997153':'#74434f';
   ellipse(x+d*1+actorGaze*3,yy+2,wide?10:8,wide?13:10,iris,null);
   ellipse(x+d+actorGaze*3,yy+1,4,8,'#473238',null);ellipse(x-3,yy-3,3,4,'#fff6e9',null);
   stroke(ink,3.1,p=>{p.moveTo(x-16,yy-7);p.quadraticCurveTo(x,yy-17,x+16,yy-7);});
   stroke(ink,1.5,p=>{p.moveTo(x-11,yy-17);p.quadraticCurveTo(x,yy-19,x+11,yy-15);});
  }
 }
 const z=a;
 // Closed, small, rounded and wide mouth poses. Audio-driven, not phoneme recognition.
 if(z<=.075){stroke('#77504a',1.9,p=>{p.moveTo(-10,35);p.quadraticCurveTo(0,39,10,35);});}
 else if(z<.23){ellipse(0,37,7,3+z*9,'#713c35',ink,1.5);}
 else if(actorMouthShape===1){ellipse(0,39,6+z*3,6+z*9,'#713c35',ink,1.5);if(z>.5)ellipse(0,42+z*3,4,2.5,'#ef967c',null);}
 else{
  const w=actorMouthShape===2?15+z*5:10+z*5;
  shape('#713c35',p=>{p.moveTo(-w,34);p.quadraticCurveTo(0,30,w,34);p.quadraticCurveTo(w*.6,44+z*9,0,44+z*9);p.quadraticCurveTo(-w*.6,44+z*9,-w,34);},ink,1.6);
  if(z>.32)ellipse(0,42+z*5,w*.48,3+z*2,'#ef967c',null);
 }
 if(witch){
  shape(hair,p=>{p.moveTo(-76,-10);p.bezierCurveTo(-83,-60,-39,-73,0,-70);p.bezierCurveTo(45,-77,84,-49,76,-9);p.lineTo(55,-23);p.lineTo(41,5);p.lineTo(33,-26);p.lineTo(17,8);p.lineTo(10,-29);p.lineTo(-6,4);p.lineTo(-14,-30);p.lineTo(-34,8);p.lineTo(-38,-25);p.lineTo(-56,5);p.lineTo(-59,-19);},ink,2);
  for(let i=0;i<5;i++)stroke('#fff0a0',2.5,p=>{let x=-44+i*21;p.moveTo(x,-53);p.quadraticCurveTo(x+5,-38,x-5,-24);});
  // Side braids, little ribbon ends.
  for(let d of [-1,1]){for(let k=0;k<3;k++){g.save();g.translate(d*(66+k*3),24+k*12);g.rotate(d*(k%2?.45:-.45));ellipse(0,0,8,13,k%2?'#d8aa29':'#f1ce49',ink,1.2);g.restore();}bow(d*75,57,'#e9c9ea',.23);}
 }else{
  shape(hair,p=>{p.moveTo(-81,-7);p.bezierCurveTo(-87,-64,-35,-76,4,-73);p.bezierCurveTo(57,-72,87,-48,81,5);p.lineTo(62,-14);p.lineTo(57,9);p.lineTo(41,-14);p.lineTo(30,3);p.lineTo(18,-23);p.lineTo(5,-4);p.lineTo(-9,-24);p.lineTo(-24,4);p.lineTo(-29,-15);p.lineTo(-47,8);p.lineTo(-48,-14);p.lineTo(-66,10);},ink,2);
  for(let i=0;i<5;i++)stroke('#4a4149',2,p=>{let x=-54+i*24;p.moveTo(x,-52);p.quadraticCurveTo(x+10,-38,x-4,-24);});
  for(let d of [-1,1]){
   shape('#c92938',p=>{p.moveTo(d*57,7);p.lineTo(d*73,6);p.lineTo(d*75,38);p.lineTo(d*57,38);},ink,1.6);
   for(let k=0;k<4;k++)ellipse(d*65,7+k*9,8,2,'#fff5e9',null);
   stroke('#fff5e9',2,p=>{p.moveTo(d*59,8);p.lineTo(d*59,37);});
  }
 }
 g.restore();
 if(witch){
  // Tall black asymmetrical pointed witch hat with a large lilac ribbon.
  shape('#211b27',p=>{p.moveTo(-62,-24);p.lineTo(-64,-75);p.lineTo(-90,-87);p.quadraticCurveTo(-55,-110,-18,-112);p.quadraticCurveTo(14,-90,44,-55);p.lineTo(62,-26);},ink,2.3);
  shape('#3a303f',p=>{p.moveTo(-61,-70);p.quadraticCurveTo(-29,-51,33,-62);p.lineTo(51,-40);p.quadraticCurveTo(-7,-52,-61,-35);},null);
  g.save();g.rotate(-.15);ellipse(0,-25,106,20,'#211b27',ink,2);g.restore();
  for(let i=0;i<10;i++){let x=-64+i*14;g.save();g.translate(x,-23+Math.abs(x)*.11);g.rotate(x*.006);ellipse(0,0,10,5,'#e8d4f1',ink,1.1);g.restore();}
  g.save();g.translate(2,-54);g.rotate(-.15);bow(0,0,'#ead5ef',1.08);g.restore();
 }else{
  // Reimu-style red ribbon with white zig-zag lace and two triangular side wings.
  for(let d of [-1,1]){
   shape('#fff7e9',p=>{p.moveTo(d*9,-57);p.lineTo(d*68,-79);p.lineTo(d*80,-85);p.lineTo(d*83,-75);p.lineTo(d*89,-70);p.lineTo(d*83,-64);p.lineTo(d*90,-58);p.lineTo(d*81,-52);p.lineTo(d*87,-44);p.lineTo(d*74,-37);p.lineTo(d*12,-49);},ink,1.5);
   shape('#bd2334',p=>{p.moveTo(d*7,-57);p.lineTo(d*75,-77);p.lineTo(d*78,-45);p.lineTo(d*10,-48);},ink,1.7);
   stroke('#f2a7ae',2,p=>{p.moveTo(d*17,-55);p.lineTo(d*70,-69);p.moveTo(d*17,-51);p.lineTo(d*71,-49);});
  }
  ellipse(0,-55,10,8,'#bd2334',ink,1.5);
 }
}
function marisa(t,a){yFace(t,a,'marisa');}
function reimu(t,a){yFace(t,a,'reimu');}


// Columbina-inspired original floating head, with articulated mouth and feather layers.
function columbina(t,a){
 const ink='#493545',skin='#fff1ec',hair='#302938',plum='#a94e79';
 const emotion=$('emotion').value,active=mode!=='idle'||demo;
 g.save();g.translate(0,4);
 // flowing silhouette, dark hair with plum tips
 let hg=g.createLinearGradient(0,-90,0,106);hg.addColorStop(0,'#282530');hg.addColorStop(.58,'#403047');hg.addColorStop(1,'#a44c78');
 shape(hg,p=>{p.moveTo(-64,-62);p.bezierCurveTo(-100,-41,-94,48,-89,75);p.quadraticCurveTo(-86,94,-105,102);p.quadraticCurveTo(-57,113,-38,86);p.quadraticCurveTo(0,100,38,86);p.quadraticCurveTo(64,112,105,101);p.quadraticCurveTo(87,89,88,67);p.bezierCurveTo(102,-30,85,-77,24,-91);p.quadraticCurveTo(-25,-101,-64,-62);},ink,2.5);
 // Six delicate feather wings behind the fringe.
 for(const d of [-1,1]){
  g.save();g.translate(d*59,-57);g.scale(d,1);g.rotate(active?Math.sin(t*4)*.025*a:0);
  for(let i=0;i<3;i++){
   g.save();g.rotate(-.64+i*.44);const len=53-i*9;
   let fg=g.createLinearGradient(0,0,len,-20);fg.addColorStop(0,'#c7bfdc');fg.addColorStop(.55,'#fffdfb');fg.addColorStop(1,'#f6effb');
   shape(fg,p=>{p.moveTo(-8,12);p.bezierCurveTo(7,-12,len-16,-28,len,-22);p.bezierCurveTo(len-3,-7,len-18,11,10,18);p.quadraticCurveTo(0,21,-8,12);},'#8e819e',1.5);
   stroke('#b6a9c9',1.1,p=>{p.moveTo(4,12);p.quadraticCurveTo(len*.6,0,len-8,-16);});g.restore();
  }g.restore();
 }
 // Rounded cheeks, soft chin, pink undertones.
 let face=g.createRadialGradient(-12,-24,4,0,8,79);face.addColorStop(0,'#fffaf4');face.addColorStop(1,'#f8d8db');
 shape(face,p=>{p.moveTo(-70,-26);p.bezierCurveTo(-78,6,-65,48,-30,64);p.quadraticCurveTo(0,83,30,64);p.bezierCurveTo(65,48,78,6,70,-26);p.quadraticCurveTo(0,-66,-70,-26);},ink,2);
 // delicate sweeping fringe and face-framing locks.
 shape(hair,p=>{p.moveTo(-79,-9);p.bezierCurveTo(-92,-57,-55,-91,-9,-90);p.bezierCurveTo(49,-101,91,-65,80,-11);p.quadraticCurveTo(66,-18,58,-43);p.quadraticCurveTo(53,-5,36,2);p.quadraticCurveTo(42,-15,26,-51);p.quadraticCurveTo(21,-9,5,-3);p.quadraticCurveTo(9,-24,-6,-55);p.quadraticCurveTo(-19,-13,-40,-5);p.quadraticCurveTo(-34,-25,-39,-43);p.quadraticCurveTo(-57,-11,-79,-9);},ink,2);
 for(const d of [-1,1]){
  shape(hg,p=>{p.moveTo(d*61,-41);p.quadraticCurveTo(d*87,-3,d*72,43);p.quadraticCurveTo(d*65,60,d*78,80);p.quadraticCurveTo(d*48,72,d*52,38);p.quadraticCurveTo(d*67,1,d*53,-16);},ink,1.7);
  stroke(plum,5,p=>{p.moveTo(d*74,7);p.quadraticCurveTo(d*59,36,d*67,56);});
  // Braided side strands tied with white crossed ribbons.
  for(let k=0;k<4;k++){
   g.save();g.translate(d*(76-k*2),46+k*12);g.rotate(d*(k%2?.42:-.42));ellipse(0,0,8,12,k%2?'#67415a':'#432e43',ink,1.1);g.restore();
  }
  stroke('#f6edf8',2.5,p=>{p.moveTo(d*68,65);p.lineTo(d*78,81);p.moveTo(d*78,65);p.lineTo(d*68,81);});
 }
 for(let i=0;i<4;i++)stroke('#665269',2.6,p=>{const x=-52+i*27;p.moveTo(x,-70);p.quadraticCurveTo(x+8,-55,x-2,-37);});
 // Her signature serene closed eyes and fine criss-cross lace mask.
 for(const d of [-1,1]){
  const x=d*26;
  stroke('#654453',2.5,p=>{p.moveTo(x-15,9);p.quadraticCurveTo(x,emotion==='happy'?-1:15,x+15,9);});
  stroke('#654453',1.6,p=>{p.moveTo(x+d*13,10);p.lineTo(x+d*18,6);});
  soft(d*45,27,16,9,'#ed9fae','#fce1df');
 }
 g.save();
 for(const d of [-1,1]){
  const x=d*26;
  shape('rgba(255,253,255,.72)',p=>{p.moveTo(x-24,-3);p.quadraticCurveTo(x,-13,x+24,-3);p.lineTo(x+20,17);p.quadraticCurveTo(x,25,x-20,17);},'#e3d6e4',1.2);
  for(let k=-1;k<=1;k++){
   stroke('#fffdfb',2.7,p=>{p.moveTo(x+k*13-7,-3);p.lineTo(x+k*13+7,18);p.moveTo(x+k*13+7,-3);p.lineTo(x+k*13-7,18);});
   ellipse(x+k*13,7,2.3,2.3,'#d6bdde',null);
  }
 }
 stroke('#fffdfd',3,p=>{p.moveTo(-5,2);p.lineTo(5,13);p.moveTo(5,2);p.lineTo(-5,13);});g.restore();
 if(emotion==='shy')for(const d of [-1,1])for(let i=0;i<3;i++)stroke('#db8199',1.4,p=>{p.moveTo(d*43-5+i*5,25);p.lineTo(d*43-7+i*5,31);});
 // Real mouth layer: closed smile, small rounded and larger open shapes.
 const z=Math.max(a,emotion==='surprised'?.36:0);
 if(z>.07){let w=6+z*5,hh=2+z*10;ellipse(0,46,w,hh,'#754451','#8f5665',1.2);if(z>.3)ellipse(0,46+hh*.44,w*.65,hh*.34,'#f0a1b3',null);}
 else stroke('#936473',2,p=>{p.moveTo(-8,45);p.quadraticCurveTo(0,50,8,45);});
 // Moon jewel, pearly highlights.
 ellipse(0,-78,7,9,'#e6d5f2','#8b769f',1.2);ellipse(-2,-81,2.4,2.4,'#fff',null);
 star(-43,-83,5,'#fff5dd');star(43,-83,4,'#f9e8ff');
 g.restore();
}


// Thick-ink super-deformed miniature characters inspired by the supplied GIF.
// The silhouettes, outfits and face layers are independent original vector drawings.
function miniInk(fill,draw,width=4.2){shape(fill,draw,'#29232d',width);}
function miniFace(t,a,light){
 const ink='#29232d',e=$('emotion').value;
 const open=!expression(t,0);
 for(const d of [-1,1]){
  const x=d*23;
  if(open) {ellipse(x+actorGaze*3,1,5.3,9.2,ink,null);ellipse(x+actorGaze*3-1.2,-2,1.8,2.2,'#fff9ef',null);}
  else stroke(ink,4.2,p=>{p.moveTo(x-9,0);p.quadraticCurveTo(x,-1.5,x+9,-2);});
  ellipse(d*38,13,8,3.6,'#eab0b4',null);
 }
 const z=a;
 if(z<=.075){stroke(ink,2.5,p=>{p.moveTo(-5,17);p.quadraticCurveTo(0,19,5,16);});}
 else if(z<.23){ellipse(0,18,4.5,2+z*6,'#694550',ink,1.6);}
 else if(actorMouthShape===1){ellipse(0,20,4+z*2,4+z*7,'#694550',ink,1.8);if(z>.5)ellipse(0,23,3,2,'#ed99ad',null);}
 else{const w=actorMouthShape===2?10:7;miniInk('#694550',p=>{p.moveTo(-w,15);p.quadraticCurveTo(0,12,w,15);p.quadraticCurveTo(w+3,19+z*11,0,20+z*11);p.quadraticCurveTo(-w-3,19+z*11,-w,15);},2.3);if(z>.3)ellipse(0,20+z*6,4.5,2.5,'#ed99ad',null);}
}
// Nocturne: compact violet-white angel in a side-facing, floating pose.
function nocturneMini(t,a){
 const ink='#29232d',skin='#fff1dc',purple='#4b394f',violet='#a56d9e',blue='#a6a9e3',paper='#fbf9f3';
 const wiggle=0;
 g.save();g.rotate(-.10);
 // flowing dark hair, side locks and burgundy ends
 miniInk(purple,p=>{p.moveTo(-73,-67);p.quadraticCurveTo(-93,-42,-84,-12);p.quadraticCurveTo(-84,9,-98,18);p.quadraticCurveTo(-81,25,-69,15);p.quadraticCurveTo(-81,43,-55,58);p.quadraticCurveTo(-12,64,10,42);p.lineTo(67,17);p.quadraticCurveTo(86,-22,62,-65);p.quadraticCurveTo(0,-98,-73,-67);});
 miniInk(violet,p=>{p.moveTo(-79,1);p.quadraticCurveTo(-79,12,-91,18);p.quadraticCurveTo(-76,23,-65,13);p.quadraticCurveTo(-75,44,-54,53);p.lineTo(-38,36);p.quadraticCurveTo(-57,34,-59,6);},2.8);
 stroke('#e3cae5',4,p=>{p.moveTo(-66,34);p.lineTo(-40,41);p.moveTo(-56,27);p.lineTo(-57,48);});
 // wing-like small ear accessories, exaggerated ink silhouette
 for(const [x,y,rot] of [[-68,-64,-.28],[63,-68,.25]]){
  g.save();g.translate(x,y);g.rotate(rot);
  miniInk('#c2b5d8',p=>{p.moveTo(0,16);p.lineTo(-10,-2);p.lineTo(-7,-30);p.quadraticCurveTo(9,-17,18,-4);p.lineTo(13,15);});
  g.restore();
 }
 miniInk('#8d84b4',p=>{p.moveTo(-67,-29);p.lineTo(-95,-20);p.quadraticCurveTo(-107,-13,-91,-6);p.lineTo(-71,-10);});
 miniInk('#b29dca',p=>{p.moveTo(66,-27);p.quadraticCurveTo(92,-24,92,-14);p.lineTo(74,-8);p.lineTo(61,-16);});
 // short legs and tiny feet
 for(const d of [-1,1]){g.save();g.translate(d*21,81);g.rotate(d*.23+wiggle*d*.025);miniInk(skin,p=>{p.moveTo(-12,-12);p.lineTo(12,-11);p.quadraticCurveTo(13,13,0,18);p.quadraticCurveTo(-19,20,-12,-12);});g.restore();}
 // ruffled layered lilac dress, not a human head crop
 miniInk(blue,p=>{p.moveTo(-22,20);p.quadraticCurveTo(-48,40,-49,74);p.quadraticCurveTo(-58,91,-34,91);p.quadraticCurveTo(-19,84,-12,91);p.quadraticCurveTo(6,101,20,87);p.quadraticCurveTo(46,98,49,78);p.quadraticCurveTo(40,40,22,20);});
 miniInk(paper,p=>{p.moveTo(-24,34);p.quadraticCurveTo(-39,49,-42,68);p.quadraticCurveTo(-20,63,-9,82);p.quadraticCurveTo(3,88,12,75);p.quadraticCurveTo(30,66,42,68);p.lineTo(28,33);});
 miniInk('#fff9f0',p=>{p.moveTo(-25,19);p.lineTo(-38,36);p.quadraticCurveTo(-30,48,-12,44);p.lineTo(0,34);p.lineTo(14,44);p.quadraticCurveTo(32,49,38,35);p.lineTo(24,19);});
 // hands gather by the face as in a miniature doll pose
 g.save();g.translate(-34,51);g.rotate(-.72+wiggle*.035);miniInk('#a6a9df',p=>{p.moveTo(-10,-19);p.quadraticCurveTo(-22,-3,-14,15);p.quadraticCurveTo(3,28,14,10);p.lineTo(10,-17);});ellipse(0,-18,11,12,skin,ink,3.2);g.restore();
 g.save();g.translate(29,49);g.rotate(.55-wiggle*.03);miniInk('#a6a9df',p=>{p.moveTo(-11,-14);p.lineTo(13,-14);p.quadraticCurveTo(20,11,3,20);p.quadraticCurveTo(-19,14,-11,-14);});ellipse(0,-14,11,10,skin,ink,3.2);g.restore();
 // very large rounded off-axis face
 g.save();g.translate(3,-21+wiggle*.25);
 miniInk(skin,p=>{p.moveTo(-61,-23);p.bezierCurveTo(-72,-6,-57,24,-36,36);p.quadraticCurveTo(12,51,55,25);p.quadraticCurveTo(75,14,63,-10);p.quadraticCurveTo(21,-51,-61,-23);});
 ellipse(-53,12,11,12,skin,ink,3.4);
 miniFace(t,a,false);
 miniInk('#372f3b',p=>{p.moveTo(-72,8);p.bezierCurveTo(-88,-20,-73,-61,-38,-66);p.quadraticCurveTo(13,-89,55,-53);p.quadraticCurveTo(74,-35,71,-13);p.quadraticCurveTo(53,-8,31,-31);p.quadraticCurveTo(12,-5,-11,-11);p.lineTo(-30,-28);p.quadraticCurveTo(-32,-8,-51,3);p.quadraticCurveTo(-52,15,-64,19);});
 stroke('#514457',3.1,p=>{p.moveTo(-55,-43);p.quadraticCurveTo(-62,-24,-57,-12);p.moveTo(28,-56);p.quadraticCurveTo(50,-47,55,-32);});
 g.restore();bow(0,24,'#514566',.5);
 g.restore();
}
// Pearl: pale-haired, short black dress, big white feather headpiece and red bow.
function pearlMini(t,a){
 const ink='#29232d',skin='#fff0d8',silver='#ddd3c5',shade='#bbb3b0',white='#fffaf1';
 const wiggle=0;
 g.save();g.rotate(.07);
 // pale bob and curled lock behind the head
 miniInk(silver,p=>{p.moveTo(-66,-51);p.quadraticCurveTo(-85,-4,-68,24);p.quadraticCurveTo(-89,35,-67,54);p.quadraticCurveTo(-44,70,-25,45);p.quadraticCurveTo(17,61,56,39);p.quadraticCurveTo(79,56,85,31);p.quadraticCurveTo(99,2,77,-19);p.quadraticCurveTo(63,-86,0,-85);p.quadraticCurveTo(-45,-82,-66,-51);});
 miniInk(shade,p=>{p.moveTo(59,12);p.quadraticCurveTo(88,24,74,47);p.quadraticCurveTo(58,51,51,35);},3);
 for(const d of [-1,1]){g.save();g.translate(d*24,84);g.rotate(d*.3+wiggle*d*.02);miniInk(skin,p=>{p.moveTo(-11,-13);p.lineTo(12,-13);p.quadraticCurveTo(20,8,10,17);p.quadraticCurveTo(-8,25,-11,-13);});g.restore();}
 // distinct black bell-shaped outfit with white apron
 miniInk('#39343c',p=>{p.moveTo(-26,20);p.quadraticCurveTo(-43,38,-55,82);p.lineTo(-27,71);p.quadraticCurveTo(-13,91,0,83);p.quadraticCurveTo(14,93,29,70);p.lineTo(54,83);p.quadraticCurveTo(45,40,26,20);});
 miniInk(white,p=>{p.moveTo(-20,43);p.quadraticCurveTo(0,50,20,43);p.lineTo(25,65);p.quadraticCurveTo(0,93,-25,65);});
 g.save();g.translate(-37,50);g.rotate(.48+wiggle*.03);miniInk('#403842',p=>{p.moveTo(-12,-17);p.lineTo(10,-17);p.quadraticCurveTo(17,12,4,24);p.quadraticCurveTo(-16,19,-12,-17);});ellipse(2,19,10,8,skin,ink,3);g.restore();
 g.save();g.translate(39,44);g.rotate(-.65-wiggle*.04);miniInk('#403842',p=>{p.moveTo(-11,-16);p.lineTo(12,-16);p.quadraticCurveTo(20,7,3,19);p.quadraticCurveTo(-17,14,-11,-16);});ellipse(-1,-15,11,9,skin,ink,3);g.restore();
 bow(0,26,'#a74455',.61);
 // bean-shaped head and side-swept hair, wider than Nocturne's
 g.save();g.translate(-2,-21+wiggle*.2);
 miniInk(skin,p=>{p.moveTo(-68,-23);p.bezierCurveTo(-79,-7,-66,22,-38,34);p.quadraticCurveTo(4,52,45,37);p.quadraticCurveTo(76,23,68,-8);p.quadraticCurveTo(23,-48,-68,-23);});
 miniFace(t,a,true);
 miniInk(silver,p=>{p.moveTo(-73,6);p.bezierCurveTo(-88,-32,-63,-66,-13,-71);p.quadraticCurveTo(41,-81,70,-45);p.quadraticCurveTo(79,-13,62,14);p.quadraticCurveTo(40,5,36,-23);p.quadraticCurveTo(22,-10,6,-11);p.quadraticCurveTo(-6,-15,-12,-40);p.quadraticCurveTo(-24,-8,-38,1);p.lineTo(-44,-15);p.quadraticCurveTo(-51,8,-65,15);});
 stroke('#b0a7aa',3,p=>{p.moveTo(-48,-47);p.quadraticCurveTo(-60,-26,-54,-17);});
 // asymmetric oversized headpiece: feathers, violet center and white beads
 g.save();g.translate(36,-44);g.rotate(-.25);
 miniInk('#75627f',p=>{p.moveTo(-20,30);p.quadraticCurveTo(-16,-13,11,-32);p.quadraticCurveTo(37,-18,28,8);p.quadraticCurveTo(20,28,-20,30);});
 miniInk(white,p=>{p.moveTo(-19,29);p.quadraticCurveTo(-29,7,-22,-6);p.lineTo(-17,-19);p.lineTo(-10,-9);p.quadraticCurveTo(-6,-42,2,-54);p.quadraticCurveTo(15,-48,11,-15);p.quadraticCurveTo(5,12,-19,29);});
 miniInk(white,p=>{p.moveTo(13,24);p.quadraticCurveTo(37,3,37,-14);p.quadraticCurveTo(53,-7,43,11);p.quadraticCurveTo(33,26,13,24);});
 ellipse(37,-26,11,13,white,ink,3.4);g.restore();
 g.restore();g.restore();
}

const rigs={nocturneMini,pearlMini,columbina,marisa,reimu,honey,momo,yuki,cocoa,sora,hana,piko,mochi};
let demo=false,demoFrame=0;
function mouthShape(t,amp){
 if(amp<.23)return 0;
 if(!result||demo)return Math.floor(t*9)%3;
 const i=Math.max(0,Math.floor(t*result.sampleRate)),n=Math.max(1,Math.floor(result.sampleRate*.035));
 let flips=0,last=0,seen=0;
 for(let k=i;k<Math.min(i+n,result.samples.length);k++){const x=result.samples[k];if(Math.abs(x)<200)continue;const sign=x>0?1:-1;if(last&&sign!==last)flips++;last=sign;seen++;}
 return seen&&flips/seen>.14?2:amp>.6?0:1;
}
function head(cx,cy,size,t,amp,key=$('character').value,actor=null){
 const active=mode!=='idle'||demo;
 amp=active?Math.min(1,amp*Number($('mouth').value)/100):0;
 const tt=active?t:0,side=actor?.side||0;
 const savedEmotion=$('emotion').value,oldGaze=actorGaze,oldSeed=actorBlinkSeed,oldShape=actorMouthShape;
 if(actor){$('emotion').value=actor.emotion||savedEmotion;actorGaze=$('faceIn').checked?side:0;}
 actorBlinkSeed=side<0?2:1;actorMouthShape=mouthShape(tt,amp);
 g.save();g.translate(cx,cy);
 if($('mirror').checked&&!actor)g.scale(-1,1);
 if(key==='luna'||key==='mika')originalHead(0,0,size,tt,amp,key);
 else {g.scale(size/235,size/235);(rigs[key]||honey)(tt,amp);}
 g.restore();$('emotion').value=savedEmotion;actorGaze=oldGaze;actorBlinkSeed=oldSeed;actorMouthShape=oldShape;
}
function sceneUI(){const m=$('sceneMode').value;$('voiceBWrap').hidden=m!=='dialogue';$('soloPosition').hidden=m!=='solo';$('pairAdvanced').hidden=m==='solo';$('emotionBWrap').hidden=m==='solo';$('actorQuick').hidden=m==='solo';$('galleryTarget').options[1].disabled=m==='solo';if(m==='solo')$('galleryTarget').value='character';updateGallery();$('dual').checked=m!=='solo';$('pairSettings').hidden=m==='solo';$('dialogueHelp').hidden=m!=='dialogue';$('dialogueEditor').hidden=m!=='dialogue';$('singleScript').hidden=m==='dialogue';$('timingPreview').hidden=m!=='dialogue'||!$('timingOutput').value;updateDialogueNames();if($('timingSettings'))$('timingSettings').hidden=m!=='dialogue';$('script').placeholder=m==='dialogue'?'A: Hello!\\nB: Hi! How are you?'.replace('\\n','\n'):'İngilizce seslendirme metnini buraya yaz…';draw(currentTime());}
$('sceneMode').onchange=sceneUI;$('targetDuration').oninput=clearDialogueTiming;$('gap').addEventListener('input',clearDialogueTiming);
function updateGallery(){
 updateDialogueNames();const root=$('avatarGallery');for(const item of root.querySelectorAll('button'))item.setAttribute('aria-pressed',String(item.dataset.avatar===$($('galleryTarget').value||'character').value));
}
function buildGallery(){
 const root=$('avatarGallery');
 for(const opt of $('character').options){const btn=document.createElement('button');btn.type='button';btn.className='avatar-tile';btn.dataset.avatar=opt.value;
 const cv=document.createElement('canvas');cv.width=192;cv.height=192;cv.setAttribute('aria-hidden','true');const label=document.createElement('span');label.textContent=opt.textContent.split(' · ')[0];
 btn.append(cv,label);btn.setAttribute('aria-label',opt.textContent);btn.onclick=()=>{if(recording||busy)return;$($('galleryTarget').value||'character').value=opt.value;updateGallery();draw(currentTime());};
 const prev=g;g=cv.getContext('2d');try{head(96,96,181,0,0,opt.value);}finally{g=prev;}root.append(btn);}
 updateGallery();
}
function stopDemo(){demo=false;cancelAnimationFrame(demoFrame);$('avatarDemo').textContent='Animasyonu dene';}
$('avatarDemo').onclick=()=>{if(recording||busy)return;if(demo){stopDemo();draw();return;}stop();demo=true;$('avatarDemo').textContent='Denemeyi durdur';let begin=performance.now();const run=now=>{if(!demo)return;let t=(now-begin)/1000;draw(t,Math.pow(Math.max(0,Math.sin(t*13)*.7+Math.sin(t*7)*.3),.6));demoFrame=requestAnimationFrame(run);};demoFrame=requestAnimationFrame(run);};
function currentTime(){return mode==='timeline'?Math.max(0,performance.now()/1000-start):a.currentTime||0;}
function total(){return Math.max(result?.duration||0,$('backgroundMode').value==='video'&&videoURL&&Number.isFinite(v.duration)?v.duration:0);}
function backgroundUI(){const m=$('backgroundMode').value;$('uploadWrap').hidden=m!=='video';$('formatTag').textContent=m==='alpha'?'Şeffaf MOV':m==='green'?'Yeşil ekran':'Normal video';c.classList.toggle('alpha-stage',m==='alpha');$('alphaOptions').hidden=m!=='alpha';$('export').textContent=m==='alpha'?'Şeffaf MOV indir':m==='green'?'Yeşil ekran video indir':'Videoyu dışa aktar';draw(currentTime());}
$('backgroundMode').onchange=backgroundUI;
function draw(t=0,overrideAmp=null){
 let W=c.width,H=c.height,bg=$('backgroundMode').value;g.clearRect(0,0,W,H);
 if(bg!=='alpha'){g.fillStyle=bg==='green'?'#00ff00':'#ffffff';g.fillRect(0,0,W,H);}
 if(bg==='video'&&videoURL&&v.readyState>=2){let scale=Math.min(W/v.videoWidth,H/v.videoHeight);let w=v.videoWidth*scale,h=v.videoHeight*scale;g.fillStyle='#111';g.fillRect(0,0,W,H);g.drawImage(v,(W-w)/2,(H-h)/2,w,h);}
 let sz=H*Number($('size').value)/100,position=$('position').value,x=position==='left'?sz*.55+18:position==='right'?W-sz*.55-18:W/2;
 const amp=overrideAmp??(mode==='idle'?0:amplitude(t)),key=$('character').value,dx=W*Number($('offsetX').value)/100,dy=H*Number($('offsetY').value)/100,m=$('sceneMode').value;
 const current=cueAt(t),speaker=m==='dialogue'?(demo?(Math.floor(t/2.5)%2?'B':'A'):current?.speaker):'A';
 if(m!=='solo'){
   sz=Math.min(sz,W*.37);const szB=Math.min(H*Number($('sizeB').value)/100,W*.37);
   const space=Number($('spacing').value)/100;
   const ax=Math.max(sz*.52+8,Math.min(W-sz*.52-8,W/2-space*W/2+dx));
   const bx=Math.max(szB*.52+8,Math.min(W-szB*.52-8,W/2+space*W/2+dx));
   const isActive=mode!=='idle'||demo;
   const make=(s,side,emotion)=>({side,talking:isActive&&speaker===s,listening:isActive&&!!speaker&&speaker!==s,emotion:speaker===s?emotion:emotion==='surprised'?'normal':emotion});
   head(ax,H-sz*.53-12+dy,sz,t,speaker==='A'?amp:0,key,make('A',1,$('emotion').value));
   head(bx,H-szB*.53-12+dy,szB,t,speaker==='B'?amp:0,$('characterB').value,make('B',-1,$('emotionB').value));
 }else head(x+dx,H-sz*.53-12+dy,sz,t,amp,key);
 // Dialogue overlay intentionally has no subtitles or background music.

}
function tick(){frame=requestAnimationFrame(tick);let t=currentTime();draw(t);if(mode==='timeline'&&t>=total()){stop();}if(recording)$('recordProgress').value=Math.min(1,t/Math.max(.1,total()));}
function stop(){stopDemo();if(recording){finishRecording?.();return;}a.pause();v.pause();mode='idle';cancelAnimationFrame(frame);draw();buttons();}
$('stop').onclick=stop;
$('upload').onchange=()=>{stop();if(videoURL)URL.revokeObjectURL(videoURL);videoURL=null;v.removeAttribute('src');let file=$('upload').files[0];if(file){videoURL=URL.createObjectURL(file);v.src=videoURL;}else{v.load();c.width=1280;c.height=720;draw();}};
v.onloadeddata=()=>{let scale=Math.min(1,1280/Math.max(v.videoWidth,v.videoHeight));c.width=Math.max(2,Math.floor(v.videoWidth*scale/2)*2);c.height=Math.max(2,Math.floor(v.videoHeight*scale/2)*2);c.style.aspectRatio=c.width+'/'+c.height;draw();};
v.onerror=()=>status('Seçilen video bu tarayıcıda açılamıyor.');
function cueAt(t){return dialogueCues.find(q=>t>=q.start&&t<q.end)||null;}
function parseDialogue(text){
 const out=[];
 const stamp=String.raw`(?:\[(\d{1,3}):([0-5]\d(?:[.,]\d{1,3})?)\]|(\d{1,3}):([0-5]\d(?:[.,]\d{1,3})?))`;
 const before=new RegExp('^'+stamp+'\\s*([AB])\\s*:\\s*(.+)$','i');
 const after=new RegExp('^([AB])\\s*:\\s*'+stamp+'\\s*(.+)$','i');
 const plain=/^([AB])\s*:\s*(.+)$/i;
 let prev=-1;
 for(const [i,raw] of text.split(/\r?\n/).entries()){
  const line=raw.trim();if(!line)continue;
  const x=line.match(before),y=x?null:line.match(after),z=x||y?null:line.match(plain);
  if(!x&&!y&&!z)throw Error((i+1)+'. satır: A: veya B: yaz. Zaman kodu isteğe bağlıdır.');
  const speaker=(x?x[5]:y?y[1]:z[1]).toUpperCase(),speech=(x?x[6]:y?y[6]:z[2]).trim();
  const minutes=x?(x[1]??x[3]):y?(y[2]??y[4]):null,seconds=x?(x[2]??x[4]):y?(y[3]??y[5]):null;
  const at=minutes===null?null:Number(minutes)*60+Number(seconds.replace(',','.'));
  if(!speech||/^\[?\d{1,3}:/.test(speech))throw Error((i+1)+'. satır: Geçerli bir replik veya zaman kodu gir.');
  if(at!==null){if(!Number.isFinite(at)||at>=600||at<=prev)throw Error((i+1)+'. satır: Zaman kodları artan sırada ve 10 dakikanın altında olmalı.');prev=at;}
  out.push({speaker,text:speech,at});
 }
 if(!out.length||out.length>20)throw Error('Diyalog 1–20 konuşma satırı içermeli.');
 return out;
}
function timeLabel(t){const ms=Math.round(t*1000);return String(Math.floor(ms/60000)).padStart(2,'0')+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+String(ms%1000).padStart(3,'0');}
function paintSubtitle(cue,W,H){
 const name=(cue.speaker==='A'?$('nameA').value:$('nameB').value).trim()||cue.speaker;
 g.save();const font=Math.max(16,Math.round(H*.035));g.font='600 '+font+'px system-ui';g.textAlign='center';g.textBaseline='middle';
 const lines=[];let line='';for(const word of (name+': '+cue.text).split(/\s+/)){let next=line?line+' '+word:word;if(line&&g.measureText(next).width>W*.72){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);
 const shown=lines.slice(0,5),lh=font*1.35,height=shown.length*lh+font*.8,y=H*.70-height/2;
 g.fillStyle='rgba(20,20,29,.78)';g.fillRect(W*.11,y,W*.78,height);g.fillStyle='white';shown.forEach((l,i)=>g.fillText(l,W/2,y+font*.4+lh*(i+.5),W*.74));g.restore();
}
const voiceCache=new Map();
async function fetchVoice(text,password,voice='original'){
 const cacheKey=JSON.stringify([voice,text]);if(voiceCache.has(cacheKey))return voiceCache.get(cacheKey);
 const res=await fetch('/anime-tts/api/fish',{method:'POST',headers:{'Content-Type':'application/json','X-Studio-Password':password},body:JSON.stringify({text,voice})});
 if(!res.ok){const e=await res.json().catch(()=>({}));throw Error(e.error||('İstek başarısız: '+res.status));}
 const blob=await res.blob();if(voiceCache.size>=40)voiceCache.delete(voiceCache.keys().next().value);voiceCache.set(cacheKey,blob);return blob;
}
async function decodeMono(ac,bytes){
 const buf=await ac.decodeAudioData(bytes);
 if(!buf.length)throw Error('Ses dosyası boş.');
 const pcm=new Int16Array(buf.length);
 const channels=Array.from({length:buf.numberOfChannels},(_,i)=>buf.getChannelData(i));
 for(let i=0;i<buf.length;i++){let x=0;for(const data of channels)x+=data[i]/channels.length;pcm[i]=Math.round(Math.max(-1,Math.min(1,x))*32767);}
 return {samples:pcm,sampleRate:buf.sampleRate,duration:pcm.length/buf.sampleRate};
}
function publishAudio(pcm,description,mp3=null,cues=[]){
 result={...pcm,events:[]};dialogueCues=cues;originalMP3=mp3;
 if(audioURL)URL.revokeObjectURL(audioURL);audioURL=URL.createObjectURL(wav());a.src=audioURL;a.hidden=false;
 if($('timingPreview')){$('timingPreview').hidden=!cues.length;$('timingOutput').value=cues.map(q=>'['+timeLabel(q.start)+'] '+selectedCharacterName(q.speaker)+': '+q.text).join('\n');showDialogueTiming(cues);}status(description+' · '+pcm.duration.toFixed(1)+' saniye');draw();
}
async function acceptAudio(bytes,description,mp3=null){const ac=new (window.AudioContext||window.webkitAudioContext)();try{publishAudio(await decodeMono(ac,bytes),description,mp3);}finally{await ac.close();}}
// Waveform-similarity overlap-add: keep local pitch, shorten only a line that exceeds its slot.
function fitSpeech(input,target,rate){
 if(input.length<=target)return input;
 const out=new Int16Array(target);
 const win=Math.min(Math.round(rate*.045),Math.floor(target/2)),overlap=Math.max(1,Math.round(win*.4)),hop=win-overlap;
 if(win<16||hop<1){for(let i=0;i<target;i++)out[i]=input[Math.min(input.length-1,Math.round(i*(input.length-1)/Math.max(1,target-1)))];return out;}
 out.set(input.subarray(0,win));
 const search=Math.max(4,Math.round(rate*.012)),stride=Math.max(1,Math.round(rate/8000));
 let lastPos=0;
 for(let dst=hop;dst<target;dst+=hop){
  const count=Math.min(win,target-dst),mix=Math.min(overlap,count);
  const ideal=Math.round(Math.min(1,dst/Math.max(1,target-win))*(input.length-win));
  const lo=Math.max(lastPos,ideal-search,0),hi=Math.min(input.length-win,ideal+search);
  let best=Math.min(input.length-win,Math.max(lastPos,ideal)),score=-Infinity;
  for(let src=lo;src<=hi;src+=stride){
   let cross=0,powerA=1,powerB=1;
   for(let k=0;k<mix;k+=stride){const a=out[dst+k],b=input[src+k];cross+=a*b;powerA+=a*a;powerB+=b*b;}
   const value=cross/Math.sqrt(powerA*powerB)-.015*Math.abs(src-ideal)/search;
   if(value>score){score=value;best=src;}
  }
  if(dst+win>=target)best=Math.max(lastPos,input.length-count);
  for(let k=0;k<count;k++){const weight=k<mix?(k+1)/(mix+1):1;out[dst+k]=Math.round(out[dst+k]*(1-weight)+input[Math.min(input.length-1,best+k)]*weight);}
  lastPos=best;
 }
 return out;
}
function joinTimedDialogue(parts,rate,duration,gapSeconds){
 const cues=[],adjustments=[],chunks=[];let offset=0;
 if(parts.some(p=>p.sampleRate!==rate))throw Error('Ses örnekleme hızı uyumsuz.');
 const gap=Math.round(rate*gapSeconds);
 for(let i=0;i<parts.length;){
  const start=parts[i].at!==null?Math.round(parts[i].at*rate):offset;
  let j=i+1;while(j<parts.length&&parts[j].at===null)j++;
  const end=j<parts.length?Math.round(parts[j].at*rate):duration!==null?Math.round(duration*rate):null;
  const group=parts.slice(i,j),speech=group.map(p=>{
   let first=0,last=p.samples.length;
   while(first<last&&Math.abs(p.samples[first])<100)first++;
   while(last>first&&Math.abs(p.samples[last-1])<100)last--;
   return p.samples.subarray(Math.max(0,first-Math.round(rate*.04)),Math.min(p.samples.length,last+Math.round(rate*.05)));
  });
  const room=end===null?null:end-start;
  if(start<offset||(room!==null&&room<group.length))throw Error('Zamanlama aralığı çok kısa: '+(i+1)+'. satır.');
  const natural=speech.reduce((n,p)=>n+Math.max(1,p.length),0);
  const effectiveGap=room===null?gap:Math.min(gap,Math.floor(Math.max(0,room-group.length)/Math.max(1,group.length-1)),Math.floor(room*.15/Math.max(1,group.length-1)));
  const available=room===null?natural:Math.min(natural,room-effectiveGap*(group.length-1));
  let remaining=available,remainingNatural=natural;offset=start;
  for(let k=0;k<group.length;k++){
   const p=group[k],raw=speech[k],weight=Math.max(1,raw.length);
   const limit=Math.min(weight,Math.max(1,Math.min(remaining-(group.length-k-1),Math.floor(remaining*weight/remainingNatural))));
   const fitted=raw.length>limit?fitSpeech(raw,limit,rate):raw.length?raw:new Int16Array(1);
   if(fitted.length<raw.length)adjustments.push({line:i+k+1,ratio:raw.length/fitted.length});
   chunks.push({start:offset,samples:fitted});cues.push({speaker:p.speaker,text:p.text,start:offset/rate,end:(offset+fitted.length)/rate});
   offset+=fitted.length+(k<group.length-1?effectiveGap:0);remaining-=limit;remainingNatural-=weight;
  }
  i=j;
 }
 const length=duration===null?offset:Math.round(duration*rate);
 if(length>rate*600||offset>length)throw Error('Ses süresi 10 dakikayı aşıyor.');
 const samples=new Int16Array(length);for(const chunk of chunks)samples.set(chunk.samples,chunk.start);
 return {pcm:{samples,sampleRate:rate,duration:length/rate},cues,adjustments};
}
function joinDialogue(parts,rate,gapSeconds){
 const gap=Math.round(rate*gapSeconds),len=parts.reduce((sum,p)=>sum+p.samples.length,0)+gap*Math.max(0,parts.length-1);
 const samples=new Int16Array(len),cues=[];let offset=0;
 for(const p of parts){if(p.sampleRate!==rate)throw Error('Ses örnekleme hızı uyumsuz.');samples.set(p.samples,offset);cues.push({speaker:p.speaker,text:p.text,start:offset/rate,end:(offset+p.samples.length)/rate});offset+=p.samples.length+gap;}
 return {pcm:{samples,sampleRate:rate,duration:len/rate},cues};
}
$('audioImport').onchange=async()=>{if(busy||recording)return;const f=$('audioImport').files[0];if(!f)return;stop();busy=true;buttons();try{await acceptAudio(await f.arrayBuffer(),'Ses içe aktarıldı',f.type==='audio/mpeg'||/\.mp3$/i.test(f.name)?f:null);if($('sceneMode').value==='dialogue'){$('sceneMode').value='pair';sceneUI();status('Ses içe aktarıldı. A/B zamanlaması olmadığı için çift karakter moduna geçildi.');}}catch(e){status('Ses içe aktarılamadı: '+e.message);}finally{busy=false;buttons();$('audioImport').value='';}};
$('generate').onclick=async()=>{
 if(busy||recording)return;
 const text=$('script').value.trim(),password=$('studioPassword').value,m=$('sceneMode').value;
 if(m!=='dialogue'&&(!text||text.length>2000))return status('Her seferinde 1–2000 karakter İngilizce metin gir.');
 if(!password)return status('Stüdyo erişim şifreni gir.');
 if(location.hostname!=='harambro5.com')return status('Fish Audio yalnızca Harambro üzerindeki stüdyoda kullanılabilir.');
 let lines,target=null;try{if(m==='dialogue'){const raw=$('targetDuration').value.trim();if(raw){target=Number(raw);if(!Number.isFinite(target)||target<=0||target>600)throw Error('Hedef süre 0–600 saniye arasında olmalı.');}lines=collectDialogueRows(dialogueRows,target);}}catch(e){return status(e.message);}
 stop();busy=true;buttons();let ac;
 try{
  if(!lines){status('Anime kız sesi oluşturuluyor…');const blob=await fetchVoice(text,password,$('voiceA').value);await acceptAudio(await blob.arrayBuffer(),'Anime Girl · Fish Audio',blob);}
  else{
   ac=new (window.AudioContext||window.webkitAudioContext)();const parts=[];
   for(let i=0;i<lines.length;i++){
    status('Diyalog oluşturuluyor: '+(i+1)+' / '+lines.length+' · '+lines[i].speaker);
    const blob=await fetchVoice(lines[i].text,password,$(lines[i].speaker==='B'?'voiceB':'voiceA').value);parts.push({...lines[i],...await decodeMono(ac,await blob.arrayBuffer())});
   }
   const gap=Number($('gap').value)/1000;const joined=target!==null||parts.some(p=>p.at!==null)?joinTimedDialogue(parts,parts[0].sampleRate,target,gap):joinDialogue(parts,parts[0].sampleRate,gap);
   const adjusted=joined.adjustments||[];const max=adjusted.length?Math.max(...adjusted.map(x=>x.ratio)):1;
   publishAudio(joined.pcm,'Diyalog hazır · '+lines.length+' satır'+(adjusted.length?' · '+adjusted.length+' replik süreye uyarlandı (en fazla %'+Math.round((max-1)*100)+' hız artışı)':''),null,joined.cues);
  }
 }catch(e){status('Fish Audio: '+e.message);}finally{if(ac)await ac.close().catch(()=>{});busy=false;buttons();}
};

a.onplay=()=>{if(recording||mode==='timeline')return;stopDemo();mode='audio';cancelAnimationFrame(frame);tick();buttons();};a.onpause=()=>{if(mode==='audio')stop();};a.onended=()=>{if(mode==='audio')stop();};
$('preview').onclick=async()=>{stop();mode='timeline';a.currentTime=0;if(videoURL&&$('backgroundMode').value==='video')v.currentTime=0;start=performance.now()/1000;try{await Promise.all([a.play(),videoURL&&$('backgroundMode').value==='video'?v.play():Promise.resolve()]);tick();buttons();}catch(e){stop();status('Oynatma başarısız: '+e.message);}};
$('wav').onclick=()=>download(wav(),'anime-voice.wav');
$('mp3').onclick=async()=>{if(originalMP3){download(originalMP3,'anime-voice.mp3');return;}busy=true;buttons();try{status('MP3 hazırlanıyor…');const lib=await import('https://cdn.jsdelivr.net/npm/wasm-media-encoders@0.7.0/+esm');const enc=await lib.createMp3Encoder();enc.configure({sampleRate:result.sampleRate,channels:1,bitrate:64});const pcm=Float32Array.from(result.samples,x=>x/32768),parts=[];for(let i=0;i<pcm.length;i+=16384){parts.push(enc.encode([pcm.subarray(i,i+16384)]).slice());}parts.push(enc.finalize().slice());download(new Blob(parts,{type:'audio/mpeg'}),'anime-voice.mp3');status('MP3 hazır.');}catch(e){status('MP3 oluşturulamadı: '+e.message+' · WAV olarak indirebilirsin.');}finally{busy=false;buttons();}};
let finishRecording;
async function exportAlpha(){
 stop();const fps=Number($('alphaFps').value),longSide=Number($('alphaResolution').value);
 if(![15,24,30].includes(fps)||![720,1080].includes(longSide)||!result?.duration)return;
 // Export just the character layer and narration, with no uploaded background video.
 const before={width:c.width,height:c.height,ratio:c.style.aspectRatio};
 const scale=longSide/Math.max(c.width,c.height),width=Math.max(2,Math.round(c.width*scale/2)*2),height=Math.max(2,Math.round(c.height*scale/2)*2);
 const frames=[],count=Math.max(1,Math.ceil(result.duration*fps)),limit=512*1024*1024;
 let bytes=result.samples.length*2,cancelled=false;
 if(count>18000)return status('Şeffaf dışa aktarma çok uzun. Daha kısa bir seslendirme seç.');
 recording=true;mode='timeline';buttons();$('recordProgress').hidden=false;$('recordProgress').value=0;
 finishRecording=()=>{cancelled=true;status('Dışa aktarma iptal ediliyor…');};
 try{
  const {makeAlphaMovie}=await import('./alpha-mov.js?v=1');
  c.width=width;c.height=height;c.style.aspectRatio=width+'/'+height;
  for(let i=0;i<count;i++){
   if(cancelled)break;
   const t=i/fps;draw(t,amplitude(t));
   const blob=await new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PNG karesi oluşturulamadı.')),'image/png'));
   if(cancelled)break;
   bytes+=blob.size;if(bytes>limit)throw Error('Dosya 512 MB sınırını aşıyor. 720p veya 15 FPS seç ya da daha kısa bir bölüm oluştur.');
   frames.push(blob);
   $('recordProgress').value=(i+1)/count;
   if(i%8===0||i===count-1)status('Şeffaf video hazırlanıyor · %'+Math.round((i+1)*100/count));
   if(i%8===0)await new Promise(resolve=>setTimeout(resolve,0));
  }
  if(cancelled){status('Şeffaf video dışa aktarma iptal edildi.');return;}
  const mov=makeAlphaMovie(frames,width,height,fps,result.samples,result.sampleRate);
  download(mov,'anime-overlay-alpha.mov');status('Şeffaf MOV hazır · '+(mov.size/1048576).toFixed(1)+' MB · PNG + PCM ses');
 }catch(e){status('Şeffaf video oluşturulamadı: '+e.message);}
 finally{frames.length=0;c.width=before.width;c.height=before.height;c.style.aspectRatio=before.ratio;recording=false;mode='idle';finishRecording=null;$('recordProgress').hidden=true;buttons();draw();}
}
$('export').onclick=async()=>{if(recording||busy||!result)return;if($('backgroundMode').value==='alpha')return exportAlpha();stop();if(!c.captureStream||!window.MediaRecorder)return status('Bu tarayıcı video dışa aktarmayı desteklemiyor.');let mime=['video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));if(!mime)return status('Desteklenen video kodlayıcı bulunamadı.');let ac,stream,rec,source,raf,timer,parts=[],cancelled=false,finished=false;recording=true;buttons();$('recordProgress').hidden=false;$('recordProgress').value=0;
 const cleanup=()=>{cancelAnimationFrame(raf);clearTimeout(timer);try{source?.stop();}catch{}v.pause();stream?.getTracks().forEach(t=>t.stop());ac?.close().catch(()=>{});recording=false;mode='idle';finishRecording=null;$('recordProgress').hidden=true;buttons();draw();};
 try{ac=new (window.AudioContext||window.webkitAudioContext)();await ac.resume();let buf=ac.createBuffer(1,result.samples.length,result.sampleRate);buf.copyToChannel(Float32Array.from(result.samples,x=>x/32768),0);source=ac.createBufferSource();source.buffer=buf;let dest=ac.createMediaStreamDestination();source.connect(dest);stream=c.captureStream(30);for(let tr of dest.stream.getAudioTracks())stream.addTrack(tr);rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:3500000});rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};rec.onerror=e=>{cancelled=true;status('Kayıt başarısız: '+(e.error?.message||'kodlayıcı hatası'));cleanup();};rec.onstop=()=>{if(!cancelled&&parts.length){const type=rec.mimeType||mime;download(new Blob(parts,{type}),($('backgroundMode').value==='green'?'anime-overlay-green':'anime-video')+(type.includes('mp4')?'.mp4':'.webm'));status('Video dışa aktarıldı.');}cleanup();};finishRecording=()=>{if(finished)return;finished=true;cancelled=true;status('Video dışa aktarma iptal edildi.');if(rec.state!=='inactive')rec.stop();else cleanup();};if(videoURL&&$('backgroundMode').value==='video'){v.currentTime=0;await v.play();}mode='timeline';start=performance.now()/1000;draw(0);rec.start(500);source.start();let duration=total();let render=()=>{let t=Math.min(duration,Math.max(0,performance.now()/1000-start));draw(t);$('recordProgress').value=t/duration;if(t<duration&&!finished)raf=requestAnimationFrame(render);};render();timer=setTimeout(()=>{if(!finished){finished=true;if(rec.state!=='inactive')rec.stop();}},duration*1000);status('Video dışa aktarılıyor. Bu sekmeyi açık tut.');}catch(e){cancelled=true;status('Video dışa aktarılamadı: '+e.message);if(rec&&rec.state!=='inactive')rec.stop();else cleanup();}};
const studioTabs=['Voice','Characters','Export'];
function openStudioTab(which,focus=false){
 for(const key of studioTabs){
  const active=key===which,tab=$('tab'+key);
  tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;
  $('pane'+key).hidden=!active;
  if(active&&focus)tab.focus();
 }
}
studioTabs.forEach((key,index)=>{const tab=$('tab'+key);tab.onclick=()=>openStudioTab(key);tab.onkeydown=e=>{let next=e.key==='ArrowRight'?(index+1)%3:e.key==='ArrowLeft'?(index+2)%3:e.key==='Home'?0:e.key==='End'?2:null;if(next!==null){e.preventDefault();openStudioTab(studioTabs[next],true);}};});
$('galleryTarget').onchange=updateGallery;

renderDialogueRows();buildGallery();sceneUI();backgroundUI();buttons();
