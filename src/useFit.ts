import {useLayoutEffect,useRef} from 'react'

// Below this the text is too small to read, so let the page scroll instead.
const smallest=.5
const largest=3
const step=.05

// Fit a round to the shared screen. On a big screen, zoom in until it fills
// the space, so people can read it from the sofa. When it is too tall, try
// the page as designed, then the TV's compact layout, and only then zoom out.
// The timer and buttons never shrink.
export function useFit(enabled:boolean,moment:string){
  const ref=useRef<HTMLElement>(null)
  // Answers can add lines during a round. Let the text shrink to make room,
  // but don't let it grow back for every line that goes, or it would jump about.
  const last=useRef({moment:'',width:0,height:0,grow:largest})
  // Trying sizes lays out the page about ten times, which a slow computer
  // feels. Most renders leave the board as it was, so keep the size then.
  const settled=useRef('')
  const refit=useRef<()=>void>(undefined)
  const now=useRef(moment)
  now.current=moment
  useLayoutEffect(()=>{
    const board=ref.current
    if(!board||!enabled)return
    const frame=board.parentElement!
    const roomy=window.matchMedia('(min-width:700px) and (min-height:480px)')
    let request=0
    const reset=()=>{
      frame.classList.remove('big-board')
      for(const name of ['--fit','--fit-width','--grow'])board.style.removeProperty(name)
    }
    const top=()=>window.scrollY+frame.getBoundingClientRect().top
    const state=()=>[now.current,board.offsetWidth,board.offsetHeight,frame.clientWidth,top(),window.innerHeight].join()
    const measure=()=>{
      const moment=now.current
      reset()
      board.classList.toggle('fitted',roomy.matches)
      if(!roomy.matches)return
      // Measure the frame, because the board's own size is zoomed.
      const height=window.innerHeight-top()
      const fits=()=>frame.offsetHeight<=height
      // Keep the lines as designed. Growing past the full width would wrap them.
      const grow=()=>{
        const width=frame.clientWidth
        const widest=Math.min(largest,.92*width/board.offsetWidth)
        const saved=last.current
        if(saved.moment!==moment||saved.width!==width||saved.height!==window.innerHeight)
          last.current={moment,width,height:window.innerHeight,grow:largest}
        const grown=(steps:number)=>{
          board.style.setProperty('--grow',String(1+steps*step))
          return fits()
        }
        const whole=(size:number)=>Math.max(0,Math.floor((size-1)/step+.001))
        let high=whole(widest)
        if(!grown(high)){
          let low=0
          while(high-low>1){
            const middle=(low+high)>>1
            if(grown(middle))low=middle
            else high=middle
          }
          grown(low)
          high=low
        }
        // A little more room is not worth a jump. A lot more is.
        const before=whole(last.current.grow)
        if(before<high&&high-before<4)grown(before)
        else last.current.grow=1+high*step
      }
      if(fits())return grow()
      frame.classList.add('big-board')
      if(fits())return grow()
      last.current={moment,width:frame.clientWidth,height:window.innerHeight,grow:1}
      const biggest=()=>{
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
      const wide=biggest()
      board.style.setProperty('--fit-width',board.clientWidth+'px')
      const same=biggest()
      if(wide>=same)board.style.removeProperty('--fit-width')
      board.style.setProperty('--fit',String(Math.max(wide,same)))
    }
    const fit=()=>{
      if(settled.current===state())return
      measure()
      settled.current=state()
    }
    // Pictures, fonts and answers can change the height between renders.
    const later=()=>{
      cancelAnimationFrame(request)
      request=requestAnimationFrame(fit)
    }
    settled.current=''
    refit.current=fit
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
      refit.current=undefined
    }
  },[enabled])
  useLayoutEffect(()=>refit.current?.())
  return ref
}
