// Browser translation swaps each piece of text for a <font> element behind
// React's back. React still holds the original text, so removing it throws
// and updating it changes nothing on screen. Remember which element took its
// place, and put the original back when React wants to change it.
const stand=new WeakMap<Node,HTMLElement>()
const swapped=(node:Node|null):node is HTMLElement=>node instanceof HTMLElement&&node.tagName==='FONT'

export function surviveTranslation(){
  const edits=new MutationObserver(records=>{
    for(const {target} of records){
      const font=stand.get(target)
      if(!font?.isConnected)continue
      stand.delete(target)
      font.replaceWith(target)
    }
  })
  new MutationObserver(records=>{
    for(const record of records)for(const node of record.removedNodes){
      if(node.nodeType!==Node.TEXT_NODE||node.isConnected)continue
      const font=[...record.addedNodes,record.nextSibling,record.previousSibling].find(swapped)
      if(!font)continue
      stand.set(node,font)
      edits.observe(node,{characterData:true})
    }
  }).observe(document.documentElement,{childList:true,subtree:true})

  const present=(parent:Node,node:Node)=>{
    const font=node.parentNode===parent?undefined:stand.get(node)
    return font?.parentNode===parent?font:node
  }
  const {removeChild,insertBefore}=Node.prototype
  Node.prototype.removeChild=function<T extends Node>(child:T){
    removeChild.call(this,present(this,child))
    return child
  }
  Node.prototype.insertBefore=function<T extends Node>(node:T,before:Node|null){
    // React moves text that it already placed, so its stand-in must go.
    const old=stand.get(node)
    if(old){stand.delete(node);old.remove()}
    insertBefore.call(this,node,before&&present(this,before))
    return node
  }
}
