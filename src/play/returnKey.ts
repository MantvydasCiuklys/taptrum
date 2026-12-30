import type {KeyboardEvent} from 'react'

// These boxes hold one line that wraps, so a new line means nothing. On a
// phone the keyboard hides the button below. Let its return key do the job:
// go to the next box, send, or put the keyboard away.
type Box=HTMLTextAreaElement|HTMLInputElement
function press<T extends Box>(e:KeyboardEvent<T>,act:(box:T)=>void){
  if(e.key!=='Enter'||e.nativeEvent.isComposing)return
  e.preventDefault()
  if(!e.repeat)act(e.currentTarget)
}

export const returnSends={
  enterKeyHint:'send' as const,
  onKeyDown:(e:KeyboardEvent<HTMLTextAreaElement>)=>press(e,box=>
    box.form?.querySelector<HTMLButtonElement>('button.primary')?.click()),
}
export const returnMovesOn={
  enterKeyHint:'next' as const,
  onKeyDown:(e:KeyboardEvent<HTMLTextAreaElement>)=>press(e,box=>{
    const boxes=[...box.form?.querySelectorAll('textarea')??[]]
    boxes[boxes.indexOf(box)+1]?.focus()
  }),
}
export const returnCloses={
  enterKeyHint:'done' as const,
  onKeyDown:(e:KeyboardEvent<Box>)=>press(e,box=>box.blur()),
}
