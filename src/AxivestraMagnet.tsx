import {useEffect,useState,type ReactNode} from "react";
import Magnet from "./components/effects/Magnet";
type Props={children:ReactNode;className?:string};
/** Restrained desktop-only magnetic attraction for high-intent primary actions. */
export default function AxivestraMagnet({children,className=""}:Props){
 const [enabled,setEnabled]=useState(false);
 useEffect(()=>{
  const fine=window.matchMedia("(pointer: fine)");
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const sync=()=>setEnabled(fine.matches&&!reduced.matches);
  sync();
  fine.addEventListener?.("change",sync);reduced.addEventListener?.("change",sync);
  return ()=>{fine.removeEventListener?.("change",sync);reduced.removeEventListener?.("change",sync);};
 },[]);
 return <Magnet disabled={!enabled} className={"axivestra-magnet "+className} wrapperClassName={"axivestra-magnet "+className} padding={72} magnetStrength={18} maxOffset={5} tilt={1.1} scale={1.012}>{children}</Magnet>;
}
