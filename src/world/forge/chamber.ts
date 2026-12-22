// The room the Forge is in, painted once on its own pixel grid: old stone, a vault, and a fire somewhere below in the colour of the stone on the pedestal.
import { rng } from '../../../core/economy.ts'
import { mix, type Ctx } from '../../screens/stage.ts'

export function paintChamber(g: Ctx, w: number, h: number, hue: string): void {
  const r = rng('chamber'), floor = Math.round(h * 0.6), deep = '#0d0a16', stone = '#2c2536', lit = mix('#4a3d52', hue, 0.22)
  const rect = (x: number, y: number, a: number, b: number, c: string) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)) }
  rect(0, 0, w, h, deep)
  // the wall: courses of stone, warmer and lighter toward the middle where the light is
  for (let y = 0, row = 0; y < floor; y += 9, row++) for (let x = -(row % 2) * 9; x < w; ) {
    const len = 14 + Math.floor(r() * 9), near = Math.max(0, 1 - Math.hypot((x + len / 2 - w / 2) / (w * 0.62), (y - floor * 0.62) / (floor * 0.9))), c = mix(mix(deep, stone, 0.35 + near * 0.65), lit, near * 0.75 * (0.7 + r() * 0.3))
    rect(x, y, len - 1, 8, c); rect(x, y, len - 1, 1, mix(c, '#ffffff', 0.08)); rect(x, y + 7, len - 1, 1, mix(c, '#000000', 0.3))
    if (r() < 0.14) rect(x + 3 + r() * 6, y + 2, 1, 4, mix(c, '#000000', 0.45))
    x += len
  }
  // an arch at the back, open onto the glow
  const cx = Math.round(w / 2), half = Math.round(Math.min(w * 0.31, 44)), top = Math.round(floor * 0.12)
  for (let y = top; y < floor; y++) {
    const in_ = y - top < half ? Math.round(Math.sqrt(half * half - (half - (y - top)) ** 2)) : half, d = (y - top) / (floor - top)
    rect(cx - in_ - 4, y, 4, 1, mix(stone, '#ffffff', 0.12)); rect(cx + in_, y, 4, 1, mix(stone, '#000000', 0.25))
    rect(cx - in_, y, in_ * 2, 1, mix(mix('#120c20', hue, 0.12), hue, d * d * 0.55))
  }
  // The back of the chamber is a stained-glass furnace. The lead lines
  // continue round the arch while the partner stands in front of the glass.
  const brass='#c68d4d', lip='#ffdb8c', shade='#462e41'
  for(let y=top;y<floor;y++){
    const span=y-top<half?Math.round(Math.sqrt(half*half-(half-y+top)**2)):half
    for(let x=-span;x<span;x++){
      const u=Math.abs(x),z=y+Math.round(Math.cos(u*.07)*3)
      if((z+u)%18===0 || (z-u+18)%18===0) rect(cx+x,y,1,1,mix('#280e29',hue,.19))
      else if((Math.floor((z+u)/18)+Math.floor((z-u)/18))%2===0) rect(cx+x,y,1,1,mix('#662242',hue,.14+.52*(y-top)/(floor-top)))
    }
    for(const side of [-1,1]){
      const x=cx+side*(span+2)
      rect(x-2,y,5,1,shade)
      rect(x-1,y,3,1,y%7===0?'#6b4450':brass)
      rect(x-1,y,1,1,lip)
    }
  }
  for(let i=0;i<3;i++){
    rect(cx-half-4-i*2,floor-2-i*3,half*2+8+i*4,3,'#362034')
    rect(cx-half-4-i*2,floor-2-i*3,half*2+8+i*4,1,i===2?lip:'#9d6745')
  }
  for(const side of [-1,1]){
    const x=cx+side*(half+3)
    const cap=Math.min(floor-8,top+half)
    rect(x-4,cap,9,floor-cap,'#402f49')
    rect(x-3,cap,2,floor-cap,'#6d5261')
    rect(x+2,cap,1,floor-cap,'#9e6752')
    for(const y of [cap-4,cap,floor-6]){
      rect(x-6,y,13,4,'#593c44');rect(x-6,y,13,1,lip);rect(x-5,y+1,11,1,brass)
    }
    const pennant=cx+side*Math.round(w*.42)
    for(let j=-6;j<=6;j++){
      const drop=Math.floor(floor*.36)-Math.abs(j)
      rect(pennant+j,0,1,drop,Math.abs(j)===6?brass:mix('#361331',hue,.37))
      rect(pennant+j,drop-2,1,2,lip)
    }
    for(let i=-4;i<5;i++){
      const edge=4-Math.abs(i)
      rect(pennant-edge,floor*.15+i,edge*2+1,1,lip)
      if(edge>1)rect(pennant-edge+1,floor*.15+i,edge*2-1,1,shade)
    }
  }
  // the floor, in rings of light round the altar
  for (let y = floor; y < h; y++) { const d = (y - floor) / (h - floor); rect(0, y, w, 1, mix(mix('#241c2c', hue, 0.1), deep, d * 0.55)); if ((y - floor) % 6 === 5) rect(0, y, w, 1, mix('#17111f', deep, d * 0.5)) }
  for (let y = floor; y < h; y++) { const d = (y - (floor + (h - floor) * 0.52)) / ((h - floor) * 0.62), a = 1 - d * d; if (a > 0) { g.globalAlpha = 0.16; const s = Math.sqrt(a) * w * 0.55; rect(cx - s, y, s * 2, 1, hue); g.globalAlpha = 1 } }
  // two lamps
  for (const side of [-1, 1]) {
    const x = cx + side * Math.round(w * 0.42), y = Math.round(floor * 0.46)
    for (const [k, a] of [[13, 0.1], [9, 0.14], [5, 0.24]] as const) { g.globalAlpha = a; for (let j = -k; j <= k; j++) { const s = Math.sqrt(k * k - j * j); rect(x - s, y + j, s * 2, 1, hue) } g.globalAlpha = 1 }
    rect(x-4,y+4,9,1,lip);rect(x-2,y+5,5,8,brass)
    for(let j=0;j<5;j++){
      rect(x-5+j,y-6+j,1,6, mix('#ed532f',hue,.48))
      rect(x+5-j,y-6+j,1,6, mix('#ed532f',hue,.48))
    }
    rect(x-1,y-8,2,4,lip);rect(x+2,y-10,1,2,hue)
    rect(x - 3, y + 3, 7, 2, '#6b5138'); rect(x - 1, y + 5, 3, 7, '#4a3726'); rect(x - 2, y - 2, 5, 5, hue); rect(x - 1, y - 4, 3, 4, mix(hue, '#ffffff', 0.45)); rect(x, y - 1, 1, 3, '#fffbe6')
  }
}
