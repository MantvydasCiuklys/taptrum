import {createContext,lazy,Suspense,useContext,useEffect,useState,type ReactNode} from 'react'
import {Images} from 'lucide-react'
import {printCount} from './albumStore'
import type {View} from './PosterViewer'

const PosterViewer=lazy(()=>import('./PosterViewer'))

export type RecapOptions={names:boolean;lines:boolean}
export type Offer={
  name:string;describe:string;create:(options?:RecapOptions)=>Promise<Blob>
  personal?:boolean;named?:boolean;recap?:{lines:boolean}
}
type Album={open:()=>void;preview:(offer:Offer)=>void;available:boolean}
const Context=createContext<Album|null>(null)
export const useAlbum=()=>useContext(Context)!

export function MyPosters(){
  const {open,available}=useAlbum()
  return available?<button type="button" className="icon open-album" title="My posters" aria-label="My posters"
    aria-haspopup="dialog" onClick={open}><Images/><span>My posters</span></button>:null
}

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
    {view&&<Suspense fallback={<div className="loading" role="status">Opening posters…</div>}>
      <PosterViewer view={view} close={close} back={open} refresh={refresh} select={saved=>show({saved})}/>
    </Suspense>}
  </Context.Provider>
}
