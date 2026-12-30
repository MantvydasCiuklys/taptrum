// On a phone, going back closes what's open. Without this, a swipe to
// dismiss a dialog left the whole site, and the room with it. One extra
// history entry stands for any number of open dialogs.
type Close=()=>void
const open:Close[]=[]
let leaving=false
const marked=()=>!!history.state?.dialog

// A reload can keep the marker without the entry behind it. Going back from
// there would leave the site, so only trust markers this page added.
if(marked())history.replaceState({...history.state,dialog:false},'')

// Dialogs often swap for one another, so wait until the page has settled.
function settle(){
  window.setTimeout(()=>{
    if(leaving||marked()===open.length>0)return
    if(open.length){
      // Going back must not move the page underneath.
      history.scrollRestoration='manual'
      history.pushState({...history.state,dialog:true},'')
    }else{
      leaving=true
      history.back()
    }
  })
}

window.addEventListener('popstate',()=>{
  if(leaving)leaving=false
  else if(!marked())open.at(-1)?.()
  settle()
})

export function closeOnBack(close:Close){
  open.push(close)
  settle()
  return ()=>{
    open.splice(open.lastIndexOf(close),1)
    settle()
  }
}
