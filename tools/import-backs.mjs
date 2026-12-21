// Import only roster entries from a supplied local sprite library. No downloads.
// Usage from the project root: node tools/import-backs.mjs <folder containing gen5-back>
import fs from 'node:fs'
import path from 'node:path'
import { PNG } from 'pngjs'
import { SPECIES } from '../core/species.ts'
const root = process.argv[2]
if (!root || !fs.existsSync(path.join(root,'gen5-back'))) throw new Error('Expected gen5-back')
const dest = 'public/battle-art'
fs.mkdirSync(dest,{recursive:true})
const table = {}
let count = 0, animated = 0, bytes = 0
function put(src,file) {
  const target = path.join(dest,file)
  fs.copyFileSync(src,target)
  bytes += fs.statSync(src).size
}
for (const shiny of ['', '-shiny']) {
  for (const form of Object.keys(SPECIES)) {
    const key = form+shiny
    const source = path.join(root,'gen5-back'+shiny,form+'.png')
    const gif = path.join(root,'ani-back'+shiny,form+'.gif')
    if (!fs.existsSync(source)) continue
    const {data,width,height} = PNG.sync.read(fs.readFileSync(source))
    let l=width,t=height,r=0,b=0
    for(let y=0;y<height;y++) for(let x=0;x<width;x++) {
      if(data[(y*width+x)*4+3]<25) continue
      l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1)
    }
    if(r<=l || b<=t) continue
    put(source,key+'.png')
    count++
    const cap = /-(mega|gmax)/.test(form) ? 130000 : 22000
    const animate = fs.existsSync(gif) && fs.statSync(gif).size<=cap
    if (animate) { put(gif,key+'.gif'); animated++ }
    table[key]=[l,t,r,b,Number(animate)]
  }
}
for(const name of ['anabel','noland','greta','spenser','tucker','lucy','brandon']) {
  put(path.join(root,'trainers',name+'-gen3.png'),'brain-'+name+'.png')
}
fs.writeFileSync(path.join(dest,'index.json'),JSON.stringify(table))
console.log({count,animated,bytes,total:Object.keys(SPECIES).length*2,example:table.persian})

