import { games, hasSpeedBonus } from '../shared/games.mjs'
import type { Game,Room } from './protocol'
export { games }
export const categoryGames:Game[]=['quiz','vault','identity','imposter','intro','mood','draw','flip','mime','describe','relay','brain','auction','potato','receipt']
export {countsDouble,isTeam,hasSpeedBonus,scoringFor,resultHeading} from '../shared/games.mjs'
export type Variants=Pick<Room,'closeWords'|'duo'|'lastChance'|'chooseWord'|'accuracyOnly'|'debate'|'playoffs'|'teamRelay'>
export function variantTitle(room:Pick<Room,'game'>&Variants){
  if(room.game==='imposter'){
    const style=room.closeWords?'Close words':room.duo?'Two imposters at 6+':''
    return [style,room.lastChance===false?'No last guess':''].filter(Boolean).join(' · ')
  }
  if(room.game==='dilemma'&&room.debate)return 'Debate'
  if(room.game==='punchline'&&room.playoffs)return 'Playoffs'
  if(room.game==='flip'&&room.teamRelay)return 'Team relay'
  const instant=room.game==='draw'&&room.chooseWord===false
  return [instant?'Instant word':'',room.accuracyOnly&&hasSpeedBonus(room.game)?'Accuracy only':''].filter(Boolean).join(' · ')
}
export function rulesFor(game:Game,input:Variants|boolean={}){
  const options=typeof input==='boolean'?{closeWords:input}:input
  if(game==='flip'&&options.teamRelay)return 'With 4+ players, take turns in two teams. Hold the phone to your forehead, screen facing out. Only teammates give clues. Tilt down for a hit or up to pass, or tap. When time runs out, the other team gets one fresh card to steal a point.'
  if(game==='imposter'){
    if(options.closeWords)return 'One of you has a different word. Nobody knows who. Give a clue without saying your word. Vote for the odd one out.'+(options.lastChance!==false?' If caught, guess the group’s word.':'')
    if(options.duo||options.lastChance===false){
      const start=options.duo?'With six or more, two imposters know each other. With fewer, one bluffs alone.':'One imposter bluffs with just the category.'
      return start+' Give one clue each, discuss, then vote for one suspect.'+(options.lastChance!==false?' A caught imposter gets one guess to steal the round.':'')
    }
  }
  if(game==='draw'&&options.chooseWord===false)return 'Take turns drawing the word on your phone. Everyone else types their guesses. No letters or numbers.'
  if(game==='dilemma'&&options.debate)return 'Vote in secret. If both sides get votes, you’ll see the split. Make a case for your side, then lock it in or switch once.'
  if(game==='punchline'&&options.playoffs)return 'Write a funny reply and vote for someone else’s. When three or more lines compete and at least two get votes, the top two face off. Tied places are drawn at random. Finalists sit out the playoff.'
  if(game==='identity'&&options.accuracyOnly)return 'Ask friends yes-or-no questions or open the private clues on your phone. Type your guess and keep trying until you get it.'
  return games[game].rules
}
// Audio and photo ballots require a live room with memory-only storage.
export const gameIds = (Object.keys(games) as Game[]).filter(game=>!['photo','soundbooth'].includes(game)||import.meta.env?.VITE_TRANSPORT!=='cloud')
