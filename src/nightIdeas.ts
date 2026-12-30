import type {Game} from './protocol'

export type NightIdea={
  title:string;ids:[Game,Game,Game];match:RegExp;family?:boolean;pair?:boolean
}

// Curated orders are public suggestions. A saved or shared copy still
// travels through the ordinary lineup parser, never through a room invite.
export const nights:NightIdea[]=[
  {title:'First time together',ids:['interval','dilemma','brain'],
    match:/^(?:ice ?breakers?|meeting new people|new friends|first time together|getting to know (?:you|each other))$/},
  {title:'Birthday party',ids:['likely','flip','imposter'],
    match:/^(?:birthdays?|birthday part(?:y|ies)|birthday night)$/},
  {title:'Family game night',ids:['potato','draw','vault'],family:true,
    match:/^(?:family (?:game night|party|night|gathering)|kids? party|mixed ages)$/},
  {title:'After dinner',ids:['readroom','rank','identity'],
    match:/^(?:(?:after )?dinner(?: part(?:y|ies)| table)?|at the table)$/},
  {title:'Date night',ids:['mood','sync','bank'],pair:true,
    match:/^(?:date night|first date|couples?|two of us|just us two)$/},
  {title:'Team break',ids:['recall','beacon','auction'],
    match:/^(?:office party|work(?: event)?|office(?: event)?|coworkers|colleagues|team (?:building|event|break|social)|workplace)$/},
  {title:'Play from afar',ids:['atlas','relay','dub'],
    match:/^(?:(?:virtual|zoom|video call) (?:happy hour|team|party|friends|game night)|(?:play )?from afar)$/},
  {title:'Quiet night',ids:['shelf','bank','sky'],
    match:/^(?:quiet (?:night|table|party)|silent party|quiet game night)$/},
]

export function searchNights(text:string){
  if(!text)return
  const words=text.replace(/^(?:for |a |an |the )+/,'')
  if(/^(?:game night(?: ideas?)?|party ideas?|hosting ideas?|ideas|lineups?|plan a game night)$/.test(words))return nights
  const single=nights.find(idea=>idea.match.test(words.replace(/ ideas?$/,'')))
  if(single)return [single]
}

// Saved titles can be personal. Only a deliberately selected public plan
// in its original order can put its name on a card or share sheet.
export function publicNight(idea:NightIdea|undefined,ids:Game[]){
  if(!idea)return
  return nights.find(night=>night===idea&&night.ids.length===ids.length&&night.ids.every((id,i)=>ids[i]===id))?.title
}
