import { mix, type Ctx } from '../screens/stage.ts'

// Sunset on the pass. The lamps and fireflies move within the picture;
// the live requirement and return button stay in the dialog below it.
export function gate(g:Ctx,w:number,h:number,t:number) {
  const px=(x:number,y:number,a:number,b:number,c:string)=>{
    g.fillStyle=c
    g.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b))
  }
  const cx=Math.floor(w/2), cy=Math.floor(h*.59)
  for(let y=0;y<h;y++) px(0,y,w,1,mix('#4a498e','#ffc079',Math.min(1,y/(cy+1))))
  for(let i=0;i<27;i++) {
    const x=(i*37+w+(t>>2))%(w+24)-20
    px(x,i*23%Math.max(1,cy-10),i%3===0?17:9,1,'#f5acc0')
  }
  const r=Math.round(h*.145)
  for(let i=-r;i<=r;i++){
    const d=Math.round(Math.sqrt(r*r-i*i))
    px(cx-d,cy-r+i,d*2+1,1,'#fff7c6')
  }
  for(let x=0;x<w;x+=2){
    const rise=Math.abs(x-cx)/w
    const back=cy+3-h*rise*.75+Math.sin(x*.23)*2+Math.sin(x*.09)*4
    const front=cy+10-h*rise*.72+Math.sin(x*.19)*3
    px(x,back,2,h-back,'#9f6883')
    px(x,front,2,h-front,'#694e77')
  }
  for(let i=-4;i<=4;i++){
    const x=cx+i*8,y=cy+3+Math.sin(i*17)*4
    px(x-3,y,7,10,'#624369')
    for(let j=0;j<4;j++) px(x-j,y-4+j,1+2*j,1,'#9e4e56')
    px(x-1,y+2,2,2,'#ffd976')
  }
  for(let y=cy+8;y<h;y++){
    const d=(y-cy-6)*.8
    px(0,y,w,1,y%4===0?'#384059':'#425261')
    px(cx-d,y,d*2,1,y%6===0?'#aa7767':'#d8a473')
  }
  const base=h-9
  for(const side of [-1,1]){
    const x=cx+side*32
    for(let j=0;j<8;j++){
      const trunk=x+side*(7+j*7), y=base-8+j%3*3
      px(trunk-1,y-35,3,36,'#332a4e')
      for(let i=0;i<5;i++){
        const k=10-i
        for(let a=0;a<k;a++) px(trunk-a,y-i*8+a-17,1+a*2,1,a<3?'#42616d':'#223254')
      }
    }
    px(x-5,base-32,11,34,'#322b45')
    for(let i=0;i<6;i++){
      px(x-4,base-i*5-5,9,4,'#946660')
      px(x-4,base-i*5-5,3,4,'#c08b71')
    }
    for(const y of [base-34,base-3]) {
      px(x-7,y,15,5,'#4c3646')
      px(x-7,y,15,2,'#e6b98b')
    }
    px(x-5,base-46,11,12,'#492d4b')
    px(x-3,base-45,7,10,'#ffae4a')
    px(x-2,base-44,5,t%8<5?8:7,'#fff7a6')
    px(x-6,base-47,13,2,'#352541')
    for(let i=0;i<5;i++) px(x-i,base-52+i,i*2+1,1,'#463053')
    px(x-1,base-54,3,3,'#f6ba62')
  }
  for(let i=-4;i<=4;i++){
    const x=cx+i*6,y=base-34+Math.abs(i)*2
    px(x-1,y,3,base-y,'#322846')
    px(x-1,y,1,base-y,'#685071')
    px(x-2,y,5,2,'#ba8154');px(x-1,y-2,3,2,'#f8cd7c')
  }
  for(const y of [base-23,base-8]) {
    px(cx-27,y,55,4,'#342544');px(cx-27,y,55,1,'#93617b')
  }
  px(cx-5,base-26,11,11,'#362445');px(cx-3,base-24,7,8,'#de9553')
  px(cx-7,base-21,15,12,'#39243a');px(cx-6,base-20,13,10,'#f7ac48')
  px(cx-6,base-20,13,2,'#fff5a5')
  px(cx-1,base-17,3,3,'#48283b');px(cx,base-15,1,3,'#48283b')
  for(let i=0;i<26;i++) px(cx+(i%2?1:-1)*(25+(i*37)%(Math.max(1,cx-22)))+Math.sin(t*.2+i)*2,base-(i*7)%41+Math.cos(t*.23+i)*2,1,1,'#ffec8f')
}
