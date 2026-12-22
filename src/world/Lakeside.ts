import type { Ctx } from '../screens/stage.ts'
import type { View } from './Place.tsx'

// The path from the training ground to the lake, drawn at the device pixel scale.
export function lakeside(g: Ctx, { w, h, dark, lay }: View, t: number) {
  const night = dark > .55
  const r = (x:number,y:number,a:number,b:number,c:string) => {
    g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),Math.ceil(a),Math.ceil(b))
  }
  function disc(x:number,y:number,a:number,b:number,c:string){
    for(let j=-b;j<=b;j++){
      const d=Math.round(a*Math.sqrt(Math.max(0,1-j*j/(b*b))))
      r(x-d,y+j,2*d+1,1,c)
    }
  }
  const horizon=Math.round(h*.49),shore=Math.round(h*.62)
  const sky=night?['#111634','#1f2452','#283363','#36457a','#556396','#8f87bb']:['#337cc6','#549ddd','#70c1ee','#97daf6','#b7ebf9','#fff3c3']
  sky.forEach((c,i)=>r(0,i*horizon/6,w,horizon/6+1,c))
  const sun=Math.floor(w*.74)
  disc(sun,horizon*.64,12,12,night?'#a1cdfa':'#fff4b8')
  disc(sun,horizon*.64,10,10,'#ffffed')
  if(night)disc(sun-4,horizon*.64-3,9,9,'#435182')
  for(let i=0;i<12;i++){
    const x=((i*63+Math.floor(t/9))%(w+46))-23,y=16+i*23%Math.max(1,horizon-22)
    if(night){r(x,y,1,1,'#fffbd4');continue}
    for(let j=0;j<5;j++)disc(x+j*5,y,6,2+(i*j+3)%5,'#fffdf5')
    r(x-6,y+2,32,3,'#d8f2ff');r(x+6,y+5,20,2,sky[3])
  }
  for(let x=0;x<w;x++){
    const peak=horizon-Math.abs(Math.sin(x*.034+1))*h*.16+Math.sin(.29*x)*2+Math.sin(x*.75)
    r(x,peak,1,horizon-peak+1,night?'#3d4878':'#83abcc')
    if(peak<horizon-h*.12)r(x,peak,1,2+x%4,night?'#8d98c7':'#e7f4ff')
    const ridge=horizon-5+Math.sin(x*.083)*3-Math.sin(x*.018+1)*7-(x*7%5)
    r(x,ridge,1,17,night?'#243458':'#44898d')
  }
  const water=night?['#4a5997','#354679','#2d3d6c']:['#8ee5ea','#52bdd5','#349cb6']
  water.forEach((c,i)=>r(0,horizon+i*(shore-horizon)/3,w,(shore-horizon)/3+1,c))
  for(let i=0;i<55;i++){
    const x=(i*79+Math.floor(t/(2+i%3)))%w
    r(x,horizon+(i*13%Math.max(1,shore-horizon)),i%8+1,1,Math.abs(x-sun)<18?'#fff6c8':'#a3e8ff88')
  }
  const grass=night?['#498581','#305565','#274464','#142940']:['#bade75','#8ac85e','#559d52','#327358']
  for(let x=0;x<w;x++){
    const a=shore-Math.round(h*.09*Math.pow(2*x/w-1,2))+Math.round(Math.sin(x*.12))
    r(x,a,1,h-a,grass[1]);r(x,a,1,4,grass[0])
    r(x,h*.76+Math.sin(x*.1)*4,1,h*.32,grass[2])
  }
  function pine(x:number,y:number,z:number){
    r(x-1,y-z,3,z,night?'#151d34':'#643e40')
    for(let i=0;i<z*.88;i++){
      const n=Math.round((i*.27+1)*(1+(i%9)*.038))
      r(x-n,y-z+i,n*2+1,1,night?'#142744':'#18505a')
      r(x-n*.74,y-z+i,n,1,night?'#254564':'#28785d')
      if(i%9<3)r(x-n*.4,y-z+i,n*.66,1,night?'#345774':'#5eaa6a')
    }
  }
  for(const side of [-1,1]){
    const start=side<0?w:0
    for(const [x,z] of [[.22,.19],[.15,.31],[.08,.43],[.01,.59]])pine(start+side*w*x,shore+3,Math.floor(z*h))
    for(let j=0;j<5;j++){
      const x=start+side*(6+j*10),y=shore+7+j%3
      disc(x,y,9,6,grass[3]);disc(x-1,y-2,8,5,grass[2]);disc(x-2,y-4,5,2,grass[1])
    }
  }
  for(let i=0;i<270;i++){
    const x=(i*79+i*i*3)%w,y=shore+(i*31)%Math.max(1,h-shore)
    r(x,y,1+i%4,1,grass[i%4])
    if(i%5===1 && Math.abs(x-w*.5)>w*.19){
      r(x,y-3,1,4,grass[3]);r(x-1,y-3,3,2,i%2?'#fff8c7':'#f69aa1');r(x,y-4,1,2,'#ffd14e')
    }
  }
  // Round training pitch, bordered with cut cedar
  const ring=(x:number,y:number,a:number,b:number)=>{
    disc(x,y+3,a,b,'#344838')
    disc(x,y+1,a,b,'#885142')
    disc(x,y,a,b,'#fdd071')
    disc(x,y,a-2,b-1,'#b87747')
    disc(x,y,a-4,b-2,night?'#674956':'#dea060')
    for(let i=-b+3;i<b-2;i+=3){
      const m=(a-5)*Math.sqrt(1-(i/(b-2))**2)
      r(x-m,y+i,2*m,1,'#63352644')
    }
  }
  if(lay.me.y>h*.8){
    for(const s of [lay.foe,lay.me])ring(s.x,s.y,s.rx,s.ry)
  }else ring(w/2,h-30,Math.floor(w*.29),Math.max(6,Math.floor(h*.056)))
  if(night)r(0,shore,w,h-shore,'#18245944')
  for(let i=0;i<16;i++){
    const x=(i*47+Math.floor(t*.7))%w,y=shore+Math.sin(t*.09+i*5)*12-i%5
    if((i*3+t)%22<15)r(x,y,night?1:2,1,night?'#fffaa8':'#fff3c6')
  }
}
