import {games} from './games.mjs'

// Keep links from the share sheet, the library and crawler previews in sync.
export function gameSlug(id){
  return games[id].title.toLowerCase().replace(/&/g,' and ').replace(/['’]/g,'')
    .replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')
}

export function previewGame(params,ids=Object.keys(games)){
  if(params.has('join')||params.getAll('game').length!==1)return
  const request=params.get('game')?.toLowerCase()
  if(!request)return
  if(request==='someone-say-something'&&ids.includes('dub'))return 'dub'
  return ids.find(id=>gameSlug(id)===request)??ids.find(id=>id===request)
}
