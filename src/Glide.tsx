import {Component,type RefObject} from 'react'

const parts='.gameplay .question,.gameplay .choice,.gameplay .vote'
const steady=()=>matchMedia('(prefers-reduced-motion:reduce)').matches

type Props={board:RefObject<HTMLElement|null>;round:string;phase:string}

// The answer makes room for scores and points, which moves the question and its
// choices. Let them slide to their new place so nobody loses the one they were
// looking at. Only a class component can look at the page just before it changes.
export class Glide extends Component<Props>{
  getSnapshotBeforeUpdate(before:Props){
    const {round,phase,board}=this.props
    if(before.round!==round||before.phase===phase||phase!=='reveal'||!board.current||steady())return null
    return new Map([...board.current.querySelectorAll(parts)].map(part=>[part,part.getBoundingClientRect()]))
  }
  componentDidUpdate(_:Props,__:unknown,places:Map<Element,DOMRect>|null){
    if(!places?.size)return
    // Wait until the round has been fitted to the screen again.
    requestAnimationFrame(()=>places.forEach((from,part)=>{
      const to=part.getBoundingClientRect()
      if(!part.isConnected||!to.width||!(part instanceof HTMLElement))return
      const zoom=to.width/part.offsetWidth
      const x=(from.left+from.width/2-to.left-to.width/2)/zoom
      const y=(from.top+from.height/2-to.top-to.height/2)/zoom
      const size=from.width/to.width
      if(Math.abs(x)<2&&Math.abs(y)<2&&Math.abs(size-1)<.01)return
      part.animate({transform:['translate('+x+'px,'+y+'px) scale('+size+')','none']},{duration:420,easing:'cubic-bezier(.3,.8,.3,1)'})
    }))
  }
  render(){return null}
}
