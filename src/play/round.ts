import {secondsFor} from '../../shared/timing.mjs'
import type {Room} from '../protocol'
import {countsDouble} from '../games'
import {hidesStandings} from '../finale'

export function duration(room:Room){
  if(room.flip?.stealing)return secondsFor('flip',room.pace,'steal')
  if(room.clock)return room.clock
  const entries=room.photo?.entries.length??room.booth?.entries.length??room.choices?.length
  return secondsFor(room.game,room.pace,room.stage,entries,Math.ceil(room.total/(room.turns??1)))
}

export function remaining(room:Room) {
  return room.pausedMs??Math.max(0,room.endAt-room.serverNow)
}

// Some roles set the target or participate only as a voter. Give the
// phone and the spoken recap the same result when no points were possible.
export function roleResult(room:Room){
  if(room.phase!=='reveal'||!room.players.some(p=>p.id===room.me))return
  switch(room.game){
    case 'whosaid':
      if(room.isAuthor)return 'Your fact'
      break
    case 'mood':
      if(room.featured===room.me)return room.answers?.[room.me]===undefined?'No pin':'Your pin'
      break
    case 'flip':
      if(!room.sharedPhone&&!room.flip?.teams&&room.players.length===2&&room.performer&&room.performer!==room.me)return 'Clue giver'
      break
    case 'tales':
      if(room.tale?.passed)return room.tale.speaker===room.me?'Passed':'Turn passed'
      break
    case 'edit':
      if(room.automatic&&room.editor===room.me)return 'Auto edit'
      break
    case 'photo':
    case 'soundbooth':
      if((room.photo??room.booth)?.mine===undefined&&typeof room.answer==='number')return 'Voted'
  }
}

export function nextStep(room:Room){
  const progress=()=>{
    switch(room.stage){
      case 'guess':return 'answered'
      case 'back':return 'voted'
      case 'inspect':return 'inspected'
      case 'tell':
      case 'pitch':
      case 'edit':return ''
      case 'dispute':return 'voted'
      case 'pin':
      case 'retry':return 'pinned'
      case 'sketch':
      case 'caption':
      case 'write':return 'submitted'
      case 'vote':return 'voted'
      case 'predict':return 'predicted'
      case 'solve':return 'guessed'
      case 'clues':return ''
    }
    if(room.performer)return ''
    if(room.game==='setlist')return ''
    if(room.game==='table')return room.me==='host'?'':'seated'
    if(room.game==='draw'||room.game==='identity')return 'solved'
    if(room.game==='atlas'||room.game==='mood')return 'pinned'
    if(room.game==='likely'||room.game==='dilemma')return 'voted'
    return 'answered'
  }
  const last=room.round===room.total
  if(room.flip&&!last&&room.phase==='reveal')return {action:'next' as const,label:'Next player'}
  if(room.flip?.stealing)return {action:'reveal' as const,label:room.flip.step==='ready'?'Skip steal':'End steal',status:''}
  if(room.flip?.step==='ready'&&room.phase==='play')return {action:'reveal' as const,label:'Skip turn',status:''}
  if(room.flip?.teams&&room.phase==='play'&&room.flip.step==='live')return {action:'reveal' as const,label:'End turn',status:''}
  const next=!last&&room.players.find(p=>p.id===room.nextUp)
  if(room.phase==='reveal')return {
    action:'next' as const,
    label:room.crewShortage==='offline'?'Finish early':room.game==='relay'?'Finish':last?hidesStandings(room)?'Reveal the winner':'See results':next?'Next: '+next.name:room.game==='taxi'?'Next junction':room.game==='wake'?'Next leg':room.game==='frame'?'Next drawing':room.performer||room.game==='callback'?'Next turn':'Next round',
  }
  if(room.game==='frame'&&room.stage!=='vote')return room.stage==='sketch'?
    {action:'reveal' as const,label:'Start bluffing',status:'drawn'}:
    {action:'vote' as const,label:'Open gallery',status:'finished'}
  if(room.stage==='steal')return {action:'reveal' as const,label:'Skip guess',status:''}
  if(room.game==='echo')return room.stage==='write'?
    {action:'vote' as const,label:'Check for echoes',status:'written'}:
    {action:'reveal' as const,label:'Reveal the word',status:'guessed'}
  if(room.game==='shop')return {action:'reveal' as const,label:room.shop?.pick===3?'Show shops':'Pass trays',status:'picked'}
  if(room.stage==='chooseWord')return {action:'reveal' as const,label:'Pick at random',status:''}
  if(room.stage==='debate')return {action:'reveal' as const,label:'End debate',status:'decided'}
  if(room.debate)return {action:'reveal' as const,label:'Count votes',status:'voted'}
  if(room.stage==='playoff')return {action:'reveal' as const,label:'End playoff',status:''}
  if(room.playoffs&&room.stage==='vote')return {action:'reveal' as const,label:'Count votes',status:'voted'}
  if(room.game==='cross')return {action:'reveal' as const,label:'Skip turn',status:''}
  if(room.game==='picture')return {action:'reveal' as const,label:'Compare pictures',status:'locked in'}
  if(room.game==='sky')return {action:'reveal' as const,label:'Check the sky',status:'ready'}
  if(room.game==='callback')return {action:'reveal' as const,label:'Show scene',status:'guessed'}
  if(room.game==='brain')return room.stage==='write'?
    {action:'vote' as const,label:'Show clues',status:'written'}:
    {action:'reveal' as const,label:'Reveal word',status:''}
  if(room.game==='receipt')return room.stage==='write'?
    {action:'vote' as const,label:'Show prices',status:'priced'}:
    {action:'reveal' as const,label:'Show receipt',status:'voted'}
  if(room.game==='potato')return {action:'reveal' as const,label:'End round',status:''}
  if(room.game==='alibi')return room.stage==='memorize'?
    {action:'vote' as const,label:'Start interview',status:'ready'}:
    {action:'reveal' as const,label:'Compare answers',status:'answered'}
  if(room.game==='auction')return {action:'reveal' as const,label:'Close bidding',status:''}
  if(room.game==='story')return room.stage==='compose'?
    {action:'vote' as const,label:'Skip writer',status:''}:
    {action:'reveal' as const,label:'Show secrets',status:'guessed'}
  if(room.game==='link')return room.stage==='write'?
    {action:'vote' as const,label:'Share clues',status:'written'}:
    {action:'reveal' as const,label:'Reveal pairs',status:'matched'}
  if(room.game==='bid')return {action:'reveal' as const,label:'Close bids',status:'ready'}
  if(room.game==='beacon')return {action:'reveal' as const,label:'Show solution',status:''}
  if(room.game==='bags')return {action:'reveal' as const,label:'Close belt',status:'ready'}
  if(room.game==='lift')return {action:'reveal' as const,label:'Open doors',status:'locked in'}
  if(room.game==='wake')return {action:'reveal' as const,label:'Launch boats',status:'locked in'}
  if(room.game==='bank')return {action:'reveal' as const,label:'Launch pucks',status:'locked in'}
  if(room.game==='parcel')return {action:'reveal' as const,
    label:room.stage==='accuse'?'Reveal roles':room.stage==='deliver'?'Discuss & vote':'Close shift',
    status:room.stage==='accuse'?'voted':'routed'}
  if(room.stage==='rank')return {action:'vote' as const,label:'Open debate',status:'ranked'}
  if(room.stage==='revise')return {action:'reveal' as const,label:'Show results',status:'decided'}
  if(room.game==='bill')return room.stage==='write'?
    {action:'vote' as const,label:'Open matching',status:'titles in'}:
    {action:'reveal' as const,label:'Reveal posters',status:'matched'}
  if(room.game==='lens'||room.game==='mosaic'||room.game==='spotted'||room.game==='buzzer')return {action:'reveal' as const,label:'Finish game',status:''}
  if(room.game==='plot')return {action:'reveal' as const,label:last?'Finish story':'Next chapter',status:''}
  const status=progress()
  if(room.stage==='study')return {action:'vote' as const,label:'Hide shelf',status:''}
  if(room.game==='shelf')return {action:'reveal' as const,label:'Show shelf',status:'answered'}
  if(room.stage==='guess')return {action:'vote' as const,label:'Choose a player',status}
  if(room.stage==='back')return {action:'reveal' as const,label:'Reveal answer',status}
  if(room.stage==='inspect')return {action:'vote' as const,label:'Discuss & vote',status}
  if(room.stage==='tell')return {action:'vote' as const,label:'Open voting',status}
  if(room.stage==='pitch')return {action:'vote' as const,label:'Open guesses',status}
  if(room.stage==='edit')return {action:'vote' as const,label:'Auto-edit & vote',status}
  if(room.stage==='raise'||room.stage==='clues'||room.stage==='write'){
    return {action:'vote' as const, label:room.stage==='raise'?'Start predictions':'Start voting',status}
  }
  const label=()=>{
    if(room.game==='taxi')return 'Check controls'
    if(room.game==='poll')return 'Show results'
    if(room.game==='setlist')return 'End round'
    if(room.performer||room.game==='interval')return 'End turn'
    if(room.game==='table')return 'Reveal goals'
    if(room.game==='signal')return 'Show signals'
    if(room.game==='market')return 'Show meeting point'
    if(room.game==='atlas'||room.game==='mood')return 'Show all pins'
    if(room.game==='circuit')return 'Show paths'
    if(room.game==='recall')return 'End round'
    if(room.game==='relay')return last?'Open gallery':'Pass it on'
    if(room.game==='sync')return 'Show matches'
    if(room.game==='timeline')return 'Show order'
    if(status==='voted')return 'Reveal votes'
    return 'Reveal answer'
  }
  return {action:'reveal' as const, label:label(),status}
}

export function roundLabel(room:Room) {
  if(room.game==='callback'||room.game==='brain')return 'Turn '+room.round+' / '+room.total
  if(room.game==='alibi')return 'Case '+room.round+' / '+room.total
  if(room.game==='auction')return 'Lot '+room.round+' / '+room.total
  if(room.game==='story')return 'Story '+room.round+' / '+room.total
  if(room.game==='parcel')return 'Case '+room.round+' / '+room.total
  if(room.game==='lift')return 'Ride '+room.round+' / '+room.total
  if(room.game==='wake')return 'Leg '+room.round+' / '+room.total
  if(room.game==='bank')return 'Rink '+room.round+' / '+room.total
  if(room.game==='taxi')return 'Junction '+room.round+' / '+room.total
  if(room.game==='shop')return 'Round '+room.round+' / '+room.total+(room.phase==='play'?' · Pick '+room.shop?.pick+' / 3':'')
  if(room.game==='cross')return 'Turn '+room.round+' / 14'
  if(room.game==='buzzer')return 'Question '+(room.buzzer?.number??1)
  if(room.game==='plot')return 'Chapter '+room.round+' / '+room.total
  if(room.game==='spotted')return room.prompt
  if(room.game==='lens')return (room.lens?.tiles.length??16)+' close-ups'
  if(room.game==='mosaic')return (room.mosaic?.tiles.length??24)+' pieces'
  if(room.game==='whosaid'&&room.stage==='write')return 'Write a fact'
  if(room.game==='frame')return room.stage==='vote'?'Drawing '+room.round+' / '+room.total:room.stage==='sketch'?'Draw':'Bluff'
  if(room.game==='relay'&&room.phase==='reveal')return 'Story '+((room.chainIndex??0)+1)+' / '+room.chainCount
  if(countsDouble(room.game,room.round,room.total))return 'Final round · Double points'
  return (room.performer?'Turn ':'Round ')+room.round+' / '+room.total
}

// “Tom K.” already ends in a period, so a sentence that ends with it needs no other.
export const lastWord=(name:string)=>name.replace(/\.$/,'')
