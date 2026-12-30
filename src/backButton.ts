// On a phone, going back closes what's open. Without this, a swipe to
// dismiss a dialog left the whole site, and the room with it. One extra
// history entry stands for any number of open dialogs.
type Close=()=>void
const open:Close[]=[]
let leaving:string|undefined
const marked=()=>!!history.state?.dialog

// A reload can keep the marker without the entry behind it. Going back from
// there would leave the site, so only trust markers this page added.
if(marked())history.replaceState({...history.state,dialog:false},'')

// Following a second share link can fire popstate before hashchange.
// Only consume the previous dialog's own fragment, never the new link.
export function dismissLink(hash:string){
  if(location.hash===hash)history.replaceState(history.state,'',location.pathname+location.search)
}

// Register before the dialog's first paint. Even the next animation frame
// can arrive before a timer, allowing a quick Back to leave the room.
function guard(){
  if(!open.length||leaving||marked())return
  history.scrollRestoration='manual'
  history.pushState({...history.state,dialog:true},'')
}

// Dialogs often swap for one another. Only defer *removing* our entry.
function settle(){
  window.setTimeout(()=>{
    if(open.length||leaving||!marked())return
    // The dialog can consume a shared link by clearing its hash or
    // game parameter. Popping our marker must not restore that link
    // and open the same dialog over a newly created room.
    leaving=location.href
    history.back()
  })
}

window.addEventListener('popstate',()=>{
  if(leaving){
    if(location.href!==leaving)history.replaceState(history.state,'',leaving)
    leaving=undefined
  }
  else if(!marked())open.at(-1)?.()
  // A parent dialog may remain, or a dirty editor may request confirmation.
  // Give React its close callback first, then protect the remaining dialog.
  queueMicrotask(guard)
  settle()
})

export function closeOnBack(close:Close){
  open.push(close)
  guard()
  return ()=>{
    open.splice(open.lastIndexOf(close),1)
    settle()
  }
}
