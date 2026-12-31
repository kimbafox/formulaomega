const assert=require('node:assert/strict')
const http=require('node:http')
const {spawn}=require('node:child_process')

function request(port,path,headers={}){
 return new Promise((resolve,reject)=>{
  const req=http.get({host:'127.0.0.1',port,path,headers},res=>{
   const chunks=[]
   res.on('data',chunk=>chunks.push(chunk))
   res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body:Buffer.concat(chunks)}))
   res.on('error',reject)
  })
  req.on('error',reject)
 })
}
async function main(){
 const child=spawn(process.execPath,['server.js'],{cwd:__dirname,env:{...process.env,PORT:'0'},stdio:['ignore','pipe','pipe']})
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
  for(const path of ['/','/game.js','/logo.png','/logo.webp','/perosnajes/Artika/sprites_movimiento/avanzando.webp','/mapas/Rusia/ruta.csv']){
   const first=await request(port,path)
   assert.equal(first.status,200,path)
   assert(first.body.length>0,path)
   if(path.endsWith('.webp'))assert.equal(first.headers['content-type'],'image/webp')
   assert.match(first.headers['cache-control'],/must-revalidate/)
   assert(first.headers.etag,path)
   const cached=await request(port,path,{'If-None-Match':first.headers.etag})
   assert.equal(cached.status,304,path)
   assert.equal(cached.body.length,0,path)
   assert.equal((await request(port,path,{'If-None-Match':'"other"'})).status,200,path)
  }
  assert.equal((await request(port,'/no-existe.png')).status,404)
  console.log('Caché validada y recursos HTTP OK')
 }finally{child.kill()}
}
main().catch(err=>{console.error(err);process.exitCode=1})
