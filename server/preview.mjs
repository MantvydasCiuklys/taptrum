import {games} from '../shared/games.mjs'
import {gameSlug,previewGame} from '../shared/preview.mjs'

// Only deployment configuration can supply the public origin. Do not copy
// Host headers, invitation codes or campaign parameters into a cached page.
function publicOrigin(){
  for(const origin of [process.env.JOIN_ORIGIN, 'https://'+(process.env.RAILWAY_PUBLIC_DOMAIN||'')]){
    if(!origin||!URL.canParse(origin))continue
    const url=new URL(origin)
    if(url.protocol==='https:')return url.origin
  }
  return ''
}
const origin=publicOrigin()
const escape=value=>value.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')

export function previewVariant(path,params){
  if(path==='/tv'||path==='/tv/')return 'tv'
  if(params.has('join'))return 'join'
  return previewGame(params)??(params.has('game')?'missing':'home')
}

export function previewHtml(bytes,variant){
  const game=games[variant]
  const tags={'og:image':origin+'/share.png'}
  let html=bytes.toString('utf8')
  if(variant==='join'){
    const description='Tap to join on your phone. No download or account needed.'
    Object.assign(tags,{'og:title':'You’re invited to a Taptrum game',description,'og:description':description})
  }
  if(variant==='join'||variant==='tv'||variant==='missing'){
    html=html.replace('</head>','<meta name="robots" content="noindex, nofollow"></head>')
  }else if(game){
    const title=game.title+' · Taptrum'
    const description=game.line+' '+game.min+'–12 players · '+game.duration+'. Try a round or host your own game.'
    html=html.replace(/<title>[^<]*<\/title>/,()=>'<title>'+escape(title)+'</title>')
    Object.assign(tags,{
      'og:title':title,description,'og:description':description,
      'og:image':origin+'/games/'+variant+'.webp','og:image:type':'image/webp',
      'og:image:alt':game.title+' on Taptrum',
    })
    // Cover sizes vary. Let the client read dimensions from the image.
    html=html.replace(/<meta property="og:image:(?:width|height)"[^>]*>/g,'')
    const meta=['title','description','image','image:alt'].map(field=>
      '<meta name="twitter:'+field+'" content="'+escape(tags['og:'+field])+'">')
    if(origin){
      const url=escape(origin+'/?game='+gameSlug(variant))
      meta.push('<link rel="canonical" href="'+url+'">','<meta property="og:url" content="'+url+'">')
    }
    html=html.replace('</head>',()=>meta.join('')+'</head>')
  }
  return Buffer.from(html.replace(/(<meta (?:name|property)="([^"]+)" content=")[^"]*"/g,
    (tag,prefix,key)=>Object.hasOwn(tags,key)?prefix+escape(tags[key])+'"':tag))
}
