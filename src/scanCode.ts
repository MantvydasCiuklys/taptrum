export type CodeKind='room'|'tv'
type Parsed={value:string;problem?:never}|{value?:never;problem:string}

// No scanned URL is followed. Pass the digits or room code into the
// normal form, keeping membership and TV pairing user-confirmed.
export function parseScan(raw:string,kind:CodeKind):Parsed{
  const problem=kind==='room'?'Use the room QR on the host screen.':'Use the QR on the TV pairing screen.'
  if(!raw||raw.length>2048)return {problem}
  try{
    const url=new URL(raw.trim())
    if(url.origin!==location.origin||url.username||url.password||url.pathname!=='/')return {problem}
    const room=url.searchParams.get('join')?.toUpperCase()??''
    const tv=url.hash.match(/^#tv=(\d{6})$/)?.[1]
    if(tv&&!room)return kind==='tv'?{value:tv}:{problem:'That’s a TV code. Use Play on TV to connect a screen.'}
    if(/^[A-Z]{4}$/.test(room)&&!tv&&url.searchParams.getAll('join').length===1)
      return kind==='room'?{value:room}:{problem:'That’s a room invite. Open Join room to play.'}
  }catch{/* Unrecognised QR. */}
  return {problem}
}
