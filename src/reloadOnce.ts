const key='taptrum-reloaded'

// The tab keeps its seat over a reload. A second failure within a minute
// needs a person, or a broken screen would reload forever.
export function reloadOnce(delay=0){
  try{
    if(Date.now()-Number(sessionStorage.getItem(key)??0)<60000)return false
    sessionStorage.setItem(key,String(Date.now()))
    if(delay)setTimeout(()=>location.reload(),delay)
    else location.reload()
    return true
  }catch{return false}
}
