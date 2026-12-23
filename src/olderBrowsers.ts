// The browsers built into TVs from 2022 and 2023, and iPhones that stopped at
// iOS 15, lack a few functions the app uses. Import this first, so they exist
// before any other module runs.

type Indexed<T>={length:number;[index:number]:T}

function at<T>(this:Indexed<T>,index=0){
  const whole=Math.trunc(index)||0
  return this[whole<0?whole+this.length:whole]
}

const missing=(target:object,name:string,value:unknown)=>{
  if(!(name in target))Object.defineProperty(target,name,{value,writable:true,configurable:true})
}

missing(Array.prototype,'at',at)
missing(String.prototype,'at',at)
missing(Object,'hasOwn',(target:object,key:PropertyKey)=>Object.prototype.hasOwnProperty.call(target,key))
missing(AbortSignal,'timeout',(ms:number)=>{
  const controller=new AbortController()
  setTimeout(()=>controller.abort(),ms)
  return controller.signal
})
// The pictures people save only ask for one corner size.
missing(CanvasRenderingContext2D.prototype,'roundRect',function(this:CanvasRenderingContext2D,x:number,y:number,width:number,height:number,radius:number){
  this.moveTo(x+radius,y)
  this.arcTo(x+width,y,x+width,y+height,radius)
  this.arcTo(x+width,y+height,x,y+height,radius)
  this.arcTo(x,y+height,x,y,radius)
  this.arcTo(x,y,x+width,y,radius)
  this.closePath()
})
