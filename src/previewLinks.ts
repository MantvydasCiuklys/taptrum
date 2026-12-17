import {games,gameIds} from './games'
import type {Game} from './protocol'

export function gameSlug(id:Game){
  return games[id].title.toLowerCase().replace(/&/g,' and ').replace(/['’]/g,'')
    .replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
}

export function linkedGame(){
  const params=new URLSearchParams(location.search)
  if(params.has('join'))return
  const request=params.get('game')?.toLowerCase()
  if(!request)return
  if(request==='someone-say-something')return 'dub'
  return gameIds.find(id=>gameSlug(id)===request)??gameIds.find(id=>id===request)
}

// Retain campaign parameters while dismissing or switching a linked preview.
export function syncPreview(id?:Game){
  const url=new URL(location.href)
  if(url.searchParams.has('join')||!url.searchParams.has('game'))return
  if(id)url.searchParams.set('game',gameSlug(id))
  else url.searchParams.delete('game')
  history.replaceState(history.state,'',url)
}
