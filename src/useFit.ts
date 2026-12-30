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
  // Trying sizes lays out the page several times, which a slow computer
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
      for(const name of ['--fit','--fit-width','--grow','--spare'])board.style.removeProperty(name)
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
      const tall=(name:string,size:number)=>{
        board.style.setProperty(name,String(size))
        return frame.offsetHeight
      }
      // Keep the lines as designed. Growing past the full width would wrap them.
      const grow=()=>{
        const width=frame.clientWidth
        const widest=Math.min(largest,.92*width/board.offsetWidth)
        const saved=last.current
        if(saved.moment!==moment||saved.width!==width||saved.height!==window.innerHeight)
          last.current={moment,width,height:window.innerHeight,grow:largest}
        const grown=(steps:number)=>tall('--grow',1+steps*step)
        const whole=(size:number)=>Math.max(0,Math.floor((size-1)/step+.001))
        // The height mostly follows the size, so aim for the right step and
        // check the one next to it. Lines that wrap can throw the aim off.
        let low=0,short=frame.offsetHeight
        let high=whole(widest),long=grown(high)
        if(long<=height)low=high
        for(let tries=0;high-low>1;tries++){
          const aim=tries<3?low+Math.floor((height-short)/(long-short)*(high-low)):(low+high)>>1
          const middle=Math.min(high-1,Math.max(low+1,aim))
          const now=grown(middle)
          if(now<=height){low=middle;short=now}
          else{high=middle;long=now}
        }
        grown(low)
        high=low
        // A little more room is not worth a jump. A lot more is.
        const before=whole(last.current.grow)
        if(before<high&&high-before<4)grown(before)
        else last.current.grow=1+high*step
      }
      if(fits())return grow()
      frame.classList.add('big-board')
      if(fits())return grow()
      last.current={moment,width:frame.clientWidth,height:window.innerHeight,grow:1}
      const biggest=(aim:number)=>{
        let low=smallest,high=1,size=aim
        for(let tries=0;tries<6&&high-low>.01;tries++){
          if(size<=low||size>=high)size=(low+high)/2
          const now=tall('--fit',size)
          if(now<=height){
            low=size
            if(now>height*.985)break
          }else high=size
          size*=height/now*.997
        }
        return low
      }
      // Zooming out gives lists more room to wrap. A picture that fills the
      // width would just grow again, so also try keeping the same shape.
      const wide=biggest(height/frame.offsetHeight)
      board.style.setProperty('--fit-width',board.clientWidth+'px')
      const same=biggest(wide)
      if(wide>=same)board.style.removeProperty('--fit-width')
      board.style.setProperty('--fit',String(Math.max(wide,same)))
    }
    // Share out what is left over, so the buttons stay at the bottom of the
    // screen from round to round and the round sits between them and the timer.
    const spread=()=>{
      if(!roomy.matches)return
      const spare=window.innerHeight-top()-frame.offsetHeight
      const grown=Number(board.style.getPropertyValue('--grow'))||1
      if(spare>1)board.style.setProperty('--spare',Math.floor(spare/grown)+'px')
    }
    const fit=()=>{
      if(settled.current===state())return
      measure()
      spread()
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
