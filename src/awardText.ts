import {Brain,Drama,Glasses,Hand,HeartHandshake,Laugh,Palette,PartyPopper,ScanFace,Star,Theater,TrendingUp,Trophy,VenetianMask,Zap,type LucideIcon} from 'lucide-react'
import type {Award} from './protocol'

export const times=(n:number,one:string,many:string)=>n+' '+(n===1?one:many)
export const awards:Record<Award['kind'],[string,LucideIcon,(n:number)=>string]>={
  comedian:['Comedian',Laugh,n=>times(n,'vote for the laughs','votes for the laughs')],
  bluffer:['Best bluffer',Drama,n=>'Fooled friends '+times(n,'time','times')],
  performer:['Star performer',Theater,n=>times(n,'answer out of the crowd','answers out of the crowd')],
  guesser:['Quick guesser',Zap,n=>times(n,'right call','right calls')],
  brains:['The brains',Brain,n=>times(n,'strong round','strong rounds')],
  reader:['Mind reader',HeartHandshake,n=>'In tune with friends '+times(n,'time','times')],
  hands:['Steady hands',Hand,n=>times(n,'smooth round','smooth rounds')],
  fan:['Biggest fan',PartyPopper,n=>n+' reactions'],
  wins:['Most wins',Trophy,n=>times(n,'game won','games won')],
  comeback:['Biggest comeback',TrendingUp,n=>times(n,'place gained to reach first','places gained to reach first')],
  detective:['Detective',Glasses,n=>times(n,'imposter identified','imposters identified')],
  trivia:['Quiz master',Star,n=>times(n,'correct answer','correct answers')],
  artist:['Best illustrator',Palette,n=>times(n,'guess on a sketch','guesses on sketches')],
  identity:['Identity expert',VenetianMask,n=>times(n,'identity solved','identities solved')],
  flip:['Fast thinker',ScanFace,n=>times(n,'Flip It card solved','Flip It cards solved')],
}
