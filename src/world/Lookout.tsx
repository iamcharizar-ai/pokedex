import { useEffect, useRef } from 'react'
import { sunrise } from './sunrise.ts'

// A timber lookout above the lake. The old window looks out on the starter clearing.
export function Lookout({ badges }: { badges: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = ref.current?.getContext('2d')
    if (!g) return
    const r = (x:number,y:number,w:number,h:number,c:string) => {
      g.fillStyle = c
      g.fillRect(Math.floor(x),Math.floor(y),w,h)
    }
    const ink='#291c33', beam='#573043', oak='#995045', gold='#efac5b'
    function paint(t:number) {
      if (!g) return
      r(0,0,200,84,ink)
      for(let y=0;y<68;y+=8){
        r(0,y,200,7,y%16?'#60334a':'#683649')
        r(0,y,200,1,'#914854')
        for(let x=y%3;x<200;x+=17) r(x,y+4,8,1,beam)
      }
      g.save()
      g.translate(42,0)
      g.beginPath();g.rect(0,0,116,57);g.clip()
      sunrise(g,116,83,t)
      g.restore()
      for(const x of [41,71,128,157]){
        r(x-1,0,4,58,beam);r(x,0,1,58,oak);r(x+2,0,1,58,gold)
      }
      for(const y of [10,56]){
        r(39,y,122,4,beam);r(39,y,122,1,gold)
      }
      for(let y=0;y<56;y++){
        const width=5+Math.floor(Math.abs(y-36)*.48)
        for(let j=0;j<width;j++){
          const col=y>=35&&y<=37?gold:['#611f42','#a62748','#d6404b','#ef6050','#962347'][Math.floor(j*10/width)%5]
          r(37+j,y,1,1,col);r(162-j,y,1,1,col)
        }
      }
      // Floorboards, sunlight and a woven rug
      for(let y=64;y<84;y+=5){
        r(0,y,200,4,oak);r(0,y,200,1,'#cb7751')
        for(let x=y%3*15;x<200;x+=51)r(x,y,1,4,beam)
      }
      for(let y=0;y<16;y++){
        r(49-y,64+y,100+y*2,1,'#ffd57855')
        r(64-y,66+y,72+y*2,1,y===0||y===15?ink:y===1||y===13?gold:'#a63349')
        for(const x of [66-y,132+y])r(x,66+y,3,1,'#ffb65a')
      }
      for(const x of [74,110])r(x,73,22,2,'#461e39')
      // Bookcase, stacked field guides and the league pennant
      r(163,18,37,49,ink)
      for(let row=0;row<3;row++){
        const y=32+row*15
        for(let j=0;j<8;j++){
          const x=166+j*4,h=6+(j*3+row)%7
          r(x,y-h,3,h,['#419496','#cf5550','#694e90','#d39246'][(j+row)%4])
          r(x,y-h+2,3,1,'#ffd480')
        }
        r(162,y,38,3,oak);r(162,y,38,1,gold)
      }
      for(let y=0;y<26;y++){
        const d=Math.max(0,y-18)
        r(172+d,y,18-2*d,1,gold);r(173+d,y,16-2*d,1,'#293f77')
      }
      for(let j=0;j<8;j++)r(175+j%4*3,10+Math.floor(j/4)*4,2,3,j<badges?'#ffe483':'#556697')
      // A fern, a planter and a reading lamp
      r(0,51,36,17,ink);r(0,51,36,2,gold);r(1,54,32,11,oak)
      for(let j=0;j<2;j++){r(j*16+2,55,14,9,beam);r(j*16+8,58,3,2,gold)}
      r(6,42,11,9,'#bd5045');r(4,41,15,3,'#ec9056')
      for(let i=-4;i<=4;i++)for(let j=0;j<12;j++){
        const x=10+i*j*.3,y=41-j*(1.5-Math.abs(i)*.2)+j*j*.028
        r(x,y,3,3,'#163944');r(x,y,2,2,i%2?'#57aa69':'#96ca66')
      }
      r(26,32,2,18,ink);r(22,49,10,2,ink)
      for(let y=0;y<9;y++)r(22-y/2,y+29,10+y,1,y<7?'#ffbc50':'#fff3ac')
      const light=g.createRadialGradient(27,36,1,27,36,24)
      light.addColorStop(0,'#ffe89899');light.addColorStop(1,'#ff834000')
      g.fillStyle=light;g.fillRect(0,10,54,52)
      for(let j=0;j<19;j++)r((j*43+17)%200,(j*17+Math.floor(t/3))%59,1,1,'#fff3ae99')
    }
    paint(0)
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let tick=0
    const timer=setInterval(()=>{if(!document.hidden && !motion.matches && ref.current?.offsetWidth)paint(++tick)},180)
    return ()=>clearInterval(timer)
  },[badges])
  return <canvas ref={ref} width={200} height={84} aria-hidden className="lookout"/>
}
