import {Shuffle} from 'lucide-react'
import type {Difficulty} from './protocol'
import {difficultyLabels} from './quizLevels'

const descriptions={
  easy:'Familiar faces, everyday things and a few clues to help.',
  medium:'A little knowledge and a good guess go a long way.',
  hard:'Trickier clues and deep cuts for the trivia regulars.',
  mixed:'Start easy, switch levels and finish with a challenge.',
}

type Props={
  value:Difficulty
  onChange:(level:Difficulty)=>void
  busy?:boolean
  details?:boolean
  custom?:boolean
}

export default function DifficultyControl({value,onChange,busy,details,custom}:Props){
  return <section className={'quiz-level'+(details?' level-detail':'')}>
    <span>{custom?'Built-in difficulty':'Difficulty'}</span>
    <div className="segmented" role="group" aria-label="Question difficulty">
      {(Object.keys(difficultyLabels) as Difficulty[]).map(level=>
        <button type="button" key={level} aria-pressed={value===level} disabled={busy}
          onClick={()=>{if(level!==value)onChange(level)}}>
          {level==='mixed'&&<Shuffle/>}{difficultyLabels[level]}
        </button>
      )}
    </div>
    {details&&<p aria-live="polite">{descriptions[value]}{custom?' Your own cards stay as written.':''}</p>}
  </section>
}
