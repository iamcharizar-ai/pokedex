import type { View } from './Place.tsx'
import { mix, type Ctx } from '../screens/stage.ts'

// The rift sits over the giant. Use actual formation coordinates in battle
// so the illuminated stone under each creature moves with it on resize.
function render(g: Ctx, {w, h, lay}: View, t: number, battle: boolean) {
  const px=(x:number,y:number,a:number,b:number,color:string)=>{
    g.fillStyle=color
    g.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(a)),Math.max(1,Math.round(b)))
  }
  const ellipse=(x:number,y:number,rx:number,ry:number,c:string)=>{
    const depth=Math.max(1,Math.round(ry))
    for(let i=-depth;i<=depth;i++){
      const edge=Math.round(rx*Math.sqrt(1-(i/(depth+.2))**2))
      px(x-edge,y+i,edge*2+1,1,c)
    }
  }
  const floor=Math.round(h*(battle ? .45 : .76)), mid=battle?lay.foe.x:w/2
  for(let y=0;y<floor;y+=2){
    const v=y/Math.max(1,floor)
    px(0,y,w,2,v<.5?mix('#171034','#7f236a',v*2):mix('#7f236a','#ff8874',v*2-1))
  }
  // Banks of cloud circle the eye in broken concentric bands.
  const eye=floor*.37
  for(let band=5;band>=0;band--){
    const a=w*(.06+.114*band), b=floor*(.02+.056*band)
    ellipse(mid,eye,a,b,['#ffedcc','#ff83ac','#ce3379','#8b2165','#681752','#441849'][band])
    for(let i=0;i<75;i++){
      const angle=.085*i+t*.026*(band%2?1:-1)
      if(i%10>6) continue
      px(mid+a*Math.cos(angle),eye+b*Math.sin(angle),2+i%6,1+(i%3===0?1:0),band>2?'#ad3979':'#ffd5b3')
    }
  }
  // Jagged veins stay lit for a few frames without flashing the sky.
  for(let i=0;i<5;i++){
    const age=(t+i*19)%58
    if(age>13) continue
    const sign=i%2?1:-1
    for(let y=0;y<floor-eye;y++){
      const x=mid+sign*(w*(.13+i*.048)+y*.42+(y%15)*.73+Math.sin(y*.47)*1.8)
      px(x,eye+y,2,1,age<5?'#fff5db':'#ff99be')
      if(y%31<11) px(x-sign*(y%31)*1.6,eye+y,1,1,'#ff9dcc')
    }
  }
  for(let x=0;x<w;x+=2){
    const top=floor*(.84-.07*Math.sin(x*.09)-.025*Math.sin(x*.43))
    px(x,top,2,floor-top+2,'#983967')
    px(x,top,2,1,'#ef6681')
  }
  for(let y=floor;y<h;y+=2) px(0,y,w,2,mix('#933e66','#231635',(y-floor)/Math.max(1,h-floor)))
  const shard=(x:number,y:number,a:number,b:number,sign:number)=>{
    for(let j=0;j<b;j++){
      const u=j/b,k=Math.min(1,u*4.5),edge=x+sign*a*.65*(1-u)
      px(edge-a*k,y-b+j,a*2*k,1,'#2c193f')
      px(edge-a*k,y-b+j,a*k*.68,1,'#602251')
      px(edge+sign*(a*k-1),y-b+j,1+(j%5===0?1:0),1,'#ec5494')
      if(u<.24) px(edge-a*k,y-b+j,a*k*1.35,1,'#af437c')
    }
    px(x-a,y,a*2,2,'#381c46')
  }
  for(let i=0;i<5;i++) for(const sign of [1,-1]){
    const x=sign>0?0:w
    shard(x+sign*(4-i*.7)*w*.046,floor+1+i*h*.039,4+i*1.9,h*(.13+((i*7+(sign+1))%5)*.07),sign)
  }
  for(let i=0;i<90;i++) px(i*37%w,floor+(i*17)%Math.max(1,h-floor),1+i%6,1,i%3?'#4b234a':'#bd4678')
  const altar=(x:number,y:number,rx:number,ry:number)=>{
    ellipse(x,y+4,rx,ry,'#1c1431')
    ellipse(x,y+2,rx,ry,'#9b265f')
    ellipse(x,y,rx,ry,'#ff83ac')
    ellipse(x,y,rx-2,ry-1,'#402345')
    ellipse(x,y,rx*.88,ry*.79,'#c74a7d')
    ellipse(x,y,rx*.83,ry*.7,'#612951')
    for(let i=0;i<22;i++){
      const q=i*2*Math.PI/22
      px(x+rx*.93*Math.cos(q),y+ry*.88*Math.sin(q),2,1,(i+(t>>1))%6?'#d95492':'#fff6c7')
    }
  }
  if(battle){
    for(const p of [lay.foe,lay.me]) altar(p.x,p.y,p.rx*1.22,p.ry)
  }else altar(mid,h*.936,w*.438,h*.067)
  for(let i=0;i<44;i++){
    const y=(h+i*71-(t*(1+i%3)*.55)%h)%h
    const x=i*37%w+Math.sin(i+t*.15)*3
    px(x,y,1,i%4+1,'#f45395')
    px(x,y,1,1,'#ffdbac')
  }
}

export const stormDen=(g:Ctx,v:View,t:number)=>render(g,v,t,false)
export const stormBattle=(g:Ctx,v:View,t:number)=>render(g,v,t,true)
