// One centimetre per board unit. The host, phones and server all run this
// same fixed-step model. Players send only heading and power. Pucks are
// independent, so network arrival order can't affect anyone else's result.
export const width=340, height=320, radius=10, hz=120
export const start={x:170,y:280}
export const maxAngle=78, minPower=10
export const starRadius=19, targetRadius=31, starPoints=200
const drag=240
const cushion=.94
const precision=101

export function packShot(angle,power){
  return (angle+maxAngle)*precision+power
}
export function readShot(value){
  return {angle:Math.floor(value/precision)-maxAngle, power:value%precision}
}
export function validShot(value){
  return Number.isInteger(value)&&value>=minPower&&value<=packShot(maxAngle,100)&&value%precision>=minPower
}

// Reflections lose a little speed perpendicular to the rail. Correct
// overlap before applying the impulse so a grazing shot never sticks.
export function shoot(course,value){
  if(!validShot(value))return
  const {angle,power}=readShot(value)
  const rad=angle*Math.PI/180
  const initial=90+4.6*power
  let vx=Math.sin(rad)*initial, vy=-Math.cos(rad)*initial
  let {x,y}=start
  const frames=[{x,y}]
  const bumps=[]
  for(let i=1;i<=3*hz;i++){
    const speed=Math.sqrt(vx*vx+vy*vy)
    if(speed<1e-7)break
    const dt=Math.min(1/hz,speed/drag)
    const loss=drag*dt/speed
    x+=vx*dt*(1-loss/2)
    y+=vy*dt*(1-loss/2)
    vx*=1-loss
    vy*=1-loss
    let bounced=false
    if(x<radius||x>width-radius){
      x=x<radius?2*radius-x:2*(width-radius)-x
      vx*=-cushion
      bounced=true
    }
    if(y<radius||y>height-radius){
      y=y<radius?2*radius-y:2*(height-radius)-y
      vy*=-cushion
      bounced=true
    }
    for(const b of course.bumpers){
      const dx=x-b.x,dy=y-b.y
      const d2=dx*dx+dy*dy
      const clear=b.r+radius
      if(d2>=clear*clear)continue
      const d=Math.sqrt(d2)
      const nx=dx/d,ny=dy/d
      const normal=vx*nx+vy*ny
      x+=nx*(clear-d)*2
      y+=ny*(clear-d)*2
      if(normal<0){
        vx-=(1+cushion)*normal*nx
        vy-=(1+cushion)*normal*ny
        bounced=true
      }
    }
    frames.push({x,y})
    if(bounced)bumps.push(i)
  }
  const distance=Math.round(Math.hypot(x-course.target.x,y-course.target.y))
  // The puck's center collects a star once, regardless of later rebounds.
  // Use the same rounded distance the players see when deciding the bonus.
  const star=course.star
  const crossed=star&&frames.some(p=>(p.x-star.x)**2+(p.y-star.y)**2<=starRadius**2)
  return {frames,bumps,distance,...(crossed?{star:distance<=targetRadius?'won':'crossed'}:{})}
}

// Equal distances (rounded to a centimetre) share the closest bonus.
export function results(course,answers){
  const shots=[]
  for(const [id,answer] of Object.entries(answers)){
    const shot=shoot(course,answer)
    if(shot)shots.push({id,...shot})
  }
  shots.sort((a,b)=>a.distance-b.distance)
  return shots.map(shot=>{
    const closest=shot.distance===shots[0].distance
    const bonus=shot.star==='won'?starPoints:0
    return {...shot,closest,gain:Math.max(0,1000-5*shot.distance)+(closest?250:0)+bonus}
  })
}
