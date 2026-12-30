import {games} from './games'
import {gameSlug} from '../shared/preview.mjs'
import type {Game} from './protocol'

export {gameSlug}

// Keep the address of the active preview copyable. The dialog manager owns
// the Back entry. Don't push extra entries or change unrelated fragments.
export function syncPreview(id?:Game,setup=''){
  const url=new URL(location.href)
  if(url.searchParams.has('join'))return
  document.title=id?games[id].title+' · Taptrum':'Taptrum — Party games for everyone'
  if(!id&&!url.searchParams.has('game'))return
  if(id&&url.hash&&!url.hash.startsWith('#setup='))return
  if(id)url.searchParams.set('game',gameSlug(id))
  else url.searchParams.delete('game')
  if(setup||url.hash.startsWith('#setup='))url.hash=setup
  if(url.href!==location.href)history.replaceState(history.state,'',url)
}
