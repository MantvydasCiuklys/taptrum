import {gameIds,games} from './games'
import {gameSlug,previewGame} from '../shared/preview.mjs'
import type {Game} from './protocol'

export {gameSlug}

export function linkedGame(){
  return previewGame(new URLSearchParams(location.search),gameIds) as Game|undefined
}

// Retain campaign parameters while dismissing or switching a linked preview.
export function syncPreview(id?:Game){
  const url=new URL(location.href)
  if(url.searchParams.has('join'))return
  document.title=id?games[id].title+' · Taptrum':'Taptrum — Party games for everyone'
  if(!url.searchParams.has('game'))return
  if(id)url.searchParams.set('game',gameSlug(id))
  else url.searchParams.delete('game')
  history.replaceState(history.state,'',url)
}
