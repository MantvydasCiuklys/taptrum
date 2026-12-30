// Run the software decoder off the main thread. Only pixel data is passed
// in, and terminating the worker discards it when the dialog closes.
import jsQR from 'jsqr'

self.onmessage=({data}:{data:ImageData})=>{
  const {width,height}=data
  try{
    self.postMessage(jsQR(data.data,width,height,{inversionAttempts:'attemptBoth'})?.data??'')
  }catch{
    self.postMessage('')
  }
}
