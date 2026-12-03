'use strict';
const hint=document.getElementById('offline');
if(!document.body.requestFullscreen)document.getElementById('full').hidden=true;
if('serviceWorker' in navigator && window.isSecureContext){
  navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>{hint.textContent='Disponible sin conexión';hint.dataset.ready='yes';}).catch(()=>{hint.textContent='No se pudo preparar el modo sin conexión';});
}else{hint.textContent='Para el modo sin conexión, abre la app mediante HTTPS';}
let lock=null, requesting=false;
const play=document.getElementById('play');
async function screen(){
  const running=play.dataset.running==='true'&&document.visibilityState==='visible';
  if(!running){if(lock){const old=lock;lock=null;await old.release().catch(()=>{});}return;}
  if(lock||requesting||!navigator.wakeLock)return;
  requesting=true;
  try{
    const current=await navigator.wakeLock.request('screen');
    if(play.dataset.running!=='true'||document.visibilityState!=='visible'){await current.release();return;}
    lock=current;
    current.addEventListener('release',()=>{if(lock===current)lock=null;});
  }catch{}finally{requesting=false;}
}
new MutationObserver(screen).observe(play,{attributes:true,attributeFilter:['data-running']});
document.addEventListener('visibilitychange',screen);
