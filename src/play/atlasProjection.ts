export type Geo=[number,number]
export type View={x:number;y:number;zoom:number}

export const whole:View={x:0,y:10,zoom:1}
export const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))

// Longitudes loop at the date line. The artwork is 360 × 150 degrees,
// from 85°N to 65°S, so only the vertical camera range is bounded.
export const longitude=(x:number)=>Math.abs(x)<=180?x:((x+180)%360+360)%360-180
export const limit=([x,y]:Geo):Geo=>[longitude(x),clamp(y,-65,85)]
export function bound(view:View,aspect:number):View{
  const zoom=clamp(view.zoom,1,24)
  const half=180/zoom/aspect
  return {
    x:longitude(view.x),
    y:half>=75?10:clamp(view.y,-65+half,85-half),
    zoom,
  }
}

// Remove the largest unoccupied gap around the globe. The remaining arc
// fits every pin, even when the destination and nearest guesses lie on
// opposite sides of 180°. Leave room for the badges at the top and bottom.
export function fitPins(points:Geo[],w:number,h:number):View{
  const xs=points.map(p=>p[0]).sort((a,b)=>a-b)
  const ys=points.map(p=>p[1])
  let west=xs[0],east=xs[xs.length-1]
  for(let i=1;i<xs.length;i++){
    if(xs[i]-xs[i-1]>360-(east-west)){
      west=xs[i]
      east=xs[i-1]+360
    }
  }
  const south=Math.min(...ys),north=Math.max(...ys)
  const pad=Math.min(20,w/4,h/4)
  const unit=Math.min(16*w/360,(w-2*pad)/Math.max(1,east-west),(h-2*pad)/Math.max(1,north-south))
  const zoom=unit*360/w
  const center=bound({x:(west+east)/2,y:(north+south)/2,zoom},w/h)
  const dy=(h/2-pad)/unit
  return {...center,y:clamp(center.y,north-dy,south+dy),zoom}
}
