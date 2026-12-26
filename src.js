import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = s => document.querySelector(s);
const ui = {
  canvas: $('#world'), creator: $('#creatorWrap'), dialogue: $('#dialogueWrap'), story: $('#storyWrap'),
  name: $('#studentName'), heroName: $('#heroName'), quirk: $('#quirkPicker'), creatorHero: $('#creatorHero'),
  topName: $('#topName'), miniAvatar: $('#miniAvatar'), title: $('#missionTitle'), copy: $('#missionCopy'), progress: $('#progressFill'), progressText: $('#progressText'),
  objective: $('#nextObjective'), location: $('#locationName'), clock: $('#clock'), period: $('#periodTag'), interact: $('#interactBtn'), mapDot: $('#mapDot'), toast: $('#toast')
};
const storyChapters = [
 ['01','A New Beginning','Your first morning, first friends, and the first step toward a hero’s life.'],
 ['02','The First Test','A surprise assessment asks what kind of hero you want to become.'],
 ['03','A Day of Rivalries','Teamwork gets complicated when ambition enters the training ground.'],
 ['04','Beyond the Classroom','An unexpected field exercise turns a lesson into a rescue mission.'],
 ['05','The Sports Festival','Show the school what you can do—and decide what winning means.'],
 ['06','Work Study','Learn from a pro and discover the hard work behind the headlines.'],
 ['07','The Provisional Exam','A city-wide challenge tests judgment, courage, and compassion.'],
 ['08','A Hero’s Tomorrow','Your final school-year chapter: what kind of future will you build?']
];
const schedule = [
 {time:'08:30',name:'Homeroom · Class 1-A',x:-7,z:-8,icon:'🏫'},
 {time:'10:00',name:'Quirk training · Ground Beta',x:10,z:-7,icon:'⚡'},
 {time:'12:00',name:'Lunch · Cafeteria',x:-11,z:1,icon:'🍱'},
 {time:'14:00',name:'Hero studies · Main hall',x:-3,z:-11,icon:'📚'},
 {time:'16:00',name:'Dorms · Free time',x:10,z:4,icon:'🏠'}
];
const quirkList = ['✨ Pulsewave','🔥 Emberstep','🌬️ Slipstream','🛡️ Kinetic Guard','🌱 Wildgrowth'];
const saved = (()=>{try{return JSON.parse(localStorage.getItem('ua-campus-save')||'null')}catch{return null}})();
const state = {
 profile:saved?.profile||null, progress:saved?.progress||0, affinity:saved?.affinity||{}, chapters:saved?.chapters||1,
 quirk:'Pulsewave', quirkColor:'#f05d45', look:'🦸🏻‍♀️', keys:new Set(), touch:new Set(), nearest:null, clockMins:8*60+12,
 playerPos:new THREE.Vector3(0,0,8), moveTarget:null, cameraTarget:new THREE.Vector3(), activePeriod:0, started:false
};

const renderer = new THREE.WebGLRenderer({canvas:ui.canvas,antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.08;
const scene = new THREE.Scene(); scene.background=new THREE.Color('#dce9ed'); scene.fog=new THREE.Fog('#dce9ed',36,85);
const camera=new THREE.PerspectiveCamera(39,1,.1,150); camera.position.set(0,20,24);
scene.add(new THREE.HemisphereLight(0xeaf6ff,0x8f9c75,2.1));
const sun=new THREE.DirectionalLight(0xffefd4,3); sun.position.set(-12,24,13);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-28;sun.shadow.camera.right=28;sun.shadow.camera.top=28;sun.shadow.camera.bottom=-28;scene.add(sun);
const mat=(color,rough=.85)=>new THREE.MeshStandardMaterial({color,roughness:rough});
const mats={grass:mat('#a9c59b'),path:mat('#d8d4c6'),concrete:mat('#cdd3cd'),white:mat('#f5f3ea'),wall:mat('#e8e6df'),roof:mat('#849da1'),red:mat('#dc7868'),blue:mat('#687f91'),glass:new THREE.MeshStandardMaterial({color:'#a9d1d6',roughness:.35,metalness:.12}),dark:mat('#344757'),wood:mat('#ad997c'),leaf:mat('#739776'),yellow:mat('#e8c46c')};
const ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),mats.grass); ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;scene.add(ground);
const box=(x,y,z,sx,sy,sz,material, parent=scene, opts={})=>{const m=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),material);m.position.set(x,y,z);m.castShadow=opts.cast??true;m.receiveShadow=true;parent.add(m);return m};
const cyl=(x,y,z,r1,r2,h,material,parent=scene,segments=12)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,segments),material);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m};
const flatCircle=(x,z,r,color)=>{const m=new THREE.Mesh(new THREE.CircleGeometry(r,32),mat(color));m.rotation.x=-Math.PI/2;m.position.set(x,.018,z);scene.add(m);return m};
// campus paths and central plaza
box(0,.025,0,5,.06,41,mats.path);box(0,.027,-4,32,.06,4,mats.path);box(-9,.03,0,5,.06,20,mats.path);box(10,.03,0,5,.06,26,mats.path);
const plaza=new THREE.Mesh(new THREE.CircleGeometry(6,48),mat('#d9d6c9'));plaza.rotation.x=-Math.PI/2;plaza.position.set(0,.06,0);scene.add(plaza);flatCircle(0,0,1.65,'#91bbb0');flatCircle(0,0,1.05,'#e9e4d4');
// Main school building complex
function building(x,z,w,d,height,wall,roof,label,rotation=0){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);
 box(0,height/2,0,w,height,d,mat(wall),g);box(0,height+.18,0,w+.55,.4,d+.55,mat(roof),g);
 box(0,height+.48,0,w*.42,.25,d*.38,mat(roof),g);
 const cols=Math.floor(w/1.45), rows=Math.max(1,Math.floor((height-1.2)/1.45));
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
  const wx=(col-(cols-1)/2)*1.35,wy=1.05+row*1.35;
  if(Math.abs(wx)<.72&&row===0)continue;
  box(wx,wy,d/2+.012,.66,.78,.045,mats.glass,g,{cast:false});box(wx,wy+.43,d/2+.035,.73,.08,.09,mats.white,g,{cast:false});
 }
 const sign=labelSprite(label);sign.position.set(0,height+.9,d/2+.3);sign.scale.set(w*.48,1.15,1);g.add(sign);
 // entry awning and pillars
 box(0,1.3,d/2+.85,3.5,.25,1.6,mats.red,g);for(const px of [-1.5,1.5])cyl(px,.72,d/2+.95,.12,.12,1.4,mats.white,g,8);
 return g;
}
function labelSprite(text){const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#263b4a';ctx.beginPath();ctx.roundRect(14,14,484,100,20);ctx.fill();ctx.fillStyle='#ffffff';ctx.font='bold 42px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,256,64);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthTest:true}));return s;}
building(-7,-10,12,7,4.6,'#eeeae1','#7e969a','CLASS 1-A');
building(-5,-19,20,6,5.4,'#e9e6df','#778d96','U.A. MAIN HALL');
building(-12,3,8,6,3.7,'#eee4d2','#b69d76','CAFETERIA');
building(12,5,8,8,4.1,'#e2e8e0','#8ca18e','DORMITORIES');
building(10,-10,11,9,3.4,'#e8e5d9','#82969b','GROUND BETA');
// court markings
const court=box(10,.045,-10,9,.04,7,mat('#c8d6cb'));for(let x of [6,14])box(x,.07,-10,.08,.02,7,mat('#f3efe4'));for(let z of [-13.5,-6.5])box(10,.07,z,9,.02,.08,mat('#f3efe4'));
// landscaping with rounded trees and benches
function tree(x,z,s=1){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);cyl(0,.65*s,0,.18*s,.25*s,1.3*s,mat('#917c61'),g,8);for(const [yy,rr,col] of [[1.45,.72,'#7ba47a'],[2.05,.58,'#8fb386'],[2.5,.4,'#9bbf8e']]){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(rr*s,1),mat(col));crown.position.y=yy*s;crown.castShadow=true;g.add(crown)} }
[[-17,-17],[-17,-8],[-17,2],[-16,12],[-12,17],[-5,15],[2,15],[8,15],[17,13],[17,0],[18,-7],[17,-16],[6,-21],[-14,-22]].forEach(([x,z],i)=>tree(x,z,.78+(i%3)*.13));
function bench(x,z,rot=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;scene.add(g);box(0,.55,0,1.6,.13,.48,mats.wood,g);box(0,.88,-.19,1.6,.55,.1,mats.wood,g);for(const px of [-.57,.57])box(px,.28,0,.12,.55,.12,mats.dark,g)}
bench(-2,4,.2);bench(3,4,-.2);bench(-4,-3,Math.PI/2);bench(5,-2,Math.PI/2);
// light poles
for(const [x,z] of [[-15,-2],[15,1],[-2,13],[2,-16]]){cyl(x,1.8,z,.08,.1,3.6,mats.dark,scene,8);cyl(x,3.65,z,.33,.18,.22,mats.yellow,scene,12)}

const npcDefs=[
 {id:'aizawa',name:'Shota Aizawa',role:'HOMEROOM TEACHER',emoji:'🧑🏻‍🏫',x:-5,z:-5,color:'#343c4d',hair:'#252b34',kind:'teacher'},
 {id:'midoriya',name:'Izuku Midoriya',role:'CLASS 1-A · STUDENT',emoji:'🧑🏻‍🦱',x:-2,z:-1,color:'#678c68',hair:'#286843'},
 {id:'uraraka',name:'Ochaco Uraraka',role:'CLASS 1-A · STUDENT',emoji:'👩🏻',x:2,z:1,color:'#ba788c',hair:'#5c3d37'},
 {id:'bakugo',name:'Katsuki Bakugo',role:'CLASS 1-A · STUDENT',emoji:'🧑🏼',x:3,z:-4,color:'#8a6045',hair:'#dfc05b'},
 {id:'todoroki',name:'Shoto Todoroki',role:'CLASS 1-A · STUDENT',emoji:'🧑🏻',x:-11,z:-3,color:'#667d94',hair:'#d9e3dc'},
 {id:'allmight',name:'All Might',role:'U.A. FACULTY · HERO STUDIES',emoji:'🦸🏼‍♂️',x:-3,z:-16,color:'#d9ac54',hair:'#dfbd62',kind:'teacher'},
 {id:'iida',name:'Tenya Iida',role:'CLASS 1-A · CLASS REP',emoji:'🧑🏻‍💼',x:-12,z:0,color:'#657b9a',hair:'#28364a'},
 {id:'tsuyu',name:'Tsuyu Asui',role:'CLASS 1-A · STUDENT',emoji:'🐸',x:6,z:5,color:'#7b8c52',hair:'#31584b'}
];
function makePerson({x,z,color,hair='#343944',kind='student',player=false}){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);g.userData.baseY=0;
 const body= new THREE.Mesh(new THREE.CylinderGeometry(.28,.35,.88,10),mat(color));body.position.y=1.08;body.castShadow=true;g.add(body);
 const neck=cyl(0,1.63,0,.095,.11,.2,mat('#dba986'),g,8);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.28,14,12),mat(player?'#d9a982':'#e0b698'));head.position.y=1.91;head.scale.set(1,1.14,.95);head.castShadow=true;g.add(head);
 const hairMesh=new THREE.Mesh(new THREE.IcosahedronGeometry(.3,1),mat(hair));hairMesh.position.set(0,2.09,-.015);hairMesh.scale.set(1.05,.65,1.04);hairMesh.castShadow=true;g.add(hairMesh);
 for(const side of [-1,1]){const leg=box(side*.13,.48,0,.15,.65,.16,mat(player?'#43556a':'#596676'),g);leg.geometry.translate(0,0,0);const arm=box(side*.34,1.14,0,.13,.57,.14,mat(color),g);arm.rotation.z=side*-.08;}
 const belt=box(0,.67,0,.42,.09,.36,mat('#dbc897'),g);
 if(player){const cape=box(0,1.16,-.24,.48,.8,.06,mat(state.quirkColor),g);cape.rotation.x=-.08;const badge=new THREE.Mesh(new THREE.SphereGeometry(.1,10,10),mat('#f5cd73'));badge.position.set(0,1.12,.22);g.add(badge)}
 if(kind==='teacher'){const scarf=box(0,1.67,-.18,.55,.11,.14,mat('#242a32'),g);}
 g.userData.parts={body,head,legs:g.children.filter(o=>o.geometry?.type==='BoxGeometry')};return g;
}
const player=makePerson({x:0,z:8,color:'#f2efe5',hair:'#315e59',player:true});
const npcs=npcDefs.map(d=>({...d,mesh:makePerson(d)}));
const marker=new THREE.Group();scene.add(marker);const ring=new THREE.Mesh(new THREE.RingGeometry(.63,.73,32),new THREE.MeshBasicMaterial({color:'#f2a54d',side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.05;marker.add(ring);marker.visible=false;
const destinations=[
 {id:'class',name:'Class 1-A',x:-7,z:-5,emoji:'🏫'},
 {id:'training',name:'Ground Beta',x:10,z:-5,emoji:'⚡'},
 {id:'cafeteria',name:'Cafeteria',x:-11,z:0,emoji:'🍱'},
 {id:'mainhall',name:'Main Hall',x:-3,z:-15,emoji:'📚'},
 {id:'dorm',name:'Dormitories',x:10,z:1,emoji:'🏠'}
];
const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2();
function canvasSize(){const r=ui.canvas.getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix()}
window.addEventListener('resize',canvasSize);canvasSize();
function worldToScreen(x,z){const p=new THREE.Vector3(x,0,z).project(camera);return {x:(p.x*.5+.5)*innerWidth,y:(-p.y*.5+.5)*innerHeight}}
function save(){localStorage.setItem('ua-campus-save',JSON.stringify({profile:state.profile,progress:state.progress,affinity:state.affinity,chapters:state.chapters}))}
function toast(msg){ui.toast.textContent=msg;ui.toast.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>ui.toast.classList.remove('show'),2200)}
function setMission(phase){state.progress=Math.max(state.progress,phase);save();renderMission()}
function renderMission(){
 const m=[
  ['First day at U.A.','Get to Class 1-A before homeroom begins. Your new classmates are waiting.','Head to Class 1-A','🧭'],
  ['A teacher’s first impression','Find Mr. Aizawa outside the classroom and introduce yourself.','Talk to Aizawa','👨‍🏫'],
  ['Prove your potential','Walk over to Ground Beta. Your first quirk assessment is about to begin.','Go to Ground Beta','⚡'],
  ['A new friend','Find Izuku near the quad and share a moment after training.','Talk to Izuku','💬'],
  ['The day is yours','Explore campus, meet your classmates, and make this school your own.','Explore the campus','🌿']
 ][Math.min(state.progress,4)];
 ui.title.textContent=m[0];ui.copy.textContent=m[1];ui.objective.textContent=m[2];$('#objectiveIcon').textContent=m[3];ui.progress.style.width=`${Math.min(100,8+state.progress*23)}%`;ui.progressText.textContent=`${Math.min(state.progress,4)} / 4`;
 const unlock=Math.max(1,Math.min(8,1+Math.floor(state.progress/1.2)));state.chapters=Math.max(state.chapters,unlock);renderSchedule();save();
}
function renderSchedule(){
 const list=$('#scheduleList');list.innerHTML='';const minutes=state.clockMins%1440;let period=0;
 schedule.forEach((s,i)=>{const t=Number(s.time.slice(0,2))*60+Number(s.time.slice(3));if(minutes>=t)period=i;const row=document.createElement('div');row.className='schedule-item'+(i===period?' current':'');row.innerHTML=`<span class="schedule-time">${s.time}</span><i class="schedule-dot"></i><span class="schedule-name">${s.name}</span>`;row.addEventListener('click',()=>{state.moveTarget=new THREE.Vector3(s.x,0,s.z);toast(`On your way to ${s.name.split(' · ')[0]}`)});list.appendChild(row)});
 state.activePeriod=period;ui.period.textContent=`PERIOD 0${period+1}`;ui.clock.textContent=`MON · ${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
}
setInterval(()=>{if(state.started){state.clockMins+=1;renderSchedule()}},5000);
function updateMap(){const x=THREE.MathUtils.clamp((state.playerPos.x+20)/40*100,3,95),y=THREE.MathUtils.clamp((state.playerPos.z+22)/42*100,3,95);ui.mapDot.style.left=`${x}%`;ui.mapDot.style.top=`${y}%`}
function currentLocation(){let best='CENTRAL QUAD';let dist=9;for(const d of destinations){const q=Math.hypot(d.x-state.playerPos.x,d.z-state.playerPos.z);if(q<dist){dist=q;best=d.name.toUpperCase()}}ui.location.textContent=`U.A. HIGH SCHOOL · ${best}`;updateMap()}
function interactTarget(){if(state.nearest?.type==='npc'){openDialogue(state.nearest.data);return}if(state.nearest?.type==='destination'){const d=state.nearest.data;if(d.id==='class'&&state.progress===0){setMission(1);openCustom('Shota Aizawa','HOMEROOM TEACHER','🧑🏻‍🏫','Homeroom begins','“You made it. Good. I don’t care about big entrances—I care about what you do when things get difficult. Let’s see how you handle today.”',[['I’ll give it everything.','I can work with that. Get to Ground Beta when you’re ready.'],['I’m ready to learn.','That’s what you’re here for. Don’t waste the opportunity.']]);return}if(d.id==='training'&&state.progress===2){setMission(3);openCustom('Shota Aizawa','HOMEROOM TEACHER','🧑🏻‍🏫','Assessment complete','“You have potential. Potential is not the same as skill, though. Keep showing up and putting in the work.”',[['I understand.','Good. Take a breath. You’ve earned a short break.'],['I’ll keep training.','That’s the answer I was looking for.']]);return}toast(`${d.name} · Explore the area and meet the people here.`);return}}
function tryInteract(){if(state.nearest)interactTarget();else toast('Walk closer to a classmate or campus entrance to interact.')}
function refreshNearest(){let nearest=null,best=2.8;for(const n of npcs){const d=Math.hypot(n.mesh.position.x-player.position.x,n.mesh.position.z-player.position.z);if(d<best){nearest={type:'npc',data:n};best=d}}
 for(const d of destinations){const dist=Math.hypot(d.x-player.position.x,d.z-player.position.z);if(dist<2.2&&dist<best){nearest={type:'destination',data:d};best=dist}}
 state.nearest=nearest;ui.interact.classList.toggle('show',!!nearest);$('#mobileInteract').classList.toggle('hidden',!nearest);if(nearest){marker.position.set(nearest.data.mesh?.position.x??nearest.data.x,.035,nearest.data.mesh?.position.z??nearest.data.z);marker.visible=true}else marker.visible=false;
}
const conversations={
 aizawa:{title:'No shortcuts to the top',text:'“The hero course is not a place to coast. You have a lot to learn—and so do I. Show me that you can keep moving forward.”',choices:[['Ask about the assessment','Aizawa gives you a small nod. “Ground Beta. Be there in five.”',2],['Ask what makes a hero','“Someone who acts when it matters. The rest is noise.”',null]]},
 midoriya:{title:'A notebook full of dreams',text:'“I’ve been studying everyone’s quirks for years. But being here, actually training with all of you… it’s different. It’s incredible!”',choices:[['Talk about your quirk','He listens closely, then starts sketching an idea for a new training drill.',3],['Ask about his notes','His eyes light up as he explains the thought behind every page. You feel like a new friend is taking shape.',3]]},
 uraraka:{title:'A little kindness goes far',text:'“First day jitters? You’re doing great! It’s nice to have another person around who’s figuring it all out as they go.”',choices:[['Share a laugh','She grins. You feel a little more at home.',null],['Ask about her goals','She talks about using her training to support the people she cares about.',null]]},
 bakugo:{title:'A challenge accepted',text:'“Don’t get in my way. If you’re here to be a hero, then prove it on the training field—not with talk.”',choices:[['Challenge him to train','He smirks. “Finally, someone gets it. Ground Beta. Don’t be late.”',null],['Wish him luck','“I don’t need luck.” He sounds almost amused.',null]]},
 todoroki:{title:'Quiet determination',text:'“There’s more than one way to become strong. I’m still figuring out what mine looks like. Maybe we all are.”',choices:[['Ask to train together','“Sure. Let’s see what we can learn from each other.”',null],['Talk about school','He gives a quiet smile. “It’s a lot, isn’t it?”',null]]},
 allmight:{title:'The shape of a hero',text:'“A hero’s strength is not just what they can do. It is the hope they give to someone who needs it. Keep that close, young student!”',choices:[['Ask for advice','“Begin with kindness. The rest can be learned.”',null],['Thank him','His laugh rings across the hall. You leave standing a little taller.',null]]},
 iida:{title:'Class representative on duty',text:'“Welcome! I’m Tenya Iida, class representative. I can help you find your next room. Punctuality is a great habit to build!”',choices:[['Ask about the schedule','He points out each campus building and gives you an enthusiastic tour.',null],['Thank your class rep','“It is my duty!” He adjusts his glasses proudly.',null]]},
 tsuyu:{title:'A calm moment by the dorms',text:'“You seem nice. It’s good to take a breath between classes, ribbit. We all need a quiet moment now and then.”',choices:[['Ask about dorm life','She tells you about the common room and her favorite spot by the courtyard.',null],['Enjoy the quiet','You sit together for a while. Sometimes that’s all the conversation you need.',null]]}
};
function openDialogue(n){const info=conversations[n.id];if(!info)return;const count=state.affinity[n.id]||0;state.affinity[n.id]=count+1;save();openCustom(n.name,n.role,n.emoji,info.title,info.text,info.choices.map(c=>[c[0],c[1],c[2],n.id]));}
function openCustom(name,role,emoji,title,text,choices){$('#speakerName').textContent=name;$('#speakerRole').textContent=role;$('#portrait').textContent=emoji;$('#dialogueTitle').textContent=title;$('#dialogueText').textContent=text;$('#dialogueKicker').textContent='A quick conversation';const holder=$('#dialogueChoices');holder.innerHTML='';choices.forEach((c,i)=>{const b=document.createElement('button');b.className='choice-btn'+(i===0?' primary':'');b.textContent=c[0];b.addEventListener('click',()=>{if(c[2]!=null)setMission(c[2]);if(c[3]){state.affinity[c[3]]=(state.affinity[c[3]]||0)+1;save()}$('#dialogueText').textContent=c[1];holder.innerHTML='';const done=document.createElement('button');done.className='choice-btn primary';done.textContent='Continue exploring';done.addEventListener('click',closeDialogue);holder.appendChild(done)});holder.appendChild(b)});ui.dialogue.classList.add('open')}
function closeDialogue(){ui.dialogue.classList.remove('open')}
function renderChapters(){const grid=$('#chapterList');grid.innerHTML='';storyChapters.forEach((ch,i)=>{const unlocked=i<state.chapters;const card=document.createElement('button');card.className='chapter'+(i<state.progress?' done':'');card.innerHTML=`<span class="chapter-num">CHAPTER ${ch[0]}</span>${!unlocked?'<span class="chapter-lock">🔒</span>':''}<b>${ch[1]}</b><small>${ch[2]}</small>`;card.addEventListener('click',()=>{if(!unlocked){toast('Keep exploring to unlock the next chapter.');return}openCustom(`Chapter ${ch[0]}`,'HERO JOURNEY · STORY JOURNAL',i<4?'📖':'⭐',ch[1],ch[2]+' This chapter is yours to shape—meet your classmates, explore U.A., and choose what kind of hero you want to be.',[['Back to campus','You close your journal, ready to keep writing your story.']]);});grid.appendChild(card)})}
function showStory(){renderChapters();ui.story.classList.add('open')}
function openHeroCard(){const p=state.profile||{name:'New student',hero:'Hero-in-training',quirk:'Pulsewave'};openCustom(p.name.toUpperCase(),'STUDENT HERO PROFILE',p.look||'🦸🏻‍♀️',p.hero||'Hero-in-training',`Quirk: ${p.quirk||'Pulsewave'}. Class: 1-A. Story chapters unlocked: ${state.chapters} / 8. Classmates met: ${Object.keys(state.affinity).length} / 8. Keep showing up—your potential is still taking shape.`,[['Back to campus','Your hero card is ready whenever you need it.']])}
$('#closeDialogue').addEventListener('click',closeDialogue);ui.dialogue.addEventListener('click',e=>{if(e.target===ui.dialogue)closeDialogue()});
$('#closeStory').addEventListener('click',()=>ui.story.classList.remove('open'));ui.story.addEventListener('click',e=>{if(e.target===ui.story)ui.story.classList.remove('open')});
$('#journalBtn').addEventListener('click',showStory);$('#heroBtn').addEventListener('click',openHeroCard);$('#helpBtn').addEventListener('click',()=>toast('Move: WASD / arrows · Talk: E · Walk: click ground · Journal: J'));
document.querySelectorAll('.top-link').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('.top-link').forEach(b=>b.classList.remove('active'));btn.classList.add('active');if(btn.dataset.view==='story')showStory();if(btn.dataset.view==='profile')openHeroCard()}));
$('#mobileMenu').addEventListener('click',()=>showStory());$('#interactBtn').addEventListener('click',tryInteract);$('#mobileInteract').addEventListener('click',tryInteract);
$('#lookOptions').addEventListener('click',e=>{const b=e.target.closest('[data-look]');if(!b)return;document.querySelectorAll('#lookOptions .option-chip').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');state.look=b.dataset.look;ui.creatorHero.textContent=state.look});
$('#colorOptions').addEventListener('click',e=>{const b=e.target.closest('[data-color]');if(!b)return;document.querySelectorAll('.color-swatch').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');state.quirkColor=b.dataset.color});
$('#quirkPicker').addEventListener('click',()=>{let i=quirkList.findIndex(q=>q.includes(state.quirk));state.quirk=quirkList[(i+1)%quirkList.length].split('  ')[1];$('#quirkPicker').textContent=quirkList[(i+1)%quirkList.length]+'　⌄';toast(`Quirk selected: ${state.quirk}`)});
$('#startGame').addEventListener('click',()=>{
 const name=ui.name.value.trim()||'Avery';const hero=ui.heroName.value.trim()||`${name.split(/\\s+/)[0]} the Brave`;
 state.profile={name,hero,quirk:state.quirk,look:state.look,color:state.quirkColor};state.started=true;ui.creator.classList.remove('open');ui.topName.textContent=name.split(' ')[0];ui.miniAvatar.textContent=state.look;save();toast(`Welcome to U.A., ${name.split(' ')[0]}! Class 1-A is this way.`);renderMission();
});
if(state.profile){state.started=true;ui.creator.classList.remove('open');ui.topName.textContent=state.profile.name.split(' ')[0];ui.miniAvatar.textContent=state.profile.look||'🦸🏻‍♀️';state.quirk=state.profile.quirk||'Pulsewave';state.quirkColor=state.profile.color||'#f05d45';state.look=state.profile.look||'🦸🏻‍♀️';ui.creatorHero.textContent=state.look;const savedQuirk=quirkList.find(q=>q.includes(state.quirk));if(savedQuirk)ui.quirk.textContent=savedQuirk+'　⌄'}
renderMission();

const keyMap={KeyW:'up',ArrowUp:'up',KeyS:'down',ArrowDown:'down',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right'};
window.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(keyMap[e.code]){state.keys.add(keyMap[e.code]);state.moveTarget=null}if(e.code==='KeyE'||e.code==='Space')tryInteract();if(e.code==='KeyJ')showStory();if(e.code==='Escape'){closeDialogue();ui.story.classList.remove('open')}});
window.addEventListener('keyup',e=>{if(keyMap[e.code])state.keys.delete(keyMap[e.code])});
document.querySelectorAll('.touch-btn').forEach(b=>{const dir=b.dataset.dir;const down=e=>{e.preventDefault();state.touch.add(dir);state.moveTarget=null};const up=e=>{e.preventDefault();state.touch.delete(dir)};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('pointerleave',up)});
ui.canvas.addEventListener('pointerdown',e=>{if(!state.started||ui.dialogue.classList.contains('open')||ui.creator.classList.contains('open'))return;const rect=ui.canvas.getBoundingClientRect();pointer.x=(e.clientX-rect.left)/rect.width*2-1;pointer.y=-(e.clientY-rect.top)/rect.height*2+1;raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObject(ground);if(hit.length){state.moveTarget=new THREE.Vector3(hit[0].point.x,0,hit[0].point.z);state.moveTarget.x=THREE.MathUtils.clamp(state.moveTarget.x,-20,20);state.moveTarget.z=THREE.MathUtils.clamp(state.moveTarget.z,-21,18)}});
function tick(){requestAnimationFrame(tick);const dt=Math.min(clock.getDelta(),.04);const active=new Set([...state.keys,...state.touch]);let dx=(active.has('right')?1:0)-(active.has('left')?1:0),dz=(active.has('down')?1:0)-(active.has('up')?1:0);let moving=false;
 if(dx||dz){const len=Math.hypot(dx,dz);dx/=len;dz/=len;player.position.x+=dx*5.1*dt;player.position.z+=dz*5.1*dt;player.rotation.y=Math.atan2(dx,dz);state.moveTarget=null;moving=true}
 else if(state.moveTarget){const dx2=state.moveTarget.x-player.position.x,dz2=state.moveTarget.z-player.position.z,len=Math.hypot(dx2,dz2);if(len<.3){state.moveTarget=null}else{const step=Math.min(len,4.6*dt);player.position.x+=dx2/len*step;player.position.z+=dz2/len*step;player.rotation.y=Math.atan2(dx2,dz2);moving=true}}
 player.position.x=THREE.MathUtils.clamp(player.position.x,-21,21);player.position.z=THREE.MathUtils.clamp(player.position.z,-22,19);
 if(moving){const phase=performance.now()*.012;player.children.forEach((c,i)=>{if(c.geometry?.type==='BoxGeometry'&&(c.position.x<-.1||c.position.x>.1)&&c.position.y<.7)c.rotation.x=Math.sin(phase+i)*.22})}else player.children.forEach(c=>{if(c.geometry?.type==='BoxGeometry'&&(c.position.x<-.1||c.position.x>.1)&&c.position.y<.7)c.rotation.x=THREE.MathUtils.damp(c.rotation.x,0,9,dt)});
 for(const n of npcs){const p=n.mesh;const bob=Math.sin(performance.now()*.0015+n.x)*.025;p.position.y=bob;p.rotation.y=Math.sin(performance.now()*.0007+n.z)*.1}
 const desired=new THREE.Vector3(player.position.x,0,player.position.z);state.cameraTarget.lerp(desired,1-Math.exp(-3.2*dt));camera.position.lerp(new THREE.Vector3(state.cameraTarget.x,19.5,state.cameraTarget.z+22),1-Math.exp(-2.2*dt));camera.lookAt(state.cameraTarget.x,0,state.cameraTarget.z-1);
 refreshNearest();currentLocation();renderer.render(scene,camera)
}
const clock=new THREE.Clock();tick();
