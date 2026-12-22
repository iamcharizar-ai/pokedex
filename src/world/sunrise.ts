// A single lakeside clearing. All three starters stand on the same ground.
import type { Ctx } from '../screens/stage.ts'
export function sunrise(g: Ctx,w: number,h: number,t: number) {
  const rect=(x:number,y:number,a:number,b:number,c:string)=>{
    g.fillStyle=c; g.fillRect(Math.round(x),Math.round(y),Math.ceil(a),Math.ceil(b))
  }
  const disc=(x:number,y:number,r:number,c:string)=>{
    for(let j=-r;j<=r;j++){const n=Math.round(Math.sqrt(r*r-j*j));rect(x-n,y+j,n*2+1,1,c)}
  }
  const lake=Math.round(h*0.46), shore=Math.round(h*0.65)
  const sky=['#444788','#535da0','#676db2','#8186bf','#a097ce','#c39dc8','#e8a6b2','#ffb89b','#ffce8b','#ffe495']
  sky.forEach((c,i)=>rect(0,i*lake/10,w,lake/10+1,c))
  const sun=Math.round(w*.54)
  disc(sun,lake-10,15,'#ffcf8a'); disc(sun,lake-10,12,'#fff4bd')
  for(let j=0;j<11;j++){
    const x=((j*53+Math.floor(t/5))%(w+70))-35, y=7+(j*7%Math.max(9,lake-14))
    rect(x,y,12+j%9,1,'#f9c7c4');rect(x+8,y+1,18,1,'#ffdfae')
  }
  for(let i=0;i<2;i++) for(let x=0;x<w;x++){
    const y=lake+5+i*5-(21+i*4)*Math.abs(x/w-.5)*2+Math.sin(x*.085+i)*4+Math.sin(x*.34)*1.5
    rect(x,y,1,lake-y+3,i?'#584c79':'#95759a')
  }
  rect(0,lake,w,shore-lake+1,'#696e9d')
  rect(0,lake,w,2,'#b28ba1')
  for(let i=0;i<95;i++) {
    const y=i*11%(shore-lake),x=(i*31+Math.floor(t/4))%w
    rect(x,lake+y,2+i%5,1,Math.abs(x-sun)<9+y/2?'#ffe9ad':i%2?'#9f94b9':'#827ea4')
  }
  for(let i=0;i<18;i++){
    const x=i%2?w-1-i*2:i*2, y=shore-4, height=12+Math.floor(13*(1+Math.cos(i*1.7)))
    for(let j=1;j<=height;j++){
      const d=Math.floor(j*.27+(j%5)/2)
      rect(x-d,y-height+j,d*2+1,1,i%3?'#254558':'#346067')
    }
  }
  rect(0,shore-5,w,5,'#556355');rect(0,shore-4,w,2,'#9baa62')
  rect(0,shore-2,w,h-shore+2,'#7aaf68')
  for(let x=0;x<w;x++){
    const y=shore+4+Math.sin(x*.07)*2
    rect(x,y,1,h-y,'#528758')
    rect(x,y+9,1,h-y-9,'#376659')
    rect(x,y+20,1,h-y-20,'#254853')
  }
  for(let i=0;i<145;i++){
    const x=(i*79)%w,y=shore+((i*i+7*i)%Math.max(1,h-shore))
    rect(x,y,1+i%3,1,i%10===0?'#f3b58a':i%3?'#436c50':'#83ad59')
  }
  for(let i=0;i<14;i++){
    const x=(i*43+Math.floor(t/5))%w,y=shore-12+Math.sin(i*5+t*.19)*11
    if((i*7+t)%27<14)rect(x,y,1,1,'#fff0a8')
  }
}
