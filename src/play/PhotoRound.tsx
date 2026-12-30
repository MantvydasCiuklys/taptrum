import {useAlbum} from './useAlbum'
import type {Socket} from 'socket.io-client'
import type {Props} from '../players'
import Photo from './Photo'

export default function PhotoRound(props:Props & {socket?:Socket}){
  const {room,socket}=props
  const {photo}=room
  const {media:images,count,retry}=useAlbum(room,socket)
  if(!photo||!count)return <Photo {...props}/>
  if(!images)return <section className="photo-round" role="status">
    {images===null?<><p>Couldn’t load the photos.</p>
      <button className="primary" onClick={retry}>Try again</button></>:<p>Loading photos…</p>}
  </section>
  const entries=photo.entries.map((entry,i)=>({...entry,src:images[i]}))
  return <Photo {...props} room={{...room,photo:{...photo,entries}}}/>
}
