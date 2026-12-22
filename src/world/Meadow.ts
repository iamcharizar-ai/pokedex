import { mix, type Ctx } from '../screens/stage.ts'
import { kitFor, sky, toned } from './scenes/kit.ts'
import type { View } from './Place.tsx'

// The same valley from camp and the party clearing. The horizon follows the
// characters' feet. Keep the static painting offscreen between animation ticks.
export function meadow() {
  let canvas:HTMLCanvasElement|undefined, key=''
  return (g:Ctx,v:View,t:number)=>{
    const {w,h,lay,dark}=v, warm=v.warm??0, lit=(c:string)=>toned(c,dark,warm), y=lay.horizon, mx=Math.round(w*.76), my=y-25
    const stamp=[w,h,y,Math.round(dark*12),Math.round(warm*8)].join('/')
    if(!canvas || key!==stamp){
      canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
      const c=canvas.getContext('2d')!
      const r=(a:number,b:number,l:number,d:number,col:string)=>{
        c.fillStyle=lit(col);c.fillRect(Math.floor(a),Math.floor(b),Math.ceil(l),Math.ceil(d))
      }
      const blot=(x:number,z:number,a:number,b:number,col:string)=>{
        for(let j=-b;j<=b;j++){
          const q=Math.round(a*Math.sqrt(1-j*j/(b*b)))
          r(x-q,z+j,2*q+1,1,col)
        }
      }
      let state=998
      const random=(max:number)=>{state=state*16807%2147483647;return Math.floor(state/2147483647*max)}
      sky(kitFor(c,v,998),{noon:['#327dc7','#4093da','#55b4ea','#70cafa','#9ce0ff','#bdefff','#fff6d2']},[.34,.5])
      for(let i=0;i<16;i++){
        const x=random(w),z=random(Math.max(y-18,1))
        for(let j=0;j<4;j++)blot(x+j*5,z,5,2+random(5),'#fffdef')
        r(x-5,z+1,26,3,'#d1edfb');r(x+2,z+4,11,1,'#efffff')
      }
      for(let x=0;x<w;x++){
        const a=Math.floor(y*.67+Math.sin(x*.037)*9+Math.sin(x*.18)*2+random(3))
        r(x,a,1,y-a,'#85aaca')
        if(a<y*.64)r(x,a,1,random(6)+2,'#e9f5ff')
        const b=y*.8+Math.sin(x*.066)*6+random(3)
        r(x,b,1,y-b+1,'#50889b')
        r(x,y-8+Math.sin(x*.08)*3-random(5),1,20,'#397372')
      }
      // Distant red roofs, chimneys and the mill
      const panes:[number,number][]=[]
      for(const x of [w*.36,w*.47,w*.54,w*.88]){
        const z=y-11-random(4)
        panes.push([x+3,z+4])
        r(x,z,12,11,'#f8df9e');r(x+8,z,4,11,'#bc7f63');r(x+3,z+4,3,5,'#554953')
        r(x+9,z-7,2,7,'#a76253')
        for(let j=0;j<5;j++)r(x+2-j,z-4+j,8+j*2,1,j===4?'#84384a':'#e8674a')
      }
      for(let j=0;j<23;j++){
        const a=6+Math.floor(j/6)
        r(mx-a,my+j,2*a,1,'#ba7559');r(mx-a+1,my+j,Math.floor(1.3*a),1,'#ffe6ae')
      }
      for(let j=0;j<=9;j++){r(mx-j,my-8+j,j*2+1,1,'#a83743');r(mx-j,my-8+j,j,1,'#f56c4d')}
      r(mx-3,my+8,3,5,'#505171');r(mx-2,my+10,1,2,'#ffe699')
      // Field, low stone walls, broken sunlight and drifting flower beds
      for(let j=y-3;j<h;j++){
        const f=(j-y)/(h-y)
        r(0,j,w,1,mix('#b9dc6a','#478856',Math.max(0,f)))
        for(let i=0;i<5;i++)r(random(w),j,random(20)+3,1,random(2)?'#39734b20':'#ffff9122')
      }
      for(let i=0;i<85;i++){
        const x=random(w),z=y-2-random(4)
        if(Math.abs(x-w*.62)>8){blot(x,z,5,4,'#397745');blot(x-1,z-2,4,2,'#72aa44')}
      }
      for(let x=5;x<w;x+=15){
        if(Math.abs(x-w*.62)<15)continue
        r(x,y-6,3,10,'#845048');r(x,y-6,2,8,'#d2975d')
        r(x,y-4,15,3,'#804341');r(x,y-4,15,2,'#e8b875')
      }
      // Brook on the east bank and a narrow plank bridge
      const river=(z:number)=>Math.round(w*(.91+.11*Math.sin(z*.044)+.05*Math.cos(z*.09)))
      for(let j=0;j<h-y;j++){
        const a=river(j),b=Math.floor(2+j*.09)
        r(a-b-3,y+j,2*b+6,1,'#41824c')
        r(a-b-1,y+j,2*b+2,1,'#e2ca86')
        r(a-b,y+j,2*b,1,'#348db1')
        r(a-b+1,y+j,Math.max(1,b*2-4),1,j%3?'#4fc6d6':'#60dcdf')
        if(j%4===0)r(a-random(b),y+j,3,1,'#ecffff')
      }
      const bridge=Math.round((h-y)*.45)
      for(let j=0;j<7;j++){
        const x=river(bridge),z=y+bridge+j*3
        r(x-25,z,50,3,'#713e36');r(x-25,z,50,2,'#db995e');r(x-23,z,45,1,'#f6c37d')
      }
      for(let i=0;i<w*3;i++){
        const x=random(w),j=random(Math.max(1,h-y)),z=y+j
        if(Math.abs(x-river(j))<j*.09+5||Math.abs(j-bridge-8)<12&&Math.abs(x-river(bridge))<28)continue
        r(x,z,2,1,'#418552');r(x+2,z-1,1,1,'#598d39')
        if(i%5===0){r(x,z-2,3,2,['#fffce2','#ffa4ad','#ffe775','#ebbadb'][i%4]);r(x+1,z-3,1,2,'#fff5cc')}
      }
      // A great oak framing the left bank
      const oak=(x:number,z:number,size:number)=>{
        for(let j=0;j<size;j++){
          const b=Math.round(4+Math.sin(j*.13)*2+Math.pow(j/size,8)*7)
          r(x-b,z-size+j,2*b,1,'#4c393b');r(x,z-size+j,b-1,1,'#955335')
        }
        for(let i=0;i<44;i++){
          const a=x+random(56)-25,b=z-size+random(24)-13
          blot(a,b,13,11,'#164852');blot(a,b-4,12,9,'#217257')
          blot(a+2,b-7,10,6,'#3e994d');blot(a+3,b-10,6,3,'#86bc4d')
          for(let j=0;j<5;j++)r(a+random(16)-8,b-random(12),2,1,'#abd458')
        }
      }
      oak(3,y+18,Math.round(y*.42)+15);oak(w+23,y+14,Math.round(y*.51))
      // after dark there is somebody home: lamps in the far windows and in the mill
      if(dark>.4){
        const lamp=(a:number,b:number,l:number,d:number)=>{c.fillStyle='#ffd98a';c.fillRect(Math.round(a),Math.round(b),l,d)}
        for(const [a,b] of panes){c.fillStyle='#ffb84a40';c.fillRect(Math.floor(a)-2,Math.floor(b)-2,7,7);lamp(Math.floor(a),Math.floor(b),3,3)}
        lamp(mx-2,my+9,3,3)
      }
      key=stamp
    }
    ;(g as CanvasRenderingContext2D).drawImage(canvas,0,0)
    for(let i=0;i<4;i++){
      const a=t*.036+i*Math.PI/2,s=Math.sin(a),c=Math.cos(a)
      for(let j=1;j<=18;j++){
        for(let k=0;k<(j>4?4:1);k++){
          g.fillStyle=lit(k===0||j===18?'#593848':k===1?'#e39456':'#fff0bb')
          g.fillRect(Math.round(mx+s*j+c*k),Math.round(my+c*j-s*k),2,2)
        }
      }
    }
    g.fillStyle=lit('#864147');g.fillRect(mx-2,my-2,5,5)
    g.fillStyle=lit('#ffe7a7');g.fillRect(mx-1,my-1,2,2)
    for(let j=0;j<12;j++){
      g.fillStyle=dark>.45?'#ffff91':'#fffaca'
      g.fillRect((j*77+Math.floor(t*.6))%w,Math.floor(y+12+j*5+Math.sin(t*.21+j)*8),1,1)
    }
  }
}
