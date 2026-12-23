import {createContext,useContext,useEffect,useState,type ReactNode} from 'react'
import {ArrowLeft,Bookmark,BookmarkCheck,Download,Images,Share2,Trash2,ZoomIn,ZoomOut} from 'lucide-react'
import {Modal,ModalTitle} from './Dialog'
import {deletePrint,hasPrint,identify,printCount,readAlbum,savePrint,type Print} from './albumStore'
import './play/poster.css'

export type Offer={name:string;describe:string;create:()=>Promise<Blob>;personal?:boolean;named?:boolean}
type Album={open:()=>void;preview:(offer:Offer)=>void;available:boolean}
const Context=createContext<Album|null>(null)
export const useAlbum=()=>useContext(Context)!

export function MyPosters(){
  const {open,available}=useAlbum()
  return available?<button type="button" className="icon open-album" title="My posters" aria-label="My posters"
    aria-haspopup="dialog" onClick={open}><Images/><span>My posters</span></button>:null
}

function useURL(file?:File){
  const [url,set]=useState<string>()
  useEffect(()=>{
    if(!file)return
    const src=URL.createObjectURL(file)
    set(src)
    return ()=>URL.revokeObjectURL(src)
  },[file])
  return url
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

type View={offer:Offer}|{saved:Print}
function Preview({view,close,back,refresh}:{view:View;close:()=>void;back:()=>void;refresh:()=>void}){
  const existing='saved' in view
  const [item,set]=useState<Print|undefined>(existing?view.saved:undefined)
  const [attempt,retry]=useState(0)
  const [problem,warn]=useState('')
  const [kept,keep]=useState(existing)
  const [pending,busy]=useState(false)
  const [ask,confirm]=useState(false)
  const [large,zoom]=useState(false)
  const url=useURL(item?.file)
  useEffect(()=>{
    if('saved' in view)return
    const {name,describe,create}=view.offer
    let active=true
    async function prepare(){
      const blob=await create()
      const file=new File([blob],name+'.png',{type:'image/png'})
      const id=await identify(file)
      if(!active)return
      set({id,title:describe,made:Date.now(),file})
      const saved=await hasPrint(id).catch(()=>false)
      if(active&&saved)keep(true)
    }
    prepare().catch(()=>{if(active)warn('We couldn’t prepare this picture. Check your connection and try again.')})
    return ()=>{active=false}
  },[view,attempt])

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
  const {personal,named}=existing?{}:view.offer
  return <Modal close={close} className="poster-preview">
    <ModalTitle>{existing?<button onClick={back}><ArrowLeft/>My posters</button>:'Your poster'}</ModalTitle>
    {item&&url?<><div className="print-view">
      <button type="button" className={'print-zoom'+(large?' large':'')} aria-pressed={large}
        aria-label={large?'Fit poster':'Enlarge poster'} onClick={e=>{
          e.currentTarget.scrollTop=0
          zoom(!large)
        }}>
        <img src={url} alt={item.title}/>
      </button>
      <span aria-hidden="true">{large?<ZoomOut/>:<ZoomIn/>}</span>
    </div>
      <p role="status">{problem||(ask?'Remove this poster from this browser? Downloaded copies will stay on your device.':
        existing?item.title:kept?'Saved here. Find it in My posters on the home screen.':
        personal?'Check the artwork for personal details before sharing.':
        named?'Includes your friends’ names, but no room code.':'Made on this device. No names or room code included.')}</p>
      {ask?<div className="dialog-actions">
        <button className="secondary" disabled={pending} onClick={()=>{confirm(false);warn('')}}>Cancel</button>
        <button className="secondary remove-print" disabled={pending} onClick={remove}><Trash2/>Remove</button>
      </div>:<>
        <div className="dialog-actions">
          {!existing&&<button className="secondary" onClick={save} disabled={pending||kept}>
            {kept?<><BookmarkCheck/>Saved</>:<><Bookmark/>Save here</>}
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
export function AlbumProvider({children}:{children:ReactNode}){
  const [view,show]=useState<View|'album'>()
  const [available,mark]=useState(false)
  const refresh=()=>{printCount().then(n=>mark(n>0)).catch(()=>{})}
  useEffect(()=>{
    refresh()
    window.addEventListener('focus',refresh)
    return ()=>window.removeEventListener('focus',refresh)
  },[])
  const close=()=>show(undefined)
  const open=()=>show('album')
  return <Context.Provider value={{available,open,preview:offer=>show({offer})}}>
    {children}
    {view==='album'?<Collection close={close} select={saved=>show({saved})}/>:
      view&&<Preview view={view} close={close} back={open} refresh={refresh}/>}
  </Context.Provider>
}
