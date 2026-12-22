// The Frontier's island, painted on its own small grid: seven halls, each a building you would know by its outline alone. What you have done there shows
// on it: lights for the floors reached, a pennant for its trophy, a lantern where a run is waiting. Nothing here is a borrowed picture.
import type { ArenaId } from '../../core/arena.ts'
import { mix, type Ctx } from '../screens/stage.ts'

export const ISLE_W = 132, ISLE_H = 146
/** Where each stands: the middle of its doorstep. */
export const HALL_AT: Record<ArenaId, [number, number]> = { tower: [23, 51], dome: [65, 62], pyramid: [107, 49], palace: [24, 95], factory: [107, 92], pike: [44, 131], arena: [94, 131] }
export interface HallState { open: boolean; /** most floors in one run */ best: number; trophy: 'silver' | 'gold' | null; /** a run stands waiting */ waiting: boolean }
type Px = (x: number, y: number, w: number, h: number, c: string) => void

const PATHS: [ArenaId, ArenaId][] = [['pike', 'arena'], ['pike', 'palace'], ['arena', 'factory'], ['palace', 'dome'], ['factory', 'dome'], ['dome', 'tower'], ['dome', 'pyramid']]
/** How far the land reaches at each height: a coast with bays, never a rectangle. */
const coast = (y: number): [number, number] => { const e = y < 24 ? (24 - y) * 2.6 : y > 134 ? (y - 134) * 3.4 : 0; return [3 + e + Math.sin(y * 0.21) * 3 + Math.sin(y * 0.07 + 2) * 3, ISLE_W - 4 - e + Math.sin(y * 0.17 + 1) * 3 - Math.sin(y * 0.09) * 3] }

export function paintIsle(g: Ctx, t: number, dark: number, at: Record<ArenaId, HallState>): void {
  const night = (c: string) => (dark > 0 ? mix(c, '#141a44', dark * 0.5) : c)
  const px: Px = (x, y, w, h, c) => { g.fillStyle = night(c); g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
  // Reef, breakers and a cut bank beneath the turf. Render back to front so
  // the surf stays below the cliff even while it laps around the coves.
  for (let y=0;y<ISLE_H;y+=2) px(0,y,ISLE_W,2,mix('#309ecf','#144f9e',y/ISLE_H))
  for (let y=10;y<140;y++) {
    const [a,b]=coast(y)
    const surf=2+Math.sin((y+(t>>1))*.45)
    px(a-7,y+6,b-a+14,1,'#209ec3')
    px(a-4,y+6,b-a+8,1,'#43d0cd')
    px(a-surf,y+6,b-a+surf*2,1,'#c5ffff')
  }
  for(let i=0;i<110;i++) {
    const x=(37*i+(t>>2))%136-2, y=i*53%146
    px(x,y,1+i%4,1,i%3?'#89e2ef':'#e0ffff')
  }
  for(let y=12;y<140;y++){
    const [a,b]=coast(y)
    px(a,y+5,b-a,1,'#784c48')
    px(a,y+4,b-a,1,'#be7142')
    px(a,y+2,b-a,2,'#eea557')
    px(a,y,b-a,2,'#ffe49a')
    px(a+2,y,b-a-4,1,'#3a8852')
    px(a+3,y,b-a-6,1,y%8<4?'#8acc61':'#81c25a')
  }
  for(let i=0;i<360;i++) {
    const x=i*79%132,y=14+((i*31+i*i)%123),[a,b]=coast(y)
    if(x>a+4 && x<b-6) px(x,y,2,1,i%3?'#62ad56':'#b9e676')
  }
  // Two rows of cobbles and a sunlit kerb.
  for (const [p,q] of PATHS) {
    const [x0,y0]=HALL_AT[p],[x1,y1]=HALL_AT[q],n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0))
    for (let edge=1;edge>=0;edge--) for(let i=0;i<=n;i++){
      const k=i/n,x=x0+(x1-x0)*k+Math.sin(k*Math.PI)*5,y=y0+3+(y1-y0)*k
      if(edge) px(x-3,y-1,7,6,'#ac8c5b')
      else {
        px(x-2,y,5,4,i%6<3?'#f7d494':'#ffe3a3')
        if(i%4===0) px(x-1,y+1,2,1,'#e3af71')
      }
    }
  }
  // A little lighthouse past the dome. The beacon glints against the sea.
  px(56,26,21,3,'#539650'); px(61,12,10,15,'#aa5555')
  px(61,15,7,6,'#fff6d1'); px(68,15,3,6,'#c5c2be')
  px(63,23,3,4,'#613544'); px(59,11,14,2,'#433754')
  px(62,6,8,5,'#a34b39'); px(63,7,6,4,t%22<6?'#fff9c5':'#ffc64a')
  px(60,5,12,2,'#d24b37'); px(62,4,8,1,'#ff9968'); px(64,2,4,2,'#5c354b')
  for (const [x,y] of [[34,25],[43,22],[55,20],[80,22],[86,20],[95,26],[41,32],[50,34],[57,32],[76,33],[84,31],[36,41],[46,39],[9,65],[121,61],[47,93],[83,92],[64,94],[13,112],[20,111],[117,112],[12,124],[25,118],[71,119],[120,126],[67,132]]) {
    px(x-5,y-1,11,2,'#469457');px(x-1,y-4,2,4,'#693843')
    for(let j=0;j<3;j++){
      const r=5-j,h=y-5-j*3
      px(x-r,h,2*r,2,'#195955');px(x-r+1,h-2,2*r-2,3,'#248055')
      px(x-r+1,h-2,r-1,2,'#51b956');px(x-r+2,h-3,r-2,1,'#9bdd64')
    }
    px(x-1,y-15,2,2,'#c5e765')
    px(x-5,y+2,1,1,'#fff9bd');px(x-3,y+1,1,1,'#ff7573')
  }
  // Reflecting pool at the heart of the three paths.
  for(let i=-6;i<=6;i++){
    const r=Math.round(12*Math.sqrt(1-(i/6.5)**2))
    px(66-r,84+i,2*r,1,'#916550');px(66-r,82+i,2*r,1,'#fff3cf')
    if(Math.abs(i)<=4) px(69-r,82+i,2*r-6,1,i<0?'#299fbd':'#5cded9')
  }
  px(64,75,4,8,'#a3a2b5');px(64,76,2,6,'#f7f4e9')
  px(61,75,10,2,'#fff5d4');px(65,70,2,5,'#82edfe')
  for(let x=-7;x<=7;x++){
    const y=72+x*x*.2
    if(x%3 || t%4<2) px(66+x,y,1,2,'#e1ffff')
  }
  for (const id of ['tower', 'pyramid', 'dome', 'factory', 'palace', 'pike', 'arena'] as ArenaId[]) {
    const [x, y] = HALL_AT[id], s = at[id]
    // a hall not open yet is there to be seen, grey behind its gate
    const c = (h: string) => (s.open ? h : mix(h, '#7d8294', 0.72))
    const p: Px = (dx, dy, w, h, k) => px(x + dx, y + dy, w, h, c(k))
    const lit = (i: number) => (s.open && i < s.best ? '#ffe27a' : '#33405e')
    const width = id === 'tower' ? 14 : 19
    p(-width,3,width*2+1,2,'#4d8049')
    p(-width,1,width*2+1,3,'#756580')
    p(-width,1,width*2+1,1,'#fff2ce')
    for(let i=-width+1;i<width;i+=4) p(i,2,3,1,'#baa7a1')
    HALLS[id](p, lit, t, s.open)
    // Warm windows and enamel trim, clear of the seven progress lamps.
    if(id==='tower') for(let i=0;i<7;i++){
      const w=9-Math.floor(i*.8)
      p(-w,-11-i*5,w*2+1,1,'#f3f4ff')
      p(-2,-8-i*5,5,1,'#7187bd')
      if(i<4) for(const x of [-w+2,w-3]) p(x,-10-i*5,2,2,'#6799cd')
    }
    if(id==='pyramid') for(let i=0;i<7;i++){
      p(-17+i*2,-5-i*3,13-i*2,1,'#d0984a')
      p(4,-5-i*3,14-i*2,1,'#946235')
    }
    if(id==='palace'){
      p(-9,-23,19,1,'#9e4563');p(-2,-27,5,4,'#ffd369');p(-1,-26,3,2,'#fffcce')
    }
    if(id==='dome'){
      p(-6,-20,5,2,'#edfffa');p(-8,-18,3,2,'#edfffa')
      p(-19,-9,39,1,'#2f6a77');p(-19,-8,39,1,'#90c4df')
    }
    if(id==='arena') for(const x of [-17,12]) {
      p(x,-11,5,6,'#922634');p(x,-10,5,4,'#ed6a35');p(x+1,-10,2,4,'#ffe688')
    }
    if(id==='factory') for(const x of [-14,-7]) p(x,-21,5,2,'#e9b48c')
    if(id==='pike') for(let i=0;i<4;i++) p(9,-20+i*3,3,1,'#cb95ea')
    if (!s.open) { for (let i = -9; i <= 9; i += 3) px(x + i, y - 4, 1, 6, '#4a4f63'); px(x - 10, y - 3, 21, 1, '#6c7288') }
    const top = TOPS[id]
    if (s.trophy) { const col = s.trophy === 'gold' ? '#ffd23f' : '#e6edf7', w = (t >> 2) % 4; px(x + top[0], y + top[1] - (id === 'tower' ? 5 : 9), 1, 10, '#4a3a2a'); px(x + top[0] + 1, y + top[1] - (id === 'tower' ? 5 : 9), 7, 2, col); px(x + top[0] + 1, y + top[1] - (id === 'tower' ? 3 : 7), w % 2 ? 6 : 7, 2, mix(col, '#8a6a2a', 0.25)); px(x + top[0] + 1, y + top[1] - (id === 'tower' ? 1 : 5), w < 2 ? 4 : 5, 1, col) }
    if (s.waiting) { const on = t % 8 < 5; px(x - 14, y - 6, 1, 8, '#4a3a2a'); px(x - 16, y - 10, 5, 5, on ? '#ff7a3a' : '#c94f22'); px(x - 15, y - 9, 3, 3, on ? '#fff2b0' : '#ffb35a') }
  }
}
/** The highest point of each, where its pennant flies. */
const TOPS: Record<ArenaId, [number, number]> = { tower: [0, -46], dome: [0, -24], pyramid: [0, -29], palace: [0, -30], factory: [-12, -30], pike: [10, -30], arena: [0, -26] }

const HALLS: Record<ArenaId, (p: Px, lit: (i: number) => string, t: number, open: boolean) => void> = {
  // seven storeys, each a little narrower, a window to a floor
  tower: (p, lit) => {
    p(-13, -4, 27, 5, '#8d93b4'); p(-11, -6, 23, 2, '#c9cde6')
    for (let i = 0; i < 7; i++) { const w = 9 - Math.floor(i * 0.8), y = -11 - i * 5; p(-w, y, w * 2 + 1, 5, i % 2 ? '#b9bfe0' : '#a7aed6'); p(-w, y, 2, 5, '#dfe3f7'); p(w - 1, y, 2, 5, '#7a82ad'); p(-w - 1, y + 4, w * 2 + 3, 1, '#5c638e'); p(-2, y + 1, 5, 2, lit(i)) }
    p(-4, -44, 9, 3, '#e8b23c'); p(-1, -47, 3, 3, '#ffd86a'); p(-3, -3, 7, 4, '#39406a'); p(-2, -2, 5, 3, '#ffcf6b')
  },
  // a great shell, ribbed, with a ring of lamps
  dome: (p, lit) => {
    for (let i = 0; i < 15; i++) { const w = Math.round(Math.sqrt(1 - ((i + 0.5) / 15) ** 2) * 19); p(-w, -8 - i, w * 2 + 1, 1, i > 11 ? '#c4fff2' : '#4fc3b4'); p(-w, -8 - i, Math.max(1, Math.round(w * 0.35)), 1, '#8ce9da'); p(Math.round(w * 0.62), -8 - i, w - Math.round(w * 0.62) + 1, 1, '#2f978d') }
    for (const x of [-9, 0, 9]) for (let i = 0; i < 12; i++) p(x === 0 ? 0 : Math.round(x * Math.sqrt(1 - ((i + 0.5) / 15) ** 2)), -8 - i, 1, 1, '#24786f')
    p(-20, -8, 41, 9, '#e9eef2'); p(-20, -1, 41, 2, '#a9b5c2'); for (let i = 0; i < 7; i++) p(-17 + i * 6 - (i > 3 ? 2 : 0), -6, 3, 2, lit(i)); p(-4, -5, 9, 6, '#24524d'); p(-3, -4, 7, 5, '#ffcf6b')
  },
  // steps of sandstone, and a light in the eye of it
  pyramid: (p, lit, t, open) => {
    for (let i = 0; i < 9; i++) { const w = 20 - i * 2; p(-w, -3 - i * 3, w * 2 + 1, 4, '#e0b765'); p(-w, -3 - i * 3, w, 1, '#f8dc97'); p(4, -3 - i * 3, w - 3, 4, '#b98d43') }
    p(-1, -30, 3, 2, '#fff0b5'); for (let i = 0; i < 7; i++) p(-1, -6 - i * 3, 3, 1, lit(i)); p(-4, -3, 9, 4, '#5a3d1c'); p(-2, -2, 5, 3, '#1e140a'); p(-20, -2, 2, 3, '#8a6a33'); p(19, -2, 2, 3, '#8a6a33')
    if (open && t % 6 < 4) { p(-20, -4, 2, 2, '#ff9a3a'); p(19, -4, 2, 2, '#ff9a3a') }
  },
  // white columns under a rose roof
  palace: (p, lit) => {
    p(-18, -1, 37, 2, '#cfc3d8'); p(-16, -3, 33, 2, '#efe7f4'); p(-14, -17, 29, 14, '#8a5f8f'); for (let i = 0; i < 6; i++) { p(-14 + i * 5, -17, 3, 14, '#fbf5ff'); p(-12 + i * 5, -17, 1, 14, '#cbb9d6') }
    for (let i = 0; i < 7; i++) p(-12 + i * 4, -19, 2, 1, lit(i)); p(-17, -21, 35, 2, '#f2d36b'); for (let i = 0; i < 9; i++) p(-16 + i * 2, -22 - i, 33 - i * 4, 1, i % 2 ? '#d95f8c' : '#ea7aa3'); p(-3, -11, 7, 8, '#4b2a52'); p(-2, -10, 5, 7, '#ffcf6b')
  },
  // brick, a saw-toothed roof, three chimneys and what comes out of them
  factory: (p, lit, t, open) => {
    p(-18, -14, 37, 15, '#a5604b'); for (let y = -13; y < 0; y += 3) for (let x = -17 + ((y & 1) * 2); x < 18; x += 5) p(x, y, 3, 1, '#bd7660')
    for (let i = 0; i < 4; i++) { for (let j = 0; j < 5; j++) p(-18 + i * 9 + j, -15 - j, 9 - j, 1, '#6e7a8c'); p(-18 + i * 9 + 7, -19, 2, 5, '#b9e2f2') }
    for (const [i, x] of [-14, -7].entries()) { p(x, -30 + i * 4, 5, 16 - i * 4, '#7c4536'); p(x, -30 + i * 4, 5, 2, '#d9d2c5'); if (open) for (let k = 0; k < 3; k++) { const r = ((t >> 1) + k * 5 + i * 3) % 15; p(x + 1 + Math.round(Math.sin(r + i) * 1.4) + (r >> 2), -31 + i * 4 - r, 2 + (r >> 2), 2, r > 9 ? '#d7dbe4' : '#f3f5f8') } }
    for (let i = 0; i < 7; i++) p(-16 + i * 5, -10, 3, 3, lit(i)); p(6, -6, 9, 7, '#39424f'); for (let y = -5; y < 1; y += 2) p(7, y, 7, 1, '#717d8d')
  },
  // a hall that is a snake: its coils are the rooms, its open mouth the door
  pike: (p, lit, t) => {
    for (let i = 0; i < 7; i++) { const x = -18 + i * 4, h = 7 + Math.round(Math.sin(i * 1.5) * 3); p(x, -h - 3, 5, h + 4, i % 2 ? '#8a5bb8' : '#7a4aa8'); p(x, -h - 3, 5, 2, '#b690dd'); p(x, -2, 5, 3, '#e8d38a'); p(x + 1, -h + 1, 2, 2, lit(i)) }
    p(8, -26, 5, 24, '#7a4aa8'); p(8, -26, 2, 24, '#b690dd'); p(11, -22, 2, 22, '#e8d38a'); p(4, -31, 14, 7, '#8a5bb8'); p(4, -31, 14, 2, '#b690dd'); p(3, -28, 1, 3, '#8a5bb8'); p(14, -29, 2, 2, '#ffe24a'); p(15, -29, 1, 2, '#33203f'); p(6, -29, 2, 2, '#ffe24a')
    if (t % 16 < 5) { p(10, -24, 2, 3, '#ff5a6e'); p(9, -21, 1, 1, '#ff5a6e'); p(12, -21, 1, 1, '#ff5a6e') } p(5, -5, 12, 6, '#3a2350'); p(6, -4, 10, 5, '#120a1c'); p(7, -4, 1, 2, '#ffffff'); p(14, -4, 1, 2, '#ffffff')
  },
  // a dojo: red posts, a great curved roof, a drum at each side
  arena: (p, lit) => {
    p(-19, -1, 39, 2, '#8b8f9b'); p(-15, -11, 31, 11, '#f4ead2'); for (const x of [-15, -8, 6, 13]) p(x, -11, 3, 11, '#c23b2e'); for (let i = 0; i < 7; i++) p(-13 + i * 4, -13, 3, 1, lit(i))
    for (let i = 0; i < 5; i++) p(-21 + i * 2, -14 - i, 43 - i * 4, 1, i ? '#3b4663' : '#2a324b'); p(-22, -16, 3, 2, '#2a324b'); p(20, -16, 3, 2, '#2a324b'); p(-9, -21, 19, 2, '#f4ead2'); for (let i = 0; i < 4; i++) p(-14 + i * 2, -22 - i, 29 - i * 4, 1, '#3b4663'); p(-5, -26, 11, 1, '#e8b23c')
    p(-4, -9, 9, 9, '#5a2a20'); p(-3, -8, 7, 8, '#ffcf6b'); for (const x of [-20, 17]) { p(x, -6, 4, 6, '#a5402f'); p(x, -5, 4, 1, '#f4ead2') }
  },
}
