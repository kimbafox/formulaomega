const $=id=>document.getElementById(id),ui=$('ui'),world=$('world'),ctx=world.getContext('2d')
const colors=['#4ce0ff','#21efda','#b2ed33','#ff5148','#edd8ae','#e2e8fa','#ff8935']
const labels=['Rusia','China','España','Estados Unidos','Canadá','Italia']
const icons={
 tyre:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0 M12 2l-1 2.5 M19 5l-2.5 1 M22 12l-2.5-1 M19 19l-1-2.5 M12 22l1-2.5 M5 19l2.5-1 M2 12l2.5 1 M5 5l1 2.5',
 repair:'M21 6.5a6 6 0 0 1-7.7 7.1L6 21a2.3 2.3 0 0 1-3.2-3.2l7.4-7.4A6 6 0 0 1 17.5 3l-4 4 3.5 3.5z',
 play:'M6 3L21 12L6 21Z',group:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0 M18 7v8m-4-4h8',
 join:'M14 3h7v18h-7M2 12h14m-5-5 5 5-5 5',right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8M19 5q7 7 0 14',mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6-6 6',key:'M2 5h20v14H2zM6 9h.1M10 9h.1M14 9h.1M18 9h.1M7 15h10',exit:'M5 5l14 14M5 19 19 5'}
const icon=n=>'<svg viewBox="0 0 24 24"><path d="'+icons[n]+'"/></svg>'
const nameOf=i=>names[i].replace('_',' '),pad=n=>String(n).padStart(2,'0')
const action=(label,fn,ic='',primary=false)=>`<button class="action ${primary?'primary':''}" onclick="${fn}">${ic?icon(ic):''}${label}${ic?icon('right'):''}</button>`
const sprites=[]
function loadSprites(ids=names.map((_,i)=>i)){
 for(const id of ids){
  if(sprites[id])continue
  sprites[id]=['avanzando','frenando','izquierda','derecha'].map(s=>{
   const img=new Image(),src='perosnajes/'+names[id]+'/sprites_movimiento/'+s+'.webp'
   img.onerror=()=>{console.error('No se pudo cargar '+src);notice('No se pudo cargar una imagen de la carrera')}
   img.src=src
   return img
  })
 }
}
let driver=0,screenMode='home',index=0,state,route,road,keys={},timer,epoch=0,muted=false,audio,osc,gain,loading=false,finished=false
let lightGraphics=false
try{lightGraphics=localStorage.getItem('formulaOmegaGraphics')==='light'}
catch(err){console.warn('No se pudo leer la preferencia gráfica',err)}
let live,liveTimer,liveAt=0,liveStarted=0,retryAt=0,httpPing=null,lastResponse=0,lastInputAt=0,lastInput='',syncFailures=0,reconnecting=false
let gamepadInput={},gamepadIndex=null,gamepadButtons=[],gamepadDirections={},gamepadUnavailable=false,editingCode=false,inputMode='keyboard'
function controlName(key){
 const names={W:'R2',S:'L2','A / D':'Stick izquierdo',Espacio:'○',Shift:'×',Q:'L1',E:'R1',M:'Options',T:'□',P:'△'}
 return inputMode==='gamepad'?(names[key]||key):key
}
function inputHints(){
 return inputMode==='gamepad'?'<kbd>R2</kbd> Acelerar <kbd>L2</kbd> Frenar <kbd>Stick</kbd> Dirección <kbd>○</kbd> Derrape <kbd>×</kbd> Turbo <kbd>L1 / R1</kbd> Marchas <kbd>△</kbd> Boxes':
  '<kbd>W</kbd> Acelerar <kbd>S</kbd> Frenar <kbd>A</kbd><kbd>D</kbd> Dirección <kbd>Espacio</kbd> Derrape <kbd>Shift</kbd> Turbo <kbd>Q / E</kbd> Marchas <kbd>M</kbd> Auto'
}
function raceControls(){
 const rows=inputMode==='gamepad'?
  [['R2 / L2','Acelerar / frenar'],['Stick / cruceta','Dirección'],['○','Derrape'],['×','Turbo'],['L1 / R1','Marchas'],['Options','Auto / manual'],['□ / △','Neumáticos / boxes']]:
  [['W / S','Acelerar / frenar'],['A / D','Dirección'],['Espacio','Derrape'],['Shift','Turbo'],['Q / E','Marchas'],['M','Auto / manual'],['T / P','Neumáticos / boxes']]
 return '<div class="raceControls"><b>Controles</b>'+rows.map(([key,tip])=>'<div><kbd>'+key+'</kbd> '+tip+'</div>').join('')+'</div>'
}
function useInput(mode){
 if(inputMode===mode)return
 inputMode=mode
 const hints=$('inputHints')
 if(hints)hints.innerHTML=inputHints()
}
function gameKeys(){
 const input={...keys}
 for(const key of ['w','s','a','d','shift','space'])if(gamepadInput[key])input[key]=true
 return input
}
function readGamepads(){
 if(gamepadUnavailable||typeof navigator.getGamepads!=='function')return []
 try{return Array.from(navigator.getGamepads()).filter(pad=>pad&&pad.connected)}
 catch(err){gamepadUnavailable=true;console.warn('No se pudo acceder al mando',err);return []}
}
function gamepadStatus(pads=readGamepads()){
 const el=$('gamepadStatus')
 if(!el)return
 el.textContent=gamepadUnavailable||typeof navigator.getGamepads!=='function'?'Mando no disponible en este navegador':
  pads.some(p=>p.mapping==='standard')?'Mando detectado · listo para correr':
  pads.length?'Mando sin configuración estándar compatible':'Mando: conecta uno y pulsa un botón'
}
function resetGamepad(){
 gamepadInput={};gamepadIndex=null;gamepadButtons=[];gamepadDirections={};editingCode=false
}
function gamepadMenuMove(direction){
 document.body.classList.add('gamepadNav')
 if(editingCode){
  const input=$('code'),alphabet='0123456789ABCDEF',pos=input.selectionStart
  if(direction==='left'||direction==='right'){
   const next=Math.max(0,Math.min(input.value.length,5,pos+(direction==='left'?-1:1)))
   input.setSelectionRange(next,Math.min(next+1,input.value.length))
  }else{
   const current=input.value[pos]===undefined?-1:alphabet.indexOf(input.value[pos].toUpperCase())
   const next=current<0?0:(current+(direction==='up'?1:-1)+alphabet.length)%alphabet.length
   input.setRangeText(alphabet[next],pos,Math.min(pos+1,input.value.length),'select')
   input.dispatchEvent(new Event('input',{bubbles:true}))
  }
  return
 }
 const root=$('help').open?$('help'):ui
 const items=[...root.querySelectorAll('button:not(:disabled),input:not(:disabled),summary')]
  .filter(el=>el.getClientRects().length&&getComputedStyle(el).visibility!=='hidden')
 if(!items.length)return
 const current=items.indexOf(document.activeElement),step=direction==='up'||direction==='left'?-1:1
 const preferred=items.findIndex(el=>el.matches('.menu .action,.center .action,.again .action'))
 const next=current<0?(preferred<0?0:preferred):(current+step+items.length)%items.length
 items[next].focus()
}
function gamepadMenuConfirm(){
 document.body.classList.add('gamepadNav')
 const target=document.activeElement
 if(target===$('code')){
  if(editingCode){
   editingCode=false;target.setSelectionRange(target.value.length,target.value.length)
   target.form.querySelector('button[type="submit"],button:not([type])').focus()
  }else{
   editingCode=true
   const pos=Math.min(target.selectionStart,5)
   target.setSelectionRange(pos,Math.min(pos+1,target.value.length))
   notice('Cruceta: editar código · ×: confirmar · □: borrar')
  }
 }else if(target?.matches('button:not(:disabled),summary'))target.click()
 else gamepadMenuMove('down')
}
function gamepadMenuBack(){
 if(editingCode){editingCode=false;notice('Edición de código cerrada');return}
 if($('help').open){$('help').close();return}
 if(loading)return
 if(screenMode==='spectate'){if(state.spectator)home();else spectatorResults();return}
 if(screenMode==='select'){mapPage();showMapTrack()}
 else if(screenMode==='lobby')roomAction('change')
 else if(screenMode!=='home')home()
}
function gamepadMenu(current,directions){
 for(const direction of ['up','down','left','right']){
  if(directions[direction]&&!gamepadDirections[direction]){gamepadMenuMove(direction);break}
 }
 if(current[0]&&!gamepadButtons[0])gamepadMenuConfirm()
 if(current[1]&&!gamepadButtons[1])gamepadMenuBack()
 if(editingCode&&current[2]&&!gamepadButtons[2]){
  const input=$('code'),pos=input.selectionStart
  if(pos<input.value.length)input.setRangeText('',pos,pos+1,'start')
  else if(pos>0)input.setRangeText('',pos-1,pos,'start')
  input.dispatchEvent(new Event('input',{bubbles:true}))
 }
}
function updateGamepad(){
 const pads=readGamepads(),pad=pads.find(p=>p.mapping==='standard'),racing=screenMode==='race'&&!finished
 if(!pad||document.hidden||!document.hasFocus()||(racing&&navigator.onLine===false)){
  if(gamepadIndex!==null){resetGamepad();sendLiveInput()}
  return
 }
 const pressed=i=>!!pad.buttons[i]&&(pad.buttons[i].pressed||pad.buttons[i].value>.5)
 const current=pad.buttons.map((_,i)=>pressed(i))
 if(current.some(Boolean)||pad.axes.some(axis=>Math.abs(axis)>.25))useInput('gamepad')
 const directions={left:(pad.axes[0]||0)<-.55||pressed(14),right:(pad.axes[0]||0)>.55||pressed(15),
  up:(pad.axes[1]||0)<-.55||pressed(12),down:(pad.axes[1]||0)>.55||pressed(13)}
 if(racing){
  const next={w:pressed(7),s:pressed(6),a:(pad.axes[0]||0)<-.25||pressed(14),d:(pad.axes[0]||0)>.25||pressed(15),shift:pressed(0),space:pressed(1)}
  const changed=JSON.stringify(next)!==JSON.stringify(gamepadInput)
  gamepadInput=next
  if(gamepadIndex===pad.index){
   for(const [button,key] of [[4,'q'],[5,'e'],[2,'t'],[3,'p'],[9,'m']]){
    if(current[button]&&!gamepadButtons[button])controls({key,code:'',preventDefault(){}},true)
   }
  }
  if(changed)sendLiveInput()
 }else{
  gamepadInput={}
  if(gamepadIndex===pad.index)gamepadMenu(current,directions)
 }
 gamepadIndex=pad.index;gamepadButtons=current;gamepadDirections=directions
}
// Keep simulation time separate from packet arrival time. Never change game physics here.
let motionHistory=[],displayTime=null
function rememberFrame(data){
 const prev=motionHistory.at(-1)
 if(prev&&data.time<=prev.time)return
 if(prev&&data.time-prev.time>.35){motionHistory=[];displayTime=null}
 motionHistory.push({time:data.time,cars:data.cars})
 if(motionHistory.length>8)motionHistory.shift()
}
function motionFrame(cars,dt,now){
 const latest=motionHistory.at(-1)
 if(!latest||latest.cars!==cars||latest.time<0)return cars
 const age=Math.max(0,(now-liveAt)/1000)
 const target=latest.time+Math.min(.12,age)-.055
 if(displayTime==null||Math.abs(target-displayTime)>.3)displayTime=target
 else displayTime=Math.min(latest.time+.08,displayTime+dt*Math.max(.88,Math.min(1.12,1+(target-displayTime-dt)*3)))
 const after=motionHistory.findIndex(f=>f.time>=displayTime)
 const before=after>0?motionHistory[after-1]:null
 const next=motionHistory[after]
 return cars.map(c=>{
  if(c.out||c.done||c.timedOut||c.pit)return c
  if(after<0){
   const distance=Math.min(.08,displayTime-latest.time)*c.v*1.04
   const angle=c.heading==null?0:c.heading-route.pose(c.s,0).a
   const s=c.s+distance*Math.cos(angle),edge=route?.halfWidth?.(s)??roadHalfWidth
   return {...c,s,l:Math.max(-edge,Math.min(edge,c.l+distance*Math.sin(angle)))}
  }
  const b=next.cars.find(x=>x.id===c.id),a=before?.cars.find(x=>x.id===c.id)
  if(!b||b.pit||a?.pit)return c
  if(!a)return {...c,s:b.s,l:b.l,heading:b.heading}
  const f=(displayTime-before.time)/(next.time-before.time)
  const delta=b.heading-a.heading
  const heading=b.heading==null||a.heading==null?b.heading:a.heading+Math.atan2(Math.sin(delta),Math.cos(delta))*f
  return {...c,s:a.s+(b.s-a.s)*f,l:a.l+(b.l-a.l)*f,heading}
 })
}
function stopLive(){
 motionHistory=[];displayTime=null
 clearInterval(liveTimer);liveTimer=null
 const ws=live;live=null;liveAt=0;lastInputAt=0;lastInput=''
 if(ws)ws.close()
}
function liveFresh(){return live?.readyState===WebSocket.OPEN&&liveAt>0&&performance.now()-liveAt<1500}
function watchingRace(){
 return screenMode==='spectate'||(screenMode==='race'&&!finished&&!!state?.cars?.some(c=>c.id===state.me&&c.out))
}
function sendLiveInput(force=false){
 if(!state||!['race','spectate'].includes(screenMode)||finished||live?.readyState!==WebSocket.OPEN||live.bufferedAmount>=2048)return
 const watching=watchingRace(),combined=watching?{}:gameKeys(),input=JSON.stringify({combined,watching})
 if(!force&&input===lastInput)return
 live.send(JSON.stringify({code:state.code,key:state.key,round:state.round,keys:combined,watching}))
 lastInput=input;lastInputAt=performance.now()
}
function startLive(){
 stopLive();retryAt=0
 const token=epoch,round=state.round
 liveTimer=setInterval(()=>{
  if(token!==epoch||!['race','spectate'].includes(screenMode)||finished||state.round!==round)return stopLive()
  const now=performance.now()
  if(live?.readyState===WebSocket.OPEN){
   if(now-(liveAt||liveStarted)>4000){live.close();return}
   if(now-lastInputAt>=250)sendLiveInput(true)
  }else if(live?.readyState===WebSocket.CONNECTING&&now-liveStarted>5000){
   live.close()
  }else if(!live&&now>=retryAt){
   retryAt=now+2000
   const ws=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/live')
   live=ws;liveStarted=now
   ws.onopen=()=>{if(live===ws)sendLiveInput(true)}
   ws.onmessage=e=>{
    if(live!==ws||token!==epoch||finished)return
    let data
    try{data=JSON.parse(e.data)}catch(err){console.error('Respuesta de carrera inválida',err);ws.close();return}
    if(data.round!==round){ws.close();return}
    liveAt=lastResponse=performance.now();connectionRestored()
    if(data.time<state.time)return
    rememberFrame(data)
    Object.assign(state,data)
    if(watchingRace())sendLiveInput()
   }
   ws.onerror=()=>ws.close()
   ws.onclose=()=>{if(live===ws){live=null;liveAt=0;retryAt=performance.now()+2000}}
  }
 },50)
}
function connection(ping){
 if(ping===-1)return 'Sin conexión'
 if(ping==null)return 'Midiendo…'
 return (ping<100?'Buena':ping<200?'Regular':'Débil')+' · '+ping+' ms'
}
function pingBadge(ms){
 const quality=ms==null?'wait':ms<0?'offline':ms<100?'good':ms<200?'fair':'slow'
 return '<span class="pingBadge '+quality+'">'+connection(ms)+'</span>'
}
function myConnection(){
 if(!state||performance.now()-lastResponse>3000)return 'Reconectando…'
 if(state.spectator)return pingBadge(httpPing)
 return pingBadge(state.pings?.[state.players.indexOf(state.me)])
}
function smoothCars(cars,shown,dt){
 const f=1-Math.exp(-dt*30)
 const result=cars.map(c=>{
  const old=shown.get(c.id)||c
  const heading=c.heading==null?null:old.heading==null?c.heading:old.heading+Math.atan2(Math.sin(c.heading-old.heading),Math.cos(c.heading-old.heading))*f
  return {...c,s:old.s+(c.s-old.s)*f,l:old.l+(c.l-old.l)*f,heading}
 })
 shown.clear()
 for(const car of result)shown.set(car.id,car)
 return result
}
function inView(point,focus,radius){
 const dx=point.x-focus.x,dy=point.y-focus.y
 return dx*dx+dy*dy<=radius*radius
}
function visibleRegion(point,radius,width,height){
 const x=Math.max(0,point.x-radius),y=Math.max(0,point.y-radius)
 const right=Math.min(width,point.x+radius),bottom=Math.min(height,point.y+radius)
 return right>x&&bottom>y?{x,y,width:right-x,height:bottom-y}:null
}
function canvasSize(width,height,light){
 const limit=light?1280*720:1920*1080
 const scale=Math.min(light?.7:1,Math.sqrt(limit/(width*height)))
 return {width:Math.max(1,Math.floor(width*scale)),height:Math.max(1,Math.floor(height*scale))}
}

function sound(){
 if(!audio&&window.AudioContext){
  audio=new AudioContext()
  effects=audio.createGain();effects.connect(audio.destination)
  effects.gain.value=muted?0:1
  osc=audio.createOscillator();gain=audio.createGain()
  osc.type='triangle';gain.gain.value=0;osc.connect(gain).connect(effects);osc.start()
  noiseBuffer=audio.createBuffer(1,audio.sampleRate,audio.sampleRate)
  const data=noiseBuffer.getChannelData(0)
  for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
  const wheels=audio.createBufferSource()
  wheels.buffer=noiseBuffer;wheels.loop=true
  skidFilter=audio.createBiquadFilter();skidFilter.type='bandpass';skidFilter.Q.value=5
  skid=audio.createGain();skid.gain.value=0
  wheels.connect(skidFilter).connect(skid).connect(effects);wheels.start()
  musicGain=audio.createGain()
  musicGain.connect(audio.destination)
  musicGain.gain.value=0
 }
 if(!audio)return
 audio.resume().then(updateAudioPrompt).catch(updateAudioPrompt)
 musicVolume(musicLevel)
 if(!musicMuted&&!muted&&!musicLoading&&!music)loadMusic()
 updateAudioPrompt()
}
let music,musicLoading=false,musicError=false
function updateAudioPrompt(){
 const button=$('enableAudio')
 if(!button)return
 button.hidden=muted||musicMuted||(!musicError&&audio?.state==='running')
 button.textContent=musicError?'♫ Reintentar música':'♫ Activar música'
}
async function loadMusic(){
 musicLoading=true
 try{
  const response=await fetch('musica-de-carrera.ogg')
  if(!response.ok)throw Error('HTTP '+response.status)
  const buffer=await audio.decodeAudioData(await response.arrayBuffer())
  const track=audio.createBufferSource()
  track.buffer=buffer
  track.loop=true
  // Skip the quiet fade-in on the supplied recording without editing the file.
  track.loopStart=buffer.duration>5?2.7:0
  track.connect(musicGain)
  track.start(0,track.loopStart)
  music=track
  musicError=false
 }catch(err){
  musicError=true
  console.warn('No se pudo cargar la música',err)
 }finally{musicLoading=false;updateAudioPrompt()}
}
let musicMuted=false,musicLevel=.3,musicGain,effects,noiseBuffer,skid,skidFilter
try{musicMuted=localStorage.omegaMusic==='off'}catch{}
function musicVolume(level){
 musicLevel=level
 const volume=muted||musicMuted?0:level
 if(musicGain)musicGain.gain.setTargetAtTime(volume,audio.currentTime,.12)
}
function unlockSound(){
 if(!audio||audio.state!=='running')sound()
}
for(const event of ['pointerdown','keydown','click'])window.addEventListener(event,unlockSound,true)
function toggleSound(){
 muted=!muted;sound()
 if(effects)effects.gain.setTargetAtTime(muted?0:1,audio.currentTime,.012)
 $('sound').innerHTML=icon(muted?'mute':'sound')
}
function toggleMusic(){
 musicMuted=!musicMuted
 try{localStorage.omegaMusic=musicMuted?'off':'on'}catch{}
 sound()
 $('musicToggle').outerHTML=musicButton()
}
function musicButton(){
 const label=musicMuted?'Activar música':'Silenciar música'
 return '<button class="square" id="musicToggle" title="'+label+'" aria-label="'+label+'" onclick="toggleMusic()">'+(musicMuted?'♫̸':'♫')+'</button>'
}
// Zero frequency selects filtered noise for impacts and air rushes.
function cue(from,to,length,volume,delay=0,type='sine'){
 if(!audio||muted||document.hidden)return
 const t=audio.currentTime+delay,env=audio.createGain()
 const src=from?audio.createOscillator():audio.createBufferSource()
 let node=src
 if(from){src.type=type;src.frequency.setValueAtTime(from,t);src.frequency.exponentialRampToValueAtTime(to,t+length)}
 else{
  src.buffer=noiseBuffer
  node=audio.createBiquadFilter();node.frequency.value=to;src.connect(node)
 }
 env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(volume,t+.006)
 env.gain.exponentialRampToValueAtTime(.0001,t+length)
 node.connect(env).connect(effects);src.start(t);src.stop(t+length)
}
function stopEngine(){
 if(gain){gain.gain.value=0;skid.gain.setTargetAtTime(0,audio.currentTime,.02)}
 musicVolume(.3)
}
function raceAudio(){
 let lights=0,previous,nextRank=0
 return (car,now)=>{
  const t=state.time,n=startLights(t,state.startDuration)
  if(t<0&&n>lights)cue(680,680,.24,.24)
  if(t>=0&&lights){cue(1250,1250,.58,.29);cue(0,2400,.34,.14)}
  lights=t<0?Math.max(n,lights):0
  if(previous){
   if(car.launchStatus==='perfect'&&previous.status!=='perfect'&&t<1){
    cue(520,1760,.46,.22,.12,'triangle');cue(1100,2200,.52,.13,.24)
   }
   if(car.hits>previous.hits||car.out&&!previous.out){
    cue(0,car.out?800:2700,car.out?.95:.36,.65)
    cue(145,32,car.out?.94:.32,.38,0,'triangle')
   }else if(car.boost&&!previous.boost)cue(0,1350,.62,.32)
   else if(car.g!==previous.g)cue(155,65,.115,.16,0,'triangle')
  }
  previous={hits:car.hits,out:car.out,boost:car.boost,g:car.g,status:car.launchStatus}
  if(now>=nextRank){
   musicVolume(t<0?.3:order().findIndex(c=>c.id===car.id)<3?.4:.1)
   nextRank=now+150
  }
  if(!gain)return
  const active=!car.out&&!car.done&&!car.timedOut
  gain.gain.value=active?.065:0
  osc.frequency.value=car.stun?39:52+Math.min(140,car.v/gears[car.g-1].cap*140)
  skidFilter.frequency.value=950+car.v*3
  skid.gain.setTargetAtTime(active?Math.max(car.drift?.25:0,(car.slide||0)*.22,car.brake&&car.v>160?.06:0):0,audio.currentTime,.045)
 }
}

function notice(message){$('toast').textContent=message;clearTimeout(timer);timer=setTimeout(()=>$('toast').textContent='',2900)}
function connectionRestored(){
 if(reconnecting){reconnecting=false;notice('Conexión recuperada')}
}
function connectionInterrupted(err){
 if(reconnecting)return
 reconnecting=true
 console.warn('Conexión interrumpida',err)
 notice('Conexión perdida · intentando reconectar')
}
const sessionKey='formulaOmegaSession'
function saveSession(){
 if(!state?.code||!state.key)return
 try{sessionStorage.setItem(sessionKey,JSON.stringify({code:state.code,key:state.key,controls:{g:keys.g,next:keys.next,pit:keys.pit}}))}
 catch(err){console.error('No se pudo guardar la sesión',err);notice('No se pudo guardar la sesión para recargar')}
}
function clearSession(){
 try{sessionStorage.removeItem(sessionKey)}
 catch(err){console.error('No se pudo borrar la sesión',err);notice('No se pudo borrar la sesión guardada')}
}
function readSession(){
 try{
  const raw=sessionStorage.getItem(sessionKey)
  if(!raw)return null
  const saved=JSON.parse(raw)
  if(typeof saved.code!=='string'||!/^[A-F0-9]{6}$/.test(saved.code)||typeof saved.key!=='string'||!saved.key)throw Error('Sesión guardada inválida')
  return saved
 }catch(err){
  console.error('No se pudo recuperar la sesión',err)
  clearSession();notice('No se pudo recuperar la sesión guardada')
  return null
 }
}
function savedControls(saved){
 const result={},input=saved?.controls
 if(Number.isInteger(input?.g)&&input.g>=0&&input.g<=4)result.g=input.g
 if(Number.isInteger(input?.next)&&input.next>=0&&input.next<=4)result.next=input.next
 if(Number.isInteger(input?.pit)&&input.pit>=0)result.pit=input.pit
 return result
}
function graphicsLabel(){return 'Gráficos: '+(lightGraphics?'Ligero':'Normal')}
function graphicsButton(cls=''){
 return `<button type="button" class="graphicsButton ${cls}" data-graphics aria-pressed="${lightGraphics}" onclick="toggleGraphics()">${graphicsLabel()}</button>`
}
function toggleGraphics(){
 lightGraphics=!lightGraphics
 document.querySelectorAll('[data-graphics]').forEach(btn=>{
  btn.textContent=graphicsLabel();btn.setAttribute('aria-pressed',String(lightGraphics))
 })
 try{localStorage.setItem('formulaOmegaGraphics',lightGraphics?'light':'normal')}
 catch(err){console.error('No se pudo guardar la preferencia gráfica',err);notice('No se pudo guardar la opción de gráficos');return}
 if(screenMode==='race'&&road.lightGraphics!==lightGraphics)notice('El detalle de la pista cambiará en la próxima carrera')
}
function theme(){
 let c=colors[index];document.body.style.setProperty('--accent',c)
 document.body.style.setProperty('--rgb',c.slice(1).match(/../g).map(x=>parseInt(x,16)).join(','))
}
function shell(html){
 editingCode=false
 ui.innerHTML=`<div class="shell"><header><div class="row"><i class="flag"></i>${screenMode==='home'?'Formula Omega': '<button onclick="home()">← Menú</button>'}</div><div class="row"><span class="status"><i class="dot"></i>${state&&!state.solo?'Sala '+state.code:'En línea'}</span><button class="square" title="Controles" onclick="help.showModal()">${icon('key')}</button>${musicButton()}<button class="square" id="sound" title="Sonido general" onclick="toggleSound()">${icon(muted?'mute':'sound')}</button><button class="square" title="Pantalla completa" onclick="document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()">${icon('full')}</button></div></header>${html}<footer><button class="row" onclick="help.showModal()">${icon('key')} Controles</button><div class="row" id="inputHints">${inputHints()}</div><span class="micro">FO　/　V.1.1</span></footer></div>`
}
function hero(){
 return `<div class="hero"><div class="num">${pad(index+1)}</div><img src="perosnajes/${names[index]}/auto-y-piloto.webp" alt="${nameOf(index)}"><div class="carousel"><button class="square" aria-label="Anterior" onclick="change(-1)">${icon('left')}</button><div><small>Escudería　${pad(index+1)} / 07</small><b>${nameOf(index)}</b></div><button class="square" aria-label="Siguiente" onclick="change(1)">${icon('right')}</button></div><div class="bars">${names.map((_,i)=>'<i class="'+(index===i?'on':'')+'"></i>').join('')}</div>${screenMode==='select'?pilotMenu():''}</div>`
}
function change(d){
 if(loading)return
 const focused=document.activeElement?.closest('.carousel button')?.getAttribute('aria-label')
 index=(index+d+7)%7;driver=0;theme();document.querySelector('.hero').outerHTML=hero();if($('stats'))$('stats').outerHTML=stats();updateLobby()
 if(focused)document.querySelector('.carousel button[aria-label="'+focused+'"]')?.focus()
 if(screenMode==='select'&&state.tutorial)loadSprites([index])
}
function home(){
 document.onvisibilitychange=null
 if(state){
  send('leave').catch(err=>{console.error('No se pudo comunicar la salida',err);notice('No se pudo comunicar la salida al servidor')})
  clearSession()
 }
 stopLive();resetGamepad();httpPing=null;lastResponse=0;syncFailures=0;reconnecting=false
 epoch++;state=null;keys={};loading=false;finished=false;screenMode='home';world.style.display='none';stopEngine()
 theme()
 shell(`<div class="home"><div class="menu"><img class="logo" src="logo.webp" alt="Formula Omega">${action('Jugar solo',"enter('solo')",'play',true)}${action('Crear sala',"enter('create')",'group')}${action('Unirse a sala','joinPage()','join')}${action('Tutorial',"enter('tutorial')",'key')}${graphicsButton('menuGraphics')}<button class="graphicsButton menuGraphics layoutButton" onclick="editLayout()">Ajustar botones</button><div id="gamepadStatus" aria-live="polite"></div></div>${hero()}</div>`)
 gamepadStatus()
}
function joinPage(){
 screenMode='join';shell(`<form class="center" onsubmit="event.preventDefault();enter('join')"><small>Multijugador</small><h1>Unirse a sala</h1><input id="code" placeholder="Código" maxlength="6" required autocomplete="off"><p class="gamepadHint">Mando: × edita el código; cruceta cambia letras y posición; □ borra; × confirma.</p><button class="action primary">Entrar</button></form>`);$('code').focus()
}
async function send(op,id,invite){
 const started=performance.now()
 const res=await fetch('/api',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,id,driver,round:state?.round,key:state?.key,code:invite||state?.code||$('code')?.value.trim().toUpperCase(),keys:screenMode==='reconnecting'?undefined:watchingRace()?{}:gameKeys(),watching:watchingRace(),ping:httpPing}),signal:AbortSignal.timeout(5000)})
 if(!res.ok)throw Error('Error de conexión ('+res.status+')')
 const data=await res.json();if(data.error)throw Error(data.error)
 httpPing=Math.round(performance.now()-started);lastResponse=performance.now()
 return data
}
async function enter(op,invite){
 if(loading)return
 if(!invite)sound()
 loading=true;const token=++epoch
 try{
  const data=await send(op,undefined,invite);if(token!==epoch)return
  state=data;saveSession();mapPage()
  if(!await loadTrack(token))return
  state=await send('sync');if(token!==epoch)return
  if(state.spectator){if(state.cars)spectate();else spectatorWaiting()}
  else if(state.cars)race()
  else if(state.me!==null)lobby()
  else{showMapTrack();updateLobby()}
  poll(token)
 }catch(e){if(token===epoch){notice(e.message);if(state)home()}}
 finally{if(token===epoch)loading=false}
}
function mapPage(){
 screenMode='map'
 shell(`<div class="center"><small>${state.tutorial?'Tutorial':state.solo?'Carrera individual':'Sala '+state.code}　 /　 Circuito aleatorio</small><h1>${labels[state.map]}</h1><div class="tag" id="lapMenu">${lapMenu()}</div><p class="selectionTimer"></p><div id="preview"></div><button class="action primary" id="next" disabled onclick="selectPage()">Cargando pista…</button></div>`)
}
async function loadTrack(token){
 road=null
 const response=await fetch('mapas/'+maps[state.map]+'/ruta.csv')
 if(!response.ok)throw Error('No se pudo cargar el circuito ('+response.status+')')
 const csv=await response.text()
 if(token!==epoch)return false
 route=track(csv);road=buildCircuit(route,state.map)
 return true
}
function showMapTrack(){
 road.className='map';$('preview').replaceWith(road);$('next').disabled=false;$('next').textContent='Elegir piloto　›'
}
function lapMenu(){
 if(state.tutorial)return '2 vueltas · Solo tu auto'
 if(!state.host)return state.laps+' vueltas · '+(state.bots?'7 autos':'Solo jugadores')
 return 'Vueltas '+[3,5,10,20,40].map(n=>'<button type="button" aria-pressed="'+(state.laps===n)+'" onclick="setLaps('+n+')">'+n+'</button>').join('')
}
async function setLaps(n){
 if(loading||screenMode!=='map')return
 loading=true;version++
 const token=epoch
 $('next').disabled=true
 try{
  const data=await send('laps',n)
  if(token===epoch){state=data;updateLobby()}
 }catch(e){notice(e.message)}
 finally{if(token===epoch){loading=false;$('next').disabled=false}}
}
function pilotMenu(){
 return '<div id="drivers" role="group" aria-label="Pilotos de la escudería">'+drivers[index].map((d,i)=>
  '<button aria-pressed="'+(i===driver)+'" onclick="chooseDriver('+i+')"><img alt="" src="'+portrait(index,i)+'"><span>'+d.name+'</span>'+'</button>').join('')+'</div>'
}
function chooseDriver(i){
 if(loading)return
 const focused=$('drivers').contains(document.activeElement)
 driver=i
 $('drivers').outerHTML=pilotMenu()
 $('stats').outerHTML=stats()
 updateLobby()
 if(focused)$('drivers').querySelectorAll('button')[i]?.focus()
}
function stats(){
 const v=drivers[index][driver]
 const role=['Equilibrado','Especialista en curvas','Salida explosiva','Velocidad punta','Rectas y curvas','Control en curva','Potencia en recta'][index]
 const rows=[['Recta',v.speed],['Curvas',v.corner],['Aceleración',v.accel]]
 return '<aside id="stats" aria-live="polite"><div class="profile"><img src="'+portrait(index,driver)+'" alt=""><div><small>'+v.name+'</small><h3>'+role+'</h3></div></div>'+
  rows.map(([label,score],i)=>'<div class="line"><b>'+label+'</b><strong>'+(score-v.bonus[i])+(v.bonus[i]?'<em> +'+v.bonus[i]+'</em><span> = '+score+'</span>':'')+'</strong></div><div class="meter"><i style="width:'+100*score/14+'%;background:linear-gradient(90deg,var(--accent) '+(100-100*v.bonus[i]/score)+'%,#ffce67 0)"></i></div>').join('')+
  '<div class="maxima"><span>Velocidad máxima</span><b>'+v.top+' km/h</b></div><div class="maxima"><span>Con turbo</span><b>'+(v.top+60)+' km/h</b></div></aside>'
}
function selectCompound(id){
 const focused=$('rubbers').contains(document.activeElement)
 keys.next=id
 saveSession()
 $('rubbers').innerHTML=compounds.map((r,i)=>'<button type="button" aria-pressed="'+(i===id)+'" style="--rubber:'+r.color+'" onclick="selectCompound('+i+')"><i></i>'+r.name+'</button>').join('')
 const r=compounds[id]
 $('tyreInfo').textContent=r.benefit+' · ≈ '+r.life+' vueltas'
 if(focused)$('rubbers').querySelectorAll('button')[id]?.focus()
}
function selectPage(){
 screenMode='select'
 shell(`<div class="center"><small>${labels[state.map]}　 ·　 ${state.tutorial?'Tutorial':state.solo?'Individual':'Sala '+state.code} · <span class="lapCount">${state.laps}</span> vueltas</small><h2>Elige tu piloto</h2><p class="selectionTimer"></p><div class="garage">${hero()}${stats()}</div><div class="ready"><div class="rubberChoice"><div id="rubbers" role="group" aria-label="Neumáticos de salida"></div><div id="tyreInfo"></div></div><button class="action primary" id="pick" onclick="roomAction('pick')">Elegir</button></div><div id="taken" class="muted"></div></div>`);selectCompound(keys.next??1);updateLobby();loadSprites(state.tutorial?[index]:undefined)
}
function roomLink(){
 const url=new URL('/',location.href)
 if(state.lan&&['localhost','127.0.0.1'].includes(url.hostname))url.hostname=state.lan
 url.hash='sala='+state.code
 return url.href
}
async function shareRoom(copyOnly=false){
 const url=roomLink()
 if(!copyOnly&&navigator.share){
  try{await navigator.share({title:'Formula Omega',text:'Únete a mi carrera',url});return}
  catch(e){if(e.name==='AbortError')return}
 }
 try{
  await navigator.clipboard.writeText(url)
  notice('Enlace de la sala copiado')
 }catch{
  const field=$('inviteUrl')
  if(!field)return
  field.value=url;field.hidden=false;field.focus();field.select()
  try{if(document.execCommand('copy')){notice('Enlace de la sala copiado');return}}catch{}
  notice('Selecciona y copia el enlace')
 }
}
function lobby(){
 screenMode='lobby';shell(`<div class="center"><small>Comparte el código de sala</small><h1>${state.code}</h1><div class="shareRow"><button onclick="shareRoom()">Compartir enlace</button><button onclick="shareRoom(true)">Copiar enlace</button></div><input id="inviteUrl" readonly hidden aria-label="Enlace de invitación" onclick="this.select()"><p>${labels[state.map]} · <span class="lapCount">${state.laps}</span> vueltas </p><div id="bots"></div><div class="lobbyLayout"><div id="lobbyMap"></div><div><h3>Pilotos</h3><div class="roster" id="roster"></div></div></div><p id="wait"></p><button id="start" class="action primary" onclick="roomAction('start')">Iniciar carrera</button><button class="link" onclick="roomAction('change')">Cambiar piloto</button></div>`);road.className='lobbyMap';$('lobbyMap').append(road);updateLobby()
}
function spectatorWaiting(){
 screenMode='spectatorWait';world.style.display='none'
 shell(`<div class="center"><small>Sala ${state.code} · Espectador</small><h2>Esperando la carrera</h2><p>No elegiste piloto a tiempo. Podrás observar cuando comience.</p><div id="lobbyMap"></div><p id="wait"></p><button class="action" onclick="home()">Salir al menú</button></div>`)
 road.className='lobbyMap';$('lobbyMap').append(road);updateLobby()
}
async function setBots(enable){
 if(loading)return
 loading=true;version++
 const token=epoch
 try{
  const data=await send('bots',enable)
  if(token===epoch){state=data;updateLobby()}
 }catch(e){notice(e.message)}
 finally{if(token===epoch)loading=false}
}
function portrait(id,n){return 'perosnajes/'+names[id]+'/pilotos/'+drivers[id][n].name+'.webp'}
function updateLobby(){
 if(!state)return
 document.querySelectorAll('.selectionTimer').forEach(el=>el.textContent=state.selectionLeft===null?'':'Elige piloto en '+Math.ceil(state.selectionLeft/1000)+' s o pasarás a espectador')
 if(screenMode==='map'){
  const el=$('lapMenu'),signature=state.laps+'-'+state.host+'-'+state.bots
  if(el.dataset.signature!==signature){
   const focused=el.contains(document.activeElement)?document.activeElement.textContent:null
   el.innerHTML=lapMenu();el.dataset.signature=signature
   if(focused)[...el.querySelectorAll('button')].find(button=>button.textContent===focused)?.focus()
  }
 }
 if(screenMode==='race')return
 document.querySelectorAll('.lapCount').forEach(el=>el.textContent=state.laps)
 if(screenMode==='select'){
  let taken=state.players.includes(index)||state.pilots.includes(drivers[index][driver].name)
  $('drivers').querySelectorAll('button').forEach((btn,i)=>btn.disabled=state.pilots.includes(drivers[index][i].name))
  $('pick').disabled=taken;$('pick').textContent=taken?'Piloto ocupado':'Elegir'
  $('taken').textContent=state.solo?'':state.players.length+' / 7 jugadores'
 }
 if(screenMode==='lobby'){
  const signature=state.host+'-'+state.bots
  if($('bots').dataset.signature!==signature){
   $('bots').dataset.signature=signature
   $('bots').innerHTML=state.host?[true,false].map(v=>'<button aria-pressed="'+(v===state.bots)+'" onclick="setBots('+v+')">'+(v?'Completar con IA':'Solo jugadores')+'</button>').join(''):(state.bots?'Completar con IA':'Solo jugadores')
  }
  $('roster').innerHTML=state.roster.map(({id,driver},i)=>id===null?'<div class="rosterCard waiting">Eligiendo piloto…</div>':
   `<div class="rosterCard" style="--team:${colors[id]}"><img class="rosterPortrait" src="${portrait(id,driver)}" alt=""><div><b>${state.pilots[i]}${id===state.me?' · Tú':''}${i===0?' ★':''}</b><small>${nameOf(id)}</small><div>${pingBadge(state.pings?.[i])}</div></div><img class="rosterCar" src="perosnajes/${names[id]}/auto.webp" alt="Auto de ${nameOf(id)}"></div>`).join('')
  $('start').style.display=state.host?'flex':'none';$('start').disabled=state.players.includes(null)
  $('wait').textContent=state.host?'Puedes iniciar cuando todos hayan elegido.':'Esperando al anfitrión…'
 }
 if(screenMode==='spectatorWait')$('wait').textContent=state.players.length?'Esperando al anfitrión…':state.roomFull?'La sala está llena de espectadores. Alguien debe salir para que entre un piloto.':'No quedan pilotos. Un jugador nuevo puede entrar a la sala para iniciarla.'
}
let version=0
async function roomAction(op){
 if(loading)return
 loading=true;let token=epoch;version++
 try{
  const data=await send(op,index);if(token!==epoch)return
  state=data;if(state.cars)race();else if(op==='change')selectPage();else lobby()
 }catch(e){notice(e.message)}finally{if(token===epoch)loading=false}
}
async function poll(token){
 if(token!==epoch||!state)return
 let v=version
 try{
  if(!loading){
   const data=await send('sync')
   if(token!==epoch)return
   syncFailures=0;connectionRestored()
   if(!loading&&v===version){
    const newRound=data.round!==state.round
    if(['race','spectate'].includes(screenMode)&&!finished&&!newRound&&liveFresh()){
     const {cars,time,weather,players,pings,...metadata}=data
     Object.assign(state,metadata)
    }else state=data
    if(data.spectator&&!['spectate','spectatorWait'].includes(screenMode)){
     if(data.cars)spectate();else spectatorWaiting()
    }
    else if(newRound&&data.cars){if(data.spectator)spectate();else startRematch()}
    else if(finished)refreshResults()
    else if(data.cars&&!['race','spectate'].includes(screenMode)){if(data.spectator)spectate();else race()}
    else updateLobby()
   }
  }
 }catch(e){
  if(token===epoch){
   if(e.message==='Sesión cerrada'){
    state=null;clearSession();home();notice('La sesión terminó o la sala ya no está disponible');return
   }
   syncFailures++
   if(!liveFresh())connectionInterrupted(e)
  }
 }
 if(token===epoch)setTimeout(()=>poll(token),syncFailures&&!liveFresh()?Math.min(3000,300*2**Math.min(syncFailures,4)):['race','spectate'].includes(screenMode)&&!finished?(liveFresh()?1000:150):300)
}
function controls(e,down){
 if(screenMode==='race'&&!finished){
  const k=e.key.toLowerCase()
  if('wasd'.includes(k))keys[k]=down
  if(k==='shift')keys.shift=down
  if(e.code==='Space'){e.preventDefault();keys.space=down}
  if(down&&!e.repeat){
   const car=state.cars.find(c=>c.id===state.me)
   if((k==='t'||k==='p')&&!finished){
    if(car.pit)return
    if(car.s>=(state.laps-1)*route.length){notice('Última vuelta · boxes cerrados');return}
    if(k==='t')keys.next=(keys.next+1)%compounds.length
    if(k==='p')keys.pit=keys.pit===car.stops+1?0:car.stops+1
   }
   const current=keys.g||state.cars.find(c=>c.id===state.me).g
   if(k==='m')keys.g=keys.g?0:current
   if(state.tutorial&&state.cars[0].s>=route.length&&(['e','q'].includes(k)||(k==='m'&&!keys.g)))practice.add(k.toUpperCase())
   if(k==='q'||k==='e')keys.g=Math.max(1,Math.min(4,current+(k==='q'?-1:1)))
   if(/^(Digit|Numpad)[1-4]$/.test(e.code)){e.preventDefault();keys.g=Number(e.code.slice(-1))}
   saveSession()
  }
  sendLiveInput()
 }else if(down&&!$('help').open&&['home','select'].includes(screenMode)){
  if(e.key==='ArrowLeft')change(-1);if(e.key==='ArrowRight')change(1)
 }
}
onkeydown=e=>{useInput('keyboard');controls(e,true)};onkeyup=e=>controls(e,false);onblur=()=>{keys={g:keys.g,next:keys.next,pit:keys.pit};resetGamepad();sendLiveInput()}
window.addEventListener('gamepadconnected',e=>{
 if(e.gamepad.mapping==='standard')useInput('gamepad')
 gamepadStatus()
 notice(e.gamepad.mapping==='standard'?'Mando detectado':'Mando sin configuración estándar compatible')
})
window.addEventListener('gamepaddisconnected',e=>{
 if(e.gamepad.index===gamepadIndex){resetGamepad();sendLiveInput()}
 if(!readGamepads().some(pad=>pad.mapping==='standard'))useInput('keyboard')
 gamepadStatus();notice('Mando desconectado')
})
window.addEventListener('offline',()=>{
 if(state){keys={g:keys.g,next:keys.next,pit:keys.pit};resetGamepad();connectionInterrupted(Error('Sin conexión a internet'))}
})
window.addEventListener('online',()=>{retryAt=0})
const previousSession=readSession()
home()
setInterval(()=>{if(screenMode!=='race'||finished)updateGamepad()},50)
async function restoreSession(saved){
 const token=++epoch
 screenMode='reconnecting';state={code:saved.code,key:saved.key};keys=savedControls(saved)
 shell(`<div class="center"><small>Sesión guardada</small><h2>Reconectando…</h2><p id="reconnectInfo">Buscando tu sala y preparando la pista.</p><button class="link" onclick="home()">Salir de la sala</button></div>`)
 while(token===epoch){
  try{
   const data=await send('sync')
   if(token!==epoch)return
   state=data
   if(data.me!==null){
    index=data.me
    const pilot=data.pilots[data.players.indexOf(data.me)]
    const selected=drivers[index].findIndex(d=>d.name===pilot)
    if(selected>=0)driver=selected
   }
   if(!await loadTrack(token))return
   state=await send('sync');if(token!==epoch)return
   if(state.spectator){if(state.cars)spectate();else spectatorWaiting()}
   else if(state.cars)race(savedControls(saved))
   else if(state.me!==null)lobby()
   else{mapPage();showMapTrack();updateLobby()}
   saveSession();syncFailures=0;connectionRestored();poll(token)
   notice('Sesión recuperada')
   return
  }catch(err){
   if(token!==epoch)return
   if(err.message==='Sesión cerrada'){
    state=null;clearSession();home();notice('La sesión terminó o la sala ya no está disponible');return
   }
   connectionInterrupted(err)
   $('reconnectInfo').textContent='No hay conexión con la sala. Volviendo a intentar…'
   await new Promise(resolve=>setTimeout(resolve,2000))
  }
 }
}
let practice,miniPath
function lesson(c,lap,recommended){
 const progress=Math.max(0,c.s/route.length-1)
 if(lap===1){
  if(c.v>40)practice.add('W')
  if(c.turn&&c.v)practice.add('A / D')
  if(c.brake&&c.v)practice.add('S')
  if(c.drift)practice.add('Espacio')
  if(keys.pit)practice.add('P')
 }else{
  if(c.boost)practice.add('Shift')
 }
 const steps=lap===1?[['W','Acelera hasta 40 km/h'],['A / D','Gira para dirigir el auto'],['S','Frena antes de una curva'],['Espacio','Derrapa en curva a más de 85 km/h'],['P','Pide boxes · '+controlName('T')+' elige neumáticos']]:
 [['Q','Reduce antes de una curva'],['E','Sube al salir de la curva'],['Shift','Usa el turbo en recta'],['M','Vuelve a automático']]
 const done=steps.every(([key])=>practice.has(key))
 return '<small>Tutorial · '+lap+' / 2</small><h3>'+(lap===1?'Conducción':'Caja y turbo')+'</h3>'+
 steps.map(([key,tip])=>'<div class="task '+(practice.has(key)?'ok':'')+'"><kbd>'+controlName(key)+'</kbd> '+tip+(practice.has(key)?' ✓':'')+'</div>').join('')+
 '<div class="bar"><div style="width:'+Math.min(100,Math.max(0,100*(lap===1?c.s/route.length:progress)))+'%"></div></div><div class="tip">'+
 (done?'¡Bien! Completa la vuelta.':lap===1?'Dirige el auto por la pista y evita los bordes.':inputMode==='gamepad'?'Usa L1 y R1 para cambiar.':'También puedes usar 1, 2, 3 y 4.')+
 ' Marcha recomendada para la próxima curva o recta: '+recommended+'ª.</div>'
}
function drawRain(now,w,h,weather){
 const {water,rain}=weather
 if(!water&&!rain)return
 ctx.save()
 ctx.fillStyle='rgba(14,33,64,'+(water*.14+rain*.13)+')'
 ctx.fillRect(0,0,w,h)
 ctx.lineWidth=1.2
 for(let layer=0;layer<(lightGraphics?1:2);layer++){
  ctx.strokeStyle=layer?'#d7f2ff80':'#c2ddff54'
  ctx.beginPath()
  for(let i=1;i<=rain*w*h/(lightGraphics?20000:5200);i++){
   const x=((i*761.17+layer*149-now*.11)%(w+40)+w+40)%(w+40)
   const y=(i*337.37+now*(.63+layer*.4+i%3*.03))%(h+50)-30
   ctx.moveTo(x,y);ctx.lineTo(x-3-layer*2,y+10+layer*11)
  }
  ctx.stroke()
 }
 ctx.restore()
}
const touchMode=()=>matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0||innerWidth<760
function mobilePanel(){
 const button=(key,label,cls='')=>'<button type="button" class="'+cls+'" data-control="'+key+'">'+label+'</button>'
 return '<div id="mobile"><div id="raceInfo"></div><div class="strategy">'+
 button('board','Tabla')+button('m','Modo')+'</div>'+
 '<div class="pad leftPad"><div id="manualKeys" hidden>'+button('q','−')+button('e','+')+'</div><div>'+
 button('a','◀','steer')+button('d','▶','steer')+'</div></div>'+
 '<div class="pad rightPad"><div>'+button(' ','Derrape','driftKey')+'</div><div>'+
 '<button type="button" class="tyreKey" data-control="t" aria-label="Elegir neumáticos" style="color:'+compounds[1].color+'">'+icon('tyre')+'</button>'+
 '<button type="button" class="repairKey" data-control="p" aria-label="Pedir boxes">'+icon('repair')+'</button>'+
 button('shift','Turbo','boostKey')+'</div><div>'+
 button('s','Freno','stopKey')+button('w','Gas','gasKey')+'</div></div></div>'
}
function layoutKey(){
 return innerWidth>innerHeight?'horizontal':'vertical'
}
function readLayouts(){
 try{
  const stored=JSON.parse(localStorage.getItem('omega.controls.v1'))
  return {horizontal:stored?.horizontal||{},vertical:stored?.vertical||{}}
 }catch{return {horizontal:{},vertical:{}}}
}
function placeControls(root,layout){
 const buttons=[...root.querySelectorAll('[data-control]')]
 for(const button of buttons){
  button.style.translate=''
  button.style.scale=''
  button.style.zIndex=''
 }
 const boxes=buttons.map(btn=>btn.getBoundingClientRect())
 buttons.forEach((btn,i)=>{
  const pos=layout[btn.dataset.control],box=boxes[i]
  if(!pos||!box.width||![pos.x,pos.y,pos.size].every(Number.isFinite))return
  const scale=Math.max(.7,Math.min(1.7,pos.size))
  const dx=box.width*scale/2+3,dy=box.height*scale/2+3
  const x=Math.max(dx,Math.min(innerWidth-dx,pos.x*innerWidth))
  const y=Math.max(dy,Math.min(innerHeight-dy,pos.y*innerHeight))
  btn.style.translate=(x-box.left-box.width/2)+'px '+(y-box.top-box.height/2)+'px'
  btn.style.scale=scale
  btn.style.zIndex='2'
 })
}
function editLayout(){
 const draft=readLayouts(),editor=document.createElement('dialog')
 editor.id='layoutEditor'
 editor.innerHTML='<div class="hud touch">'+mobilePanel()+
  '<span class="reservedAudio square">♫</span><span class="reservedExit square">'+icon('exit')+'</span>'+
  '<div class="editTools"><div class="editRow"><strong>Arrastra un botón</strong><button id="moveTools" title="Mover panel">↕</button></div>'+
  '<div class="editRow"><label for="btnSize">Tamaño</label><input id="btnSize" type="range" min="70" max="170" step="5"><output></output></div>'+
  '<div class="editRow"><button id="resetPad">Restablecer</button><button id="cancelPad">Cancelar</button><button id="savePad">Guardar</button></div></div></div>'
 document.body.append(editor)
 editor.showModal()
 const root=editor.querySelector('#mobile'),tools=editor.querySelector('.editTools'),slider=$('btnSize')
 $('manualKeys').hidden=false
 $('raceInfo').innerHTML='<b>P1 · 1/10</b><br>185 km/h · Manual 2ª<br>Medios · 0% desgaste'
 root.querySelector('.rightPad').insertAdjacentHTML('afterbegin','<canvas id="mini" width="400" height="225"></canvas>')
 const m=$('mini').getContext('2d')
 m.strokeStyle='#bed0dc';m.lineWidth=8
 m.stroke(new Path2D('M70 170 Q20 145 70 88 L210 36 Q260 26 266 69 L280 102 Q376 91 354 155 Q350 180 280 175 Z'))
 m.fillStyle='#41edff';m.fillRect(172,162,22,22)
 root.querySelector('[data-control=m]').textContent='Manual'
 let selected=root.querySelector('.gasKey'),drag
 function refresh(){
  const layout=draft[layoutKey()]
  placeControls(root,layout)
  selected.style.zIndex='3'
  selected.classList.add('selectedKey')
  slider.value=Math.round((layout[selected.dataset.control]?.size||1)*100)
  tools.querySelector('output').textContent=slider.value+'%'
  tools.querySelector('strong').textContent='Arrastra · '+(selected.textContent||(selected.dataset.control==='t'?'Gomas':'Boxes'))+' · '+layoutKey()
 }
 function setPosition(x,y){
  draft[layoutKey()][selected.dataset.control]={x:x/innerWidth,y:y/innerHeight,size:slider.value/100}
  refresh()
 }
 root.onpointerdown=e=>{
  const btn=e.target.closest('[data-control]')
  if(!btn||drag)return
  e.preventDefault()
  selected.classList.remove('selectedKey')
  selected=btn
  refresh()
  const r=btn.getBoundingClientRect()
  drag={id:e.pointerId,x:r.left+r.width/2-e.clientX,y:r.top+r.height/2-e.clientY}
  root.setPointerCapture(e.pointerId)
 }
 root.onpointermove=e=>{
  if(drag?.id===e.pointerId)setPosition(e.clientX+drag.x,e.clientY+drag.y)
 }
 root.onpointerup=root.onpointercancel=root.onlostpointercapture=e=>{
  if(drag?.id===e.pointerId)drag=null
 }
 slider.oninput=()=>{
  const r=selected.getBoundingClientRect()
  setPosition(r.left+r.width/2,r.top+r.height/2)
 }
 $('moveTools').onclick=()=>tools.classList.toggle('lower')
 $('resetPad').onclick=()=>{draft[layoutKey()]={};refresh()}
 $('cancelPad').onclick=()=>editor.close()
 $('savePad').onclick=()=>{
  const reserved=editor.querySelector('.reservedAudio').getBoundingClientRect()
  for(const btn of root.querySelectorAll('[data-control]')){
   if(!draft[layoutKey()][btn.dataset.control])continue
   const r=btn.getBoundingClientRect()
   if(r.right>reserved.left&&r.top<reserved.bottom){
    selected.classList.remove('selectedKey')
    selected=btn;refresh()
    tools.querySelector('strong').textContent='Aleja el botón de música y salida'
    return
   }
  }
  try{localStorage.setItem('omega.controls.v1',JSON.stringify(draft))}
  catch{tools.querySelector('strong').textContent='No se pudo guardar';return}
  editor.close();notice('Botones guardados en este dispositivo')
 }
 const resize=()=>{drag=null;refresh()}
 window.addEventListener('resize',resize)
 editor.onclose=()=>{window.removeEventListener('resize',resize);editor.remove()}
 refresh()
}
function bindTouch(){
 const root=$('mobile'),active=new Map(),layouts=readLayouts()
 let lastLayout=''
 root.applyLayout=()=>{
  const signature=[innerWidth,innerHeight,$('manualKeys').hidden,...root.querySelectorAll('.strategy button')].map(x=>x.textContent??x).join('|')
  if(signature===lastLayout)return
  lastLayout=signature
  placeControls(root,layouts[layoutKey()])
 }
 function press(key,down){
  if(key==='board'){
   if(down)$('board').classList.toggle('peek')
   return
  }
  controls({key,code:key===' '?'Space':'',preventDefault(){}},down)
 }
 function release(id){
  const btn=active.get(id)
  if(!btn)return
  active.delete(id)
  if([...active.values()].includes(btn))return
  btn.classList.remove('held')
  press(btn.dataset.control,false)
 }
 root.onpointerdown=e=>{
  const btn=e.target.closest('[data-control]')
  if(!btn)return
  useInput('keyboard')
  e.preventDefault()
  btn.setPointerCapture(e.pointerId)
  active.set(e.pointerId,btn)
  btn.classList.add('held')
  press(btn.dataset.control,true)
 }
 root.onpointerup=root.onpointercancel=root.onlostpointercapture=e=>release(e.pointerId)
 document.onvisibilitychange=()=>{
  if(document.hidden){for(const id of active.keys())release(id);resetGamepad();sendLiveInput()}
 }
}
function compactHud(c,lap,limit,fps){
 const r=compounds[c.tyre],wet=state.weather.water
 const display=c.pit?'Boxes':state.tutorial?'Práctica':'P'+(order().findIndex(x=>x.id===c.id)+1)
 const pit=keys.pit===c.stops+1
 $('raceInfo').innerHTML='<div><b>'+display+' · '+lap+'/'+state.laps+'</b>　'+stamp(Math.max(0,state.time))+'</div>'+
 '<div><b>'+Math.round(c.v)+' km/h</b> · '+(c.auto?'Auto ':'Manual ')+c.g+'ª · '+c.hits+'/'+maxHits+' golpes</div>'+
 '<div>Marcha recomendada: '+gearForLimit(limit)+'ª</div>'+
 (state.finishLeft==null?'':'<div>'+finishCountdown()+'</div>')+
 '<div style="color:'+r.color+'">'+r.name+' · '+Math.floor(c.wear*100)+'% desgaste</div>'+
 '<div>Agua '+Math.floor(wet*100)+'% · '+(wet<.25?'Secos':compounds[preferred(wet)].name)+'</div>'+
 '<div>FPS '+(fps??'--')+' · Ping: '+myConnection()+'</div>'+
 (inputMode==='gamepad'?'<div>R2 Gas · L2 Freno · △ Boxes</div>':'')+
 (c.hits>=damageHits?'<b style="color:#ffbb58">Dirección dañada · corrige ◀</b>':'')
 const label=(k,v)=>{const btn=document.querySelector('[data-control="'+k+'"]');if(btn.textContent!==v)btn.textContent=v}
 label('board',state.tutorial?'Guía':'Tabla')
 label('m',keys.g?'Auto':'Manual')
 $('manualKeys').hidden=!keys.g
 const tyreButton=document.querySelector('.tyreKey'),nextTyre=compounds[keys.next]
 if(tyreButton.dataset.compound!==nextTyre.name){
  tyreButton.dataset.compound=nextTyre.name
  tyreButton.style.color=nextTyre.color
  tyreButton.setAttribute('aria-label','Próximos neumáticos: '+nextTyre.name+'. Cambiar compuesto')
 }
 const repair=document.querySelector('.repairKey')
 repair.setAttribute('aria-label',c.pit?'En boxes':pit?'Cancelar parada':'Pedir boxes')
 repair.setAttribute('aria-pressed',String(!!c.pit||pit))
 label('shift','Turbo '+(c.cool?Math.ceil(c.cool)+' s':Math.round(c.fuel*20)+'%'))
}
function startPanel(){
 return '<div id="launchPanel"><div id="gantry">'+
  '<i></i>'.repeat(5)+'</div><div id="launchNote" role="status"></div></div>'
}
function showStart(car){
 const panel=$('launchPanel'),bar=$('gantry'),note=$('launchNote')
 const t=state.time
 if(t>=.8&&car.launchUntil<=t){panel.hidden=true;return}
 panel.hidden=false
 const n=startLights(t,state.startDuration)
 if(bar.dataset.on!==String(n)){
  bar.dataset.on=n
  Array.from(bar.children).forEach((lamp,i)=>lamp.classList.toggle('red',i<n))
 }
 bar.hidden=t>=.5
 panel.classList.toggle('go',t>=0)
 const gas=touchMode()?'Gas':controlName('W')
 const text=t<0?(car.launchStatus==='early'?'Salida anticipada · sin bonus':'Pulsa '+gas+' cuando se apaguen'):
  car.launchUntil>t?'¡Salida perfecta! +35 % · '+(car.launchUntil-t).toFixed(1)+' s':'¡YA!'
 if(note.textContent!==text)note.textContent=text
}
function race(restoredControls){
 resetGamepad()
 practice=new Set()
 loadSprites(state.cars.map(c=>c.id))
 miniPath=new Path2D()
 for(const [x,y] of route.pts)miniPath.lineTo(x*400/route.width,y*225/route.height)
 miniPath.closePath()
 screenMode='race';world.style.display='block';keys={g:0,next:state.cars.find(c=>c.id===state.me).tyre,pit:0,...restoredControls};saveSession();theme()
 window.scrollTo(0,0)
 ui.innerHTML=`<div class="hud ${touchMode()?'touch':''}">${mobilePanel()}${startPanel()}<div class="board ${state.tutorial?"guide":""}" id="board"></div><section class="clock" id="clock"></section><section id="tyres"></section><section id="weather"></section><section class="speed" id="speed"></section><div class="warning" id="warning"></div><canvas id="mini" width="400" height="225"></canvas>${graphicsButton('raceGraphics')}${musicButton()}<button class="exit square" title="Salir de la carrera" onclick="home()">${icon('exit')}</button></div>`
 bindTouch()
 startLive()
 const playRace= raceAudio()
 let token=epoch,prev=performance.now(),fpsStart=prev,fps=null,frameCount=0,cam,shown=new Map(),boom=0,refresh=0,pace=0,particles=[],lastHit=0,skids=[],lastSkid=0
 function frame(now){
  if(token!==epoch||finished)return
  updateGamepad()
  if(document.hidden||now-prev>1500){fps=null;frameCount=0;fpsStart=now}
  else{
   frameCount++
   if(now-fpsStart>=1000){fps=Math.round(frameCount*1000/(now-fpsStart));frameCount=0;fpsStart=now}
  }
  let dt=Math.min((now-prev)/1000,.1);prev=now
  const W=Math.max(1,innerWidth),H=Math.max(1,innerHeight),size=canvasSize(W,H,lightGraphics)
  if(world.width!==size.width||world.height!==size.height){world.width=size.width;world.height=size.height}
  ctx.setTransform(world.width/W,0,0,world.height/H,0,0)
  const baseZoom=Math.max(1.6,Math.min(H/290,W/190,4.5))
  const mobile=touchMode()
  ui.firstElementChild.classList.toggle('touch',mobile)
  const carY=H*(mobile?(W>H?.57:.54):.66)
  const me=state.cars.find(c=>c.id===state.me)
  showStart(me)
  pace+=((me.v/380+(me.boost?.22:0))-pace)*(1-Math.exp(-dt*5))
  const zoom=baseZoom*(1-.26*pace)
  const shake=Math.max(0,me.cd-1)*26
  let cars=smoothCars(motionFrame(state.cars,dt,now),shown,dt)
  let player=cars.find(c=>c.id===state.me),p=route.pose(player.s,player.l)
  let a=player.heading??route.angle(player.s+7,35)
  cam=cam??a;cam+=Math.atan2(Math.sin(a-cam),Math.cos(a-cam))*(1-Math.exp(-dt*14))
  const viewRadius=(Math.hypot(W/2,Math.max(carY,H-carY))+50)/zoom+100
  ctx.fillStyle=road.verge;ctx.fillRect(0,0,W,H);ctx.save()
  ctx.translate(W*.5+shake*Math.sin(now),carY+shake*Math.cos(now));ctx.scale(zoom,zoom);ctx.rotate(-cam-Math.PI/2);ctx.translate(-p.x,-p.y)
  const visible=visibleRegion(p,viewRadius,route.width,route.height)
  if(visible){
   const sx=road.width/route.width,sy=road.height/route.height
   ctx.drawImage(road,visible.x*sx,visible.y*sy,visible.width*sx,visible.height*sy,visible.x,visible.y,visible.width,visible.height)
  }
  if((me.drift||me.brake&&me.v>100||me.slide>.3)&&now-lastSkid>=25){
   for(const side of [-7,7])skids.push(route.pose(player.s-13,player.l+side))
   if(skids.length>800)skids.splice(0,skids.length-800)
   lastSkid=now
  }
  ctx.fillStyle='#0c101627'
  for(const z of skids){
   if(!inView(z,p,viewRadius))continue
   ctx.save();ctx.translate(z.x,z.y);ctx.rotate(z.a);ctx.fillRect(-4,-1.6,8,3.2);ctx.restore()
  }
  // World-space tyre smoke and impact sparks.
  if(me.hits>lastHit||(!lightGraphics&&(me.slide>.12||me.brake||me.drift)&&me.v>40)){
   const sparks=me.hits>lastHit
   for(let i=0;i<(sparks?(lightGraphics?12:26):2);i++){
    const q=route.pose(player.s-12,player.l+(i%2?7:-7))
    particles.push({...q,dx:(Math.random()-.5)*(sparks?190:28),dy:(Math.random()-.5)*(sparks?190:28),age:0,sparks})
   }
   lastHit=me.hits
  }
  particles=particles.filter(b=>b.age<.45)
  for(const b of particles){
   b.age+=dt;b.x+=b.dx*dt;b.y+=b.dy*dt
   ctx.globalAlpha=Math.max(0,1-b.age/.45)*(b.sparks?1:.25)
   ctx.fillStyle=b.sparks?'#ffba43':'white'
   ctx.beginPath();ctx.arc(b.x,b.y,b.sparks?1.4:2+b.age*17,0,7);ctx.fill()
  }
  ctx.globalAlpha=1
  for(const c of cars){
   if(c.out||c.done||c.timedOut)continue
   let q=route.pose(c.s,c.l),self=c.id===me.id
   if(!self&&!inView(q,p,viewRadius))continue
   ctx.save();ctx.translate(q.x,q.y);ctx.rotate((c.heading??q.a)+Math.PI/2)
   if(c.cd>0&&Math.sin(now*.035)>0)ctx.globalAlpha=.5
   let sprite=c.brake?1:c.turn<0?2:c.turn>0?3:0
   if(sprite>=2&&c.heading==null)ctx.rotate((sprite===2?1:-1)*(self?.297:.2))
   if(c.drift){
    const bend=Math.sin(route.angle(c.s+35)-route.angle(c.s-35))
    ctx.rotate(Math.sign(bend)*.2)
   }
   if(!lightGraphics&&state.weather.water>.08&&c.v>40){
    ctx.save();ctx.globalAlpha=state.weather.water*.52
    for(const side of [-1,1]){
     const mist=ctx.createLinearGradient(0,12,0,52)
     mist.addColorStop(0,'#eaffff');mist.addColorStop(1,'#bfdef500')
     ctx.fillStyle=mist;ctx.beginPath();ctx.moveTo(side*7,12)
     ctx.lineTo(side*16,52);ctx.lineTo(side*2,52);ctx.fill()
    }
    ctx.restore()
   }
   if(c.draft>.08){
    ctx.fillStyle='rgba(88,229,255,'+c.draft*.65+')'
    for(let x of [-11,11])ctx.fillRect(x,-16+(now*.05)%14,1,20)
   }
   if(c.boost){
    ctx.fillStyle='#23cbff';ctx.beginPath();ctx.moveTo(-3,17);ctx.lineTo(0,29+Math.sin(now*.08)*3);ctx.lineTo(3,17);ctx.fill()
    ctx.fillStyle='white';ctx.fillRect(-1,17,2,6)
   }
   ctx.shadowColor="#0009";ctx.shadowBlur=lightGraphics?0:4;ctx.shadowOffsetY=lightGraphics?0:3
   const carImage=sprites[c.id][sprite]
   if(carImage.complete&&carImage.naturalWidth)ctx.drawImage(carImage,-20,-20,40,40)
   else{ctx.fillStyle=colors[c.id];ctx.fillRect(-8,-16,16,32)}
   ctx.shadowBlur=0;ctx.shadowOffsetY=0
   for(const side of [-1,1])for(const y of [-10,12]){
    const replacing=c.pit?.phase==='service'
    const progress=replacing?1-c.pit.left/c.pit.duration:0
    const offset=replacing?Math.sin(Math.min(1,progress*1.6)*Math.PI)*5:0
    const x=side*(7.5+offset)
    if(replacing){
     ctx.fillStyle='#141922';ctx.fillRect(x-2,y-3,4,6)
     ctx.fillStyle=colors[c.id];ctx.beginPath();ctx.arc(x+side*5,y,3,0,7);ctx.fill()
     ctx.fillStyle='#101824';ctx.fillRect(x+side*4-1,y-1,2,2)
    }
    ctx.fillStyle=compounds[progress>.32?c.pit.tyre:c.tyre].color
    ctx.fillRect(x+side*1.15-.45,y-2.5,.9,5)
   }
   if(c.hits){
    ctx.shadowBlur=0;ctx.shadowOffsetY=0
    for(let j=0;j<Math.min(c.hits,9);j++){
     const x=[-5,4,0,-3,5,-2,4,0,-5][j],y=[-1,5,12,3,-2,-13,8,-8,6][j]
     ctx.fillStyle='#181414c9';ctx.fillRect(x-1,y-1,2.6,4)
     ctx.fillStyle='#dad3bd';ctx.fillRect(x,y,1,2)
    }
    if(c.hits>=damageHits){
     for(let i=0;i<6;i++){
      let u=(now/640+i/6)%1
      ctx.fillStyle='rgba(28,24,24,'+(.7-u*.65)+')'
      ctx.beginPath();ctx.arc(2*Math.sin(i+u*6),14+u*29,2+u*5,0,7);ctx.fill()
     }
    }
    if(c.hits>=damageHits+3){ctx.fillStyle='#ff7526';ctx.fillRect(-2,8,4,5+Math.sin(now/40)*2)}
   }
   ctx.restore()
   if(!self){
    ctx.save();ctx.translate(q.x,q.y);ctx.rotate(cam+Math.PI/2);ctx.font='bold 5px Arial';ctx.textAlign='center'
    let label=raceSpec(c).name.toUpperCase();let w=ctx.measureText(label).width+6;ctx.fillStyle='#08101bd9';ctx.fillRect(-w/2,-30,w,8);ctx.fillStyle=colors[c.id];ctx.fillText(label,0,-24);ctx.restore()
   }
  }
  ctx.restore()
  if(!lightGraphics&&pace>.49){
   ctx.save();ctx.globalAlpha=Math.min(.65,(pace-.49)*.65)
   ctx.strokeStyle=me.boost?'#61edff':'#fff';ctx.lineWidth=1.5
   ctx.beginPath()
   for(let i=1;i<48;i++){
    const x=(i%2?1:-1)*W*(.24+.27*((i*17)%47)/47)
    const y=(now*(.4+i%5*.12)+i*97.8)%(H+180)-130
    ctx.moveTo(W/2+x,y);ctx.lineTo(W/2+x*1.025,y+pace*(30+i%4*22))
   }
   ctx.stroke();ctx.restore()
  }
  drawRain(now,W,H,state.weather)
  if(me.out){
   boom+=dt
   for(let i=0;i<55;i++){
    ctx.fillStyle=['#ff5122','#ffce42','#fff1cb','#30282a'][i%4];ctx.globalAlpha=Math.max(0,1-boom)
    ctx.beginPath();ctx.arc(W/2+Math.cos(i*7)*boom*(65+i*3),carY+Math.sin(i*7)*boom*(65+i*3),zoom*(3+i%9),0,7);ctx.fill()
   }ctx.globalAlpha=1
  }
  playRace(me,now)
  if(now>refresh){hud(me,fps);refresh=now+100}
  if(me.done||me.timedOut||boom>1){
   if(me.out&&state.cars.some(c=>!c.out&&!c.done&&!c.timedOut))spectate()
   else{finished=true;results()}
   return
  }
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
function stamp(t){return pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))+'.'+pad(Math.floor(t*100)%100)}
function finishCountdown(){return state.finishLeft>0?'Meta cierra en '+Math.ceil(state.finishLeft/1000)+' s':'Tiempo agotado'}
function order(){return [...state.cars].sort((a,b)=>Number(a.out)-Number(b.out)||(a.done||Infinity)-(b.done||Infinity)||b.s-a.s)}
function ranks(){
 return order().map((c,i)=>`<div class="rank" style="color:${c.id===state.me?'var(--accent)':'white'}">${i+1}<i style="background:${colors[c.id]}"></i><span class="pilotName">${raceSpec(c).name}<small>${nameOf(c.id)}${!state.solo&&state.players.includes(c.id)?' · '+(c.id===state.me?myConnection():performance.now()-lastResponse>3000?'Sin datos':pingBadge(state.pings?.[state.players.indexOf(c.id)])):''}</small></span><strong>${c.out?'FUERA':c.timedOut?'NO TERMINÓ':c.pit?'BOX':c.done?stamp(c.done):c.id===state.me?'TÚ':state.players.includes(c.id)?'':'IA'}</strong></div>`).join('')
}
function tyrePanel(c,finalLap){
 const r=compounds[c.tyre],next=compounds[keys.next??c.tyre],p=c.pit
 const planned=keys.pit===c.stops+1
 const wear=Math.floor(c.wear*100)
 const meter=p?.phase==='service'?100*(1-p.left/p.duration):100-wear
 let info=finalLap?'Última vuelta':controlName('P')+(planned?' · Cancelar parada':' · Pedir parada')
 if(p)info=p.phase==='service'?'Reparando · '+p.left.toFixed(1)+' s':p.phase==='entry'?'Entrando a boxes':'Auto reparado'
 $('tyres').innerHTML='<div class="line"><small style="color:'+r.color+'">'+r.name+'</small><b>'+wear+'% desgaste</b></div>'+
 '<div class="bar"><div style="background:'+(wear>=75&&!p?'#ff6644':r.color)+';width:'+meter+'%"></div></div>'+
 (!finalLap||p?'<div class="line"><span>'+(p?'Cambio':controlName('T')+' · Próximos')+'</span><b style="color:'+next.color+'">'+next.name+'</b></div>':'')+
 '<div class="line pitline"><b style="color:'+(p||planned?'#70f9c4':'white')+'">'+info+'</b><span>× '+c.stops+'</span></div>'+
 (p?'':planned?'<div class="pitnote">Entrada automática en meta</div>':!finalLap&&wear>=75?'<div class="pitnote">Agarre bajo · entra a boxes</div>':'')
}
function conditions(c){
 const {rain,water,next,left}=state.weather
 const label=n=>n===1?'Lluvia intensa':n?'Lluvia ligera':'Sin lluvia'
 const best=preferred(water)
 const choice=best===1?'Secos':compounds[best].name
 const correct=best===1?c.tyre<3:best===c.tyre
 $('weather').innerHTML='<div class="line"><b>'+label(rain)+'</b><span>Agua '+Math.floor(water*100)+'%</span></div>'+
 '<div class="bar"><div style="width:'+water*100+'%;background:#55bcff"></div></div>'+
 '<div class="line"><span>Recomendado</span><b style="color:'+(correct?'#75f3bb':'#ffcb63')+'">'+choice+'</b></div>'+
 (next!==rain?'<div class="forecast">'+label(next)+' en '+Math.ceil(left)+' s</div>':'')
}
function spectate(){
 const me=state.cars.find(c=>c.id===state.me)
 if(!state.spectator&&(!me?.out||!state.cars.some(c=>!c.out&&!c.done&&!c.timedOut))){notice('No hay pilotos en carrera para observar');return}
 finished=false;screenMode='spectate';keys={};document.onvisibilitychange=null
 world.style.display='none'
 stopEngine()
 ui.innerHTML=`<div class="spectator"><div class="spectatorHead"><div><small>${state.spectator?'Modo espectador':'Eliminado · modo observador'}</small><h2>${labels[state.map]} · Mapa completo</h2><span id="spectatorTime"></span></div><div class="spectatorActions">${state.spectator?'':'<button class="action primary" onclick="spectatorResults()">Ver resultados</button>'}<button class="link" onclick="home()">Salir al menú</button></div></div><div class="spectatorContent"><canvas id="spectatorMap" width="960" height="540" aria-label="Mapa completo con posiciones de los autos"></canvas><div><h3>Posiciones</h3><div id="spectatorRanks"></div></div></div></div>`
 startLive()
 const token=epoch,canvas=$('spectatorMap'),g=canvas.getContext('2d')
 let refresh=0
 function frame(now){
 if(token!==epoch||screenMode!=='spectate'||finished||canvas!==$('spectatorMap'))return
 if(now>=refresh){
  g.drawImage(road,0,0,canvas.width,canvas.height)
  for(const c of state.cars){
   if(c.out||c.timedOut)continue
   const p=route.pose(c.s,c.l),x=p.x*canvas.width/route.width,y=p.y*canvas.height/route.height
   g.beginPath();g.arc(x,y,7,0,Math.PI*2);g.fillStyle=colors[c.id];g.fill()
   g.lineWidth=2;g.strokeStyle='#fff';g.stroke()
   g.font='bold 11px Arial';g.fillStyle='#fff';g.strokeStyle='#06101b';g.lineWidth=3
   const label=raceSpec(c).name
   g.strokeText(label,x+10,y-5);g.fillText(label,x+10,y-5)
  }
  $('spectatorRanks').innerHTML=ranks()
  $('spectatorTime').innerHTML=stamp(Math.max(0,state.time))+' · '+myConnection()+(state.finishLeft==null?'':' · '+finishCountdown())
  refresh=now+100
 }
 requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
function spectatorResults(){finished=true;results()}
function hud(c,fps){
 const t=state.time,total=state.laps,lap=Math.min(total,Math.max(1,Math.floor(c.s/route.length)+1))
 const mobile=touchMode(),showBoard=!mobile||$('board').classList.contains('peek')
 if(!mobile){
  $('clock').innerHTML=`<small>Vuelta ${lap} / ${total}</small><b>${stamp(Math.max(0,t))}</b><small>FPS ${fps??'--'} · Ping: ${myConnection()}</small>${state.finishLeft==null?'':'<div class="finishCountdown">'+finishCountdown()+'</div>'}`
  conditions(c)
 }
 const rubber=tyreEffect(c,state.weather.water)
 let limit=320,brakeNow=false
 for(let d=0;d<Math.max(120,c.v*1.65);d+=10){
  let l=cornerSpeed(c,route.limit(c.s+d),rubber)
  if(l<limit)limit=l
  if(c.v>l&&d<.42*c.v+1.04*(c.v*c.v-l*l)/(410*rubber.braking))brakeNow=true
 }
 const turn=upcomingCurve(route,c,rubber)
 const recommendedSpeed=Math.min(raceSpec(c).top,turn?turn.target:raceSpec(c).top)
 const board=state.tutorial?lesson(c,lap,gearForLimit(recommendedSpeed)):showBoard?'<small>Posiciones</small>'+ranks():''
 if(showBoard)$('board').innerHTML=board+(!mobile?raceControls():'')
 const remaining=Math.ceil(18-c.heat)
 let warn=t<.8?'':c.out?'¡AUTO DESTRUIDO!':c.stun?c.reason+' · '+c.stun.toFixed(1)+' s':c.heat>12?controlName('E')+' · Sube marcha en '+remaining+' s':c.recovery?'CURVA RÁPIDA · PÉRDIDA DE AGARRE':c.drift&&c.slide<.2?'DERRAPE CONTROLADO':c.slide>.15?'DERRAPE · FRENA':brakeNow?'FRENA · '+limit+' km/h':c.draft>.1?'REBUFO +'+Math.round(c.draft*22)+' km/h':''
 if(turn&&t>.8&&!c.out&&!c.stun&&!c.recovery&&c.heat<=12){
  warn=turn.dir+' '+(turn.seconds>.1?turn.seconds.toFixed(1)+' s · ':'')+(brakeNow?'FRENA · ':'')+Math.round(turn.target)+' km/h'
 }
 if(mobile)compactHud(c,lap,recommendedSpeed,fps)
 else tyrePanel(c,lap===total)
 if(c.pit)warn=c.pit.phase==='service'?'BOXES · '+c.pit.left.toFixed(1)+' s':c.pit.phase==='entry'?'ENTRADA A BOXES':'¡VUELVE A PISTA!'
 $('warning').textContent=warn
 drawMiniMap(c,mobile)
 if(mobile)return
 $('speed').innerHTML=`<div class="line"><small>${c.auto?'Auto':'Manual'}</small><small style="color:${c.hits>=damageHits+2?'salmon':'white'}">Choques ${c.hits}/${maxHits}</small></div><div class="line"><em>${c.g}</em><div><b>${Math.round(c.v)}</b> km/h</div></div><div class="bar"><div style="width:${Math.max(0,Math.min(100,100*c.v/(c.g===4?raceSpec(c).top:gears[c.g-1].cap)))}%;background:${c.heat?'tomato':'var(--accent)'}"></div></div><div class="line"><span>${c.heat?controlName('E')+' ↑ '+remaining+' s':gears[c.g-1].label}</span><span>${limit<320?'↷ '+limit:'Recta'}</span></div><div class="hints">${inputMode==='gamepad'?'R2 acelerar · L2 frenar<br>Stick dirigir<br>':''}${controlName('Q')} −　 ${controlName('E')} +　 ${controlName('M')} · ${c.auto?"Manual":"Auto"}</div><div class="line turbo"><small>${controlName('Shift')} · Turbo</small><b style="font-size:16px">${c.cool?Math.ceil(c.cool)+" s":Math.round(c.fuel*20)+"%"}</b></div><div class="bar"><div style="background:#40eaff;width:${c.cool?(20-c.cool)*5:c.fuel*20}%"></div></div>`
 if(!c.pit&&!c.out){
  $('speed').insertAdjacentHTML('beforeend','<div class="gearTip">Marcha recomendada: '+gearForLimit(recommendedSpeed)+'ª · '+(turn?'curva':'recta')+'</div>')
  if(!c.auto&&manualBonus(c))$('speed').insertAdjacentHTML('beforeend','<div class="gearTip">Aceleración +15 %'+(c.g<4?' · Curva +10 km/h':'')+'</div>')
  if(c.hits>=damageHits)$('speed').insertAdjacentHTML('afterbegin','<div class="pullTip"><b>Dirección dañada →</b><div class="lane"><i style="left:'+Math.max(1,Math.min(99,50+c.l*50/roadHalfWidth))+'%"></i></div>Corrige con '+(inputMode==='gamepad'?'stick izquierdo':'A')+(lap<total?' · '+controlName('P')+' para boxes':'')+'</div>')
 }
}
function drawMiniMap(c,mobile){
 const canvas=$('mini'),parent=document.querySelector(mobile?'.rightPad':'.hud')
 if(canvas.parentElement!==parent)parent.prepend(canvas)
 if(mobile)$('mobile').applyLayout()
 const m=canvas.getContext('2d');m.clearRect(0,0,400,225);m.strokeStyle='#bdcbd7';m.lineWidth=mobile?8:5;m.stroke(miniPath)
 for(const b of [...state.cars].sort((a,b)=>Number(a.id===c.id)-Number(b.id===c.id))){
  if(b.out||b.timedOut)continue
  let q=route.pose(b.s,b.l);m.fillStyle=colors[b.id];m.beginPath();m.arc(q.x*400/route.width,q.y*225/route.height,b.id===c.id?10:6,0,7);m.fill()
  if(b.id===c.id){m.strokeStyle='white';m.lineWidth=3;m.stroke()}
 }
}
function startRematch(){
 finished=false
 road=buildCircuit(route,state.map)
 race()
}
async function rematch(){
 if(loading||!finished)return
 const token=epoch
 version++;loading=true
 $('rematch').disabled=true
 try{
  const data=await send('rematch')
  if(token!==epoch)return
  const changed=data.round!==state.round
  state=data
  if(changed)startRematch()
  else refreshResults()
 }catch(err){notice(err.message)}
 finally{
  if(token===epoch){loading=false;if($('rematch'))$('rematch').disabled=false}
 }
}
function results(){
 screenMode='results'
 document.onvisibilitychange=null
 stopLive()
 stopEngine()
 keys={}
 world.style.display='none'
 ui.innerHTML=`<div class="ceremony">
  <div id="confetti" aria-hidden="true"></div>
  <div class="event"><i class="flag"></i> FORMULA OMEGA　/　${labels[state.map]} · ${state.laps} vueltas</div>
  <h1 id="resultTitle"></h1>
  <div id="podium" aria-label="Podio"></div>
  <div id="personal"></div>
  <div class="again"><button class="action primary" id="rematch" onclick="rematch()">Revancha</button>
  <button class="link" id="watchRace" onclick="spectate()">Observar carrera</button>
  <button class="link" onclick="home()">Volver al menú</button></div>
  <div id="votes" aria-live="polite"></div>
  <details><summary>Clasificación completa</summary><div id="finalRanks"></div></details>
 </div>`
 refreshResults()
}
function refreshResults(){
 if(!$('podium'))return
 const cars=order(),me=cars.find(c=>c.id===state.me)
 const winners=cars.filter(c=>c.done).slice(0,3)
 const pending=cars.some(c=>!c.done&&!c.out&&!c.timedOut)
 const place=cars.indexOf(me)+1
 $('resultTitle').textContent=state.tutorial?(me.done?'Práctica completa':'Eliminado'):winners.length?'Podio de carrera':pending?'Esperando la meta':'Sin clasificados'
 const stage=$('podium')
 const signature=winners.map(c=>c.id).join('-')
 if(stage.dataset.order!==signature){
  if(stage.dataset.order&&!signature.startsWith(stage.dataset.order+'-'))stage.replaceChildren()
  stage.dataset.order=signature
  const firstReveal=stage.childElementCount===0
  winners.forEach((c,i)=>{
   if($('place'+i))return
   const name=raceSpec(c).name
   stage.insertAdjacentHTML('beforeend',`<article class="place pos${i+1}" id="place${i}" style="--team:${colors[c.id]};--delay:${firstReveal?(winners.length-1-i)*.32:0}s">
    <div class="photo"><img src="${portrait(c.id,c.driver)}" alt="${name}"></div>
    <div class="podCar"><img src="perosnajes/${names[c.id]}/auto.webp" alt="Auto de ${nameOf(c.id)}"></div>
    <div class="plinth"><span class="medal">${i+1}</span>
    <h2>${name}</h2><small>${nameOf(c.id)}</small>
    <time>${stamp(c.done)}</time></div>
   </article>`)
  })
  if(winners.length&&!$('confetti').childElementCount){
   $('confetti').innerHTML=Array.from({length:85},(_,i)=>`<i style="left:${Math.random()*100}%;background:${['#f6ca62','#fff','#84deff',colors[winners[0].id]][i%4]};animation-delay:${Math.random()*1.8}s;animation-duration:${2.3+Math.random()*2.3}s"></i>`).join('')
  }
 }
 $('personal').textContent=(me.out?'Eliminado':me.timedOut?'No terminó · Puesto '+place:(place===1?'¡Victoria!':'Puesto '+place)+' · '+stamp(me.done))+' · '+raceSpec(me).name+' · '+me.stops+' parada'+(me.stops===1?'':'s')
 const ready=state.ready.includes(state.me)
 $('rematch').textContent=ready?'Cancelar revancha':'Revancha'
 $('watchRace').hidden=!me.out||!cars.some(c=>!c.done&&!c.out&&!c.timedOut)
 $('votes').textContent=[pending?(state.finishLeft==null?'Esperando a los demás pilotos…':finishCountdown()):'',state.solo?'':state.ready.length+' / '+state.players.length+' listos para la revancha'].filter(Boolean).join(' · ')
 $('finalRanks').innerHTML=ranks()
}
window.gameReady=true
if(!musicMuted&&window.AudioContext){
 const button=document.createElement('button')
 button.id='enableAudio'
 button.hidden=true
 button.onclick=sound
 document.body.append(button)
 sound()
}
function readInvite(){
 const code=new URLSearchParams(location.hash.slice(1)).get('sala')
 if(code===null)return null
 history.replaceState(null,'',location.pathname+location.search)
 if(!/^[a-f0-9]{6}$/i.test(code)){notice('Enlace de sala no válido');return null}
 return code.toUpperCase()
}
const invitation=readInvite()
if(invitation&&invitation!==previousSession?.code)enter('join',invitation)
else if(previousSession)restoreSession(previousSession)
window.addEventListener('hashchange',()=>{
 const invite=readInvite()
 if(!invite||state?.code===invite)return
 if(state||loading)home()
 enter('join',invite)
})
