// Rebuild the missing Gen 5 cycles after import-backs.mjs. Node + pngjs.
// Existing cycles take precedence. Every pose uses its own alpha bounds, palette
// and ground line. Motion is authored in pixel units and sampled without blur.
import './wingbeats.mjs'
import fs from 'node:fs'
import { PNG } from 'pngjs'
import { SPECIES } from '../core/species.ts'
import { spritePath } from '../core/fold.ts'

const backs = JSON.parse(fs.readFileSync('public/battle-art/index.json','utf8'))
const groups = {
  wings: 'pidgeot pinsir aerodactyl salamence dragonite skarmory beedrill latias latios butterfree corviknight charizard',
  float: 'mewtwo alakazam gengar starmie altaria metagross medicham diancie glimmora chandelure chimecho banette orbeetle flapple floette sharpedo',
  canopy: 'venusaur sceptile abomasnow meganium victreebel scovillain rillaboom appletun snorlax',
  coil: 'gyarados steelix rayquaza drampa sandaconda centiskorch',
  armour: 'blastoise aggron camerupt slowbro heracross abomasnow swampert golurk kangaskhan crabominable drednaw kingler lapras garbodor melmetal coalossal copperajah duraludon alcremie',
  stance: 'blaziken feraligatr garchomp machamp hawlucha gallade greninja lopunny excadrill emboar houndoom urshifu grimmsnarl',
}
const rigs = new Map(Object.entries(groups).flatMap(([k,list])=>list.split(' ').map(n=>[n,k])))
const frames = 16
const lift = [0,0,1,1,2,2,2,2,1,1,0,0,0,-1,-1,0]
const bank = [0,-1,-2,-3,-3,-2,-1,0,2,4,5,5,4,3,2,1]
const sway = [0,1,1,2,2,2,1,1,0,-1,-1,-2,-2,-2,-1,-1]
const clamp = x=>Math.max(0,Math.min(1,x))
const duration = {wings:1350, float:2250, canopy:2600, coil:2400, armour:2750, stance:1550, idle:2150}
const atlas = {}
let bytes=0
function cycle(file, rig, back, giant) {
  const original=PNG.sync.read(fs.readFileSync(file))
  if(original.width>96||original.height>96) throw Error('check original size: '+file)
  // Shiny Gyarados ships in a 94x94 cell. Centre without resampling.
  const cell=new PNG({width:96,height:96,fill:true})
  PNG.bitblt(original,cell,0,0,original.width,original.height,Math.floor((96-original.width)/2),Math.floor((96-original.height)/2))
  const data=cell.data
  let top=96,foot=0,left=96,right=0
  const src = new Uint32Array(data.buffer,data.byteOffset,96*96)
  for(let i=0;i<src.length;i++) if(data[4*i+3]){
    const x=i%96,y=Math.floor(i/96)
    top=Math.min(top,y);foot=Math.max(foot,y);left=Math.min(left,x);right=Math.max(right,x)
  }
  const sheet=new PNG({width:96*frames,height:96})
  const dst = new Uint32Array(sheet.data.buffer,sheet.data.byteOffset,sheet.width*96)
  const mid=(left+right)/2, w=(right-left)/2, h=foot-top, sign=back?1:-1
  const aero=rig==='wings'||rig==='float'
  // A little headroom keeps even a tip at y=0 inside the cell.
  const room=Math.min(3,95-foot)
  for(let f=0; f<frames; f++){
    for(let y=0;y<96;y++) {
      const high=clamp((foot-y)/h), up=clamp((high-0.19)*1.9)
      const breathe=Math.min(top,lift[f])
      const wave=sway[(f+Math.floor(4*high))%frames]
      for(let x=0;x<96;x++) {
        const span=clamp((Math.abs(x-mid)/w-0.28)*1.42)
        let dx=0, dy=-breathe*up
        switch(rig) {
          case 'wings': {
            const tip=span*clamp(high*2.6)
            dy=-lift[(f+2)%frames]+tip*bank[f]
            dx=-Math.sign(x-mid)*tip*Math.max(0,bank[f])*0.44
            break
          }
          case 'float':
            dy=-lift[f]*1.55+span*sway[(f+4)%frames]*0.6
            dx=wave*0.56
            break
          case 'canopy':
            dx=wave*clamp((high-0.34)*2.4)
            dy+=span*up*sway[(f+3)%frames]*0.7
            break
          case 'coil':
            dx=wave*up*1.1
            dy=span*up*sway[(f+9)%frames]
            break
          case 'armour':
            dy=-breathe*up*0.56
            dx=sign*up*lift[(f+3)%frames]*0.55
            break
          case 'stance':
            dx=sign*wave*up*0.85
            dy=up*(lift[f]-0.5)
            break
          default:
            dx=sign*wave*up*0.55
        }
        // The giant's storm cloud moves across the crest on its own beat.
        if(giant && high>0.82) dx+=sway[(f+5)%frames]*clamp((high-0.82)*7)
        if(aero) dy=Math.max(-top,Math.min(room,dy))
        else dy=Math.max(-top,dy)
        // If the pose already reaches a border, pin only its outer tips.
        if (right===95 && dx>0) dx*=clamp((95-x)/10)
        if (left===0 && dx<0) dx*=clamp(x/10)
        const u=x-Math.round(dx),v=y-Math.round(dy)
        if(u>=0&&u<96&&v>=0&&v<96&&data[(v*96+u)*4+3])dst[y*sheet.width+f*96+x]=src[v*96+u]
      }
    }
  }
  return PNG.sync.write(sheet,{deflateLevel:9,deflateStrategy:0,filterType:0})
}

for(const form of Object.keys(SPECIES).filter(x=>/-(mega|gmax)/.test(x)).sort()){
  const name=form.split('-')[0], giant=form.endsWith('-gmax')
  const rig=rigs.get(name)??'idle'
  for(const back of [false,true])for(const shiny of ['', '-shiny']){
    const key=form+(back?'-back':'')+shiny
    const supplied=back ? backs[form+shiny]?.[4]===2 : spritePath(form,!!shiny).endsWith('.gif')&&fs.existsSync('.'+spritePath(form,!!shiny))
    if(supplied)continue
    const special=form==='charizard-megay'||(back&&form==='charizard-megax')
    if(!special) {
      const source=back?'public/battle-art/'+form+shiny+'.png':'sprites/static'+shiny+'/'+form+'.png'
      const buf=cycle(source,rig,back,giant)
      fs.writeFileSync('public/poses/'+key+'.png',buf)
      bytes+=buf.length
    }
    atlas[key]=special?1600:duration[rig]
  }
}
fs.writeFileSync('src/world/cycles.ts','// Generated by tools/pose-cycles.mjs. File stem and loop duration in ms.\nexport const cycles: Readonly<Record<string, number>> = '+JSON.stringify(atlas,null,2)+'\n')
console.log(Object.keys(atlas).length,'cycles;',bytes,'bytes plus the six custom Charizard sheets')
