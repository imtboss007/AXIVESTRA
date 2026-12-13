import {useState} from "react";
import type {CSSProperties} from "react";
import {Bookmark,Check,ChevronDown,Maximize2,RotateCcw,Sparkles} from "lucide-react";
import "./visual-systems-lab.css";

type BackgroundMode="mesh"|"grid"|"aurora"|"solid";
type SurfaceShape="rounded"|"squircle"|"cut"|"pill";
const BACKGROUNDS:Array<{id:BackgroundMode;label:string;detail:string}>=[
 {id:"mesh",label:"Soft mesh",detail:"Layered radial fields with quiet negative space."},
 {id:"grid",label:"Technical grid",detail:"Low-contrast geometry for technical and analytical views."},
 {id:"aurora",label:"Aurora",detail:"Atmospheric colour, restrained to a single preview surface."},
 {id:"solid",label:"Solid",detail:"Neutral surface with no decorative texture."}
];
const SHAPES:Array<{id:SurfaceShape;label:string}>=[
 {id:"rounded",label:"Rounded"},
 {id:"squircle",label:"Squircle"},
 {id:"cut",label:"Chamfered"},
 {id:"pill",label:"Pill"}
];
const ACCENTS=[{id:"teal",label:"Teal",value:"#16877d"},{id:"blue",label:"Blue",value:"#3568b8"},{id:"brass",label:"Brass",value:"#a77b3f"}];

export default function VisualSystemsLab({reducedMotion}:{reducedMotion:boolean}){
 const [background,setBackground]=useState<BackgroundMode>("mesh");
 const [shape,setShape]=useState<SurfaceShape>("rounded");
 const [accent,setAccent]=useState(ACCENTS[0]);
 const [saved,setSaved]=useState(false);
 const [expanded,setExpanded]=useState(false);
 const [details,setDetails]=useState(false);
 const reset=()=>{setBackground("mesh");setShape("rounded");setAccent(ACCENTS[0]);setSaved(false);setExpanded(false);setDetails(false);};
 const style={"--ax-vs-accent":accent.value} as CSSProperties;
 return <section className={"ax-visual-systems "+(reducedMotion?"is-reduced":"")} aria-label="Background, geometry and surface design lab">
  <header className="ax-vs-header">
   <div><span className="section-kicker">VISUAL ENGINEERING / INTERACTIVE LAB</span><h3>Backgrounds, geometry and surfaces</h3><p>Compare a small set of purposeful visual systems against the same sample workspace. These controls affect this preview only—not production records or saved theme settings.</p></div>
   <button type="button" className="ax-vs-reset" onClick={reset}><RotateCcw size={14}/> Reset</button>
  </header>
  <div className="ax-vs-layout">
   <section className="ax-vs-controls" aria-label="Visual system controls">
    <fieldset><legend>Background treatment</legend><div className="ax-vs-choice-grid">{BACKGROUNDS.map(item=><button type="button" key={item.id} aria-pressed={background===item.id} className={background===item.id?"selected":""} onClick={()=>setBackground(item.id)}><strong>{item.label}</strong><small>{item.detail}</small></button>)}</div></fieldset>
    <fieldset><legend>Surface geometry</legend><div className="ax-vs-shapes">{SHAPES.map(item=><button type="button" key={item.id} aria-pressed={shape===item.id} className={shape===item.id?"selected":""} onClick={()=>setShape(item.id)}><span className={"ax-vs-shape-swatch "+item.id}/><strong>{item.label}</strong></button>)}</div></fieldset>
    <fieldset><legend>Accent colour</legend><div className="ax-vs-accents">{ACCENTS.map(item=><button type="button" key={item.id} aria-label={item.label+" accent"} aria-pressed={accent.id===item.id} onClick={()=>setAccent(item)}><i style={{background:item.value}}/>{item.label}{accent.id===item.id&&<Check size={13}/>}</button>)}</div></fieldset>
    <p className="ax-vs-note">The background and accent remain local to this lab. Contrast is reinforced with text and borders; colour is not the only status signal.</p>
   </section>
   <section className={"ax-vs-stage ax-vs-bg-"+background} style={style} aria-label={background+" background preview"}>
    <div className={"ax-vs-surface ax-vs-shape-"+shape+(expanded?" expanded":"")}>
     <div className="ax-vs-toolbar"><span className="ax-vs-brand"><i/> AXIVESTRA <small>WORKSPACE PREVIEW</small></span><div>
      <button type="button" aria-label={saved?"Remove bookmark":"Bookmark preview"} aria-pressed={saved} onClick={()=>setSaved(v=>!v)}><Bookmark size={16} fill={saved?"currentColor":"none"}/></button>
      <button type="button" aria-label={expanded?"Restore preview size":"Expand preview"} aria-pressed={expanded} onClick={()=>setExpanded(v=>!v)}><Maximize2 size={16}/></button>
     </div></div>
     <div className="ax-vs-content"><span className="ax-vs-eyebrow">PORTFOLIO OVERVIEW</span><h4>One clear view of what needs attention.</h4><p>Keep the most important information readable while the surface adds just enough identity.</p>
      <div className="ax-vs-metrics"><article><small>Properties</small><strong>128</strong><span>Sample value</span></article><article><small>Needs review</small><strong>07</strong><span>Sample value</span></article><article><small>Next actions</small><strong>12</strong><span>Sample value</span></article></div>
      <button type="button" className="ax-vs-primary" onClick={()=>setDetails(v=>!v)} aria-expanded={details}> {details?"Hide details":"View sample details"} <ChevronDown size={15}/></button>
      {details&&<div className="ax-vs-details"><strong>Sample detail panel</strong><p>Selected state, content hierarchy and recovery actions remain visible without relying on animation.</p></div>}
     </div>
     <div className="ax-vs-footer"><span><Sparkles size={13}/> Preview only · synthetic values</span><span>{shape} surface</span></div>
    </div>
    <div className="ax-vs-state" role="status" aria-live="polite">{saved?"Preview bookmarked locally.":details?"Sample detail panel expanded.":expanded?"Preview surface expanded.":"Choose a surface, shape or accent to compare."}</div>
   </section>
  </div>
  <p className="ax-vs-disclaimer">Engineering boundary: these are CSS surface studies, not a new global theme, background engine or WebGL effect. Use a treatment in production only after a route-specific readability, responsive and performance review.</p>
 </section>;
}
