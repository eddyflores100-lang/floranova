(() => {
const normalize = s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim();
function route(s){
 const n=normalize(s);
 if(!n || /\b(no (quiero|abras|publiques|compro|compres|busques|me|muestres|tomes)|no quiero|nunca|sin abrir)\b/.test(n)) return null;
 const hits=[];
 if(/\b(ferreterias?|viveros?)\b/.test(n))hits.push(/\bferreterias?\b/.test(n)?'hardware':'nursery');
 if(/\b(adopcion|adoptar|adopciones)\b/.test(n))hits.push(/\b(dar|poner|ofrecer|entregar|mi planta|publicar)\b/.test(n)?'give':'adopt');
 if(/\b(tienda|mercado|comprar|compras|catalogo)\b/.test(n)&&!hits.some(x=>x==='hardware'||x==='nursery'))hits.push('store');
 if(/\b(foto|camara|fotografiar|escanear|escanea|capturar)\b/.test(n))hits.push('camera');
 if(/\b(revisar|revisa|analizar|analiza)\b/.test(n)&&!hits.length)hits.push('scan');
 return hits.length===1?hits[0]:null;
}
if(typeof module!=='undefined'&&module.exports){module.exports={route};return;}
const maps={hardware:'https://www.google.com/maps/search/?api=1&query=ferreter%C3%ADas+cerca+de+m%C3%AD',nursery:'https://www.google.com/maps/search/?api=1&query=viveros+cerca+de+m%C3%AD'};
const titles={give:'Dar en adopción',adopt:'Adopciones',store:'Tienda',camera:'Cámara',scan:'Revisar con Astra',hardware:'Ferreterías',nursery:'Viveros'};
const dialog=document.createElement('dialog');
dialog.setAttribute('aria-labelledby','flora-agent-title');
dialog.style.cssText='margin:auto;padding:22px;border:0;border-radius:21px;width:min(92vw,440px);background:white;color:#133d2e;box-shadow:0 0 0 100vmax #14281f75;font:16px system-ui;z-index:999999';
dialog.innerHTML='<h2 id="flora-agent-title" style="font-size:24px;margin:0 0 10px">Asistente FloraNova</h2><p>Pídeme abrir la cámara, buscar ferreterías, ir a la tienda o dar una planta en adopción.</p><form id="flora-command"><label for="flora-request">¿Qué quieres hacer?</label><input id="flora-request" maxlength="220" autocomplete="off" style="width:100%;border:1px solid #6d9c85;border-radius:8px;padding:9px;margin:8px 0" placeholder="Quiero dar mi planta en adopción"><button type="submit">Ir</button> <button type="button" id="flora-speak">Dictar comando</button> <button type="button" id="flora-close">Cerrar</button></form><p id="flora-agent-result" aria-live="polite"></p>';
document.body.append(dialog);
const ui=x=>dialog.querySelector('#flora-'+x), field=ui('request'), feedback=ui('agent-result');
const talk=document.createElement('button');talk.textContent='Asistente';talk.style.cssText='position:fixed;z-index:99999;top:14px;left:14px;background:#174b38;color:white;border-radius:10px;padding:11px 13px;font:600 14px system-ui';talk.onclick=()=>dialog.showModal();document.body.append(talk);
ui('close').onclick=()=>dialog.close();
function go(){
 const action=route(field.value);
 if(!action){feedback.textContent='Indica una sola opción: cámara, tienda, adopción, ferreterías o viveros.';return;}
 if(maps[action]){window.location.assign(maps[action]);return;}
 if(action==='scan'){window.location.assign('/floranova/astra.html');return;}
 sessionStorage.setItem('floraPendingAction',action);
 window.dispatchEvent(new CustomEvent('flora-navigate'));
 dialog.close();
}
ui('command').onsubmit=e=>{e.preventDefault();go();};
let recording,stream,timer;
function cleanup(){clearTimeout(timer);stream?.getTracks().forEach(t=>t.stop());}
ui('speak').onclick=async()=>{
 if(recording?.state==='recording'){recording.stop();return;}
 try{
  stream=await navigator.mediaDevices.getUserMedia({audio:true});recording=new MediaRecorder(stream);const parts=[];
  recording.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};
  recording.onstop=async()=>{cleanup();ui('speak').textContent='Dictar comando';ui('speak').disabled=true;feedback.textContent='Transcribiendo…';
  try{const blob=new Blob(parts,{type:recording.mimeType});if(location.protocol==='https:'){field.value=await window.FloraVoice(blob,'es');go();return;}const audio=await new Promise((ok,bad)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=bad;r.readAsDataURL(blob)});
  const r=await fetch('/api/command-audio',{method:'POST',headers:{'Content-Type':'application/json','X-FloraNova-Preview':'1'},body:JSON.stringify({audio})});
  const data=await r.json();if(!r.ok)throw Error(data.error);field.value=data.transcript;go();
  }catch(e){feedback.textContent=e.message||'No se entendió el comando.';}finally{ui('speak').disabled=false;}};
  recording.start();ui('speak').textContent='Detener';feedback.textContent='Escuchando…';timer=setTimeout(()=>{if(recording.state==='recording')recording.stop()},12000);
 }catch{cleanup();feedback.textContent='El micrófono no está disponible. Puedes escribir el comando.';}
};
dialog.addEventListener('close',()=>{if(recording?.state==='recording'){recording.onstop=cleanup;recording.stop();}});
window.addEventListener('pagehide',cleanup);
window.addEventListener('flora-login-needed',()=>{if(!dialog.open)dialog.showModal();feedback.textContent='Inicia sesión en FloraNova. Después abriré '+(titles[sessionStorage.getItem('floraPendingAction')]||'la sección pedida')+'.';});
})();
