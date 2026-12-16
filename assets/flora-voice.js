(() => {
let worker, seq=0;const pending=new Map();
window.FloraVoice=(blob,language='es')=>new Promise(async(resolve,reject)=>{
let ctx;try{
 ctx=new AudioContext();const decoded=await ctx.decodeAudioData(await blob.arrayBuffer());if(decoded.duration>32)throw Error('La nota no debe superar 30 segundos.');
 const offline=new OfflineAudioContext(1,Math.ceil(decoded.duration*16000),16000), src=offline.createBufferSource();src.buffer=decoded;src.connect(offline.destination);src.start();
 const rendered=await offline.startRendering(), values=rendered.getChannelData(0);
 if(!worker){
  worker=new Worker('/floranova/assets/flora-whisper-worker.js',{type:'module'});
  worker.onmessage=e=>{const t=pending.get(e.data.id);if(!t)return;pending.delete(e.data.id);clearTimeout(t.timer);e.data.error?t.reject(Error(e.data.error)):t.resolve(e.data.text);};
  worker.onerror=()=>{for(const t of pending.values()){clearTimeout(t.timer);t.reject(Error('No cargó el reconocimiento de voz. Puedes escribir.'));}pending.clear();worker?.terminate();worker=null;};
 }
 const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error('La voz tardó demasiado. Puedes escribir.'));},100000);
 pending.set(id,{resolve,reject,timer});worker.postMessage({id,language,values},[values.buffer]);
}catch(e){reject(e)}finally{ctx?.close().catch(()=>{});}
});
})();
