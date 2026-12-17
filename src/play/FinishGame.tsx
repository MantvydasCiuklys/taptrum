import {useState} from 'react'
import type {Props} from '../players'
import {Modal,ModalTitle} from '../Dialog'
import {games} from '../games'

// Open-ended games have no natural time limit. A single stray tap
// shouldn't bring everyone back from their boards.
export function FinishGame({busy,action,room}:Props){
  const [confirm,ask]=useState(false)
  const puzzle=room.game==='mosaic'
  return <>
    <button className="secondary" disabled={busy} onClick={()=>ask(true)}>{puzzle?'Finish early':'Finish game'}</button>
    {confirm&&<Modal close={()=>ask(false)} className="person-menu">
      <ModalTitle>Finish {puzzle?'the puzzle':games[room.game].title}?</ModalTitle>
      <p>{puzzle?'This ends play for everyone and shows the full picture. You can start another puzzle with the same group.':
        room.game==='lens'?'Everyone will see the full board. You keep the stars you’ve earned so far.':
        room.game==='buzzer'?'Buzzers will close for everyone and the final scores will appear.':
        'Everyone’s card will close and you’ll see how many lines the room completed.'}</p>
      <div className="dialog-actions">
        <button className="secondary" onClick={()=>ask(false)}>Keep playing</button>
        <button className="primary" disabled={busy} onClick={()=>action({type:'reveal'})}>{puzzle?'Finish puzzle':'Show results'}</button>
      </div>
    </Modal>}
  </>
}
