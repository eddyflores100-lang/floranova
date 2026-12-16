import {pipeline,env} from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';
env.allowLocalModels=false;
let task;
self.onmessage=async({data:{id,language,values}})=>{try{
 task??=pipeline('automatic-speech-recognition','Xenova/whisper-tiny',{device:'wasm',dtype:'q8'});
 const asr=await task;
 const r=await asr(values,{language:language==='en'?'english':'spanish',task:'transcribe',chunk_length_s:30});
 const text=r.text?.trim();
 if(!text||text.length<4)throw Error('No se entendió la voz. Intenta de nuevo.');
 self.postMessage({id,text:text.slice(0,1500)});
}catch(e){self.postMessage({id,error:'No se pudo transcribir: '+e.message});}};

