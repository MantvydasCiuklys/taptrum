type Detector={detect:(src:HTMLCanvasElement)=>Promise<{rawValue:string}[]>}
type Native={new(params:{formats:string[]}):Detector;getSupportedFormats?:()=>Promise<string[]>}

async function builtIn(){
  try{
    const NativeReader=(window as Window&{BarcodeDetector?:Native}).BarcodeDetector
    if(!NativeReader)return
    if(NativeReader.getSupportedFormats&&!(await NativeReader.getSupportedFormats()).includes('qr_code'))return
    return new NativeReader({formats:['qr_code']})
  }catch{/* Fall through to the local software reader. */}
}

// Own one canvas and at most one worker per scan session. Never send a
// second frame until decoding of the previous one is complete.
export function createLens(){
  const canvas=document.createElement('canvas')
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  let native=builtIn()
  let misses=0
  let worker:Worker|undefined
  let done=false
  let cancel:(()=>void)|undefined
  return {
    async scan(source:HTMLVideoElement|HTMLImageElement){
      if(!ctx||done)return ''
      const video=source instanceof HTMLVideoElement
      const w=video?source.videoWidth:source.naturalWidth
      const h=video?source.videoHeight:source.naturalHeight
      if(!w||!h)return ''
      const scale=Math.min(1,(video?960:1600)/Math.max(w,h))
      const width=Math.max(1,Math.round(w*scale))
      const height=Math.max(1,Math.round(h*scale))
      if(canvas.width!==width)canvas.width=width
      if(canvas.height!==height)canvas.height=height
      ctx.fillStyle='white'
      ctx.fillRect(0,0,width,height)
      ctx.drawImage(source,0,0,width,height)
      const detector=await native
      if(done)return ''
      if(detector){
        try{
          const code=(await detector.detect(canvas))[0]?.rawValue
          if(code)return code
          // Some native readers struggle with low-contrast displays.
          // Try the software decoder occasionally, not on every frame.
          if(video&&++misses%7!==0)return ''
        }catch{native=Promise.resolve(undefined)}
      }
      if(done)return ''
      if(!worker)worker=new Worker(new URL('./readQR.worker.ts',import.meta.url),{type:'module'})
      const pixels=ctx.getImageData(0,0,width,height)
      const reader=worker
      return new Promise<string>((resolve,reject)=>{
        const timer=window.setTimeout(()=>fail(),10000)
        const finish=(text:string)=>{
          clearTimeout(timer)
          cancel=undefined
          resolve(text)
        }
        const fail=()=>{
          clearTimeout(timer)
          cancel=undefined
          reject(Error('QR reader unavailable'))
        }
        cancel=()=>finish('')
        reader.onmessage=event=>finish(event.data)
        reader.onerror=fail
        reader.postMessage(pixels,[pixels.data.buffer])
      })
    },
    close(){
      done=true
      cancel?.()
      worker?.terminate()
      canvas.width=canvas.height=0
    },
  }
}
