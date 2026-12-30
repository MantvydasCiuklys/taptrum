import { Camera, Handshake, Keyboard, MessageCircle, Mic, PencilLine, Pointer, UsersRound, Volume2, type LucideIcon } from 'lucide-react'
import { ModalTitle } from './Dialog'
import { asks, type Ask } from './filters'
import { Rules } from './Rules'
import { games, scoringFor, resultHeading, variantTitle, type Variants } from './games'
import { GameArt, GameMeta } from './GameArt'
import type { Game } from './protocol'

const askIcons:Record<Ask,LucideIcon>={'Play as a team':Handshake,'Solo turns':Mic,'Talk out loud':MessageCircle,
  'Sound on':Volume2,'Some typing':Keyboard,'About you':UsersRound,'Just tap':Pointer,'Drawing':PencilLine,'Use your camera':Camera}
function GameAsks({id}:{id:Game}){
  return <ul className="game-asks" aria-label="What to expect">{asks(id).map(ask=>{
    const Icon=askIcons[ask]
    return <li key={ask}><Icon/>{ask}</li>
  })}</ul>
}

type HowToProps={
  game:Game;players?:number;short?:number;best?:string;children?:React.ReactNode
  coverAction?:React.ReactNode
  accuracyOnly?:boolean;closeWords?:boolean;options?:Variants
}
export default function HowTo({game,players,short,best,children,coverAction,options={},accuracyOnly=options.accuracyOnly,closeWords=options.closeWords}:HowToProps){
  return <>
    <ModalTitle aria-live="polite">{games[game].title}</ModalTitle>
    <div className="game-sheet">
      <div>
        <div className="sheet-cover">
          <GameArt key={game} id={game} size="preview" priority animated/>
          {coverAction}
        </div>
        <GameMeta id={game} players={players} short={short} best={best}/>
        {players!==undefined&&<GameAsks id={game}/>}
        {children}
      </div>
      <div>
        <h3>{variantTitle({...options,game,closeWords})||'How to play'}</h3>
        <Rules game={game} closeWords={closeWords} options={options}/>
        {game==='imposter'&&closeWords===undefined&&<p className="variant-hint">Try <b>Two imposters</b> with six or more players, or <b>Close words</b> to give one player a slightly different word.</p>}
        <h3>{resultHeading(game)}</h3>
        <p>{scoringFor(game,accuracyOnly,options)}</p>
      </div>
    </div>
  </>
}
