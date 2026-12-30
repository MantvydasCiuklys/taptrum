// On a phone, going back closes what's open. Without this, a swipe to
// dismiss a dialog left the whole site, and the room with it. One entry
// stands for all open dialogs, plus one during unsaved edits.
type Close=()=>void
const open:Close[]=[]
let leaving:string|undefined
let drafts=0
const needed=()=>!open.length?0:drafts?2:1
const depth=()=>!history.state?.dialog?0:history.state.draftDialog?2:1

// A reload can keep the marker without the entry behind it. Going back from
// there would leave the site, so only trust markers this page added.
if(depth())history.replaceState({...history.state,dialog:false,draftDialog:false},'')

// Following a second share link can fire popstate before hashchange.
// Only consume the previous dialog's own fragment, never the new link.
export function dismissLink(hash:string){
  if(location.hash===hash)history.replaceState(history.state,'',location.pathname+location.search)
}

// Register before the dialog's first paint. Even the next animation frame
// can arrive before a timer, allowing a quick Back to leave the room.
function guard(){
  if(leaving)return
  for(let i=depth();i<needed();i++){
    history.scrollRestoration='manual'
    history.pushState({...history.state,dialog:true,draftDialog:i===1},'')
  }
}

// Dialogs often swap for one another. Only defer *removing* our entry.
function settle(){
  window.setTimeout(()=>{
    const excess=depth()-needed()
    if(leaving||excess<=0)return
    // The dialog can consume a shared link by clearing its hash or
    // game parameter. Popping our marker must not restore that link
    // and open the same dialog over a newly created room.
    leaving=location.href
    history.go(-excess)
  })
}

window.addEventListener('popstate',()=>{
  if(leaving){
    if(location.href!==leaving)history.replaceState(history.state,'',leaving)
    leaving=undefined
    guard()
  }else if(depth()<needed()){
    if(open.length>1||drafts)guard()
    open.at(-1)?.()
    // Let a single clean dialog close without another history traversal.
    queueMicrotask(guard)
  }
  settle()
})

// A fast double Back can reach the browser before it has delivered even
// the first popstate to an editor. Reserve a step for "Discard changes?"
// while there's a draft, then release it on undo, save or discard.
export function protectChanges(){
  drafts++
  guard()
  return ()=>{
    drafts--
    settle()
  }
}

export function closeOnBack(close:Close){
  open.push(close)
  guard()
  return ()=>{
    open.splice(open.lastIndexOf(close),1)
    settle()
  }
}
