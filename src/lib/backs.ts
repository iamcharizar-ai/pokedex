import {useEffect,useState} from 'react'
type Table = Record<string,[number,number,number,number,number]>
let pending:Promise<Table>|undefined
// Only the battle stage uses back views. Failed loads fall back to the front.
export function useBack(form:string,shiny=false) {
  const [table,setTable]=useState<Table>({})
  const [failed,setFailed]=useState<string[]>([])
  const [reduced,setReduced]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(()=>{
    const pref=window.matchMedia('(prefers-reduced-motion: reduce)')
    const changed=()=>setReduced(pref.matches)
    pref.addEventListener('change',changed)
    pending??=fetch('/battle-art/index.json').then(r=>r.json()).catch(()=>{pending=undefined;return {}})
    void pending.then(setTable)
    return ()=>pref.removeEventListener('change',changed)
  },[])
  const key=form+(shiny?'-shiny':'')
  if (!table[key]) return null
  const [l,t,r,b,ani]=table[key]
  const base='/battle-art/'+key
  const pixel='/sprites/back-ani/'+key+'.gif'
  const gif=ani===2 && !reduced && !failed.includes(pixel)
  const path=gif?pixel:base+'.png'
  if (failed.includes(path)) return null
  const crop:[number,number,number,number]=[l,t,r,b]
  return {path,gif,hold:false,crop:gif?undefined:crop,fail:()=>setFailed(old=>[...old,path])}
}

