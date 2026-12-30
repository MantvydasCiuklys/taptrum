import {useEffect,useId,useRef,useState,type ReactNode} from 'react'
import {ChevronLeft, ChevronRight} from 'lucide-react'

// Keep the newest games together without pushing every other section down.
// The scroll area is native so trackpads, touch and keyboard focus all work.
export default function NewGames({count,all,children}:{count:number;all:()=>void;children:ReactNode}){
  const title=useId()
  const list=useId()
  const ref=useRef<HTMLDivElement>(null)
  const [edges,setEdges]=useState({start:true,end:false})
  useEffect(()=>{
    const el=ref.current!
    const update=()=>{
      const start=el.scrollLeft<=2
      const end=el.scrollLeft+el.clientWidth>=el.scrollWidth-2
      setEdges(prev=>prev.start===start&&prev.end===end?prev:{start,end})
    }
    // ResizeObserver also fires on first layout. Reading the shelf width
    // here would force the whole page to lay out during React's commit.
    const observer=new ResizeObserver(update)
    observer.observe(el)
    el.addEventListener('scroll',update,{passive:true})
    return ()=>{
      observer.disconnect()
      el.removeEventListener('scroll',update)
    }
  },[count])
  function move(direction:number){
    const el=ref.current!
    const [first,second]=el.children
    if(!second)return
    const step=second.getBoundingClientRect().left-first.getBoundingClientRect().left
    const page=Math.max(1,Math.round(el.clientWidth/step))
    el.scrollBy({left:step*direction*page,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }
  return <section className="shelf new-games" aria-labelledby={title}>
    <div className="shelf-heading">
      <h2 id={title}>Just added<span>{count}</span></h2>
      <div className="shelf-nav">
        <button className="see-new" aria-label="See all new games" onClick={all}>See all</button>
        {(!edges.start||!edges.end)&&<>
          <button className="icon" aria-label="Previous new games" aria-controls={list}
            aria-disabled={edges.start} onClick={()=>!edges.start&&move(-1)}><ChevronLeft/></button>
          <button className="icon" aria-label="Next new games" aria-controls={list}
            aria-disabled={edges.end} onClick={()=>!edges.end&&move(1)}><ChevronRight/></button>
        </>}
      </div>
    </div>
    <div id={list} ref={ref} className="deck posters arrivals" tabIndex={-1}>{children}</div>
  </section>
}
