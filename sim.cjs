const {grid,step,track,maps}=require('./motor')
for(let map of maps){
let t=track(require('fs').readFileSync('mapas/'+map+'/ruta.csv','utf8'))
let cars=grid([0,1,2,3,4,5,6])
for(let i=0;i<60000&&!cars.every(c=>c.done||c.out);i++)step(cars,t,i*.06,.06,new Map())
console.log(map,cars.map(c=>c.hits+'-'+Math.floor(c.s/t.length)).join(' '))}
