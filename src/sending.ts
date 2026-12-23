// On a slow connection, mark the button that was tapped until the server
// replies. It takes a moment to appear, so a normal reply never shows it.
let tapped:Element|null=null
document.addEventListener('click',event=>{
  tapped=event.target instanceof Element?event.target.closest('button'):null
  window.setTimeout(()=>{tapped=null})
},true)

export function markSending(){
  const button=tapped
  const timer=window.setTimeout(()=>button?.setAttribute('data-sending',''),350)
  return ()=>{
    window.clearTimeout(timer)
    button?.removeAttribute('data-sending')
  }
}
