// Draw once at race load. Geometry and finish line come from the same path as physics.
function buildCircuit(route,id){
 const canvas=document.createElement('canvas')
 const {width,height}=route
 // Keep the previous pixel budget even on the longer tracks.
 const resolution=Math.min(1,6000/width)*(lightGraphics?(touchMode()?.35:.45):(touchMode()?.5:2/3))
 canvas.width=Math.round(width*resolution);canvas.height=Math.round(height*resolution)
 canvas.lightGraphics=lightGraphics
 const g=canvas.getContext('2d'),path=new Path2D()
 g.scale(canvas.width/width,canvas.height/height)
 let seed=878+id
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const [grass,tree,accent,sand]=[
  ['#a8bfcc','#39747c','#0099d5','#dfedf8'],
  ['#5b925a','#256252','#ed3737','#afae82'],
  ['#bfaa65','#667733','#f6b31b','#eec284'],
  ['#327961','#1e5344','#2476ca','#9eaeae'],
  ['#82944e','#b55c32','#d62727','#c9b983'],
  ['#518c43','#206d45','#009e6c','#b7b08b']
 ][id]
 canvas.verge=grass
 const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const dot=(x,y,r,color)=>{g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,7);g.fill()}
 rect(0,0,width,height,grass)
 for(let x=-height;x<width;x+=100){
  g.beginPath();g.moveTo(x,0);g.lineTo(x+50,0);g.lineTo(x+height+50,height);g.lineTo(x+height,height);g.fillStyle='#ffffff0c';g.fill()
 }
 for(let i=0;i<width*height/6260;i++){
  let x=rand()*width,y=rand()*height,r=9+rand()*27
  dot(x+6,y+8,r,'#111d2b62');dot(x,y,r,tree)
  for(let j=0;j<(lightGraphics?5:14);j++){
   let a=j*2.4,d=r*rand()*.75
   dot(x+Math.cos(a)*d,y+Math.sin(a)*d,r*(.24+rand()*.22),j%3?'#071f251f':'#fffac32c')
  }
  dot(x-r*.26,y-r*.28,r*.48,'#ffffff21')
 }
 // Grandstands and service buildings parallel to the racing line.
 for(let s=0;s<route.length;s+=175){
  const side=rand()>.5?1:-1,p=route.pose(s,side*126*roadScale)
  g.save();g.translate(p.x,p.y);g.rotate(p.a+(side<0?Math.PI:0))
  rect(-74,-35,158,82,'#111c2866');rect(-78,-40,156,80,'#b2b8b6')
  rect(-74,-34,148,68,'#1d2b38')
  if(rand()<.68){
   for(let row=0;row<9;row++){
    rect(-72,-32+row*7,144,5,'#465164')
    for(let col=0;col<35;col++){
     if(col%9===0||rand()<.14)continue
     rect(-72+col*4,-30+row*7,3,4,[accent,'#e0eaff','#24253b','#ffe591','#34bfc5','#e55b49'][Math.floor(rand()*6)])
    }
   }
   rect(-76,27,152,11,accent);rect(-76,23,152,3,'white')
  }else{
   for(let j=-70;j<70;j+=35){
    rect(j,-31,33,62,'#8793a0');rect(j,-30,32,50,'#d6dce0')
    rect(j+6,-18,19,15,'#637582');rect(j+5,-20,18,14,'#96a1a4')
    dot(j+14,-13,5,'#566575')
   }
   rect(-72,-36,144,6,accent)
  }
  g.restore()
 }
 for(let [x,y] of route.pts)path.lineTo(x,y)
 path.closePath();g.lineJoin='round'
 // Group consecutive sections at matching widths when baking the circuit.
 const bends=[]
 let section
 for(let s=0;s<route.length;s+=8){
  const extra=Math.round(route.halfWidth(s+4)-roadHalfWidth)
  if(!extra){section=null;continue}
  if(section?.extra!==extra){
   section={extra,start:s,path:new Path2D()}
   bends.push(section)
   const p=route.pose(s)
   section.path.moveTo(p.x,p.y)
  }
  const p=route.pose(Math.min(route.length,s+8))
  section.path.lineTo(p.x,p.y)
 }
 function stroke(w,color,dash=[]){
  g.strokeStyle=color;g.lineWidth=w*roadScale;g.setLineDash(dash);g.stroke(path)
  if(w<70||w===173)return
  g.lineCap=dash.length?'butt':'round'
  for(const bend of bends){
   g.lineWidth=w*roadScale+2*bend.extra
   if(dash.length)g.lineDashOffset=bend.start
   g.stroke(bend.path)
  }
  g.lineDashOffset=0;g.lineCap='butt'
 }
 stroke(173,'#17222b77');stroke(166,'#d9e2e5');stroke(162,'#2c3544');stroke(158,accent,[38,38])
 stroke(149,sand);stroke(134,'#394954');stroke(131,'#619489');stroke(124,'#fff',[1,12])
 stroke(118,'#243347');stroke(115,'#f0eee3');stroke(115,'#ce3638',[14,14])
 stroke(100,'#27303a');stroke(94,'#eceadf');stroke(89,'#484e54')
 // The inner edge of the amber stripe is the lateral collision threshold.
 const playable=2*roadHalfWidth/roadScale
 stroke(playable+1.5,'#bc995e');stroke(playable,'#41474e')
 stroke(48,'#393f46');stroke(39,'#41474e');stroke(27,'#393f46');stroke(19,'#41474e')
 // Fine aggregate on asphalt and grass.
 for(let i=0;i<width*height/(lightGraphics?196:98);i++)rect(rand()*width,rand()*height,rand()*2+.4,1,i%2?'#ffffff13':'#0000001b')
 for(let s=60;s<route.length;s+=245){
  let side=rand()>.5?1:-1,p=route.pose(s,side*(69*roadScale+route.halfWidth(s)-roadHalfWidth))
  if(Math.cos(route.angle(s-40)-route.angle(s+40))<.985)continue
  g.save();g.translate(p.x,p.y);g.rotate(p.a+(side>0?Math.PI:0))
  rect(-40,-5,80,10,'#0c1627');rect(-39,-4,3,8,accent)
  g.font='italic 900 7px Arial';g.fillStyle='white';g.textAlign='center';g.fillText('FORMULA OMEGA',1,2.5);g.restore()
 }
 for(let i=0;i<8;i++){
  let q=route.pose(-24-48*Math.floor(i/2),i%2?16:-16)
  g.save();g.translate(q.x,q.y);g.rotate(q.a)
  rect(19,-11,1,22,'#ffffffbd');for(let d of [-11,10])rect(10,d,10,1,'#ffffffbd')
  g.restore()
 }
 let p=route.pose(0)
 g.save();g.translate(p.x,p.y);g.rotate(p.a)
 const rows=Math.round(18*roadScale),tile=90*roadScale/rows
 for(let i=0;i<3;i++)for(let j=0;j<rows;j++)rect(i*5-7.5,j*tile-45*roadScale,5,tile+.2,(i+j)%2?'#fff':'#14151a')
 g.restore()
 // Pit apron and two rows of service bays beside the finish straight.
 g.save();g.translate(p.x,p.y);g.rotate(p.a);g.translate(0,pitOffset)
 rect(0,55,228,103,'#202836');rect(2,57,224,98,'#66717b')
 rect(0,46,228,12,'#525962');rect(23,47,182,6,'#ffba2b')
 for(let j=0;j<2;j++)for(let i=0;i<4;i++){
  const x=49+43*i,y=82+j*46
  rect(x-20,y-21,40,42,'#f3f4ee')
  rect(x-19,y-20,38,40,'#333e4e')
  rect(x-18,y-19,36,3,accent)
  rect(x-18,y+16,36,3,accent)
  rect(x-15,y-11,30,22,'#273142')
  g.fillStyle='#adc1cf';g.font='900 7px Arial';g.textAlign='center';g.fillText('BOX',x,y+2)
 }
 for(let i=0;i<228;i+=12)rect(i,104,7,1,'white')
 for(const x of [12,216]){
  g.save();g.translate(x,82);g.rotate(Math.PI/2)
  g.fillStyle='#fff';g.font='italic 900 9px Arial';g.fillText(x===12?'IN  »':'« OUT',0,3);g.restore()
 }
 g.restore()
 return canvas
}
