const assert=require('node:assert/strict')
const http=require('node:http')
const {fork}=require('node:child_process')
const WebSocket=require('ws')

if(['fixture','spectator-fixture','rematch-fixture','finish-fixture','two-finish-fixture'].includes(process.argv[2])){
 const realNow=Date.now.bind(Date)
 let offset=0
 Date.now=()=>realNow()+offset
 process.on('message',ms=>{offset+=ms;process.send('avanzado')})
 if(['spectator-fixture','rematch-fixture','finish-fixture','two-finish-fixture'].includes(process.argv[2])){
  const motor=require('./motor'),grid=motor.grid
  motor.grid=ids=>{
   const cars=grid(ids),player=cars.find(car=>car.id===0)
   if(process.argv[2]==='rematch-fixture')cars.forEach(car=>{car.out=true})
   else if(['finish-fixture','two-finish-fixture'].includes(process.argv[2])){
    const count=process.argv[2]==='finish-fixture'?3:2
    cars.filter(car=>car.id>0).slice(0,count).forEach((car,i)=>{car.done=i+1})
   }
   else if(player)Object.assign(player,{hits:motor.maxHits-1,l:motor.roadHalfWidth+1})
   return cars
  }
 }
 require('./server')
}else{
 function request(port,data){
  return new Promise((resolve,reject)=>{
   const req=http.request({host:'127.0.0.1',port,path:'/api',method:'POST',headers:{'Content-Type':'application/json'}},res=>{
    let body=''
    res.on('data',chunk=>{body+=chunk})
    res.on('end',()=>{try{resolve(JSON.parse(body))}catch(err){reject(err)}})
    res.on('error',reject)
   })
   req.on('error',reject)
   req.end(JSON.stringify(data))
  })
 }
 function connect(port,session){
  return new Promise((resolve,reject)=>{
   const ws=new WebSocket('ws://127.0.0.1:'+port+'/live')
   const timeout=setTimeout(()=>{ws.terminate();reject(Error('WebSocket no respondió'))},5000)
   ws.on('open',()=>ws.send(JSON.stringify({...session,keys:{w:true}})))
   ws.on('error',err=>{clearTimeout(timeout);reject(err)})
   ws.on('close',()=>{clearTimeout(timeout);reject(Error('WebSocket cerrado antes de recibir estado'))})
   ws.once('message',raw=>{
    clearTimeout(timeout)
    try{resolve({ws,data:JSON.parse(raw.toString())})}catch(err){reject(err)}
   })
  })
 }
 function disconnect(ws){
  return new Promise(resolve=>{ws.once('close',resolve);ws.close()})
 }
 function rejectedConnection(port,session){
  return new Promise((resolve,reject)=>{
   const ws=new WebSocket('ws://127.0.0.1:'+port+'/live')
   const timeout=setTimeout(()=>{ws.terminate();reject(Error('WebSocket no rechazó la sesión'))},5000)
   ws.on('open',()=>ws.send(JSON.stringify(session)))
   ws.on('error',err=>{clearTimeout(timeout);reject(err)})
   ws.on('message',()=>{clearTimeout(timeout);ws.terminate();reject(Error('WebSocket aceptó una sesión vencida'))})
   ws.on('close',code=>{clearTimeout(timeout);resolve(code)})
  })
 }
 function advance(child,ms){
  return new Promise((resolve,reject)=>{
   child.once('message',resolve)
   child.send(ms,err=>{if(err)reject(err)})
  })
 }
 async function start(fixture){
  const child=fork(__filename,[fixture],{cwd:__dirname,env:{...process.env,PORT:'0'},stdio:['ignore','pipe','pipe','ipc']})
  try{
   const port=await new Promise((resolve,reject)=>{
    let output=''
    const timeout=setTimeout(()=>reject(Error('El servidor no inició a tiempo')),10000)
    child.on('error',err=>{clearTimeout(timeout);reject(err)})
    child.on('exit',code=>{clearTimeout(timeout);reject(Error('El servidor terminó: '+code))})
    child.stdout.on('data',chunk=>{
     output+=chunk
     const match=output.match(/localhost:(\d+)/)
     if(match){clearTimeout(timeout);resolve(Number(match[1]))}
    })
    child.stderr.on('data',chunk=>process.stderr.write(chunk))
   })
   return {child,port}
  }catch(err){child.kill();throw err}
 }
 async function main(){
  const {child,port}=await start('fixture')
  try{
   const created=await request(port,{op:'create'})
   const session={code:created.code,key:created.key,round:created.round}
   for(const laps of [3,5]){
    assert.equal((await request(port,{...session,op:'laps',id:laps})).laps,laps)
    assert.equal((await request(port,{...session,op:'sync'})).laps,laps)
   }
   const guest=await request(port,{op:'join',code:session.code})
   assert.equal(guest.laps,5)
   assert.equal((await request(port,{...session,op:'laps',id:3})).laps,3)
   assert.equal((await request(port,{op:'sync',code:session.code,key:guest.key})).laps,3)
   assert.equal((await request(port,{op:'laps',code:session.code,key:guest.key,id:5})).error,'Duración no disponible')
   assert.equal((await request(port,{...session,op:'laps',id:4})).error,'Duración no disponible')
   await request(port,{...session,op:'pick',id:0,driver:0,keys:{next:1}})
   await request(port,{op:'pick',code:session.code,key:guest.key,id:1,driver:0,keys:{next:1}})
   const started=await request(port,{...session,op:'start'})
   assert.equal(started.me,0)
   assert.equal(started.laps,3)
   assert.equal((await request(port,{op:'sync',code:session.code,key:guest.key})).cars.length,7)
   await request(port,{op:'leave',code:session.code,key:guest.key})
   const first=await connect(port,session)
   assert.equal(first.data.round,session.round)
   await new Promise(resolve=>setTimeout(resolve,started.startDuration*1000+200))
   first.ws.send(JSON.stringify({...session,keys:{w:true,d:true}}))
   await new Promise(resolve=>setTimeout(resolve,400))
   const driving=await request(port,{...session,op:'sync'})
   assert.equal(typeof driving.cars.find(car=>car.id===0).heading,'number')
   assert(driving.cars.find(car=>car.id===0).s>-24)
   await disconnect(first.ws)
   await advance(child,118000)
   const resumed=await request(port,{...session,op:'sync'})
   assert.equal(resumed.me,0)
   assert.equal(resumed.code,session.code)
   assert(resumed.cars.some(car=>car.id===0))
   const second=await connect(port,session)
   assert(second.data.cars.some(car=>car.id===0))
   await disconnect(second.ws)
   await advance(child,121000)
   assert.equal(await rejectedConnection(port,session),1008)
   assert.equal((await request(port,{...session,op:'sync'})).error,'Sesión cerrada')
   const another=await request(port,{op:'create'})
   await request(port,{op:'leave',code:another.code,key:another.key})
   assert.equal((await request(port,{op:'sync',code:another.code,key:another.key})).error,'Sesión cerrada')
   const expired=await request(port,{op:'create'})
   await advance(child,121000)
   assert.equal((await request(port,{op:'sync',code:expired.code,key:expired.key})).error,'Sesión cerrada')
   console.log('Reconexión, reserva de dos minutos y salida OK')
  }finally{child.kill()}
 }
 async function spectatorTest(){
  const {child,port}=await start('spectator-fixture')
  try{
   const created=await request(port,{op:'create'})
   const session={code:created.code,key:created.key,round:created.round}
   await request(port,{...session,op:'pick',id:0,driver:0,keys:{next:1}})
   await request(port,{...session,op:'start'})
   const {ws}=await connect(port,session)
   const eliminated=await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(Error('El piloto no fue eliminado')),10000)
    ws.on('message',function onMessage(raw){
     const data=JSON.parse(raw.toString())
     if(data.cars.some(car=>car.id===0&&car.out)){
      clearTimeout(timeout);ws.off('message',onMessage);resolve(data)
     }
    })
   })
   assert(eliminated.cars.some(car=>!car.out&&!car.done))
   function nextSnapshot(){
    return new Promise((resolve,reject)=>{
     const timeout=setTimeout(()=>reject(Error('El observador no recibió datos')),5000)
     ws.once('message',raw=>{clearTimeout(timeout);resolve(JSON.parse(raw.toString()))})
    })
   }
   ws.send(JSON.stringify({...session,keys:{},watching:true}))
   const liveStart=await nextSnapshot()
   await new Promise(resolve=>setTimeout(resolve,350))
   const liveEnd=await nextSnapshot()
   assert(liveEnd.time-liveStart.time>.1&&liveEnd.time-liveStart.time<1)
   const begin=await request(port,{...session,op:'sync',watching:true})
   await new Promise(resolve=>setTimeout(resolve,350))
   const watching=await request(port,{...session,op:'sync',watching:true})
   assert(watching.time-begin.time>.1&&watching.time-begin.time<1)
   await request(port,{...session,op:'sync',watching:false})
   await new Promise(resolve=>setTimeout(resolve,250))
   const unwatched=await request(port,{...session,op:'sync',watching:false})
   assert(unwatched.time-watching.time>1)
   await disconnect(ws)
   const late=await request(port,{op:'join',code:session.code})
   const viewer={code:session.code,key:late.key,round:late.round}
   const other=await connect(port,{...viewer,watching:true})
   await request(port,{...session,op:'leave'})
   const viewerStart=await request(port,{...viewer,op:'sync',watching:true})
   await new Promise(resolve=>setTimeout(resolve,350))
   const viewerEnd=await request(port,{...viewer,op:'sync',watching:true})
   assert(viewerEnd.time-viewerStart.time>.1&&viewerEnd.time-viewerStart.time<1)
   await disconnect(other.ws)
   console.log('Observadores y simulación en tiempo real OK')
  }finally{child.kill()}
 }
 async function selectionAndLateSpectators(){
  const {child,port}=await start('fixture')
  try{
   const host=await request(port,{op:'create'})
   const guest=await request(port,{op:'join',code:host.code})
   const hostSession={code:host.code,key:host.key},guestSession={code:host.code,key:guest.key}
   await request(port,{...guestSession,op:'pick',id:1})
   await advance(child,39000)
   const before=await request(port,{...hostSession,op:'sync'})
   assert.equal(before.spectator,false);assert(before.selectionLeft>0)
   await advance(child,1100)
   assert.equal((await request(port,{...hostSession,op:'pick',id:0})).error,'Solo puedes observar esta carrera')
   const expired=await request(port,{...hostSession,op:'sync'})
   assert.equal(expired.spectator,true);assert.equal(expired.host,false)
   assert.deepEqual(expired.players,[1]);assert.equal(expired.pilots.length,expired.pings.length)
   assert.equal((await request(port,{...guestSession,op:'sync'})).host,true)
   for(const id of [0,2,3,4,5,6]){
    const player=await request(port,{op:'join',code:host.code})
    assert.equal((await request(port,{op:'pick',code:host.code,key:player.key,id,driver:id===6?1:0})).me,id)
   }
   assert.equal((await request(port,{op:'join',code:host.code})).error,'Sala llena')
   const started=await request(port,{...guestSession,op:'start'})
   assert.equal(started.players.length,7);assert.equal(started.roster.length,7)
   const late=await request(port,{op:'join',code:host.code})
   assert.equal(late.spectator,true);assert.equal(late.me,null);assert.equal(late.cars.length,7)
   assert.equal(late.players.length,7);assert.equal(late.pings.length,7);assert.equal(late.pilots.length,7)
   const viewer={code:host.code,key:late.key,round:late.round}
   for(const op of ['pick','change','start','bots','laps','rematch']){
    assert.equal((await request(port,{...viewer,op,id:0})).error,'Solo puedes observar esta carrera')
   }
   const resumed=await request(port,{...viewer,op:'sync',watching:true,keys:{w:true,g:4}})
   assert.equal(resumed.spectator,true);assert.equal(resumed.me,null)
   const live=await connect(port,{...viewer,watching:true})
   assert.equal(live.data.players.length,7);assert.equal(live.data.pings.length,7)
   await disconnect(live.ws)
   for(let i=2;i<20;i++)assert.equal((await request(port,{op:'join',code:host.code})).spectator,true)
   assert.equal((await request(port,{op:'join',code:host.code})).error,'Sala llena de espectadores')
   const empty=await request(port,{op:'create'})
   await advance(child,40100)
   assert.equal((await request(port,{op:'sync',code:empty.code,key:empty.key})).spectator,true)
   const replacement=await request(port,{op:'join',code:empty.code})
   assert.equal(replacement.host,true)
   const next={code:empty.code,key:replacement.key}
   await request(port,{...next,op:'pick',id:0})
   await advance(child,41000)
   assert.equal((await request(port,{...next,op:'sync'})).spectator,false)
   const changing=await request(port,{...next,op:'change'})
   assert(changing.selectionLeft>39000)
   await advance(child,40100)
   assert.equal((await request(port,{...next,op:'sync'})).spectator,true)
   const crowded=await request(port,{op:'create'})
   const participants=[{code:crowded.code,key:crowded.key}]
   for(const count of [6,7,7,6]){
    for(let i=0;i<count;i++){
     const joined=await request(port,{op:'join',code:crowded.code})
     assert(joined.key);participants.push({code:crowded.code,key:joined.key})
    }
    await advance(child,40100)
    for(const entry of participants)assert.equal((await request(port,{...entry,op:'sync'})).spectator,true)
   }
   assert.equal((await request(port,{...participants[0],op:'sync'})).roomFull,true)
   assert.equal((await request(port,{op:'join',code:crowded.code})).error,'Sala llena')
   await request(port,{...participants[0],op:'leave'})
   assert.equal((await request(port,{op:'join',code:crowded.code})).host,true)
   console.log('Plazo de selección, anfitrión y espectadores tardíos OK')
  }finally{child.kill()}
 }
 async function spectatorRematch(){
  const {child,port}=await start('rematch-fixture')
  try{
   const host=await request(port,{op:'create'})
   const session={code:host.code,key:host.key,round:host.round}
   await request(port,{...session,op:'pick',id:0})
   await request(port,{...session,op:'start'})
   const viewer=await request(port,{op:'join',code:host.code})
   const restarted=await request(port,{...session,op:'rematch'})
   assert.equal(restarted.round,session.round+1)
   const restored=await request(port,{op:'sync',code:host.code,key:viewer.key})
   assert.equal(restored.spectator,true);assert.equal(restored.round,restarted.round)
   console.log('Espectadores no bloquean la revancha OK')
  }finally{child.kill()}
 }
 async function finishDeadline(fixture,expectDeadline){
  const {child,port}=await start(fixture)
  try{
   const host=await request(port,{op:'create'})
   const session={code:host.code,key:host.key,round:host.round}
   await request(port,{...session,op:'pick',id:0})
   const countdown=await request(port,{...session,op:'start'})
   await new Promise(resolve=>setTimeout(resolve,countdown.startDuration*1000+300))
   const start=await request(port,{...session,op:'sync'})
   if(!expectDeadline){
    assert.equal(start.finishLeft,null)
    await advance(child,51000)
    await new Promise(resolve=>setTimeout(resolve,50))
    const stillRacing=await request(port,{...session,op:'sync'})
    assert.equal(stillRacing.finishLeft,null)
    assert(!stillRacing.cars.find(car=>car.id===0).timedOut)
    return
   }
   assert(start.finishLeft>48000&&start.finishLeft<=50000)
   const viewer=await request(port,{op:'join',code:host.code})
   const socket=await connect(port,{code:host.code,key:viewer.key,round:viewer.round,watching:true})
   assert(socket.data.finishLeft>48000&&socket.data.finishLeft<=50000)
   await advance(child,48000)
   const before=await request(port,{...session,op:'sync'})
   assert(before.finishLeft>0&&before.finishLeft<=2000)
   assert(!before.cars.find(car=>car.id===0).timedOut)
   await advance(child,2100)
   await new Promise(resolve=>setTimeout(resolve,50))
   const ended=await request(port,{...session,op:'sync'})
   assert.equal(ended.finishLeft,0)
   assert.equal(ended.cars.filter(car=>car.done).length,3)
   assert.equal(ended.cars.find(car=>car.id===0).timedOut,true)
   assert(!ended.cars.find(car=>car.id===0).out)
   const rematch=await request(port,{...session,op:'rematch'})
   assert.equal(rematch.round,session.round+1);assert.equal(rematch.finishLeft,null)
   assert(!rematch.cars.find(car=>car.id===0).timedOut)
   await disconnect(socket.ws)
   console.log('Meta de 50 segundos, clasificación y reinicio OK')
  }finally{child.kill()}
 }
 main().then(spectatorTest).then(selectionAndLateSpectators).then(spectatorRematch)
  .then(()=>finishDeadline('two-finish-fixture',false)).then(()=>finishDeadline('finish-fixture',true))
  .catch(err=>{console.error(err);process.exitCode=1})
}
