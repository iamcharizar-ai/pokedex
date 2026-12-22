import { useEffect, useRef } from 'react'
import { rng } from '../../core/economy.ts'
import { mix, type Ctx } from '../screens/stage.ts'

// Moon over the ruins. The key list remains ordinary scrolling content.
export function moonrise(g:Ctx,w:number,h:number,t:number) {
  const random=rng('silver-pass')
  const r=(x:number,y:number,a:number,b:number,c:string)=>{
    g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),Math.ceil(a),Math.ceil(b))
  }
  const disc=(x:number,y:number,a:number,col:string)=>{
    for(let j=-a;j<=a;j++){const d=Math.round(Math.sqrt(a*a-j*j));r(x-d,y+j,d*2+1,1,col)}
  }
  for(let j=0;j<18;j++)r(0,j*h/18,w,h/18+1,mix('#171335','#985ca4',j/17))
  for(let j=0;j<98;j++){
    const x=random()*w,y=random()*.76*h
    r(x,y,1,1,'#d8ceff')
    if((j*13+t)%97<4){r(x-1,y,3,1,'#fffce7');r(x,y-1,1,3,'#fffce7')}
  }
  const x=w*.71, y=h*.4
  for(let i=5;i>0;i--)disc(x,y,13+4*i,'#e9dbff10')
  disc(x,y,13,'#f1ceab');disc(x,y,12,'#fff4cd')
  disc(x+4,y-6,3,'#efdbbc');disc(x+7,y-2,2,'#efdbbc')
  for(let i=0;i<12;i++)r((i*47+Math.floor(t/3))%(w+50)-45,h*.44+i*2,15+i,1+i%2,'#eab8e755')
  for(let j=0;j<w;j++){
    const p=h*.73+Math.sin(j*.08)*4+Math.sin(j*.175)*2+random()*3
    r(j,p,1,h,'#564383');r(j,p+6+Math.cos(j*.14)*4,1,h,'#382867')
    r(j,h*.91+Math.sin(j*.11)*2+random()*3,1,h,'#151735')
  }
  for(const [a,b] of [[.02,.48],[.12,.65],[.25,.53],[.8,.64],[.91,.32],[.99,.21]]){
    const u=w*a,v=h*b
    r(u,v,7,h,'#181637');r(u+5,v,2,h,'#312156')
    r(u-2,v,11,3,'#221846');r(u-2,v,11,1,'#ae7db0')
    for(let i=0;i<4;i++)r(u,v+i*8,7,1,'#100f2d')
    if(a>.8)r(u+2,v+8,2,3,'#ffdfbc')
  }
  for(let i=0;i<22;i++)r(i*13,h-6+random()*5,15,5,'#100f2d')
}
export function Moonrise(){
  const canvas=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const g=canvas.current?.getContext('2d')
    if(!g)return
    let t=0
    moonrise(g,200,66,t)
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    const id=setInterval(()=>{if(!document.hidden&&!motion.matches)moonrise(g,200,66,++t)},180)
    return ()=>clearInterval(id)
  },[])
  return <canvas className="moonrise" ref={canvas} width={200} height={66} aria-hidden/>
}
