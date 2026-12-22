import {useLayoutEffect,useRef} from 'react'

// Below this the text is too small to read, so let the page scroll instead.
const smallest=.5

// Shrink a round until all of it fits on the shared screen. Try the page as
// designed, then the TV's compact layout, and only then zoom out. The timer
// and buttons keep their size.
export function useFit(enabled:boolean){
  const ref=useRef<HTMLElement>(null)
  useLayoutEffect(()=>{
    const board=ref.current
    if(!board||!enabled)return
    const frame=board.parentElement!
    const roomy=window.matchMedia('(min-width:700px) and (min-height:480px)')
    let request=0
    const reset=()=>{
      frame.classList.remove('big-board')
      board.style.removeProperty('--fit')
      board.style.removeProperty('--fit-width')
    }
    const fit=()=>{
      reset()
      board.classList.toggle('fitted',roomy.matches)
      if(!roomy.matches)return
      const height=window.innerHeight-window.scrollY-board.getBoundingClientRect().top
      const fits=()=>board.offsetHeight<=height
      if(fits())return
      frame.classList.add('big-board')
      if(fits())return
      const largest=()=>{
        let low=smallest,high=1
        for(let i=0;i<6;i++){
          const middle=(low+high)/2
          board.style.setProperty('--fit',String(middle))
          if(fits())low=middle
          else high=middle
        }
        return low
      }
      // Zooming out gives lists more room to wrap. A picture that fills the
      // width would just grow again, so also try keeping the same shape.
      const wide=largest()
      board.style.setProperty('--fit-width',board.clientWidth+'px')
      const same=largest()
      if(wide>=same)board.style.removeProperty('--fit-width')
      board.style.setProperty('--fit',String(Math.max(wide,same)))
    }
    // Pictures, fonts and answers can change the height between renders.
    const later=()=>{
      cancelAnimationFrame(request)
      request=requestAnimationFrame(fit)
    }
    fit()
    const observer=new ResizeObserver(later)
    observer.observe(board)
    window.addEventListener('resize',later)
    return ()=>{
      cancelAnimationFrame(request)
      observer.disconnect()
      window.removeEventListener('resize',later)
      board.classList.remove('fitted')
      reset()
    }
  })
  return ref
}
