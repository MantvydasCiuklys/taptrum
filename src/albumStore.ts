// Local opt-in PNG album. The generated file and its label are sufficient
// to reopen a print. No room key, strokes, or list of players is retained.
export type Print = {
  id:string
  made:number
  title:string
  file:File
}

const table='posters'
function access<T>(operation:(store:IDBObjectStore)=>IDBRequest<T>,write=false):Promise<T>{
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('taptrum-prints',1)
    request.onupgradeneeded=()=>request.result.createObjectStore(table,{keyPath:'id'})
    request.onerror=()=>reject(request.error)
    request.onblocked=()=>reject(new Error('This browser is blocking the album'))
    request.onsuccess=()=>{
      const db=request.result
      try{
        const tx=db.transaction(table,write?'readwrite':'readonly')
        const result=operation(tx.objectStore(table))
        tx.oncomplete=()=>resolve(result.result)
        tx.onabort=()=>reject(tx.error)
      }catch(error){reject(error)}
      finally{db.close()}
    }
  })
}

export async function identify(file:File){
  const bytes=await file.arrayBuffer()
  if(crypto.subtle){
    const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
    return Array.from(hash,x=>x.toString(16).padStart(2,'0')).join('')
  }
  // Plain HTTP on Wi-Fi can lack Web Crypto's digest API. The ID in that
  // case is only for deduplicating an identical print on this device.
  let a=2166136261,b=5381
  for(const x of new Uint8Array(bytes)){
    a=Math.imul(a^x,16777619)
    b=Math.imul(b,33)^x
  }
  return [a,b,file.size].join('-')
}

export const printCount=()=>access(store=>store.count())
export const hasPrint=async(id:string)=>!!await access(store=>store.count(id))
export const savePrint=(item:Print)=>access(store=>store.put(item),true)
export const deletePrint=(id:string)=>access(store=>store.delete(id),true)
export async function readAlbum(){
  const items:Print[]=await access(store=>store.getAll())
  return items.sort((a,b)=>b.made-a.made)
}
