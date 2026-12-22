import type { Ctx, Spot } from '../screens/stage.ts'
import type { View } from './Place.tsx'

// Built on the same integer grid as the fighters. Cache the masonry, crowd and
// markings between frames. Only the lights, crowd and pennants need to move.
function leagueColors(type: string) {
  const colors: Record<string,string[]> = {
    Fire:['#fe603f','#ffd278','#811e3b'], Dragon:['#9f64fa','#ffbd74','#582d9f'],
    Grass:['#49ce88','#d8ff83','#174f67'], Bug:['#96cd56','#fff184','#275757'],
    Water:['#22b6fd','#82fff8','#184dc2'], Ice:['#71deff','#e0ffff','#225fae'],
    Rock:['#ec8450','#ffe296','#9c4832'], Ground:['#eb8350','#ffd57b','#983944'],
    Electric:['#ffc538','#fff3a0','#aa5222'], Fighting:['#ff5750','#ffd272','#85254f'],
    Psychic:['#ff69ac','#ffe0bf','#7a3280'], Ghost:['#9e78ff','#80f9ff','#503594'],
    Poison:['#d376ff','#ffcaff','#85318b'], Fairy:['#ff93c0','#ffe5ac','#984775'],
    Dark:['#8666ee','#f8a4ff','#422781'], Steel:['#73b5ff','#a2ffff','#30578c'],
  }
  return colors[type] ?? ['#36c8ff','#ffe28e','#225398']
}
export function stadium(type: string) {
  const [neon,white,deep] = leagueColors(type)
  let base:HTMLCanvasElement|undefined
  const ink='#0c1332'
  function draw(g:Ctx,v:View,t:number,build:boolean) {
    const {w,h,lay}=v, mid=Math.floor(w/2), rail=Math.round(h*.32)
    const box=(x:number,y:number,a:number,b:number,c:string)=>{
      g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.ceil(a),Math.ceil(b))
    }
    const oval=(x:number,y:number,a:number,b:number,c:string)=>{
      for(let j=-b;j<=b;j++){
        const z=Math.round(a*Math.sqrt(1-j*j/(b*b)))
        box(x-z,y+j,z*2+1,1,c)
      }
    }
    const curve=(x:number)=> Math.round(rail-((x-mid)/w)**2*h*.23)
    const deck=(s:Spot,accent:string)=>{
      const {x,y,rx:a,ry:b}=s
      oval(x,y+5,a+2,b,'#0a0e28aa')
      oval(x,y+3,a,b,ink);oval(x,y+2,a,b,accent)
      oval(x,y,a,b,ink);oval(x,y,a-1,b-1,white);oval(x,y,a-3,b-2,accent)
      oval(x,y,a-6,b-3,'#17254a');oval(x,y,a-8,b-4,'#45628b')
      oval(x,y,a-10,Math.max(1,b-5),'#304469')
      for(let j=-2;j<=2;j++)box(x+j*a*.32,y+b*Math.sqrt(1-(j*.32)**2),3,1,'#f9fcff')
    }
    if(build){
      box(0,0,w,h,ink)
      for(let x=0;x<w;x++){
        const y=curve(x)
        box(x,y*.24,1,y*.76,'#192452')
        for(const q of [0.35,0.64,0.93]){
          const a=y*q
          box(x,a-2,1,6,ink);box(x,a,1,2,deep);box(x,a,1,1,neon)
        }
        box(x,y+1,1,7,'#131b3f');box(x,y+3,1,2,neon);box(x,y+3,1,1,white)
        box(x,y+6,1,h-y,'#213661')
      }
      // Bleachers and aisles
      for(let x=0;x<w;x+=3)for(let j=0;j<9;j++){
        const n=(x*217+j*141+(x*j*7))%101
        if(n<17 || x%31<4)continue
        const y=curve(x)*(.31+Math.floor(j/3)*.29)-j%3*4
        box(x,y,2,2,['#6078ac','#464788',deep,neon,'#414f93'][n%5])
        box(x,y-1,1,1,n%3?'#cba4aa':'#bbcaff')
      }
      // Court in perspective
      const cy=Math.round(h*.644)
      for(let y=rail+7;y<h;y++){
        const q=(y-rail)/(h-rail),z=Math.round(14+q*23)
        box(0,y,w,1,['#344772','#3e5684','#49628c','#455b86','#405480','#364573','#283762','#1e2b52'][Math.min(7,Math.floor(q*8))])
        for(let x=mid-z*10;x<w;x+=z)box(x,y,1,1,'#18295760')
        if(Math.round(Math.log(1+q*1.8)*14)%2===0)box(0,y,w,1,'#ffffff07')
        if(y%31===0)box(0,y,w,1,'#22335d66')
        const d=Math.round(w*(.28+q*.58))
        box(mid-d,y,2,1,'#9fdaff');box(mid+d,y,2,1,'#9fdaff')
      }
      const radius=Math.round(w*.37),ry=Math.round(h*.107)
      oval(mid,cy,radius,ry,'#bddbff');oval(mid,cy,radius-3,ry-2,'#27365f')
      oval(mid,cy,radius-6,ry-4,deep)
      for(let i=0;i<ry;i++)box(0,cy+i,w,1,'#12264b3b')
      box(0,cy-2,w,5,'#203057');box(0,cy-1,w,2,'#b6dafa')
      oval(mid,cy,19,8,'#142043');oval(mid,cy,16,6,'#c5e4ff')
      oval(mid,cy,12,4,'#415181');oval(mid,cy,8,2,white)
      for(let i=0;i<3;i++){
        oval(mid,cy-12-i*4,3,1,neon)
        oval(mid,cy+12+i*4,3,1,neon)
      }
      deck(lay.foe,neon);deck(lay.me,'#58ddf8')
      return
    }
    for(const dir of [-1,1]){
      const x=mid+dir*w*.37,y=Math.round(rail*.52)
      for(let j=0;j<h*.41;j++){
        const a=5+j*.17,b=x-dir*j*(.29+.12*Math.sin(t/21))
        box(b-a,y+j,a*2,1,'#b7daff19')
      }
      box(x-12,y-6,25,11,ink)
      for(let n=-2;n<=2;n++)for(let k=0;k<2;k++){
        box(x+n*4-1,y-4+k*4,3,3,'#8ed7ff')
        box(x+n*4-1,y-4+k*4,3,2,'#ffffff')
      }
      for(let j=0;j<8;j++){
        const a=mid+dir*(j*13+7),b=curve(a)
        box(a,b+3,4,1,(t+j)%9<3?'#fff':white)
        if((t+j*3)%11===0){box(a-1,b-11,3,1,'#fff');box(a,b-12,1,3,'#fff')}
      }
      const pole=mid+dir*w*.18
      box(pole,0,1,rail*.67,ink)
      for(let j=0;j<rail*.59;j++){
        const off=Math.round(Math.sin(j/7+t/5)*1.4)
        const a=Math.min(6,Math.floor((rail*.59-j)/1.2))
        box(pole-a+off,j,a*2+1,1,white)
        if(a>1)box(pole-a+off+1,j,a*2-1,1,j%14===1?neon:deep)
      }
    }
  }
  return (g:Ctx,v:View,t:number)=>{
    if(!base || base.width!==v.w || base.height!==v.h){
      base=document.createElement('canvas');base.width=v.w;base.height=v.h
      draw(base.getContext('2d')!,v,0,true)
    }
    ;(g as CanvasRenderingContext2D).drawImage(base,0,0)
    draw(g,v,t,false)
  }
}

// The same colours continue through the tunnel and into the arena.
export function lineupHall(type: string) {
  const [accent,lamp,shadow] = leagueColors(type)
  return (g:Ctx,{w,h}:View,t:number)=>{
    const mid=Math.round(w/2), seam=Math.floor(h*.64), ink='#0a1029'
    const r=(x:number,y:number,a:number,b:number,c:string)=>{
      g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.ceil(a),Math.ceil(b))
    }
    const pad=(x:number,y:number,a:number,b:number,c:string)=>{
      for(let j=-b;j<=b;j++){
        const d=Math.round(a*Math.sqrt(Math.max(0,1-j*j/(b*b))))
        r(x-d,y+j,2*d+1,1,c)
      }
    }
    r(0,0,w,h,ink)
    for(let y=0;y<seam;y++){
      const d=y/seam, a=w*(.22-.13*d)
      r(0,y,w,1,y%6?'#202947':'#343962')
      r(mid-a-7,y,a*2+14,1,'#131937')
      r(mid-a-3,y,a*2+6,1,accent)
      r(mid-a-1,y,a*2+2,1,shadow)
      r(mid-a+4,y,a*2-8,1,d>.9?lamp:d>.8?accent:shadow)
      for(const side of [-1,1]){
        const x=mid+side*w*(.39-.13*d)
        r(x-9,y,18,1,ink);r(x-6,y,12,1,shadow)
        r(x-4,y,8,1,'#252444');r(x-1,y,2,1,d>.33&&d<.38?lamp:accent)
      }
    }
    for(let i=0;i<2;i++){
      const x=i?w*.85:w*.15
      for(let j=0;j<6;j++){
        const y=seam-j*6
        r(x-6,y,13,3,ink);r(x-5,y,11,1,(t+j)%9<3?lamp:accent)
      }
    }
    r(0,seam,w,h-seam,'#34395b');r(0,seam,w,2,accent)
    for(let j=1;j<6;j++)r(0,seam+j*j*(h-seam)/31,w,1,'#141a3966')
    for(let j=0;j<h-seam;j++){
      const d=j/(h-seam)
      for(let i=-5;i<=5;i++)r(mid+i*w*(.1+.12*d),seam+j,1,1,'#10163499')
      r(mid-w*(.08+d*.2),seam+j,w*(.16+.4*d),1,shadow)
    }
    const y=Math.round(h*.88), b=Math.max(3,Math.round(h*.068)), a=Math.round(w*.27)
    pad(mid,y+4,a,b,ink);pad(mid,y+2,a,b,accent);pad(mid,y,a,b,ink)
    pad(mid,y,a-3,b-1,lamp);pad(mid,y,a-6,b-2,'#38507a')
    for(const side of [-1,1]){
      for(let j=0;j<seam;j++){
        const x=mid+side*w*(.35-j/seam*.25)
        r(x-j*.12-2,j,4+j*.24,1,'#b2d7ff1f')
      }
      for(let n=0;n<14;n++){
        const x=mid+side*(w*.12+(n*43)%Math.max(3,w*.36)),y=seam-(n*11+t)%Math.max(3,seam)
        r(x,y,1,1,n%3?accent:lamp)
      }
    }
  }
}
