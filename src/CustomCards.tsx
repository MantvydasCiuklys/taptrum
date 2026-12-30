import {useEffect, useId, useLayoutEffect, useRef, useState} from 'react'
import {createPortal} from 'react-dom'
import {
  ArrowLeft, Bookmark, BookmarkCheck, Check, ChevronLeft, ChevronRight, ClipboardPaste, Download,
  FolderOpen, Layers, Plus, Trash2, Upload, X,
} from 'lucide-react'
import {customGames, customLimits as max, friendGames} from '../shared/custom.mjs'
import {pastedQuiz,pastedSecrets} from '../shared/paste.mjs'
import {games} from './games'
import {closeOnBack,protectChanges} from './backButton'
import PackReview,{type PackReviewInfo} from './PackReview'
import type {Game} from './protocol'
import {
  blankCard, CardError, dropDraft, examples, importPack, keepDraft, makePack, packWarning, readDraft, readLibrary, savedCopy, writeLibrary,
  type CustomCard, type CustomPack, type FullPack, type PreparedPack, type QuizCard, type SavedPack, type SecretCard,
} from './customData'
import './custom.css'

export type {CustomCard, CustomPack} from './customData'

type Props = {
  game: Game
  value?: CustomPack | null
  onChange: (pack:FullPack | null) => void
  needed?: number
  busy?: boolean
  closeWords?: boolean
}

const countText = (n:number) => n + (n===1?' card':' cards')

export default function CustomCards({game,value,onChange,needed,busy,closeWords}:Props){
  const [open,setOpen]=useState(false)
  if(!customGames.includes(game))return null
  const label=value ? value.cards?'Edit':'Replace' : 'Create'
  return <section className="pack-section">
    <button type="button" className="pack-open" aria-haspopup="dialog" disabled={busy} onClick={()=>setOpen(true)}>
      <Layers aria-hidden="true"/>
      <span>Custom pack<small>{value ? countText(value.count)+' · '+(value.mode==='mix'?'Mixed':'Custom only')
        :'Make your own or open a saved pack.'}</small></span>
      <strong>{label}</strong>
    </button>
    {value&&<button type="button" className="icon" title="Remove custom pack" aria-label="Remove custom pack"
      disabled={busy} onClick={()=>{dropDraft(game);onChange(null)}}><X/></button>}
    {open&&<PackEditor key={game} game={game} value={value} needed={needed} busy={busy} closeWords={closeWords} close={()=>setOpen(false)}
      onChange={pack=>{onChange(pack);setOpen(false)}}/>}
  </section>
}

function QuizFields({card,update}:{card:QuizCard;update:(card:QuizCard)=>void}){
  return <>
    <label className="pack-field">Question
      <textarea rows={2} autoComplete="off" maxLength={max.quiz} value={card.question} placeholder="Where did we first meet?"
        onChange={e=>update({...card,question:e.target.value})}/>
    </label>
    <fieldset className="pack-answers">
      <legend>Answers <span>Tap the correct letter</span></legend>
      {card.choices.map((answer,i)=>{
        const letter='ABCD'[i]
        return <div key={i}>
          <label>
            <input type="radio" name="correct" checked={card.correct===i} aria-label={'Mark answer '+letter+' correct'}
              onChange={()=>update({...card,correct:i})}/>
            <span>{letter}{card.correct===i&&<Check aria-hidden="true"/>}</span>
          </label>
          <input value={answer} autoComplete="off" maxLength={max.choice} aria-label={'Answer '+letter} placeholder={'Answer '+letter}
            onChange={e=>update({...card,choices:card.choices.map((text,j)=>i===j?e.target.value:text)})}/>
        </div>
      })}
    </fieldset>
  </>
}

function SecretFields({card,update,closeWords}:{card:SecretCard;update:(card:SecretCard)=>void;closeWords?:boolean}){
  return <>
    <label className="pack-field">{closeWords?'First word':'Secret word'}
      <input autoComplete="off" maxLength={max.imposter} value={card.word} placeholder="Ferris wheel"
        onChange={e=>update({...card,word:e.target.value})}/>
    </label>
    {(closeWords||card.other!==undefined)&&<label className="pack-field">Second word{!closeWords&&' (Close words only)'}
      <input autoComplete="off" maxLength={max.imposter} value={card.other??''} placeholder="Roller coaster"
        onChange={e=>update({...card,other:e.target.value})}/>
    </label>}
    <label className="pack-field">Hint
      <input autoComplete="off" maxLength={max.hint} value={card.category} placeholder="At the fair"
        onChange={e=>update({...card,category:e.target.value})}/>
    </label>
    <p>{closeWords?'Pick two words that fit the hint. Either can be the odd one out.':'Everyone sees the hint. Keep it broad so the imposter has to bluff.'}</p>
  </>
}

const lists={
  quiz:{
    help:'One question per line, then the right answer and three wrong ones. Separate them with | or paste rows from a spreadsheet. A question with four answers underneath works too.',
    example:'Where did we first meet? | Kaunas | Vilnius | Riga | Tallinn\nWho always arrives late? | Dom | Ieva | Jonas | Everyone',
  },
  imposter:{
    help:'One secret word per line, then a hint and an optional second word for Close words. Separate them with | or paste rows from a spreadsheet.',
    example:'Ferris wheel | At the fair | Roller coaster\nOur first flat | Places we know',
  },
}

const lines=(text:string)=>text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean)
const isBlank=(card:CustomCard)=>typeof card!=='string'&&('question' in card
  ?!card.question&&!card.choices.some(Boolean):!card.word&&!card.category&&!card.other)

type View='edit'|'saved'|'save'|'paste'
type Confirmation={title:string;detail:string;label:string;run:()=>void}

export function PackEditor({game,value,needed,busy,onChange,close,closeWords,host,startSaved,incoming}:Omit<Props,'onChange'> & {
  close:()=>void;onChange?:Props['onChange'];host?:(pack:PreparedPack,playHere:boolean)=>void;startSaved?:boolean;incoming?:SavedPack
}){
  const dialog=useRef<HTMLDialogElement>(null)
  const title=useRef<HTMLHeadingElement>(null)
  const file=useRef<HTMLInputElement>(null)
  const heading=useId()
  const [confirm,ask]=useState<Confirmation>()
  const [review,preview]=useState<PackReviewInfo|undefined>(incoming?{kind:'import',pack:incoming}:undefined)
  const [saved,setSaved]=useState(()=>readLibrary(game))
  const [name,setName]=useState('')
  const [source,follow]=useState('')
  const [error,setError]=useState('')
  const [draft]=useState(()=>{
    const found=readDraft(game)
    // A pack that was already chosen here is no longer unfinished.
    return found&&JSON.stringify(found.text?lines(found.text):found.list)===JSON.stringify(value?.cards)?undefined:found
  })
  const [notice,setNotice]=useState(draft?'Your unfinished cards are back.':'')
  const [view,setView]=useState<View>(startSaved&&!draft&&saved.length?'saved':'edit')
  const warning=view==='saved'?packWarning(game):undefined
  const [index,select]=useState(draft?.index??0)
  const [mode,setMode]=useState(draft?.mode??value?.mode??'mix')
  const [list,setList]=useState<CustomCard[]>(()=>draft?.list??value?.cards??[blankCard(game)])
  const [text,setText]=useState(()=>draft?.text??value?.cards?.join('\n')??'')
  const [pasted,setPasted]=useState('')
  const single=game in examples
  // Reverting the last change should release the draft and its Back guard.
  // Keep the raw input here so saving a normalized pack doesn't look dirty.
  const content=JSON.stringify([mode,single?text:list])
  const [savedContent,setSavedContent]=useState(()=>JSON.stringify([
    value?.mode??'mix',single?value?.cards?.join('\n')??'':value?.cards??[blankCard(game)],
  ]))
  const dirty=content!==savedContent
  const cards=single ? lines(text) : list
  const current=list[index]
  const target=mode==='mix'?friendGames.includes(game)?0:Math.ceil((needed??0)/2):needed??0
  const help=game==='quiz'?(mode==='mix'?
    'Alternate with built-in questions. If your pack runs out, built-in questions fill the remaining rounds.':
    'Only your questions appear. Play ends after the last unique question.'):
    game==='flip'||game==='mime'?(mode==='mix'?
      'Alternate with built-in cards, then keep playing with built-in cards until time runs out.':
      'Each turn ends when time runs out or the player finishes the pack.'):
    mode==='mix'?friendGames.includes(game)?
      'Alternate with built-in cards. When your pack runs out, built-in cards fill the remaining rounds.':
      'Your cards alternate with built-in cards.':'Only the cards in this pack will appear.'
  const titleText=confirm?.title??(review?review.kind==='download'?'Download pack':review.kind==='import'?'Review import':'Review pack':
    view==='save'?'Save pack':view==='saved'?'Saved packs':view==='paste'?'Paste a list':'Custom pack')

  useLayoutEffect(()=>{
    const node=dialog.current!
    node.showModal()
    return ()=>node.close()
  },[])
  const latest=useRef(dismiss)
  latest.current=dismiss
  useLayoutEffect(()=>closeOnBack(()=>latest.current()),[])
  const unsaved=dirty||!!pasted.trim()
  useLayoutEffect(()=>unsaved?protectChanges():undefined,[unsaved])
  useEffect(()=>{
    if(view!=='save' || confirm)title.current?.focus({preventScroll:true})
  },[view,confirm,review])

  useEffect(()=>{
    if(dirty)keepDraft(game,{mode,list,text,index})
    else dropDraft(game)
  },[game,dirty,mode,list,text,index])

  function navigate(next:View) {
    setError('');setNotice('');setView(next)
    if(next==='saved')setSaved(readLibrary(game))
  }
  function change() {
    setError('');setNotice('')
  }
  function dismiss() {
    if(confirm)return ask(undefined)
    if(review)return preview(undefined)
    if(view!=='edit')return navigate('edit')
    const list=!!pasted.trim()
    if(!dirty&&!list)return close()
    ask({title:'Discard edits?',detail:list&&!dirty?'The list you pasted isn’t in the pack yet.':'Your changes haven’t been saved or applied.',label:'Discard',run(){dropDraft(game);close()}})
  }
  function update(card:CustomCard) {
    change()
    setList(list.map((item,i)=>i===index?card:item))
  }
  function checked(done:(pack:FullPack)=>void) {
    try {
      const pack=makePack(game,mode,cards)
      if(closeWords&&!pack.paired){
        const missing=pack.cards.findIndex(c=>typeof c!=='object'||!('other' in c)||!c.other)
        throw new CardError('Card '+(missing+1)+' · Enter a second word for Close words.',missing)
      }
      done(pack)
    }
    catch(err) {
      if(err instanceof CardError && !single)select(err.index)
      setError((err as Error).message)
    }
  }
  function add() {
    checked(()=>{
      change();select(list.length);setList([...list,blankCard(game)])
    })
  }
  function remove() {
    function discard() {
      change()
      setList(list.filter((_,i)=>i!==index))
      select(Math.min(index,list.length-2))
    }
    if(typeof current==='string')return
    if(isBlank(current))return discard()
    ask({title:'Delete card '+(index+1)+'?',detail:'This removes it from the pack you’re editing.',
      label:'Delete',run:discard})
  }
  function open(pack:SavedPack, imported=false) {
    function replace(){
      preview(undefined)
      if(single)setText(pack.cards.join('\n'))
      else setList(pack.cards)
      if(!imported)dropDraft(game)
      follow(imported?'':pack.name);setName(pack.name)
      setSavedContent(imported?'':JSON.stringify([pack.mode,single?pack.cards.join('\n'):pack.cards]))
      select(0);setMode(pack.mode);navigate('edit')
      if(imported)setNotice('Imported. Save a copy to keep it on this device.')
    }
    if(!dirty)return replace()
    ask({title:'Replace your edits?',detail:'Opening this pack will discard unsaved changes in the editor.',
      label:'Replace',run:replace})
  }
  function save() {
    const clean=name.normalize('NFKC').replace(/[\p{Cc}\p{Cf}]/gu,'').trim().replace(/\s+/gu,' ')
    if(!clean)return setError('Enter a pack name.')
    const library=readLibrary(game)
    const older=library.find(pack=>pack.name.toLowerCase()===clean.toLowerCase())
    const write=()=>checked(pack=>{
      const next=[savedCopy(game,clean,pack,older),...library.filter(saved=>saved!==older)]
      writeLibrary(game,next)
      dropDraft(game)
      setSaved(next);setSavedContent(content);setName(clean);follow(clean);navigate('edit')
      setNotice((older?'Updated':'Saved')+' on this device. '+(host?'Ready to review when you are.':'Choose Use pack to play it.'))
    })
    if(!older||older.name===source&&JSON.stringify(older)===JSON.stringify(saved.find(pack=>pack.name===source)))return write()
    ask({title:'Replace “'+older.name+'”?',detail:'You already have a pack with this name. Its '+countText(older.count)+' will be replaced.',label:'Replace',run:write})
  }
  function forget(pack:SavedPack) {
    ask({title:'Delete this pack?',detail:'“'+pack.name+'” will be removed from this browser. The room stays the same.',
      label:'Delete',run:()=>{
        const next=readLibrary(game).filter(p=>p.name!==pack.name)
        try {writeLibrary(game,next);setSaved(next);setError('');setNotice('Deleted from this device.')}
        catch(err) {setError((err as Error).message)}
      }})
  }
  function addPasted(){
    try {
      const found=game==='quiz'?pastedQuiz(pasted):pastedSecrets(pasted)
      if(!found.length)return setError('Paste at least one card.')
      const kept=list.filter(card=>!isBlank(card))
      const room=max.cards-kept.length
      if(found.length>room)return setError('A pack holds '+max.cards+' cards. There’s room for '+room+' more, and this list has '+found.length+'.')
      const {cards:added}=makePack(game,mode,found)
      makePack(game,mode,[...kept,...added])
      setList([...kept,...added]);select(kept.length);setPasted('');navigate('edit')
      setNotice(countText(added.length)+' added. Check '+(added.length===1?'it':'them')+' here before playing.')
    } catch(err) {setError((err as Error).message)}
  }
  async function load(selected:File){
    try {preview({kind:'import',pack:await importPack(game,selected)})}
    catch(err) {setError((err as Error).message)}
  }
  function submit(pack:FullPack){
    if(!host)return onChange?.(pack)
    const copy=readLibrary(game).find(saved=>saved.name===source&&saved.mode===pack.mode&&
      JSON.stringify(saved.cards)===JSON.stringify(pack.cards))
    preview({kind:'host',pack:{...pack,game,name:copy?.name??''},saved:copy})
  }

  return createPortal(<dialog className="pack-editor" ref={dialog} aria-labelledby={heading}
    onCancel={e=>{e.preventDefault();e.stopPropagation();dismiss()}}
    onClick={e=>{if(e.target===dialog.current)dismiss()}}>
    <div className="pack-head">
      {(view!=='edit'||review)&&!confirm&&<button className="icon" aria-label={review&&view==='saved'?'Back to saved packs':'Back to editor'} onClick={dismiss}><ArrowLeft/></button>}
      <div>
        <span>{games[game].title}</span>
        <h2 tabIndex={-1} ref={title} id={heading}>{titleText}</h2>
      </div>
      {view==='edit'&&!review&&!confirm&&<button className="text-button pack-saved" onClick={()=>navigate('saved')}>
        <FolderOpen aria-hidden="true"/>Saved{saved.length?' ('+saved.length+')':''}
      </button>}
      {view==='edit'&&!review&&!confirm&&<button className="icon" aria-label="Close custom pack" onClick={dismiss}><X/></button>}
    </div>
    {confirm?<div className="pack-content">
      <p>{confirm.detail}</p>
      <div className="dialog-actions">
        <button className="secondary" onClick={dismiss}>Cancel</button>
        <button className="primary" onClick={()=>{ask(undefined);confirm.run()}}>{confirm.label}</button>
      </div>
    </div>:review?<PackReview review={review} busy={busy} back={dismiss} host={host} open={pack=>open(pack,true)}
      edit={i=>{select(i);preview(undefined)}}/>:view==='edit'?<>
      <div className="pack-content pack-form">
        {host&&<p>{source?'Editing “'+source+'”. ':''}Cards stay on this device until you create a room or download a file.</p>}
        {value&&!value.cards&&<p>Only the creator can edit the current pack. Using this one replaces it.</p>}
        {single?<label className="pack-field">
          <span>{examples[game as keyof typeof examples][0]}<small>{cards.length} / {max.cards}</small></span>
          <textarea rows={7} autoComplete="off" placeholder={examples[game as keyof typeof examples][1]} value={text}
            onChange={e=>{change();setText(e.target.value)}}/>
          <small>{game==='dilemma'&&'Put | between the two options. '}Enter one per line, up to {max[game as keyof typeof examples]} characters each.</small>
        </label>:<>
          <div className="pack-pager">
            <button className="icon" aria-label="Previous card" disabled={!index} onClick={()=>{select(index-1);setError('')}}><ChevronLeft/></button>
            <span aria-live="polite">{index+1} / {list.length}</span>
            <button className="icon" aria-label="Next card" disabled={index+1===list.length} onClick={()=>{select(index+1);setError('')}}><ChevronRight/></button>
            <button className="text-button" onClick={add} disabled={list.length>=max.cards}><Plus/>Add card</button>
            <button className="icon" aria-label="Delete card" onClick={remove} disabled={list.length===1}><Trash2/></button>
          </div>
          <button className="text-button pack-paste" onClick={()=>navigate('paste')} disabled={list.length>=max.cards}><ClipboardPaste/>Paste a list</button>
          {typeof current!=='string' && ('question' in current
            ?<QuizFields card={current} update={update}/>
            :<SecretFields card={current} update={update} closeWords={closeWords}/>)}
        </>}
        <div className="pack-mode">
          <div className="segmented" role="group" aria-label="Card selection">
            <button aria-pressed={mode==='mix'} onClick={()=>{change();setMode('mix')}}>Mix with built-in</button>
            <button aria-pressed={mode==='only'} onClick={()=>{change();setMode('only')}}>Custom only</button>
          </div>
          <p>{help} {game!=='quiz'&&game!=='flip'&&game!=='mime'&&cards.length>0&&cards.length<target ? 'Add '+(target-cards.length)+' more to avoid repeats.':''}</p>
        </div>
      </div>
      <div className="pack-bottom">
        {error?<p role="alert">{error}</p>:notice&&<p role="status">{notice}</p>}
        <div>
          <button className="text-button" onClick={()=>checked(()=>navigate('save'))}><Bookmark/>{source?'Save changes':'Save a copy'}</button>
          <button className="primary" disabled={busy} onClick={()=>checked(submit)}>{host?'Review pack':'Use pack'}</button>
        </div>
      </div>
    </>:view==='save'?<form className="pack-content" onSubmit={e=>{e.preventDefault();save()}}>
      <label className="pack-field">Pack name
        <input autoFocus autoComplete="off" maxLength={42} value={name} onChange={e=>{setName(e.target.value);setError('')}} placeholder="Friday night"/>
      </label>
      <p>{source&&name.trim()===source?'This updates “'+source+'”. Change the name to keep both. ':''}Only saved in this browser. Anyone using this browser profile can open these cards.</p>
      {error&&<p role="alert">{error}</p>}
      <button className="primary" type="submit"><BookmarkCheck/>Save on this device</button>
    </form>:view==='paste'?<form className="pack-content" onSubmit={e=>{e.preventDefault();addPasted()}}>
      <label className="pack-field">{game==='quiz'?'Questions':'Secret words'}
        <textarea rows={9} autoFocus autoComplete="off" placeholder={lists[game as keyof typeof lists].example} value={pasted}
          onChange={e=>{setPasted(e.target.value);setError('')}}/>
      </label>
      <p>{lists[game as keyof typeof lists].help}</p>
      {error&&<p role="alert">{error}</p>}
      <button className="primary" type="submit" disabled={!pasted.trim()}><Plus/>Add to pack</button>
    </form>:<div className="pack-content">
      <p>{saved.length?'Saved in this browser for '+games[game].title+'.':'No saved packs for this game yet. Create a pack and choose Save a copy to keep it here.'}</p>
      {warning&&<p role="status">{warning}</p>}
      {host&&!dirty&&!source&&<button className="secondary" onClick={dismiss}><Plus/>Create a new pack</button>}
      {saved.map(pack=><div key={pack.name} className="pack-item">
        <button onClick={()=>open(pack)}>
          <span>{pack.name}</span>
          <small>{countText(pack.count)} · {pack.mode==='mix'?'Mixed':'Custom only'}
            {host&&!!pack.used?.length&&(pack.used.length===pack.count?' · Complete':' · '+(pack.count-pack.used.length)+' unseen')}</small>
        </button>
        <button className="icon" aria-label={'Download '+pack.name+' as JSON'} title="Download JSON" onClick={()=>preview({kind:'download',pack})}><Download/></button>
        <button className="icon" aria-label={'Delete '+pack.name} title="Delete pack" onClick={()=>forget(pack)}><Trash2/></button>
      </div>)}
      <input type="file" ref={file} hidden accept=".json,application/json" onChange={e=>{
        const chosen=e.target.files?.[0]
        e.target.value=''
        if(chosen)void load(chosen)
      }}/>
      {error?<p role="alert">{error}</p>:notice&&<p role="status">{notice}</p>}
      <button className="secondary" onClick={()=>file.current?.click()}><Upload/>Import JSON</button>
    </div>}
  </dialog>,document.body)
}
