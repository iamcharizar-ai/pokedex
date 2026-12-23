// Additional landmarks on the existing grid. The river is laid down before
// the roads, so a route that crosses water can use a timber bridge.
import type { Ctx } from '../screens/stage.ts'

const rect = (g: Ctx, x: number, y: number, w: number, h: number, c: string) => {
  g.fillStyle = c
  g.fillRect(Math.round(x), Math.round(y), w, h)
}
const stamp = (g: Ctx, x: number, y: number, rows: string[], ink: Record<string, string>) => {
  rows.forEach((row, j) => [...row].forEach((v, i) => {
    if (ink[v]) rect(g, x + i, y + j, 1, 1, ink[v])
  }))
}
const canopy = [
  '....ddd....',
  '..ddllldd..',
  '.dlbblmmd..',
  '.dblmlmlmd.',
  'dlmlmlmmmmd',
  'dllmmmsmssd',
  '.dmmsssssdd',
  '..dssdsdd..',
  '....tt.....',
  '...sssss...',
]
const woods = [
  { b:'#c9ed7b', l:'#87cd53', m:'#4ca54d', s:'#247352', d:'#205a4b', t:'#895634' },
  { b:'#93d589', l:'#50b77b', m:'#30895e', s:'#23625d', d:'#194955', t:'#845632' },
  { b:'#ffefc1', l:'#ffa6af', m:'#ef739a', s:'#b45987', d:'#795078', t:'#754b4a' },
]

const COURSE = [[90,323],[78,343],[80,368],[91,378],[87,398],[68,416],[64,433],[58,451],[43,460],[25,451],[2,467]]
/** The middle of the river, spring to sea, for the ground you walk (over/land.ts). */
export function brookLine(): [number, number][] {
  const out: [number, number][] = []
  for (let i = 1; i < COURSE.length; i++) { const [a, b] = COURSE[i - 1], [x, y] = COURSE[i]; for (let j = 0; j < 48; j++) { const u = j / 48; out.push([a + (x - a) * u + 1.7 * Math.sin(6 * u), b + (y - b) * u]) } }
  return out
}
export function brook(g: Ctx) {
  const wet = new Set<number>()
  // The spring at the foot of the canyon bends around Dewfall and runs to sea.
  for (const [width,c] of [[6,'#548b60'],[5,'#ebdc9c'],[4,'#347fa0'],[3,'#46bed4']] as const) {
    for (let i = 1; i < COURSE.length; i++) {
      const [a,b] = COURSE[i-1], [x,y] = COURSE[i]
      for (let j = 0; j < 48; j++) {
        const u = j/48, xx = Math.round(a+(x-a)*u+1.7*Math.sin(6*u)), yy = Math.round(b+(y-b)*u)
        for (let v=-width; v<=width; v++) {
          const w=Math.round(Math.sqrt(width*width-v*v))
          rect(g,xx-w,yy+v,w*2+1,1,c)
          if (width===4) for(let k=-w;k<=w;k++) wet.add((yy+v)*256+xx+k)
        }
      }
    }
  }
  for(const k of wet) {
    const x=k%256, y=Math.floor(k/256)
    if((x+13*y)%41===0) rect(g,x,y,2,1,'#b2f6ec')
  }
  return (x:number,y:number) => wet.has(Math.round(y)*256+Math.round(x))
}

export function landmarks(g: Ctx) {
  // Small stands of trees, shaped by hand so paths and pins stay readable.
  const grove = (x:number,y:number,n:number,kind=0) => {
    for(let j=0;j<3;j++) for(let i=0;i<n-(j===0?1:0);i++) {
      stamp(g,x+9*i+(j===0?5:j===1?-1:2),y+j*6+((x+i+j*3)%3),canopy,woods[kind===2 ? 2 : (i+j+kind)%2])
    }
  }
  grove(23,404,3,2); grove(52,364,2,2); grove(99,398,3)
  grove(122,426,3); grove(49,465,2,1); grove(112,490,2)
  grove(128,309,3,1); grove(42,269,2,1); grove(78,133,3,1)
  // A striped lighthouse high on the headland, with a lit lantern.
  stamp(g,154,452,[
    '.......d......','.......dr....','.......d.....','......rrr....',
    '.....rrrrr...','....ddddddd..','.....dwyyd...','.....dyyod...',
    '....ddddddd..','.....wwwws...','.....wddws...','.....wwwws...',
    '....rrrrrrs..','....rrrrrrs..','....wwwwwws..','....wwddwws..',
    '...wwwwwwwss.','...rrrrrrrss.','...rrrddrrss.','...wwwddwwss.',
    '..ddddddddddd',
  ],{d:'#344361',r:'#e64949',w:'#fff5cf',y:'#ffe353',o:'#ff8c3a',s:'#a8b1bf'})
  const boat=['.....b....','....wb....','...wwbr...','..wwwbrr..','.wwwwbrrr.','.....b....','bbbbbbbbbb','.dddddddd.','..tttttt..']
  for(const [x,y] of [[7,510],[182,524],[6,59],[178,54]]) {
    stamp(g,x,y,boat,{b:'#754941',w:'#fffcdb',r:'#ff715f',d:'#3d4467',t:'#b9f3fb'})
  }
  // Snow line. The observatory's dome sits just above the last pass.
  stamp(g,107,65,[
    '.........dddd........','.......ddwwwwdd......','.....ddwwwwwwssdd....',
    '....dwwwwwwwsssssd...','...dwwwwwwssssssssd..','..dwwwwwwssssssssssd.',
    '..dwwwwmsssssmsssssd.','..dwwwmsssssmssssssd.','..dddddddddddddddddd.',
    '...ssssssssssssssss..','...wwwwwwwwwwssssss..','...wdwwdwwwdwwdssds..',
    '...wwwwwwwwwwssssss..','...wwwwwdddwwssssss..','...wwwwwdddwwssssss..',
    '..dddddddddddddddddd.',
  ],{d:'#333952',w:'#fffae5',s:'#94a7c3',m:'#5a6c93'})
}
