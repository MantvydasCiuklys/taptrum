import {useEffect,useRef,useState} from 'react'
import {ArrowLeft,Bookmark,BookmarkCheck,Download,Share2,Trash2,ZoomIn,ZoomOut} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {deletePrint,hasPrint,identify,readAlbum,savePrint,type Print} from './albumStore'
import type {Offer,RecapOptions} from './Album'
import './play/poster.css'

function useURL(file?:File){
  const [link,set]=useState<{file:File;src:string}>()
  useEffect(()=>{
    if(!file)return
    const src=URL.createObjectURL(file)
    set({file,src})
    return ()=>URL.revokeObjectURL(src)
  },[file])
  return link?.file===file?link?.src:undefined
}

function Thumbnail({item,open}:{item:Print;open:()=>void}){
  const url=useURL(item.file)
  return <button className="album-item" onClick={open}>
    <span><img src={url} alt="" loading="lazy"/></span>
    <b>{item.title}</b>
    <time>{new Date(item.made).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}</time>
  </button>
}

function Collection({select,close}:{select:(item:Print)=>void;close:()=>void}){
  const [items,list]=useState<Print[]>()
  const [failed,error]=useState(false)
  useEffect(()=>{readAlbum().then(list).catch(()=>error(true))},[])
  return <Modal className="album" close={close}>
    <ModalTitle>My posters</ModalTitle>
    <p>Saved in this browser. Download a copy to keep it if you clear your site data.</p>
    {!items?<p role="status">{failed?'Can’t open your album right now. Try again in a moment.':'Opening your album…'}</p>:
      items.length?<div className="album-grid">
        {items.map(item=><Thumbnail key={item.id} item={item} open={()=>select(item)}/>)}
      </div>:<p className="album-empty" role="status">Your album is empty.</p>}
  </Modal>
}

export type View={offer:Offer}|{saved:Print}
function Preview({view,close,back,refresh}:{view:View;close:()=>void;back:()=>void;refresh:()=>void}){
  const existing='saved' in view
  const [item,set]=useState<Print|undefined>(existing?view.saved:undefined)
  const [attempt,retry]=useState(0)
  const [problem,warn]=useState('')
  const [kept,keep]=useState(existing)
  const [pending,busy]=useState(false)
  const [ask,confirm]=useState(false)
  const [large,zoom]=useState(false)
  const [options,include]=useState<RecapOptions>({names:false,lines:false})
  const latest=useRef(options)
  const url=useURL(item?.file)
  // A slow font load must never bring a named image back into a preview
  // after the user has turned names off.
  function change(next:RecapOptions){
    latest.current=next
    set(undefined)
    keep(false)
    zoom(false)
    warn('')
    include(next)
  }
  useEffect(()=>{
    if('saved' in view)return
    const {name,describe,create}=view.offer
    let active=true
    const current=()=>active&&latest.current===options
    async function prepare(){
      const blob=await create(options)
      if(!current())return
      const file=new File([blob],name+'.png',{type:'image/png'})
      const id=await identify(file)
      if(!current())return
      set({id,title:describe,made:Date.now(),file})
      const saved=await hasPrint(id).catch(()=>false)
      if(current()&&saved)keep(true)
    }
    prepare().catch(()=>{if(current())warn('We couldn’t prepare this picture. Check your connection and try again.')})
    return ()=>{active=false}
  },[view,attempt,options])

  async function save(){
    if(!item||pending)return
    busy(true)
    warn('')
    try{await savePrint(item);keep(true);refresh()}
    catch{warn('This browser couldn’t save the poster. You can still download a copy.')}
    finally{busy(false)}
  }
  async function remove(){
    if(!item||pending)return
    busy(true)
    try{await deletePrint(item.id);refresh();back()}
    catch{warn('Couldn’t remove this poster. Try again.');busy(false)}
  }
  async function share(){
    if(!item)return
    warn('')
    try{await navigator.share({files:[item.file]})}
    catch(e){if(!(e instanceof Error&&e.name==='AbortError'))warn('Couldn’t open sharing. You can still download a copy.')}
  }
  const allowShare=item&&navigator.canShare?.({files:[item.file]})
  const {personal,named,recap}=existing?{}:view.offer
  return <Modal close={close} className="poster-preview">
    <ModalTitle>{existing?<button onClick={back}><ArrowLeft/>My posters</button>:recap?'Game night recap':'Your poster'}</ModalTitle>
    {recap&&<div className="poster-privacy" role="group" aria-label="Include in recap">
      <label><input type="checkbox" checked={options.names} disabled={pending}
        onChange={e=>change({...options,names:e.currentTarget.checked})}/>Player names</label>
      {recap.lines&&<label><input type="checkbox" checked={options.lines} disabled={pending}
        onChange={e=>change({...options,lines:e.currentTarget.checked})}/>Best lines</label>}
    </div>}
    {item&&url?<><div className="print-view">
      <button type="button" className={'print-zoom'+(large?' large':'')} aria-pressed={large}
        aria-label={large?'Fit poster':'Enlarge poster'} onClick={e=>{
          const button=e.currentTarget
          const image=button.querySelector('img')!
          const bounds=image.getBoundingClientRect()
          const x=e.detail?(e.clientX-bounds.left)/bounds.width:0
          const y=e.detail?(e.clientY-bounds.top)/bounds.height:0
          zoom(!large)
          requestAnimationFrame(()=>{
            button.scrollLeft=large?0:x*image.offsetWidth-button.clientWidth/2
            button.scrollTop=large?0:y*image.offsetHeight-button.clientHeight/2
          })
        }}>
        <img src={url} alt={item.title}/>
      </button>
      <span aria-hidden="true">{large?<ZoomOut/>:<ZoomIn/>}</span>
    </div>
      <p role="status">{problem||(ask?'Remove this poster from this browser? Downloaded copies will stay on your device.':
        existing?item.title:kept?'Find it in My posters on the home screen.':
        options.lines?'Check prompts and quotes for personal details before sharing.':
        personal?'Check the artwork for personal details before sharing.':
        named||options.names?'Includes player names. Your room code stays private.':'Made on this device. No names or room code included.')}</p>
      {ask?<div className="dialog-actions">
        <button className="secondary" disabled={pending} onClick={()=>{confirm(false);warn('')}}>Cancel</button>
        <button className="secondary remove-print" disabled={pending} onClick={remove}><Trash2/>Remove</button>
      </div>:<>
        <div className="dialog-actions">
          {!existing&&<button className="secondary" onClick={save} disabled={pending||kept}>
            {kept?<><BookmarkCheck/>Saved</>:<><Bookmark/>Add to My posters</>}
          </button>}
          {allowShare&&<button className="secondary share-print" aria-label="Share" title="Share" onClick={share}><Share2/></button>}
          <a className="primary" href={url} download={item.file.name}><Download/>Download</a>
          {existing&&<button className="secondary share-print" aria-label="Remove poster" title="Remove poster" onClick={()=>confirm(true)}><Trash2/></button>}
        </div>
      </>}
    </>:problem?<><p role="alert">{problem}</p>
      <button className="secondary" onClick={()=>{warn('');retry(n=>n+1)}}>Try again</button></>:<p role="status">Preparing the artwork…</p>}
  </Modal>
}

// Keep the tapped print open even if the host switches stories, starts
// another game or closes the room while a guest is downloading it.
type Props={view:View|'album';close:()=>void;back:()=>void;refresh:()=>void;select:(item:Print)=>void}

export default function PosterViewer({view,close,back,refresh,select}:Props){
  return view==='album'?<Collection close={close} select={select}/>:
    <Preview view={view} close={close} back={back} refresh={refresh}/>
}
