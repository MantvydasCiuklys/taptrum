import './quiz-art.css'

// Each question includes the clues in text. Keep the illustration optional,
// including when a guest has blocked images or is still downloading one.
export function QuizArt({id}:{id?:string}){
  if(!id||!/^[a-f0-9]{14}$/.test(id))return null
  return <img key={id} className="quiz-art" src={'/quiz-art/'+id+'.svg'}
    alt="" draggable={false} onError={e=>{e.currentTarget.hidden=true}}/>
}
