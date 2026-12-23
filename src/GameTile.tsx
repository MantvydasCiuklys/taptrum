import {Bookmark, Play} from 'lucide-react'
import {GameArt,GameMeta} from './GameArt'
import {games} from './games'
import {gameInfo} from './gameInfo'
import type {Game} from './protocol'
import type {CSSProperties} from 'react'

type Props={
  id:Game
  saved:boolean
  players:number
  short?:number // how many more people the game needs
  busy:boolean
  changing:boolean
  priority:boolean
  preview:()=>void
  choose:()=>void
  save:()=>void
}

export function GameTile({id,saved,players,short=0,busy,changing,priority,preview,choose,save}:Props){
  const game=games[id]
  const action=(changing?'Choose ':'Host ')+game.title
  return <article className="game-card" style={{'--art-color':game.color} as CSSProperties}>
    <button className="cover" title="Preview rules and try a round" aria-label={'Preview '+game.title} aria-haspopup="dialog" onClick={preview}
      aria-describedby={'game-'+id+'-summary game-'+id+'-meta'}>
      <div className="art"><GameArt id={id} size="tile" priority={priority}/></div>
      <div className="card-copy">
        <h3>{game.title}</h3>
        <p id={'game-'+id+'-summary'}>{gameInfo[id].line}</p>
        <div id={'game-'+id+'-meta'}><GameMeta id={id} players={players} short={short}/></div>
      </div>
    </button>
    <button className="bookmark" title={saved?'Remove from saved':'Save game'} aria-pressed={saved}
      aria-label={'Save '+game.title} onClick={save}><Bookmark fill={saved?'currentColor':'none'}/></button>
    <button className="host-now" title={action} aria-label={action} onClick={choose} disabled={busy}>
      <Play fill="currentColor"/>
    </button>
  </article>
}
