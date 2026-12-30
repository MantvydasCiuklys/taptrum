export type CodeKind='room'|'tv'
type Parsed={value:string;problem?:never;other?:never}|{value?:never;problem:string;other?:string}
export const roomCode=(text:string)=>/^[A-Z]{4}$/.test(text)
export const tvCode=(text:string)=>/^\d{6}$/.test(text)

// No scanned URL is followed. Pass the digits or room code into the
// normal form, keeping membership and TV pairing user-confirmed.
export function parseScan(raw:string,kind:CodeKind):Parsed{
  const problem=kind==='room'?'Use the room QR on the host screen.':'Use the QR on the TV pairing screen.'
  if(!raw||raw.length>2048)return {problem}
  try{
    const url=new URL(raw.trim())
    if(url.origin!==location.origin||url.username||url.password)return {problem}
    // A same-site /ABCD link also opens the join screen on the server.
    const short=!url.search&&!url.hash&&/^\/([A-Za-z]{4})\/?$/.exec(url.pathname)?.[1]
    if(!short&&url.pathname!=='/')return {problem}
    const room=short||url.searchParams.get('join')||''
    const tv=url.hash.match(/^#tv=(\d{6})$/)?.[1]
    if(tv&&!url.searchParams.has('join'))return kind==='tv'?{value:tv}:{other:tv,problem:'That’s a TV code. Use Play on TV to connect a screen.'}
    if(/^[A-Za-z]{4}$/.test(room)&&!url.hash.startsWith('#tv=')&&(short||url.searchParams.getAll('join').length===1))
      return kind==='room'?{value:room.toUpperCase()}:{other:room.toUpperCase(),problem:'That’s a room invite. Open Join room to play.'}
    if(url.searchParams.has('game')||url.hash.startsWith('#lineup=')){
      const what=url.searchParams.has('game')?'a game preview':'a game lineup'
      return {problem:'That’s '+what+'. '+problem}
    }
  }catch{/* Unrecognised QR. */}
  return {problem}
}

// Fields can receive either a code or a pasted link. Keep a misdirected
// code intact so its owner can confirm switching forms. Never extract
// arbitrary letters or digits from the domain of a pasted URL.
export function codeEntry(raw:string,kind:CodeKind){
  const text=raw.trim()
  if(/[/:?#.=&]/.test(text)){
    const link=/^\/?[?#]/.test(text)?location.origin+'/'+text.replace(/^\//,''):text
    const parsed=parseScan(link,kind)
    return {value:parsed.value??parsed.other??'',problem:parsed.problem??''}
  }
  const compact=text.replace(/[\s-]/g,'')
  if(/^\d+$/.test(compact)){
    if(compact.length>6)return {value:'',problem:'TV codes have 6 digits.'}
    return {value:compact,problem:kind==='tv'?'':tvCode(compact)?'That’s a TV code.':'Room codes have 4 letters.'}
  }
  if(/^[A-Za-z]+$/.test(compact)){
    if(compact.length>4)return {value:'',problem:'Room codes have 4 letters.'}
    return {value:compact.toUpperCase(),problem:kind==='room'?'':compact.length===4?'That’s a room code.':'TV codes have 6 digits.'}
  }
  return {value:'',problem:compact?kind==='room'?'Room codes have 4 letters.':'TV codes have 6 digits.':''}
}
