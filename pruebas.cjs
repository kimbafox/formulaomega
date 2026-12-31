const assert=require('node:assert/strict')
const {grid:make,step:tick,laps,maxHits,damageHits,roadHalfWidth,gearForLimit}=require('./motor')
const flat={length:10000,limit:()=>320,pose:(s,l)=>({x:s,y:l,a:0})}
const [driver]=make([0])
function run(frames,input,track=flat){
 for(let i=0;i<frames;i++)tick([driver],track,1+i/60,1/60,new Map([[0,input]]))
}
run(120,{shift:true,g:4})
assert(Math.abs(driver.fuel-3)<.001)
run(60,{})
assert(Math.abs(driver.fuel-3)<.001)
run(180,{shift:true})
assert.equal(driver.cool,20)
run(1199,{})
assert.equal(driver.fuel,0)
run(1,{})
assert.equal(driver.fuel,5)
run(1500,{w:true})
assert.equal(driver.g,4)
assert.equal(driver.stun,0)
driver.v=110
run(1079,{w:true,g:1})
assert.equal(driver.stun,0)
run(1,{w:true,g:1})
assert(driver.stun>0)
driver.stun=0;driver.v=190
run(1,{g:4},{...flat,limit:()=>90})
assert(driver.slide>0&&!driver.stun)
driver.v=110
run(900,{w:true,g:1})
run(1,{w:true,g:2})
assert.equal(driver.heat,0)
driver.s=39*flat.length;driver.v=50
run(1,{})
assert(!driver.done)
driver.s=40*flat.length-0.1
run(1,{})
assert(driver.done)
for(let n=1;n<=50;n++){
 const cars=make([0,1]);cars[0].hits=n-1;cars[1].l=cars[0].l
 tick(cars,flat,1,.01,new Map([[0,{}],[1,{}]]))
 assert.equal(cars[0].hits,n);assert.equal(cars[0].out,n===50)
}
for(const n of [25,49,50]){
 const [car]=make([0])
 Object.assign(car,{hits:n-1,l:roadHalfWidth+1,v:100})
 tick([car],flat,1,.01,new Map([[0,{}]]))
 assert.equal(car.hits,n);assert.equal(car.out,n===50)
}
{
 const [car]=make([0])
 Object.assign(car,{l:58,v:0})
 tick([car],flat,1,.01,new Map([[0,{}]]))
 assert.equal(car.hits,0)
 assert.equal(car.l,58)
}
assert.equal(maxHits,50)
assert.equal(damageHits,25)
assert(Math.abs(roadHalfWidth-93.6)<.001)
assert.equal(laps,40)
for(const [speed,gear] of [[100,1],[110,1],[111,2],[180,2],[185,2],[186,3],[260,3],[261,4],[340,4]])assert.equal(gearForLimit(speed),gear)
console.log('Turbo, recarga, marchas, curvas, meta y choques OK')

const tutorial=make([3])
tutorial[0].s=flat.length
tutorial[0].v=80
tick(tutorial,flat,10,1/60,new Map([[3,{w:true}]]),2)
assert(!tutorial[0].done)
tutorial[0].s=2*flat.length-.1
tick(tutorial,flat,20,1/60,new Map([[3,{w:true}]]),2)
assert.equal(tutorial[0].done,20)
console.log('Tutorial OK')

const {specs}=require('./motor')
function simulate(id,v,limit,space=false){
 const car=make([id])[0]
 car.v=v;car.g=4
 tick([car],{...flat,limit:()=>limit},1,.05,new Map([[id,{w:true,space}]]))
 return car
}
assert(specs.every(p=>p.speed+p.corner+p.accel===24))
assert(simulate(2,0,320).v>simulate(3,0,320).v)
assert(simulate(3,320,320).v>simulate(2,320,320).v)
assert(simulate(1,180,170).slide<simulate(6,180,170).slide)
assert(simulate(0,180,170,true).drift)
assert(!simulate(0,180,320,true).drift)
const pair=make([0,1])
Object.assign(pair[0],{s:9950,v:260,g:4})
Object.assign(pair[1],{s:20,v:260,g:4,l:pair[0].l})
tick(pair,flat,1,.05,new Map([[0,{w:true}],[1,{w:true}]]))
assert(pair[0].draft>0&&!pair[1].draft)
console.log('Estadísticas, derrape y rebufo OK')

const {tyreEffect}=require('./motor')
for(const tyre of [0,1,2]){
 const c=make([0])[0]
 Object.assign(c,{tyre,s:9999,v:100,wear:.86,hits:7})
 const next=(tyre+1)%3
 const input=new Map([[0,{pit:1,next,w:true}]])
 tick([c],flat,1,.05,input,2)
 assert.equal(c.pit.phase,'entry')
 assert.equal(c.pit.remaining,6)
 for(let i=0;i<120;i++)tick([c],flat,2+i*.05,.05,input,2)
 assert.equal(c.hits,0);assert.equal(require("./motor").steeringPull(c),0);assert.equal(c.tyre,next)
 assert(c.wear<.01&&c.stops===1&&!c.pit)
 c.s=19999
 tick([c],flat,20,.05,new Map([[0,{pit:2,next,w:true}]]),2)
 assert(c.done&&!c.pit)
}
{
 const [car]=make([0])
 Object.assign(car,{s:9999,v:100,hits:49})
 const input=new Map([[0,{pit:1,next:1,w:true}]])
 tick([car],flat,1,.05,input,2)
 assert.equal(car.pit.remaining,6)
 for(let i=0;i<359;i++)tick([car],flat,1+(i+1)/60,1/60,input,2)
 assert.equal(car.pit.phase,'exit')
 tick([car],flat,7,1/60,input,2)
 assert.equal(car.pit,null)
 assert.equal(car.hits,0);assert.equal(car.stops,1);assert.equal(car.out,false)
}
const wearRates=[0,1,2].map(tyre=>{
 const c=make([0])[0]
 Object.assign(c,{tyre,v:110})
 tick([c],flat,1,.05,new Map([[0,{w:true,g:1}]]))
 assert(tyreEffect(c).grip>tyreEffect({...c,wear:1}).grip)
 return c.wear
})
assert(wearRates[0]>wearRates[1]&&wearRates[1]>wearRates[2])
console.log('Boxes, reparación, compuestos y desgaste OK')

const {preferred,makeWeather,advanceWeather}=require('./motor')
const weather=makeWeather(false,()=>.5)
const conditionsSeen=new Set()
for(let i=0;i<5000;i++){
 advanceWeather(weather,.1)
 conditionsSeen.add(preferred(weather.water))
 assert(weather.water>=0&&weather.water<=1)
}
assert.equal(conditionsSeen.size,3)
assert.equal(weather.water,0)
const grip=(tyre,w)=>tyreEffect({tyre,wear:0},w).grip
for(const [w,tyre] of [[0,0],[.25,3],[.45,3],[.65,4],[1,4]]){
 assert.equal(grip(tyre,w),Math.max(...[0,1,2,3,4].map(id=>grip(id,w))))
}
for(const count of [3,5,10,20,40]){
 const c=make([0])[0]
 c.s=count*flat.length-.1;c.v=120
 tick([c],flat,20,.05,new Map([[0,{}]]),count,.5)
 assert(c.done)
}
function cornerTest(brake){
 const c=make([0])[0]
 c.g=4;c.s=0;c.v=255
 const bend={...flat,limit:s=>s>=145&&s<300?120:320}
 for(let i=0;i<200;i++){
  const slowing=brake&&c.s<145&&c.v>180
  tick([c],bend,i/60,1/60,new Map([[0,{w:!slowing,s:slowing}]]))
 }
 return c.s
}
console.log('Distancia frenando y a fondo:',cornerTest(true),cornerTest(false))
assert(cornerTest(true)>cornerTest(false))
console.log('Clima, agarre, frenada y vueltas OK')

const {track,maps,cornerSpeed}=require('./motor')
{
 const [car]=make([0])
 Object.assign(car,{s:0,l:0,v:100})
 tick([car],flat,1,.05,new Map([[0,{d:true}]]))
 assert(car.heading>0&&car.l>0)
 const heading=car.heading,lateral=car.l
 tick([car],flat,2,.05,new Map([[0,{}]]))
 assert.equal(car.heading,heading)
 assert(car.l>lateral)
 tick([car],flat,3,.05,new Map([[0,{a:true}]]))
 assert(car.heading<heading)
 Object.assign(car,{heading:Math.PI,l:0,v:100,cd:0})
 const previous=car.s
 tick([car],flat,4,.05,new Map([[0,{}]]))
 assert(car.s<previous)
}
{
 const [car]=make([0]),curve={...flat,pose:(s,l)=>({x:s,y:l,a:s/500})}
 Object.assign(car,{s:0,l:0,v:100})
 tick([car],curve,1,.05,new Map([[0,{}]]))
 const heading=car.heading
 tick([car],curve,2,.05,new Map([[0,{}]]))
 assert.equal(car.heading,heading)
 assert(car.l<0)
}
{
 const [car]=make([0])
 Object.assign(car,{s:0,l:0,v:250,g:4})
 const bend={...flat,limit:()=>85}
 tick([car],bend,1,.01,new Map([[0,{w:true}]]))
 assert(car.v>=180)
 for(let i=0;i<120;i++)tick([car],bend,2+i/60,1/60,new Map([[0,{s:true}]]))
 assert(car.v<180)
}
function drive(hits,input,v=180){
 const c=make([0])[0]
 Object.assign(c,{hits,v,g:3,l:0})
 tick([c],flat,1,.05,new Map([[0,input]]))
 return c
}
assert.equal(drive(24,{}).l,0)
assert.equal(drive(29,{},0).l,0)
assert(drive(25,{}).l>0)
assert(drive(29,{}).l>drive(25,{}).l)
assert(drive(29,{a:true}).l<0)
const manual=drive(0,{g:3,w:true}),automatic=drive(0,{w:true})
assert(Math.abs((manual.v-180)/(automatic.v-180)-1.15)<.001)
assert.equal(cornerSpeed(manual,180,tyreEffect(manual))-cornerSpeed(automatic,180,tyreEffect(automatic)),10)
assert(drive(0,{g:3}).v<drive(0,{}).v)
for(const map of maps){
 const csv=require('fs').readFileSync('mapas/'+map+'/ruta.csv','utf8')
 const pts=csv.trim().split('\n').slice(1).map(line=>line.split(',').map(Number))
 const length=pts.reduce((sum,[x,y],i)=>{
  const [u,v]=pts[(i+1)%pts.length]
  return sum+Math.hypot(x-u,y-v)
 },0)
 const route=track(csv)
 const widths=Array.from({length:1000},(_,i)=>route.halfWidth(route.length*i/1000))
 assert(Math.abs(Math.min(...widths)-roadHalfWidth)<.001)
 assert(Math.max(...widths)>roadHalfWidth+9)
 assert.equal(route.halfWidth(-10),route.halfWidth(route.length-10))
 assert(route.length/(length*2.55)>.98&&route.length<=length*2.55)
 const previousPeak=[37.9,55.47,73.81,102.73,77.47,31.3][maps.indexOf(map)]
 let peak=0
 for(let s=0;s<route.length;s+=4)
  peak=Math.max(peak,Math.acos(Math.cos(route.angle(s+32)-route.angle(s-32)))*180/Math.PI)
 assert(peak<previousPeak*.95,map)
 assert(route.pts.every(([x,y])=>x>0&&x<route.width&&y>0&&y<route.height))
}
console.log('Dirección dañada, cambio manual y seis circuitos suavizados OK')

const {drivers,raceSpec,upcomingCurve}=require('./motor')
assert.equal(drivers.flat().length,20)
for(const [id,team] of drivers.entries())for(const [driver,p] of team.entries()){
 assert.equal(p.bonus.reduce((a,b)=>a+b),4)
 assert.equal(raceSpec({id,driver}).top,specs[id].top+10*p.bonus[0])
}
const testCar=make([0])[0]
Object.assign(testCar,{s:0,v:200,g:3})
const testTrack={limit:s=>s>=624?140:320,angle:s=>s*.01}
const early=upcomingCurve(testTrack,testCar,tyreEffect(testCar))
assert.equal(early.seconds,3)
assert.equal(early.target,180)
console.log('Pilotos y aviso de curva OK')

const vm=require('node:vm')
let now=100,timer,cleared=false
const createdImages=[]
class FakeSocket{
 static CONNECTING=0
 static OPEN=1
 constructor(url){this.url=url;this.readyState=0;this.bufferedAmount=0;this.sent=[]}
 send(data){this.sent.push(JSON.parse(data))}
 close(){this.readyState=3;this.onclose?.()}
}
const browser=vm.createContext({
 document:{getElementById:()=>({getContext:()=>({})})},
 Image:class{constructor(){createdImages.push(this)}},names:['Artika','Bonsay'],WebSocket:FakeSocket,
 location:{protocol:'https:',host:'example.test'},localStorage:{getItem:()=>null},
 performance:{now:()=>now},connectionRestored:()=>{},setInterval:fn=>(timer=fn,1),
 clearInterval:()=>{cleared=true},console
})
const game=require('fs').readFileSync('game.js','utf8').split('function sound(){')[0]
vm.runInContext(game,browser)
assert.equal(createdImages.length,0)
vm.runInContext('loadSprites([0]);loadSprites([0])',browser)
assert.equal(createdImages.length,4)
assert(createdImages.every(img=>img.src.includes('sprites_movimiento')))
vm.runInContext('loadSprites([1])',browser)
assert.equal(createdImages.length,8)
vm.runInContext("state={code:'ABC',key:'secret',round:1,cars:[],players:[0],me:0,pings:[null]};screenMode='race';keys={w:true};startLive()",browser)
timer()
const first=vm.runInContext('live',browser)
assert.equal(first.url,'wss://example.test/live')
first.readyState=FakeSocket.OPEN;first.onopen()
assert.equal(first.sent[0].keys.w,true)
vm.runInContext('keys.w=false;sendLiveInput()',browser)
assert.equal(first.sent.length,2)
assert.equal(first.sent[1].keys.w,false)
vm.runInContext('sendLiveInput()',browser)
assert.equal(first.sent.length,2)
now+=249;timer()
assert.equal(first.sent.length,2)
now++;timer()
assert.equal(first.sent.length,3)
first.onmessage({data:JSON.stringify({round:1,time:2,cars:[{id:0,s:123}],players:[0],pings:[50]})})
assert.equal(vm.runInContext('state.cars[0].s',browser),123)
assert.equal(vm.runInContext('connection(state.pings[0])',browser),'Buena · 50 ms')
assert.equal(vm.runInContext('connection(99)',browser),'Buena · 99 ms')
assert.equal(vm.runInContext('connection(100)',browser),'Regular · 100 ms')
assert.equal(vm.runInContext('connection(199)',browser),'Regular · 199 ms')
assert.equal(vm.runInContext('connection(200)',browser),'Débil · 200 ms')
assert.equal(vm.runInContext('connection(-1)',browser),'Sin conexión')
assert.equal(vm.runInContext('connection(null)',browser),'Midiendo…')
now+=4001;timer()
assert.equal(vm.runInContext('live',browser),null)
now+=2001;timer()
const second=vm.runInContext('live',browser)
assert.notEqual(first,second)
first.onmessage({data:JSON.stringify({round:1,cars:[{id:0,s:999}]})})
assert.equal(vm.runInContext('state.cars[0].s',browser),123)
now+=5001;timer()
assert.equal(vm.runInContext('live',browser),null)
now+=2001;timer()
const third=vm.runInContext('live',browser)
third.readyState=FakeSocket.OPEN;third.onopen()
now+=4001;timer()
assert.equal(vm.runInContext('live',browser),null)
vm.runInContext('stopLive()',browser)
assert(cleared)
const pads=[],actions=[]
browser.navigator={getGamepads:()=>pads,onLine:true}
browser.document.hidden=false
browser.document.hasFocus=()=>true
browser.controls=e=>actions.push(e.key)
const pad={index:0,connected:true,mapping:'standard',axes:[0],buttons:Array.from({length:16},()=>({pressed:false,value:0}))}
pads.push(pad)
vm.runInContext("keys={w:false};startLive()",browser);timer()
const controllerSocket=vm.runInContext('live',browser)
controllerSocket.readyState=FakeSocket.OPEN;controllerSocket.onopen()
vm.runInContext('updateGamepad()',browser)
pad.buttons[7].value=.8;pad.axes[0]=-.5;pad.buttons[0].pressed=true
vm.runInContext('updateGamepad()',browser)
let input=controllerSocket.sent[controllerSocket.sent.length-1].keys
assert.equal(input.w,true);assert.equal(input.a,true);assert.equal(input.shift,true)
pad.buttons[5].pressed=true
vm.runInContext('updateGamepad();updateGamepad()',browser)
assert.deepEqual(actions,['e'])
pad.buttons[5].pressed=false;vm.runInContext('updateGamepad()',browser)
pad.buttons[5].pressed=true;vm.runInContext('updateGamepad()',browser)
assert.deepEqual(actions,['e','e'])
pad.buttons[2].pressed=true;pad.buttons[3].pressed=true;pad.buttons[4].pressed=true;pad.buttons[9].pressed=true
pad.buttons[6].pressed=true;pad.buttons[1].pressed=true;pad.buttons[15].pressed=true;pad.axes[0]=0
vm.runInContext('updateGamepad()',browser)
assert.deepEqual(actions,['e','e','q','t','p','m'])
input=controllerSocket.sent[controllerSocket.sent.length-1].keys
assert.equal(input.s,true);assert.equal(input.space,true);assert.equal(input.d,true);assert.notEqual(input.a,true)
vm.runInContext('keys.w=true',browser)
pads.length=0;vm.runInContext('updateGamepad()',browser)
input=controllerSocket.sent[controllerSocket.sent.length-1].keys
assert.equal(input.w,true);assert.notEqual(input.d,true);assert.notEqual(input.shift,true)
pads.push(pad);vm.runInContext('updateGamepad()',browser)
browser.document.hasFocus=()=>false
vm.runInContext('updateGamepad()',browser)
input=controllerSocket.sent[controllerSocket.sent.length-1].keys
assert.equal(input.w,true);assert.notEqual(input.d,true)
vm.runInContext('stopLive();resetGamepad()',browser)
const codeInput={
 value:'',selectionStart:0,
 setRangeText(text,start,end){this.value=this.value.slice(0,start)+text+this.value.slice(end);this.selectionStart=start},
 setSelectionRange(start){this.selectionStart=start},
 dispatchEvent(){}
}
browser.document.body={classList:{add(){}}}
browser.document.getElementById=id=>id==='code'?codeInput:null
browser.Event=class{}
vm.runInContext("editingCode=true;gamepadMenuMove('up')",browser)
assert.equal(codeInput.value,'0')
vm.runInContext("gamepadMenuMove('up');gamepadMenuMove('right');gamepadMenuMove('up')",browser)
assert.equal(codeInput.value,'10')
vm.runInContext('resetGamepad()',browser)
const navigation=[]
browser.gamepadMenuMove=direction=>navigation.push(direction)
browser.gamepadMenuConfirm=()=>navigation.push('confirm')
browser.gamepadMenuBack=()=>navigation.push('back')
browser.document.hasFocus=()=>true
pad.buttons.forEach(button=>{button.pressed=false;button.value=0})
pad.axes=[0,0]
vm.runInContext("screenMode='home';updateGamepad()",browser)
pad.buttons[13].pressed=true;vm.runInContext('updateGamepad();updateGamepad()',browser)
pad.buttons[13].pressed=false;vm.runInContext('updateGamepad()',browser)
pad.buttons[0].pressed=true;vm.runInContext('updateGamepad();updateGamepad()',browser)
pad.buttons[0].pressed=false;pad.buttons[1].pressed=true;vm.runInContext('updateGamepad()',browser)
assert.deepEqual(navigation,['down','confirm','back'])
assert.equal(vm.runInContext("controlName('P')",browser),'△')
vm.runInContext("useInput('keyboard')",browser)
assert.equal(vm.runInContext("controlName('P')",browser),'P')
vm.runInContext('resetGamepad()',browser)
console.log('Mando, pulsaciones únicas, teclado y desconexión OK')
const smoothing=vm.runInContext(`(()=>{
 const shown=new Map()
 smoothCars([{id:0,s:100,l:0},{id:1,s:500,l:10}],shown,.016)
 const cars=smoothCars([{id:1,s:510,l:10}],shown,.016)
 return {s:cars[0].s,remaining:[...shown.keys()]}
})()`,browser)
assert(smoothing.s>500&&smoothing.s<510)
assert.equal(smoothing.remaining.length,1)
assert.equal(smoothing.remaining[0],1)
assert.equal(vm.runInContext('inView({x:3,y:4},{x:0,y:0},5)',browser),true)
assert.equal(vm.runInContext('inView({x:3,y:4},{x:0,y:0},4)',browser),false)
const region=vm.runInContext('visibleRegion({x:5,y:8},10,100,100)',browser)
assert.equal(region.x,0);assert.equal(region.y,0)
assert.equal(region.width,15);assert.equal(region.height,18)
assert.equal(vm.runInContext('visibleRegion({x:120,y:20},5,100,100)',browser),null)
const full=vm.runInContext('canvasSize(3840,2160,false)',browser)
assert.equal(full.width,1920);assert.equal(full.height,1080)
const light=vm.runInContext('canvasSize(3840,2160,true)',browser)
assert.equal(light.width,1280);assert.equal(light.height,720)
const small=vm.runInContext('canvasSize(800,600,false)',browser)
assert.equal(small.width,800);assert.equal(small.height,600)
console.log('Carga diferida, conexión, controles, interpolación y visibilidad OK')

const fs=require('node:fs'),path=require('node:path')
const assetNames=require('./motor').names
const assets=['logo.webp']
for(const [id,name] of assetNames.entries()){
 const base=path.join('perosnajes',name)
 assets.push(path.join(base,'auto-y-piloto.webp'),path.join(base,'auto.webp'))
 for(const sprite of ['avanzando','frenando','izquierda','derecha'])assets.push(path.join(base,'sprites_movimiento',sprite+'.webp'))
 for(const pilot of drivers[id])assets.push(path.join(base,'pilotos',pilot.name+'.webp'))
}
let pngBytes=0,webpBytes=0
for(const asset of assets){
 const data=fs.readFileSync(asset)
 assert.equal(data.toString('ascii',0,4),'RIFF',asset)
 assert.equal(data.toString('ascii',8,12),'WEBP',asset)
 webpBytes+=data.length
 pngBytes+=fs.statSync(asset.replace(/\.webp$/,'.png')).size
}
assert(webpBytes<pngBytes/2)
console.log('Imágenes WebP completas y optimizadas OK')

const loaderScript=require('fs').readFileSync('index.html','utf8').match(/<script>([\s\S]*?)<\/script>/)[1]
function loaderTest(ready,imageWidth){
 const elements={loadingScreen:{hidden:false},loadingMessage:{},loadingRetry:{hidden:true}}
 const timers=[],handlers={}
 const context=vm.createContext({
  document:{getElementById:id=>elements[id],querySelectorAll:()=>[{naturalWidth:imageWidth}]},
  window:{gameReady:ready,addEventListener:(name,fn)=>{handlers[name]=fn}},
  setTimeout:(fn,delay)=>(timers.push({fn,delay}),timers.length),clearTimeout:()=>{}
 })
 vm.runInContext(loaderScript,context)
 handlers.load()
 return {elements,timers}
}
const loaded=loaderTest(true,100)
assert.equal(loaded.elements.loadingMessage.textContent,'¡Listo!')
loaded.timers.find(t=>t.delay===250).fn()
assert(loaded.elements.loadingScreen.hidden)
const failed=loaderTest(false,100)
assert.equal(failed.elements.loadingMessage.textContent,'No se pudo iniciar el juego')
assert.equal(failed.elements.loadingRetry.hidden,false)
assert.equal(loaderTest(true,0).elements.loadingRetry.hidden,false)
console.log('Pantalla de carga y recuperación OK')

browser.roadHalfWidth=roadHalfWidth
const trajectory=vm.runInContext(`(()=>{
 const points=[]
 for(let i=0;i<120;i++){
  const time=i/60
  if(i%3===0&&i!==60){
   liveAt=1000+time*1000
   rememberFrame({time,cars:[{id:0,s:time*104,l:0,v:100}]})
  }
  points.push(motionFrame(motionHistory.at(-1).cars,1/60,1000+time*1000)[0].s)
 }
 return points
})()`,browser)
for(let i=10;i<trajectory.length;i++){
 const advance=trajectory[i]-trajectory[i-1]
 assert(advance>1.3&&advance<2.15,'Movimiento discontinuo: '+advance)
}
console.log('Movimiento con una actualización perdida OK')

const {startLights,launchAttempt}=require('./motor')
assert.deepEqual([-6,-5,-4,-3,-2,-1,-.01,0].map(t=>startLights(t,6)),[0,1,2,3,4,5,5,0])
const [earlyCar,perfectCar,lateCar]=make([0,1,2])
launchAttempt(earlyCar,-.1);launchAttempt(earlyCar,.1)
launchAttempt(perfectCar,.2);launchAttempt(lateCar,.4)
assert.equal(earlyCar.launchUntil,0)
assert.equal(lateCar.launchUntil,0)
assert.equal(perfectCar.launchUntil,6.2)
function launchSpeed(time,perfect){
 const c=make([0])[0]
 if(perfect)launchAttempt(c,.2)
 tick([c],flat,time,.01,new Map([[0,{w:true}]]))
 return c.v
}
assert(launchSpeed(6.19,true)>launchSpeed(6.19,false))
assert.equal(launchSpeed(6.2,true),launchSpeed(6.2,false))
console.log('Semáforo y salida perfecta OK')
