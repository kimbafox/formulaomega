const names=['Artika','Bonsay','Chambaya','Netherware','Omegacraft','Omeganetics','Protocolo_Omega'],
maps=['Rusia','China','Espana','Estados_Unidos','Canada','Italia'], laps=40, maxHits=50, damageHits=25, minCornerSpeed=180,
roadScale=2.4, roadHalfWidth=39*roadScale, pitOffset=45*(roadScale-1)
// Each team spends 24 points on straight speed, cornering and acceleration.
const specs=[
 [8,8,8],[7,10,7],[6,8,10],[10,7,7],[9,9,6],[7,9,8],[9,6,9]
].map(([speed,corner,accel])=>({
 speed,corner,accel,top:320+10*(speed-8),grip:7*(corner-8),power:1+.065*(accel-8)
}))
// Driver bonuses in straight speed, cornering and acceleration order.
const drivers=[
 [['Oziel',3,0,1],['Frederick',0,4,0],['Daniel',2,0,2]],
 [['Alejo',0,3,1],['Maxito',4,0,0],['Yamel',0,2,2]],
 [['Joa',0,0,4],['Kareno',1,3,0]],
 [['Cesar',4,0,0],['Axe',0,2,2],['Item',1,0,3]],
 [['Javi',2,2,0],['Anxpo',0,0,4],['Pug',3,1,0]],
 [['Kimba',0,4,0],['Sebillas',2,0,2],['Zuaxel',1,0,3]],
 [['Javi',2,2,0],['Gravity',0,1,3],['Maticopa',0,4,0]]
].map((team,id)=>team.map(([name,s,c,a])=>{
 const base=specs[id]
 return {name,bonus:[s,c,a],speed:base.speed+s,corner:base.corner+c,accel:base.accel+a,
  top:base.top+10*s,grip:base.grip+7*c,power:base.power+.065*a}
}))
function raceSpec(c){return drivers[c.id][c.driver]||specs[c.id]}
const circuitScale=2.55
function centerline(pts){
 let length=0, segments=[]
 pts.forEach(([x,y],i)=>{
  let [u,v]=pts[(i+1)%pts.length],d=Math.hypot(u-x,v-y)
  if(d)segments.push({x,y,dx:(u-x)/d,dy:(v-y)/d,start:length})
  length+=d
 })
 function point(s){
  s=(s%length+length)%length
  let i=0,j=segments.length
  while(i+1<j){let k=(i+j)>>1;if(segments[k].start>s)j=k;else i=k}
  const {x,y,dx,dy,start}=segments[i]
  return {x:x+dx*(s-start),y:y+dy*(s-start)}
 }
 return {length,point}
}
function track(csv){
 const raw=centerline(csv.trim().split(/\r?\n/).slice(1).map(l=>l.split(',').map(n=>Number(n)*circuitScale)))
 // Sample by distance so sparse straights and dense hairpins blend consistently.
 const n=Math.ceil(raw.length/10)
 const samples=Array.from({length:n},(_,i)=>raw.point(i*raw.length/n))
 const weights=Array.from({length:41},(_,i)=>Math.exp(-.5*((i-20)/6.5)**2))
 const total=weights.reduce((a,b)=>a+b)
 const pts=samples.map((_,i)=>{
  let x=0,y=0
  for(let k=0;k<weights.length;k++){
   const p=samples[(i+k-20+n)%n]
   x+=p.x*weights[k];y+=p.y*weights[k]
  }
  return [x/total,y/total]
 })
 const {length,point}=centerline(pts)
 function angle(s,h=24){
  let a=point(s-h),b=point(s+h)
  return Math.atan2(b.y-a.y,b.x-a.x)
 }
 function pose(s,l=0){
  let {x,y}=point(s),a=angle(s)
  return {x:x-Math.sin(a)*l,y:y+Math.cos(a)*l,a}
 }
 function limit(s){
  let delta=Math.acos(Math.cos(angle(s+32)-angle(s-32)))
  return Math.round(Math.max(85,Math.min(320,112/Math.sqrt(delta+.01))))
 }
 // Smooth the widening across the approach and exit, including the lap seam.
 const count=Math.ceil(length/16),spacing=length/count
 const bends=Array.from({length:count},(_,i)=>{
  const s=i*spacing
  const turn=Math.acos(Math.cos(angle(s+64)-angle(s-64)))
  return Math.min(1,Math.max(0,(turn-.12)/.58))
 })
 const widths=bends.map((_,i)=>{
  let extra=0
  for(let j=-10;j<=10;j++){
   const taper=(1+Math.cos(j*Math.PI/11))/2
   extra=Math.max(extra,bends[(i+j+count)%count]*taper)
  }
  return roadHalfWidth+10*extra
 })
 function halfWidth(s){
  const f=((s%length+length)%length)/spacing,i=Math.floor(f)
  return widths[i%count]*(1-f+i)+widths[(i+1)%count]*(f-i)
 }
 return {length,pose,angle,limit,halfWidth,pts,width:3200*circuitScale,height:1800*circuitScale}
}
const gears=[
 {cap:110,power:108,grip:34,turn:80,label:'Salida'},
 {cap:185,power:94,grip:27,turn:76,label:'Curvas'},
 {cap:260,power:81,grip:14,turn:69,label:'Enlace'},
 {cap:320,power:68,grip:0,turn:62,label:'Recta'}
]
function suggested(v){
 return v>=250?4:v>=175?3:v>=100?2:1
}
function gearForLimit(v){
 const gear=gears.findIndex(g=>v<=g.cap)
 return gear<0?gears.length:gear+1
}
const compounds=[
 {name:'Blandos',color:'#ff5367',life:10,grip:13,power:1.08,benefit:'Más agarre y aceleración'},
 {name:'Medios',color:'#ffd34c',life:16,grip:0,power:1,benefit:'Rendimiento equilibrado'},
 {name:'Duros',color:'#e6efff',life:24,grip:-8,power:.96,benefit:'Mayor duración'},
 {name:'Intermedios',color:'#46ef92',life:14,grip:0,power:1,benefit:'Pista húmeda · 25–64 %'},
 {name:'Lluvia',color:'#58adff',life:18,grip:0,power:1,benefit:'Pista mojada · 65–100 %'}
]
// One weather timeline per room. Surface water changes more slowly than rainfall.
function makeWeather(tutorial=false,random=Math.random){
 const phases=tutorial?[[12,0],[18,.45],[30,1],[40,0]]:
 [[45+random()*55,0],[42+random()*40,.45],[55+random()*70,1],[28+random()*35,.45],[110+random()*130,0]]
 return {phases,index:0,left:phases[0][0],water:0,rain:0,next:phases[1][1]}
}
function advanceWeather(w,dt){
 w.left-=dt
 if(w.left<=0){
  w.index=(w.index+1)%w.phases.length
  w.left+=w.phases[w.index][0]
  w.rain=w.phases[w.index][1]
  w.next=w.phases[(w.index+1)%w.phases.length][1]
 }
 w.water+=Math.sign(w.rain-w.water)*Math.min(Math.abs(w.rain-w.water),dt*(w.rain>w.water?.029:.014))
}
function preferred(water){return water>=.65?4:water>=.25?3:1}
function tyreEffect(c,water=0){
 const rubber=compounds[c.tyre],loss=Math.max(0,(c.wear-.45)/.55)
 const dry=c.tyre<3
 const mismatch=dry?water:c.tyre===3?Math.abs(water-.45):Math.max(0,.88-water)
 const penalty=dry?Math.min(1,water*1.55):Math.min(1,mismatch*1.55)
 const grip=dry?rubber.grip-102*penalty:c.tyre===3?-6-55*penalty-Math.max(0,water-.55)*110:-16-41*penalty
 return {grip:Math.round(grip-46*loss),power:rubber.power*(1-.35*loss)*(1-.31*penalty-.08*water),
  speed:(1-.19*loss)*(1-.15*penalty-.05*water),braking:1-.35*penalty-.1*water,
  abrasion:dry?1:1+2.5*penalty}
}
function steeringPull(c){
 if(c.hits<damageHits||c.pit||c.out||c.done||c.timedOut)return 0
 return (4+2.5*(c.hits-damageHits))*Math.min(1,c.v/210)
}
function manualBonus(c){
 return !c.auto&&c.g===suggested(c.v)
}
function upcomingCurve(t,c,rubber){
 if(c.v<25||c.pit)return null
 const perSecond=c.v*1.04
 let entry=-1,target=Infinity,dir=''
 for(let d=0;d<=perSecond*3.05+180;d+=8){
  const limit=t.limit(c.s+d)
  if(limit<300){
   if(entry<0){
    if(d>perSecond*3.05)return null
    entry=d
    const turn=t.angle(c.s+d+45)-t.angle(c.s+d-20)
    dir=Math.sin(turn)>0?'↱':'↰'
   }
   target=Math.min(target,cornerSpeed(c,limit,rubber))
  }else if(entry>=0&&d-entry>32)break
  if(entry>=0&&d-entry>180)break
 }
 return entry<0?null:{seconds:entry/perSecond,target,dir}
}
function cornerSpeed(c,limit,rubber){
 if(limit>=320)return Infinity
 return Math.max(minCornerSpeed,limit+gears[c.g-1].grip+raceSpec(c).grip+rubber.grip+(manualBonus(c)&&c.g<4?10:0)+(c.drift?30:0))
}
// The pit lane starts just beyond the lap line. Service time runs on the race clock.
function pitStep(c,dt){
 const p=c.pit
 const ease=x=>x*x*(3-2*x)
 c.boost=false;c.brake=false;c.turn=0;c.draft=c.heat=c.slide=0;c.drift=false
 // A single clock keeps the total fixed even when a tick crosses a phase boundary.
 p.remaining=Math.max(0,p.remaining-dt)
 const speed=76,elapsed=6-p.remaining,arrival=p.box/speed
 p.left=Math.min(p.duration,Math.max(0,arrival+p.duration-elapsed))
 if(elapsed<arrival){
  p.x=elapsed*speed
  c.l=p.from+(p.side-p.from)*ease(Math.min(1,p.x/44))
 }else if(p.left>0){
  p.phase='service';p.x=p.box;c.l=p.side
 }else{
  if(p.phase!=='exit'){
   c.tyre=p.tyre;c.wear=0;c.hits=0;c.stops++;c.stun=0
   p.phase='exit'
  }
  p.x=228-p.remaining*speed
  c.l=p.side+(22-p.side)*ease(Math.max(0,(p.x-184)/44))
 }
 c.s=p.line+p.x
 c.v=p.phase==='service'?0:speed/1.04
 if(p.remaining<1e-8){c.pit=null;c.cd=.8;c.g=1;c.lane=21}
}
function startLights(time,duration){
 return time>=0?0:Math.max(0,Math.min(5,Math.floor(time+duration)))
}
function launchAttempt(car,time,rtt=0){
 if(car.launchStatus)return
 // Allow the trip from server to display and back, bounded for high latency.
 const allowance=Math.min(.25,Math.max(0,rtt)/1000)
 if(time<0)car.launchStatus='early'
 else if(time<=.30+allowance){
  car.launchStatus='perfect'
  car.launchUntil=time+6
 }else car.launchStatus='normal'
}
function grid(ids){
 return ids.map((id,i)=>({id,launchUntil:0,launchStatus:null,tyre:1,wear:0,stops:0,pit:null,request:false,next:1,s:-24-48*Math.floor(i/2),l:i%2?16:-16,heading:null,v:0,g:1,hits:0,stun:0,auto:true,drift:false,draft:0,slide:0,recovery:0,heat:0,fuel:5,cool:0,boost:false,cd:0,done:0,out:false,reason:'',brake:false,turn:0}))
}
function step(cars,t,time,dt,inputs,totalLaps=laps,water=0){
 function hit(c){
  if(c.cd>0)return
  c.cd=1.25;c.hits++;c.v*=.55
  if(c.hits>=maxHits){c.out=true;c.v=0}
 }
 for(const c of cars){
  if(c.done||c.out||c.timedOut)continue
  const k=inputs.get(c.id),spec=raceSpec(c),limit=t.limit(c.s)
  if(c.cool>0){
   c.cool=Math.max(0,c.cool-dt)
   if(c.cool<1e-8){c.cool=0;c.fuel=5}
  }
  if(c.pit){c.heading=null;pitStep(c,dt);continue}
  const rubber=tyreEffect(c,water)
  c.recovery=Math.max(0,c.recovery-dt)
  const lap=Math.floor(Math.max(0,c.s)/t.length)+1
  const canPit=lap<totalLaps
  c.request=canPit&&(k?k.pit===c.stops+1:((c.tyre<3?water>.29:c.tyre===3?water<.19||water>.69:water<.59)||c.hits>=damageHits+1||c.wear>.75+(.02*c.id)))
  c.next=k?(compounds[k.next]?k.next:c.tyre):(water>=.25?preferred(water):totalLaps-lap<=8?0:totalLaps-lap<=13?1:2)
  // Measure the gap around the finish line too. Keep a short boost when pulling out.
  const following=c.v>85&&limit>240&&cars.some(b=>{
   if(b===c||b.pit||b.out||b.done||b.timedOut||b.v<85||Math.abs(b.l-c.l)>11)return false
   const gap=((b.s-c.s)%t.length+t.length)%t.length
   return gap>=35&&gap<=148
  })
  c.draft=Math.max(0,Math.min(1,c.draft+dt*(following?1.6:-1.1)))
  c.drift=!!k?.space&&limit<300&&c.v>85&&!c.stun
  const tow=22*c.draft
  c.cd=Math.max(0,c.cd-dt);c.stun=Math.max(0,c.stun-dt)
  if(k){
   const previous=c.g
   c.auto=!k.g
   if(c.auto){
    if(c.g<4&&c.v>=gears[c.g-1].cap-10)c.g++
    if(c.g>1&&c.v<gears[c.g-2].cap-24)c.g--
   }else c.g=k.g
   if(previous!==c.g)c.heat=0
   c.turn=Number(!!k.d)-Number(!!k.a);c.brake=k.s
   c.boost=!!k.shift&&!c.stun&&!c.recovery&&!k.s&&c.fuel>0
   if(c.boost){
    c.fuel=Math.max(0,c.fuel-dt)
    if(c.fuel<1e-8){c.fuel=0;c.cool=20}
   }
   const launched=c.launchUntil>time
   const gear=gears[c.g-1],cap=c.g===4?spec.top*rubber.speed+tow+(c.boost?60:0)+(launched?30:0):gear.cap
   const low=c.g>1&&c.v<gears[c.g-2].cap-35
   const power=(gear.power*spec.power*rubber.power+tow)*(low?.55:1)*(manualBonus(c)?1.15:1)*(launched?1.35:1)
   let acc=k.s?-205*rubber.braking:c.recovery?0:c.boost?power+80:k.w?power:(!c.auto&&c.g<4?-85:-57)
   c.v=Math.max(0,c.v>cap?Math.max(cap,c.v-Math.max(110,-acc)*dt):Math.min(cap,c.v+acc*dt))
   const safe=cornerSpeed(c,limit,rubber)
   const excess=c.v-safe
   c.slide=Math.min(1,Math.max(0,excess/50))
   // Missing the braking point costs exit speed. Lifting or braking early avoids this.
   if(excess>22&&!c.recovery){
    c.recovery=Math.min(1.65,.65+excess/150)
    c.v=Math.max(minCornerSpeed,safe*(excess>60?.66:.82))
    c.boost=false
   }else if(excess>0)c.v=Math.max(safe,c.v-350*c.slide*dt)
   const redline=!c.auto&&(k.w||c.boost)&&!k.s&&c.g<4&&c.v>=cap-2
   c.heat=redline?c.heat+dt:0
   if(!c.stun&&c.heat>=18-1e-8){
    c.reason='Motor al límite'
    c.stun=2.2;c.heat=0;c.v*=.48
   }
   if(c.stun){c.boost=false;c.v=Math.min(c.v,72,cap*.7)}
   const steering=1.6*Math.min(1,c.v/80)*Math.max(.48,1+(spec.grip+rubber.grip)/160)*(c.drift?1.14:1)*(1-.35*c.slide)
   const pull=Math.min(steering*.55,steeringPull(c)/90)
   c.heading=c.heading??t.pose(c.s,0).a
   c.heading=Math.atan2(Math.sin(c.heading+(c.turn*steering+pull)*dt),Math.cos(c.heading+(c.turn*steering+pull)*dt))
  }else{
   c.heading=null
   let target=spec.top*.87*rubber.speed+tow
   for(let d=0;d<260;d+=20)target=Math.min(target,Math.max(minCornerSpeed,t.limit(c.s+d)*1.12+rubber.grip+spec.grip)+d*.62*rubber.braking)
   // Keep a lane unless there is slower traffic ahead, including lapped cars.
   let lane=c.lane??(c.l<0?-20:20)
   const traffic=[]
   for(const b of cars){
    if(b===c||b.pit||b.out||b.done||b.timedOut)continue
    const gap=((b.s-c.s+t.length*50)%t.length)
    if(gap<155||gap>t.length-55)traffic.push({b,gap:gap>t.length-55?gap-t.length:gap})
   }
   const blocked=traffic.some(({b,gap})=>gap>0&&gap<110&&Math.abs(b.l-lane)<19&&target>b.v)
   if(blocked){
    let next=[-21,0,21].find(x=>Math.abs(x-lane)<=22&&traffic.every(({b,gap})=>Math.abs(b.l-x)>=19||gap>110))
    if(next!==undefined)lane=next
   }
   c.lane=lane
   let proposed=c.l+Math.max(-45*dt,Math.min(45*dt,lane-c.l))
   for(const {b,gap} of traffic){
    if(Math.abs(gap)<49&&Math.abs(b.l-proposed)<19&&Math.abs(b.l-proposed)<Math.abs(b.l-c.l))proposed=c.l
    if(gap>0&&gap<105&&Math.abs(b.l-proposed)<19){
     target=Math.min(target,Math.max(0,b.v+(gap-51)*1.8))
     if(gap<46)c.v=Math.min(c.v,Math.max(0,b.v-12))
    }
   }
   c.turn=Math.sign(proposed-c.l);c.l=proposed
   c.brake=c.v>target+3;c.v+=Math.max(-185*rubber.braking*dt,Math.min((78*spec.power*rubber.power+tow)*dt,target-c.v))
   c.g=suggested(c.v)
  }
  const distance=c.v*dt*1.04
  const stress=1+(c.drift?.85:0)+c.slide*.6+(c.boost?.35:0)+(c.brake?.25:0)
  c.wear=Math.min(1,c.wear+distance*stress*rubber.abrasion/(t.length*compounds[c.tyre].life))
  if(k){
   const angle=c.heading-t.pose(c.s,0).a
   c.s+=distance*Math.cos(angle)
   c.l+=distance*Math.sin(angle)
   if(Math.abs(c.l)>(t.halfWidth?.(c.s)??roadHalfWidth)){hit(c);c.l=Math.sign(c.l)*20*roadScale}
  }else c.s+=distance
  if(c.request&&c.s>=lap*t.length){
   const used=new Set(cars.filter(b=>b.pit).map(b=>b.pit.slot))
   let slot=0
   while(used.has(slot))slot++
   const duration=3
   c.s=lap*t.length;c.request=false;c.heading=null
   c.pit={line:c.s,x:0,slot,box:49+43*(slot%4),side:82+pitOffset+46*Math.floor(slot/4),
    from:c.l,phase:'entry',remaining:6,left:duration,duration,tyre:c.next}
  }
  if(c.s>=totalLaps*t.length)c.done=time
 }
 for(let i=0;i<cars.length;i++)for(let b of cars.slice(i+1)){
  let a=cars[i]
  if(a.pit||b.pit||a.out||b.out||a.done||b.done||a.timedOut||b.timedOut)continue
  if(Math.abs(a.s-b.s)>60&&Math.abs(a.s-b.s)%t.length>60&&Math.abs(a.s-b.s)%t.length<t.length-60)continue
  let p=t.pose(a.s,a.l),q=t.pose(b.s,b.l),x=q.x-p.x,y=q.y-p.y
  if(a.heading!==null)p.a=a.heading
  if(Math.abs(x*Math.cos(p.a)+y*Math.sin(p.a))<32&&Math.abs(y*Math.cos(p.a)-x*Math.sin(p.a))<15){
   hit(a);hit(b)
   const edge=t.halfWidth?Math.min(t.halfWidth(a.s),t.halfWidth(b.s)):roadHalfWidth
   let m=Math.max(-edge+10,Math.min(edge-10,(a.l+b.l)/2)),side=a.l>b.l?9:-9
   a.l=m+side;b.l=m-side
  }
 }
}
if(typeof module!='undefined')module.exports={track,grid,step,maps,names,laps,maxHits,damageHits,minCornerSpeed,roadScale,roadHalfWidth,pitOffset,gearForLimit,specs,compounds,tyreEffect,makeWeather,advanceWeather,cornerSpeed,preferred,steeringPull,manualBonus,upcomingCurve,drivers,raceSpec,startLights,launchAttempt}


