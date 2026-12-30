import {Bookmark,Captions,Clock3,Mic,Play,Smartphone,Users,Volume2} from 'lucide-react'
import {CatalogArt} from './GameArt'
import {games} from './games'
import {gameLines} from './gameLines'
import {minutes} from './filters'
import {profiles,bestWith} from './gameProfiles'
import {challengeFor} from './previewChallenges'
import {presetLabel,type LaunchOptions} from './discovery'
import type {Game} from './protocol'
import type {CSSProperties,ReactNode} from 'react'

type Props={
  id:Game
  saved:boolean
  players:number
  busy:boolean
  changing:boolean
  priority:boolean
  paused:boolean
  settings?:LaunchOptions
  preview:()=>void
  choose:()=>void
  save:()=>void
}

function EquipmentBadge({id}:{id:Game}){
  const {equipment}=profiles[id]
  if(!equipment)return null
  const Icon=equipment==='Sound on'?Volume2:equipment==='Mic & sound'?Mic:equipment==='Audio optional'?Captions:Smartphone
  return <span className="gear-badge" title={equipment}><Icon/><span>{equipment}</span></span>
}

export function PreviewDetails({id,settings,children}:{id:Game;settings?:LaunchOptions;children?:ReactNode}){
  const label=presetLabel(settings,true)
  return <>
    {profiles[id].equipment&&<div className="preview-badges"><EquipmentBadge id={id}/></div>}
    {label&&<p className="matched-preset">Starts with <b>{label}</b></p>}
    <div className="sample-challenge">
      <div><strong>Example<span> challenge</span></strong>{children}</div>
      <p>{challengeFor(id,settings)}</p>
    </div>
  </>
}

export function GameTile({id,saved,players,busy,changing,priority,paused,preview,choose,save,settings}:Props){
  const game=games[id]
  const action=(changing?'Choose ':'Host ')+game.title
  const preset=presetLabel(settings)
  return <article className="game-card" data-game={id} style={{'--art-color':game.color} as CSSProperties}>
    <button className="cover" title="Preview rules and try a round" aria-label={'Preview '+game.title} aria-haspopup="dialog" onClick={preview}
      aria-describedby={'game-'+id+'-summary game-'+id+'-meta'}>
      <div className="art"><CatalogArt id={id} priority={priority} paused={paused}/><EquipmentBadge id={id}/></div>
      <div className="card-copy">
        <h3>{game.title}</h3>
        <p id={'game-'+id+'-summary'}>{gameLines[id]}</p>
        <div id={'game-'+id+'-meta'}>
          {preset&&<span className="tile-preset">{preset}</span>}
          <div className="game-meta">
            <span title={game.min+'–12 players'}><Users/><span>Best<em> with</em> {bestWith(id)}</span></span>
            <i/><span><Clock3/>{players&&game.seconds?minutes(id,players)+' min':game.duration}</span>
            <span className="card-accessibility">{game.min}–12 players. {profiles[id].equipment}</span>
          </div>
        </div>
      </div>
    </button>
    <button className="bookmark" title={saved?'Remove from saved':'Save game'} aria-pressed={saved}
      aria-label={'Save '+game.title} onClick={save}><Bookmark fill={saved?'currentColor':'none'}/></button>
    <button className="host-now" title={action} aria-label={action} onClick={choose} disabled={busy}>
      <Play fill="currentColor"/>
    </button>
  </article>
}
