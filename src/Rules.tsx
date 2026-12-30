import {rulesFor,type Variants} from './games'
import type {Game} from './protocol'
import './rules.css'

// One rule to a line is quicker to scan than a paragraph. A quoted question
// can sit in the middle of a sentence, so a line has to start like one.
export function ruleLines(text:string){
  return (text.match(/[^.!?]+[.!?]+[”"]?\s*/g)??[text]).reduce<string[]>((lines,part)=>{
    if(lines.length&&/^\p{Ll}/u.test(part))lines[lines.length-1]+=part
    else lines.push(part)
    return lines
  },[]).map(line=>line.trim())
}

export function Rules({game,options,closeWords=options?.closeWords}:{game:Game;closeWords?:boolean;options?:Variants}){
  return <ul className="rule-lines">{ruleLines(rulesFor(game,{...options,closeWords})).map(line=><li key={line}><span>{line}</span></li>)}</ul>
}
