// Pixel animation source for the supplied Gen 5 poses. Each cell is 96x96.
// node tools/wingbeats.mjs  (pngjs, no external services or art downloads)
import fs from 'node:fs'
import { PNG } from 'pngjs'
const side = 96, count = 16
const wing = [0,-1,-2,-3,-3,-2,-1,1,3,5,6,6,5,4,2,1]
const breath = [0,0,-1,-1,-1,-2,-2,-2,-2,-1,-1,0,0,1,1,0]
const fire = [0,-1,-2,0,1,1,-1,0,2,1,-1,-2,0,2,0,-1]
const weight = n => Math.max(0,Math.min(1,n))
const rgb = (im,i) => im.data.readUIntBE(i*4,3)
const read = p => PNG.sync.read(fs.readFileSync(p))
const src = (back,f,s) => back ? 'public/battle-art/'+f+s+'.png' : 'sprites/static'+s+'/'+f+'.png'
const out = 'public/poses'
fs.mkdirSync(out,{recursive:true})
// The feet stay planted. The wrist leads the wingtip. The tail, breath
// flames and crown each run on different beats, even on the shiny palette.
for (const [form,back] of [['charizard-megax',true],['charizard-megay',true],['charizard-megay',false]]) {
  const X = form.endsWith('x')
  const base = read(src(back,form,''))
  const colours = X ? [0x2996cc,0x73bfe5,0xaadaf2] : back ? [0xe64210,0xf7a510,0xffd610] : [0xe64110,0xf6a410,0xffd510]
  const flame = i => colours.includes(rgb(base,i))
  for (const shiny of ['', '-shiny']) {
    const im=read(src(back,form,shiny)), sheet=new PNG({width:side*count,height:side})
    if (im.width!==side || im.height!==side) throw Error('Unexpected pose size')
    const plot=(t,x,y,i)=>{
      if (x<0||y<0||x>=side||y>=side) return
      im.data.copy(sheet.data,4*(t*side+x+y*sheet.width),4*i,4*i+4)
    }
    for(let t=0;t<count;t++){
      const chest=breath[t], flap=wing[t]
      for(let y=0;y<side;y++) for(let x=0;x<side;x++){
        let dx=0, dy=chest*weight((78-y)/32)
        if (X) {
          // The near wing covers the shoulder, with three long vanes.
          const span=weight((57-x)/45)*weight((68-y)/13)
          dy+=span*flap
          dx+=span*flap*0.34
          if(y>57&&x<36) { dy=weight((36-x)/23)*breath[(t+4)%16]; dx=0 }
        } else if (back) {
          const span=weight((39-x)/35)*weight((73-y)/20)
          dy+=span*flap
          dx+=span*flap*0.54
        } else {
          const span=weight((Math.abs(x-47)-12)/28)*weight((76-y)/18)
          dy+=span*flap
          dx-=Math.sign(x-47)*span*Math.max(0,flap)*0.32
        }
        const u=x-Math.round(dx), v=y-Math.round(dy)
        if(u<0||v<0||u>=side||v>=side) continue
        const i=v*side+u
        if(!im.data[4*i+3]||flame(i)) continue
        plot(t,x,y,i)
      }
      // Redraw the flame tongues independently from their anchor. No
      // interpolation or blended colours between adjacent palette entries.
      for(let y=0;y<side;y++) for(let x=0;x<side;x++){
        const tail=X && x<30, lip=X && x>=78
        const h=weight(((tail?61:lip?37:X?28:back?32:62)-y)/(lip?11:22))
        const phase=(t+(tail?4:lip?10:0))%16
        const dx=Math.round(h*(fire[phase]+Math.sin(0.45*y+Math.PI*t/4)))
        const dy=(tail?breath[(t+4)%16]:chest)+Math.round(h*fire[(phase+3)%16])
        const u=x-dx,v=y-dy
        if(u<0||u>=side||v<0||v>=side)continue
        const i=v*side+u
        if(im.data[i*4+3]&&flame(i))plot(t,x,y,i)
      }
      // Detached embers over the tail and the split blue muzzle flame.
      const anchors=X?[[9,51],[63,21],[69,24]]:back?[[45,20],[50,24]]:[[82,55]]
      anchors.forEach(([x,y],n)=>{
        const p=(t*2+n*5)%16
        const j=Array.from({length:side*side},(_,i)=>i).find(i=>im.data[i*4+3]&&rgb(base,i)===colours[n%2])
        if(j===undefined||p>12)return
        const a=x+(n%2?1:-1)*Math.round(p*0.45)+fire[(t+n)%16], b=y-p
        plot(t,a,b,j);if(p<7)plot(t,a,b-1,j)
      })
    }
    const name=form+(back?'-back':'')+shiny
    fs.writeFileSync(out+'/'+name+'.png',PNG.sync.write(sheet,{deflateLevel:9,deflateStrategy:0,filterType:0}))
    console.log(name, sheet.width, sheet.height)
  }
}
