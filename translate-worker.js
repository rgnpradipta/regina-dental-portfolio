// Translation runs locally in a dedicated worker. Network requests only retrieve model/runtime files.
let model=null,pipe=null;
function splitText(text){
 const chunks=[];for(const line of text.split(/\n+/)){let rest=line.trim();while(rest.length>350){let cut=rest.lastIndexOf(' ',350);if(cut<100)cut=350;chunks.push(rest.slice(0,cut).trim());rest=rest.slice(cut).trim()}if(rest)chunks.push(rest)}return chunks;
}
self.onmessage=async ({data})=>{
 const {id,from,to,text}=data;
 try{
 if(!['id-en','en-id'].includes(from+'-'+to))throw Error('Arah bahasa tidak valid.');
 const name='Xenova/opus-mt-'+from+'-'+to;
 if(model!==name||!pipe){
 self.postMessage({id,progress:'Menyiapkan penerjemah lokal…'});
 const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.1');
 env.allowLocalModels=false;env.useBrowserCache=true;env.backends.onnx.wasm.numThreads=1;
 if(pipe)await pipe.dispose();pipe=null;model=null;
 pipe=await pipeline('translation',name,{device:'wasm',dtype:'q8',progress_callback:p=>{
 if(p.status==='progress'&&Number.isFinite(p.progress))self.postMessage({id,progress:'Mengunduh model '+Math.round(p.progress)+'% · '+(p.file||'')});
 else if(p.status==='ready')self.postMessage({id,progress:'Model siap. Menerjemahkan…'});
 }});model=name;
 }
 const parts=splitText(text),out=[];
 for(const part of parts){const result=await pipe(part,{max_new_tokens:384,num_beams:1});const value=result?.[0]?.translation_text;if(!value?.trim())throw Error('Hasil kosong');out.push(value.trim())}
 self.postMessage({id,value:out.join(' ')});
 }catch(e){self.postMessage({id,error:'Penerjemah lokal tidak dapat berjalan pada perangkat ini.'})}
};
