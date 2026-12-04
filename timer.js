'use strict';
const labels={prepare:'Preparación',work:'Trabajo',rest:'Descanso',between:'Entre ciclos',cool:'Enfriamiento',done:'Terminado'};
const referencePreset={name:'Tabata',prepare:30,work:60,rest:15,rounds:6,cycles:1,between:30,cool:0};
const presets=[referencePreset,{name:'Wrestling · 3 rondas',prepare:10,work:120,rest:30,rounds:3,cycles:1,between:60,cool:30},{name:'Tabata · 8 rondas',prepare:10,work:20,rest:10,rounds:8,cycles:1,between:30,cool:30},{name:'HIIT · 2 ciclos',prepare:10,work:40,rest:20,rounds:5,cycles:2,between:60,cool:60}];
const caps={prepare:[0,3600],work:[1,3600],rest:[0,3600],rounds:[1,99],cycles:[1,20],between:[0,3600],cool:[0,3600]};
function normalize(p){const out={name:String(p.name??'').trim().slice(0,48)||'Rutina personalizada'};for(const [key,[lo,hi]] of Object.entries(caps)){const n=Number(p[key]);out[key]=Number.isFinite(n)?Math.max(lo,Math.min(hi,Math.trunc(n))):lo;}return out;}
function build(p){p=normalize(p);const parts=[];const add=(type,duration,round=1,cycle=1)=>{if(duration>0)parts.push({type,duration:1000*duration,round,cycle});};add('prepare',p.prepare);for(let c=1;c<=p.cycles;c++){for(let r=1;r<=p.rounds;r++){add('work',p.work,r,c);if(r<p.rounds)add('rest',p.rest,r,c);}if(c<p.cycles)add('between',p.between,p.rounds,c);}add('cool',p.cool,p.rounds,p.cycles);return parts;}
function format(ms){const s=Math.ceil(Math.max(0,ms)/1000);return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;}
function snapshot(parts,index,deadline,now){while(index<parts.length && now>=deadline){index++;if(index<parts.length)deadline+=parts[index].duration;}return {index,deadline,left:index<parts.length?Math.max(0,deadline-now):0};}
if(typeof module!=='undefined')module.exports={build,normalize,snapshot,format};
if(typeof document!=='undefined'){
const $=id=>document.getElementById(id), form=$('program');
const store={get(k,f){try{return JSON.parse(localStorage.getItem('yg.timer.'+k))??f;}catch{return f;}},set(k,v){try{localStorage.setItem('yg.timer.'+k,JSON.stringify(v));return true;}catch{return false;}}};
let customs=store.get('routines',[]), log=store.get('history',[]), muted=store.get('muted',false), voice=store.get('voice',false);if(!Array.isArray(customs))customs=[];if(!Array.isArray(log))log=[];
let config=normalize(store.get('last',referencePreset)),parts=[],index=0,left=0,deadline=0,running=false,begun=false,logged=false,lastSecond=-1,ctx;
function enableSound(){if(muted)return;try{const A=window.AudioContext||window.webkitAudioContext;if(!ctx&&A)ctx=new A();if(ctx?.state==='suspended')ctx.resume().catch(()=>{});}catch{}}
const cues={prepare:[[420,0,.14],[630,.17,.21]],work:[[710,0,.25],[980,.13,.37]],rest:[[590,0,.20],[380,.18,.30]],between:[[590,0,.18],[450,.16,.19],[320,.33,.30]],cool:[[500,0,.17],[390,.14,.23]],done:[[520,0,.23],[690,.16,.25],[880,.34,.45]],count3:[[720,0,.10]],count2:[[840,0,.10]],count1:[[1000,0,.12]]};
let volume=Math.min(1,Math.max(0,Number(store.get('volume',.78))||0)),master;
function cue(type,at=0){
  if(muted||!ctx)return;
  const play=()=>{
    if(muted||ctx.state!=='running')return;
    if(!master){master=ctx.createGain();master.gain.value=volume;master.connect(ctx.destination);}
    for(const [hz,delay,d] of cues[type]||[]){
      const t=ctx.currentTime+at+delay;
      for(const [ratio,level,decay] of [[1,.28,1],[2.01,.09,.63],[2.72,.065,.43],[4.05,.032,.28]]){
        const o=ctx.createOscillator(),g=ctx.createGain(),end=t+d*decay;
        o.frequency.value=hz*ratio;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+.006);g.gain.exponentialRampToValueAtTime(.0001,end);
        o.connect(g).connect(master);o.start(t);o.stop(end+.01);o.onended=()=>{o.disconnect();g.disconnect();};
      }
    }
  };
  if(ctx.state==='running')play();else ctx.resume().then(play,()=>{});
}
function announce(type){if(muted)return;cue(type);if(voice&&window.speechSynthesis){const es=speechSynthesis.getVoices().find(v=>v.localService&&v.lang.toLowerCase().startsWith('es'));if(es){speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(labels[type]);u.voice=es;u.lang=es.lang;speechSynthesis.speak(u);}}}
const phaseWords={prepare:'PREPARE',work:'WORK',rest:'REST',between:'REST BETWEEN CYCLES',cool:'COOLDOWN',done:'DONE'};
let mode='tabata';
function render(){
  const part=parts[index],done=!part,idle=!begun&&index===0,phase=idle?'work':part?.type??'done';
  const seconds=format(idle?config.work*1000:left),next=idle?{type:'rest',duration:config.rest*1000}:parts[index+1];
  if($('phase').textContent!==phaseWords[phase])$('phase').textContent=phaseWords[phase];
  $('stage').dataset.phase=phase;$('clock').textContent=seconds;$('clock-text').textContent=seconds;
  $('workout').textContent=mode==='rounds'?'Rounds':'Tabata';
  $('total').textContent=format(left+parts.slice(index+1).reduce((sum,p)=>sum+p.duration,0));
  $('restface').dataset.next=next?.type??'done';$('next-label').textContent=phaseWords[next?.type??'done'];
  $('next').textContent=format(next?.duration??0);$('next-text').textContent=`${$('next-label').textContent} ${$('next').textContent}`;
  $('round').textContent=done?0:(part.type==='between'||part.type==='cool'?0:config.rounds-part.round+1);
  $('cycle').textContent=done||part.type==='cool'?0:config.cycles-part.cycle+1;
  for(const id of ['round','cycle'])$(id).toggleAttribute('data-wide',$(id).textContent.length>1);
  for(const button of document.querySelectorAll('[data-count]')){
    const key=button.dataset.count, next=config[key]+Number(button.dataset.step);
    button.disabled=(begun&&!done)||next<caps[key][0]||next>caps[key][1];
  }

  const action=running?'PAUSE':done?'RESTART':begun?'RESUME':'START';
  $('play-label').textContent=action;$('play').setAttribute('aria-label',action);$('play').dataset.running=String(running);
  $('play-symbol').setAttribute('href',running?'#i-pause':'#i-play');
  $('skips').hidden=idle||done;$('prev').disabled=index===0;$('skip').disabled=done;$('sound').textContent=muted?'Sonido desactivado':'Sonido';
}
function reset(){running=false;begun=false;logged=false;index=0;parts=build(config);left=parts[0].duration;lastSecond=-1;render();}
function finish(){running=false;if(begun&&!logged){logged=true;log=[{name:config.name,when:new Date().toISOString()},...log].slice(0,250);store.set('history',log);}announce('done');}
function tick(){if(!running)return;const old=index;({index,deadline,left}=snapshot(parts,index,deadline,performance.now()));if(index!==old){lastSecond=-1;if(index===parts.length)finish();else announce(parts[index].type);}const s=Math.ceil(left/1000);if(s!==lastSecond&&s>=1&&s<=3&&index===old)cue('count'+s);lastSecond=s;render();}
function toggle(){enableSound();if(running){tick();running=false;}else{if(index>=parts.length)reset();const first=!begun;begun=true;running=true;deadline=performance.now()+left;if(first)announce(parts[index].type);}render();}
function move(delta){enableSound();const target=Math.max(0,Math.min(parts.length,index+delta));if(target===index)return;index=target;left=parts[index]?.duration??0;deadline=performance.now()+left;lastSecond=-1;if(!parts[index])finish();else if(running)announce(parts[index].type);render();}
function fill(){for(const k of ['name',...Object.keys(caps)])form.elements[k].value=config[k];$('voice').checked=voice;}
function selectOptions(){const all=[...presets,...customs];$('preset').replaceChildren(new Option('Personalizada',''),...all.map((p,i)=>new Option(p.name,String(i))));const id=all.findIndex(p=>JSON.stringify(normalize(p))===JSON.stringify(config));$('preset').value=id<0?'':String(id);}
function apply(message,fromForm=true){if(running&&!window.confirm('¿Quieres detener el entrenamiento actual y cargar esta rutina?'))return false;if(fromForm)config=normalize(Object.fromEntries(new FormData(form)));store.set(timerMode==='rounds'?'lastRounds':'last',config);reset();fill();selectOptions();$('notice').textContent=message;return true;}
$('preset').onchange=()=>{const value=$('preset').value;if(!value)return;const old=config;const choice=[...presets,...customs][Number(value)];if(!choice)return;config=normalize(choice);if(!apply('Rutina cargada.',false)){config=old;selectOptions();}};
form.onsubmit=e=>{e.preventDefault();apply('Rutina aplicada.');};$('save').onclick=()=>{if(!form.reportValidity()||!apply(''))return;const i=customs.findIndex(p=>p.name===config.name);if(i<0)customs.push({...config});else customs[i]={...config};const ok=store.set('routines',customs);selectOptions();$('notice').textContent=ok?'Rutina guardada.':'Rutina cargada; el navegador no permitió guardarla.';};
$('play').onclick=toggle;$('prev').onclick=()=>move(-1);$('skip').onclick=()=>move(1);$('reset').onclick=()=>{if(!running||window.confirm('¿Quieres reiniciar el entrenamiento?'))reset();};$('sound').onclick=()=>{refreshAudio();$('audio-panel').showModal();};
$('close-audio').onclick=()=>$('audio-panel').close();
function refreshAudio(){const v=Math.round(volume*100);$('volume').value=v;$('volume-value').textContent=`${v}%`;$('audio-enabled').checked=!muted;document.querySelectorAll('[data-cue]').forEach(b=>b.disabled=muted||volume===0);}
function updateGain(){if(master&&ctx)master.gain.setTargetAtTime(muted?0:volume,ctx.currentTime,.012);}
$('audio-enabled').onchange=e=>{muted=!e.target.checked;store.set('muted',muted);if(!muted)enableSound();else window.speechSynthesis?.cancel();updateGain();refreshAudio();render();};
$('volume').oninput=e=>{volume=Number(e.target.value)/100;store.set('volume',volume);updateGain();refreshAudio();};
document.querySelectorAll('[data-cue]').forEach(b=>b.onclick=()=>{enableSound();cue(b.dataset.cue);if(b.dataset.cue==='count3'){cue('count2',.45);cue('count1',.9);}});
$('voice').onchange=e=>{voice=e.target.checked;store.set('voice',voice);};$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.body.requestFullscreen();}catch{$('notice').textContent='Pantalla completa no disponible en este navegador.';}};
$('laps').onclick=()=>{const list=$('entries');list.replaceChildren();for(const row of log.slice(0,30)){const li=document.createElement('li');li.textContent=`${row.name} · ${new Date(row.when).toLocaleString('es')}`;list.append(li);}if(!list.children.length){const li=document.createElement('li');li.textContent='Aún no hay entrenamientos completados.';list.append(li);}$('history').showModal();};$('close').onclick=()=>$('history').close();
for(const button of document.querySelectorAll('[data-count]'))button.onclick=()=>{
  const key=button.dataset.count, next=config[key]+Number(button.dataset.step);
  if((begun&&parts[index])||next<caps[key][0]||next>caps[key][1])return;
  config={...config,[key]:next};
  store.set(timerMode==='rounds'?'lastRounds':'last',config);
  reset();fill();selectOptions();
};
function openEditor(){fill();selectOptions();$('notice').textContent='';$('editor').showModal();}
for(const id of ['edit','edit-time','more-edit'])$(id).onclick=openEditor;
$('close-editor').onclick=()=>$('editor').close();
let timerMode='tabata', stopwatchStart=null, stopwatchElapsed=0;
function selectMode(next){
  if(next==='tabata'||next==='rounds'){
    if(next!==timerMode){if(begun&&parts[index]&&!window.confirm('¿Quieres cambiar de modo y reiniciar el temporizador actual?'))return;
      timerMode=next;mode=next;
      config=normalize(store.get(next==='rounds'?'lastRounds':'last',next==='rounds'?presets[1]:referencePreset));reset();
    }
  }
  mode=next;$('mobile-shell').dataset.mode=next;
  const visible=next==='tabata'||next==='rounds';
  for(const id of ['stage','restface','controls'])$(id).hidden=!visible;
  for(const id of ['stopwatch','more'])$(id).hidden=id!==next;
  for(const b of document.querySelectorAll('[data-mode]')){if(b.dataset.mode===next)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');}
  render();
}
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>selectMode(b.dataset.mode);
function stopwatchTime(){return stopwatchElapsed+(stopwatchStart===null?0:performance.now()-stopwatchStart);}
function stopwatchDisplay(ms){const cs=Math.floor(ms/10);return `${String(Math.floor(cs/6000)).padStart(2,'0')}:${String(Math.floor(cs/100)%60).padStart(2,'0')}.${String(cs%100).padStart(2,'0')}`;}
function drawStopwatch(){if(mode==='stopwatch')$('stop-clock').textContent=stopwatchDisplay(stopwatchTime());}
$('stop-play').onclick=()=>{if(stopwatchStart!==null){stopwatchElapsed=stopwatchTime();stopwatchStart=null;}else stopwatchStart=performance.now();$('stop-play').textContent=stopwatchStart===null?'START':'PAUSE';drawStopwatch();};
$('stop-reset').onclick=()=>{stopwatchElapsed=0;stopwatchStart=null;$('stop-play').textContent='START';$('lap-list').replaceChildren();drawStopwatch();};
$('stop-lap').onclick=()=>{if(stopwatchStart===null)return;const li=document.createElement('li');li.textContent=stopwatchDisplay(stopwatchTime());$('lap-list').append(li);};
document.addEventListener('visibilitychange',tick);document.addEventListener('keydown',e=>{if((mode==='tabata'||mode==='rounds')&&!$('editor').open&&e.code==='Space'&&!e.repeat&&!$('history').open&&!$('audio-panel').open&&!e.target.closest('input,button,select,textarea,[contenteditable]')){e.preventDefault();toggle();}});window.setInterval(()=>{tick();drawStopwatch();},80);reset();fill();selectOptions();
}
