import {useEffect,useMemo,useRef,useState,type CSSProperties} from "react";
import {Activity,Aperture,Check,Layers3,Palette,RotateCcw,Waves} from "lucide-react";
import {UI_THEME_PRESETS,type UIExperienceSettings} from "./lib/ui-experience.mjs";
import UXPrinciplesLab from "./UXPrinciplesLab";
import UXToolkitLab from "./UXToolkitLab";
import CreativeConceptsLab from "./CreativeConceptsLab";
import VisualSystemsLab from "./VisualSystemsLab";
import ParticleMorphField, {type ParticleMorphShape} from "./ParticleMorphField";
import techniqueCatalogueMarkdown from "../docs/TECHNIQUE_REFERENCE_CATALOG_400_PLUS.md?raw";
import "./ui-experience.css";

type Props={settings:UIExperienceSettings;onChange:(s:UIExperienceSettings)=>void};
type PreviewDirection="left"|"right"|"up"|"down";
type PreviewTrigger="manual"|"focus"|"change";
type TechniqueEntry={id:string;category:string;name:string;benefit:string;method:string;qualityGate:string;status:string};
const cleanCell=(value:string)=>value.replace(/\[([^\]]+)\]\([^)]+\)/g,"$1").replace(/<br\s*\/?>/gi," ").replace(/\*\*/g,"").replace(new RegExp(String.fromCharCode(96),"g"),"").trim();
function parseTechniqueLibrary(markdown:string):TechniqueEntry[]{
 let category="General";const entries:TechniqueEntry[]=[];
 for(const line of markdown.split(/\r?\n/)){
  const heading=line.match(/^###\s+(.+?)(?:\s+\(\d+\))?\s*$/);
  if(heading){category=cleanCell(heading[1]);continue;}
  if(!/^\|\s*\d+\s*\|/.test(line))continue;
  const cells=line.split("|").slice(1,-1).map(cleanCell);
  if(cells.length<6||!/^\d+$/.test(cells[0]))continue;
  entries.push({id:category+"-"+cells[0],category,name:cells[1],benefit:cells[2],method:cells[3],qualityGate:cells[4],status:cells[5]});
 }
 return entries;
}
const TECHNIQUE_ENTRIES=parseTechniqueLibrary(techniqueCatalogueMarkdown);
const TECHNIQUE_CATEGORIES=Array.from(new Set(TECHNIQUE_ENTRIES.map(item=>item.category)));
const TECHNIQUE_STATUSES=Array.from(new Set(TECHNIQUE_ENTRIES.map(item=>item.status)));
type FieldMode="flow"|"attract"|"repel"|"orbit";
const EFFECTS=[["bloom","Bloom / glow","Soft light around highlights"],["grain","Film grain","Analog texture"],["hologram","Holographic","Iridescent sweep"],["scanlines","CRT scanlines","Display texture"],["liquid","Liquid glass","Layered translucent surface"],["particles","Particle field","Canvas2D linked particles"],["particle-morph","Particle morph","Canvas2D transitions between four particle forms"],["flow-field","Generative force field","Interactive particle attraction, repulsion and noise flow"]] as const;
const PARTICLE_MORPH_TARGETS:readonly [ParticleMorphShape,string][]=[["orbit","Orbit"],["grid","Grid"],["wave","Wave"],["spiral","Spiral"]];

function GenerativeField({quality,reducedMotion,mode,intensity,pointer}:{quality:UIExperienceSettings["vfxQuality"];reducedMotion:boolean;mode:FieldMode;intensity:number;pointer:{current:{x:number;y:number;active:boolean}}}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current,ctx=canvas?.getContext("2d",{alpha:true});if(!canvas||!ctx)return;
  let width=1,height=1,raf=0,last=0,clock=0,visible=true,alive=true;
  const reduced=reducedMotion||(typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const count=quality==="high"?68:quality==="low"?24:44;
  const particles=Array.from({length:count},(_,index)=>{const angle=index*2.399963229728653,radius=Math.sqrt((index+.5)/count)*.46;return{x:.5+Math.cos(angle)*radius,y:.5+Math.sin(angle)*radius,vx:0,vy:0,seed:index*.61803398875};});
  const accent=getComputedStyle(document.documentElement).getPropertyValue("--ax-ui-accent").trim()||"#3b9189";
  const resize=()=>{const box=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,quality==="high"?1.5:1.15);width=Math.max(1,box.width);height=Math.max(1,box.height);canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);};
  const draw=(now=performance.now())=>{
   raf=0;if(!alive||!visible)return;const dt=last?Math.min(.04,Math.max(.001,(now-last)/1000)):.016;last=now;if(!reduced)clock+=dt;
   const force=Math.max(0,Math.min(1,intensity/100)),target=pointer.current;ctx.clearRect(0,0,width,height);
   for(const p of particles){
    if(!reduced){let ax=0,ay=0;
     if(mode==="flow"){const angle=Math.sin(p.x*7.5+clock*.72+p.seed)*1.35+Math.cos(p.y*6.2-clock*.54-p.seed)*1.1;ax=Math.cos(angle)*.00014;ay=Math.sin(angle)*.00014;}
     else if((mode==="attract"||mode==="repel")&&target.active){const dx=target.x-p.x,dy=(target.y-p.y)*(width/height),distance=Math.max(.015,Math.hypot(dx,dy)),sign=mode==="attract"?1:-1,pull=Math.min(.00048,distance*.00044)*force*sign;ax=dx/distance*pull;ay=dy/distance*pull*(width/height);}
     else if(mode==="orbit"&&target.active){const dx=p.x-target.x,dy=(p.y-target.y)*(width/height),distance=Math.max(.02,Math.hypot(dx,dy)),tangent=Math.min(.00034,.00012/distance)*force;ax=(-dy/distance)*tangent;ay=(dx/distance)*tangent*(height/width);}
     else{const angle=p.seed+clock*.22;ax=Math.cos(angle)*.000045;ay=Math.sin(angle)*.000045;}
     p.vx=(p.vx+ax)*.985;p.vy=(p.vy+ay)*.985;const speed=Math.hypot(p.vx,p.vy);if(speed>.0014){p.vx*=.0014/speed;p.vy*=.0014/speed;}
     p.x+=p.vx;p.y+=p.vy;if(p.x<.025||p.x>.975)p.vx*=-1;if(p.y<.035||p.y>.965)p.vy*=-1;p.x=Math.max(.02,Math.min(.98,p.x));p.y=Math.max(.02,Math.min(.98,p.y));
    }
    ctx.beginPath();ctx.fillStyle=accent;ctx.globalAlpha=.38+.5*force;ctx.arc(p.x*width,p.y*height,1.25+(p.seed%1)*1.1,0,Math.PI*2);ctx.fill();
   }
   ctx.strokeStyle=accent;
   for(let i=0;i<particles.length;i++)for(let j=i+1;j<particles.length;j++){const a=particles[i],b=particles[j],dx=(a.x-b.x)*width,dy=(a.y-b.y)*height,d2=dx*dx+dy*dy;if(d2<8500){ctx.globalAlpha=(1-d2/8500)*(.09+.14*force);ctx.beginPath();ctx.moveTo(a.x*width,a.y*height);ctx.lineTo(b.x*width,b.y*height);ctx.stroke();}}
   ctx.globalAlpha=1;if(!reduced&&visible)raf=requestAnimationFrame(draw);
  };
  const start=()=>{if(!raf&&alive&&visible&&!document.hidden){last=0;raf=requestAnimationFrame(draw);}};
  const stop=()=>{if(raf)cancelAnimationFrame(raf);raf=0;};
  resize();
  const resizeObserver=typeof ResizeObserver!=="undefined"?new ResizeObserver(()=>{resize();if(reduced)draw();}):null;resizeObserver?.observe(canvas);
  const intersectionObserver=typeof IntersectionObserver!=="undefined"?new IntersectionObserver(([entry])=>{visible=Boolean(entry?.isIntersecting);if(visible){if(reduced)draw();else start();}else stop();},{rootMargin:"80px"}):null;intersectionObserver?.observe(canvas);
  const visibility=()=>{if(document.hidden)stop();else if(reduced)draw();else start();};document.addEventListener("visibilitychange",visibility);
  if(reduced)draw();else start();
  return()=>{alive=false;stop();resizeObserver?.disconnect();intersectionObserver?.disconnect();document.removeEventListener("visibilitychange",visibility);};
 },[quality,reducedMotion,mode,intensity,pointer]);
 return <canvas ref={ref} className="axvfx-particles axvfx-generative-field" aria-hidden="true"/>;
}

function ParticleField({quality,reducedMotion}:{quality:UIExperienceSettings["vfxQuality"];reducedMotion:boolean}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current,ctx=canvas?.getContext("2d");
  if(!canvas||!ctx)return;
  let raf=0,w=1,h=1;
  const n=quality==="high"?70:quality==="low"?20:40;
  const ps=Array.from({length:n},(_,i)=>({x:(i*37%101)/101,y:(i*61%97)/97,vx:((i%5)-2)*.00013,vy:((i%7)-3)*.0001}));
  const osReduced=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const shouldReduce=reducedMotion||osReduced;
  const resize=()=>{
   const r=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,quality==="high"?1.75:1.25);
   w=Math.max(1,r.width);h=Math.max(1,r.height);canvas.width=w*dpr;canvas.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
  };
  resize();
  const ro=typeof ResizeObserver!=="undefined"?new ResizeObserver(resize):null;
  ro?.observe(canvas);
  const draw=()=>{
   ctx.clearRect(0,0,w,h);ctx.fillStyle="#9ce9ef";ctx.strokeStyle="#8adbe522";
   for(const p of ps){
    if(!shouldReduce){p.x+=p.vx;p.y+=p.vy;if(p.x<0||p.x>1)p.vx*=-1;if(p.y<0||p.y>1)p.vy*=-1;}
    ctx.beginPath();ctx.arc(p.x*w,p.y*h,1.5,0,Math.PI*2);ctx.fill();
   }
   for(let i=0;i<ps.length;i++)for(let j=i+1;j<ps.length;j++){
    const a=ps[i],b=ps[j],x=(a.x-b.x)*w,y=(a.y-b.y)*h;
    if(x*x+y*y<4000){ctx.beginPath();ctx.moveTo(a.x*w,a.y*h);ctx.lineTo(b.x*w,b.y*h);ctx.stroke();}
   }
   if(!shouldReduce)raf=requestAnimationFrame(draw);
  };
  draw();
  return()=>{cancelAnimationFrame(raf);ro?.disconnect();};
 },[quality,reducedMotion]);
 return <canvas ref={ref} className="axvfx-particles" aria-hidden="true"/>;
}

export default function UIExperienceStudio({settings,onChange}:Props){
 const [tab,setTab]=useState<"presets"|"motion"|"principles"|"vfx"|"techniques"|"concepts"|"visual"|"map"|"ux-toolkit">("presets");
 const [effect,setEffect]=useState<string>("bloom");
 const [fieldMode,setFieldMode]=useState<FieldMode>("flow");
 const [fieldIntensity,setFieldIntensity]=useState(65);
 const [morphShape,setMorphShape]=useState<ParticleMorphShape>("orbit");
 const [techniqueQuery,setTechniqueQuery]=useState("");
 const [techniqueCategory,setTechniqueCategory]=useState("all");
 const [techniqueStatus,setTechniqueStatus]=useState("all");
 const [techniqueLimit,setTechniqueLimit]=useState(36);
 const fieldPointer=useRef({x:.5,y:.5,active:false});
 const [replay,setReplay]=useState(0);
 const [showAllThemes,setShowAllThemes]=useState(true);
 const [previewDuration,setPreviewDuration]=useState(420);
 const [previewEasing,setPreviewEasing]=useState("cubic-bezier(0.2,0.8,0.2,1)");
 const [previewDirection,setPreviewDirection]=useState<PreviewDirection>("left");
 const [previewTrigger,setPreviewTrigger]=useState<PreviewTrigger>("manual");
 const [previewEnabled,setPreviewEnabled]=useState(true);
 const theme=UI_THEME_PRESETS.find(x=>x.id===settings.themeId)||UI_THEME_PRESETS[0];
 const featuredThemeIds=["night-marine","minimal-premium","enterprise-saas","bento-grid"];
 const displayedThemes=showAllThemes?UI_THEME_PRESETS:UI_THEME_PRESETS.filter(t=>featuredThemeIds.includes(t.id));
 const filteredTechniques=useMemo(()=>{
  const query=techniqueQuery.trim().toLocaleLowerCase();
  return TECHNIQUE_ENTRIES.filter(item=>(techniqueCategory==="all"||item.category===techniqueCategory)&&(techniqueStatus==="all"||item.status===techniqueStatus)&&(!query||[item.name,item.category,item.benefit,item.method,item.qualityGate,item.status].join(" ").toLocaleLowerCase().includes(query)));
 },[techniqueQuery,techniqueCategory,techniqueStatus]);
 const update=(p:Partial<UIExperienceSettings>)=>onChange({...settings,...p});
 const directionOffset={
  left:{x:"-28px",y:"0px"},right:{x:"28px",y:"0px"},
  up:{x:"0px",y:"-28px"},down:{x:"0px",y:"28px"}
 }[previewDirection];
 const canAnimate=previewEnabled&&!settings.reducedMotion;
 const effectiveDuration=Math.round(previewDuration*100/Math.max(50,settings.motionSpeed));
 const previewStyle={
  "--ax-demo-duration":`${effectiveDuration}ms`,
  "--ax-demo-easing":previewEasing,
  "--ax-demo-from-x":directionOffset.x,
  "--ax-demo-from-y":directionOffset.y,
  "--ax-demo-start-scale":String(1-(settings.motionIntensity/100)*.12)
 } as CSSProperties;
 const replayMotion=()=>{if(canAnimate)setReplay(x=>x+1);};
 const triggerOnChange=()=>{if(previewTrigger==="change")replayMotion();};
 const reset=()=>{
  onChange({themeId:"night-marine",motionIntensity:12,motionSpeed:100,vfxQuality:"low",reducedMotion:false});
  setEffect("bloom");setFieldMode("flow");setFieldIntensity(65);setMorphShape("orbit");setReplay(x=>x+1);setPreviewDuration(420);setPreviewEasing("cubic-bezier(0.2,0.8,0.2,1)");
  setPreviewDirection("left");setPreviewTrigger("manual");setPreviewEnabled(true);
 };
 return <section className="data-panel ax-experience-studio" aria-label="UI, UX, motion and visual effects studio">
  <header className="ax-studio-head">
   <div><span className="section-kicker">AXIVESTRA EXPERIENCE SYSTEM</span><h2>UI / UX / Motion Studio</h2><p>Live design presets, configurable motion controls and optional visual effects. Preferences are local to this device and never change business records.</p></div>
   <button type="button" className="secondary-button" onClick={reset}><RotateCcw size={15}/> Reset</button>
  </header>
  <nav className="ax-studio-tabs" aria-label="Studio sections">
   <button type="button" className={tab==="presets"?"active":""} aria-pressed={tab==="presets"} onClick={()=>setTab("presets")}><Palette size={15}/> Presets</button>
   <button type="button" className={tab==="motion"?"active":""} aria-pressed={tab==="motion"} onClick={()=>setTab("motion")}><Activity size={15}/> Motion</button>
   <button type="button" className={tab==="principles"?"active":""} aria-pressed={tab==="principles"} onClick={()=>setTab("principles")}><Activity size={15}/> 19 Principles</button>
    <button type="button" className={tab==="ux-toolkit"?"active":""} aria-pressed={tab==="ux-toolkit"} onClick={()=>setTab("ux-toolkit")}><Activity size={15}/> UX toolkit</button>
   <button type="button" className={tab==="vfx"?"active":""} aria-pressed={tab==="vfx"} onClick={()=>setTab("vfx")}><Aperture size={15}/> VFX</button>
   <button type="button" className={tab==="techniques"?"active":""} aria-pressed={tab==="techniques"} onClick={()=>setTab("techniques")}><Layers3 size={15}/> Reference Register</button>
   <button type="button" className={tab==="concepts"?"active":""} aria-pressed={tab==="concepts"} onClick={()=>setTab("concepts")}><Aperture size={15}/> Visual concepts</button>
   <button type="button" className={tab==="visual"?"active":""} aria-pressed={tab==="visual"} onClick={()=>setTab("visual")}><Palette size={15}/> Backgrounds & surfaces</button>
   <button type="button" className={tab==="map"?"active":""} aria-pressed={tab==="map"} onClick={()=>setTab("map")}><Layers3 size={15}/> Capabilities</button>
  </nav>
  {tab==="presets"&&<div className="ax-studio-layout">
   <section className="ax-studio-controls">
    <div className="ax-studio-title"><div><strong>Signature visual direction</strong><small>AXIVESTRA Core is the production direction: clear hierarchy, graphite navigation and a controlled petrol accent. Experimental presets remain optional.</small></div><span>{UI_THEME_PRESETS.length} styles</span></div>
    <div className="ax-theme-grid">{displayedThemes.map(t=><button type="button" key={t.id} className={"ax-theme-choice "+(settings.themeId===t.id?"selected":"")} aria-pressed={settings.themeId===t.id} onClick={()=>update({themeId:t.id})}>
     <span className="ax-theme-swatches" style={{background:t.tokens.bg}}><i style={{background:t.tokens.sidebar}}/><i style={{background:t.tokens.accent}}/><i style={{background:t.tokens.surface}}/><i style={{background:t.id==="night-marine"?"#b99a68":t.tokens.text}}/></span>
     <strong>{t.name}</strong><small>{t.category}</small>{settings.themeId===t.id&&<Check size={14}/>}
    </button>)}</div>
    <button type="button" className="ax-theme-expand" aria-expanded={showAllThemes} onClick={()=>setShowAllThemes(value=>!value)}>{showAllThemes?"Show curated styles":"Explore all 26 styles"}</button>
   </section>
   <section className="ax-studio-preview">
    <div className="ax-studio-label"><span>● LIVE PREVIEW</span><span>{theme.name}</span></div>
    <div className="ax-preview-stage" style={{background:theme.tokens.bg,color:theme.tokens.text,borderColor:theme.tokens.border}}>
     <div className="ax-preview-card" style={{background:theme.tokens.surface,borderColor:theme.tokens.border}}>
      <div className="ax-preview-card-head"><i style={{background:theme.tokens.accent}}/><strong>AXIVESTRA</strong><span>Workspace overview</span></div>
      <div className="ax-preview-copy"><small>PORTFOLIO SNAPSHOT</small><h3 key={replay} className="ax-preview-reveal">Explore your connected workspace.</h3><p>Tokens update the app's surfaces, navigation, controls and visual accents.</p></div>
      <div className="ax-preview-stats">
       <article><small>Records</small><strong>1,284</strong><span style={{color:theme.tokens.accent}}>+8.4%</span></article>
       <article><small>Workspaces</small><strong>16</strong><span>Connected</span></article>
       <article><small>Signals</small><strong>07</strong><span>Review</span></article>
      </div>
      <div className="ax-preview-bars">{[38,62,46,82,58,94,71,100,66,85,54,75].map((v,i)=><i key={i} style={{height:v+"%",background:theme.tokens.accent,opacity:.35+i*.05}}/>)}</div>
      <button type="button" className="ax-preview-action" style={{background:theme.tokens.accent}} onClick={()=>setReplay(x=>x+1)}>Replay transition</button>
      <small className="ax-sample-note">Sample values · not live business records</small>
     </div>
    </div>
    <p className="ax-studio-note">Selected: <strong>{theme.name}</strong> — {theme.description}</p>
   </section>
  </div>}
  {tab==="motion"&&<section className="ax-studio-controls ax-studio-motion">
   <div className="ax-studio-title"><div><strong>Motion system</strong><small>Set global preferences and configure a real, replayable preview</small></div><button type="button" className="text-button" onClick={replayMotion} disabled={!canAnimate}>Replay</button></div>
   <label className="ax-range">Motion intensity <output>{settings.motionIntensity}%</output><input aria-label="Motion intensity" type="range" min="0" max="100" step="5" value={settings.motionIntensity} onChange={e=>{update({motionIntensity:Number(e.target.value)});triggerOnChange();}}/></label>
   <label className="ax-range">Motion speed <output>{settings.motionSpeed}%</output><input aria-label="Motion speed" type="range" min="50" max="180" step="5" value={settings.motionSpeed} onChange={e=>{update({motionSpeed:Number(e.target.value)});triggerOnChange();}}/></label>
   <label className="ax-range">Preview duration <output>{previewDuration} ms</output><input aria-label="Preview duration" type="range" min="150" max="900" step="30" value={previewDuration} onChange={e=>{setPreviewDuration(Number(e.target.value));triggerOnChange();}}/></label>
   <label className="ax-range">Preview easing<select aria-label="Preview easing" value={previewEasing} onChange={e=>{setPreviewEasing(e.target.value);triggerOnChange();}}>
    <option value="cubic-bezier(0.2,0.8,0.2,1)">Smooth ease-out</option><option value="ease-out">Ease out</option><option value="ease-in-out">Ease in / out</option><option value="linear">Linear</option>
   </select></label>
   <label className="ax-range">Preview direction<select aria-label="Preview direction" value={previewDirection} onChange={e=>{setPreviewDirection(e.target.value as PreviewDirection);triggerOnChange();}}>
    <option value="left">From left</option><option value="right">From right</option><option value="up">From above</option><option value="down">From below</option>
   </select></label>
   <label className="ax-range">Preview trigger<select aria-label="Preview trigger" value={previewTrigger} onChange={e=>{setPreviewTrigger(e.target.value as PreviewTrigger);if(e.target.value==="change")setReplay(x=>x+1);}}>
    <option value="manual">Replay button</option><option value="focus">Hover or keyboard focus</option><option value="change">When settings change</option>
   </select></label>
   <label className="ax-range">VFX quality<select aria-label="VFX quality" value={settings.vfxQuality} onChange={e=>update({vfxQuality:e.target.value as UIExperienceSettings["vfxQuality"]})}>
    <option value="low">Low · mobile friendly</option><option value="balanced">Balanced</option><option value="high">High · capable devices</option>
   </select></label>
   <label className="ax-motion-toggle"><input type="checkbox" checked={previewEnabled} onChange={e=>{setPreviewEnabled(e.target.checked);if(previewTrigger==="change"&&e.target.checked)setReplay(x=>x+1);}}/><span><strong>Enable motion preview</strong><small>Turn the preview animation on or off without changing the rest of the app.</small></span></label>
   <label className="ax-motion-toggle"><input type="checkbox" checked={settings.reducedMotion} onChange={e=>update({reducedMotion:e.target.checked})}/><span><strong>Reduce motion</strong><small>Disable non-essential effects in the app and previews.</small></span></label>
   <div className={"ax-motion-demo "+(canAnimate?"":"motion-static")} style={previewStyle} tabIndex={previewTrigger==="focus"&&canAnimate?0:-1} role="group" aria-label="Configurable motion preview" onMouseEnter={()=>{if(previewTrigger==="focus")replayMotion();}} onFocus={()=>{if(previewTrigger==="focus")replayMotion();}}>
    <div key={replay} className={"ax-motion-orbit "+(canAnimate?"":"is-static")} aria-hidden="true"><i/><i/><i/></div>
    <div><strong>Configurable motion preview</strong><small>{effectiveDuration} ms · {previewEasing} · from {previewDirection}</small></div>
    <button type="button" onClick={replayMotion} disabled={!canAnimate}>Replay motion</button>
   </div>
   <p className="ax-studio-note">Speed scales duration inversely. The preview supports manual replay, hover/focus and settings-change triggers. OS and in-app reduced-motion settings suppress non-essential animation.</p>
  </section>}
  {tab==="principles"&&<UXPrinciplesLab reducedMotion={settings.reducedMotion}/>}
   {tab==="ux-toolkit"&&<UXToolkitLab reducedMotion={settings.reducedMotion}/>}
  {tab==="vfx"&&<div className="ax-studio-layout">
   <section className="ax-studio-controls">
    <div className="ax-studio-title"><div><strong>Effect modules</strong><small>Original, browser-native implementations; opt-in and quality-capped</small></div><span>{EFFECTS.length} previews</span></div>
    <div className="ax-effect-list">{EFFECTS.map(([id,name,detail])=><button type="button" key={id} className={effect===id?"selected":""} aria-pressed={effect===id} onClick={()=>setEffect(id)}><span><strong>{name}</strong><small>{detail}</small></span>{effect===id&&<Check size={15}/>}</button>)}</div>
    {effect==="flow-field"&&<div className="ax-field-controls" role="group" aria-label="Generative particle field mode">
     <strong>Particle behaviour</strong>
     <div className="ax-field-mode-grid">{([["flow","Noise flow"],["attract","Attract"],["repel","Repel"],["orbit","Orbit"]] as [FieldMode,string][]).map(([id,label])=><button type="button" key={id} aria-pressed={fieldMode===id} className={fieldMode===id?"selected":""} onClick={()=>setFieldMode(id)}>{label}</button>)}</div>
     <label className="ax-range">Field intensity <output>{fieldIntensity}%</output><input aria-label="Field intensity" type="range" min="0" max="100" step="5" value={fieldIntensity} onChange={e=>setFieldIntensity(Number(e.target.value))}/></label>
     <small>Move the pointer over the preview to attract, repel or orbit particles. Touch and reduced-motion users retain the mode controls and a static field.</small>
    </div>}
    {effect==="particle-morph"&&<div className="ax-field-controls" role="group" aria-label="Particle morph target">
     <strong>Target form</strong>
     <div className="ax-field-mode-grid">{PARTICLE_MORPH_TARGETS.map(([id,label])=><button type="button" key={id} aria-pressed={morphShape===id} className={morphShape===id?"selected":""} onClick={()=>setMorphShape(id)}>{label}</button>)}</div>
     <small>Choose a form to morph the same particle set. Buttons work with keyboard and touch; reduced motion shows the selected form without animation.</small>
    </div>}
    <label className="ax-range">Quality<select aria-label="VFX preview quality" value={settings.vfxQuality} onChange={e=>update({vfxQuality:e.target.value as UIExperienceSettings["vfxQuality"]})}><option value="low">Low · 24 particles</option><option value="balanced">Balanced · 44 particles</option><option value="high">High · 68 particles</option></select></label>
    <p className="ax-studio-note">Field render uses Canvas2D, bounded DPR, visibility pause and automatic cleanup. No third-party runtime or shader download.</p>
   </section>
   <section className="ax-vfx-stage"><div className="ax-studio-label"><span>● EFFECT PREVIEW</span><span>{effect==="flow-field"?"GENERATIVE / "+fieldMode.toUpperCase():effect}</span></div>
    <div className={"ax-vfx-preview ax-vfx-"+effect} onPointerMove={event=>{const rect=event.currentTarget.getBoundingClientRect();fieldPointer.current={x:(event.clientX-rect.left)/rect.width,y:(event.clientY-rect.top)/rect.height,active:true};}} onPointerLeave={()=>{fieldPointer.current={...fieldPointer.current,active:false};}}>
     {effect==="particles"&&<ParticleField quality={settings.vfxQuality} reducedMotion={settings.reducedMotion}/>} 
     {effect==="flow-field"&&<GenerativeField quality={settings.vfxQuality} reducedMotion={settings.reducedMotion} mode={fieldMode} intensity={fieldIntensity} pointer={fieldPointer}/>} 
     {effect==="particle-morph"&&<ParticleMorphField quality={settings.vfxQuality} reducedMotion={settings.reducedMotion} shape={morphShape}/>} 
     <div className="ax-vfx-core"><span>AX</span><strong>{effect==="bloom"?"Luminous layer":effect==="grain"?"Analog texture":effect==="hologram"?"Iridescent material":effect==="scanlines"?"Display surface":effect==="flow-field"?"Generative particle field":effect==="particle-morph"?"Particle morph":"Refraction surface"}</strong><small>{effect==="flow-field"?"Pointer-driven Canvas2D · "+fieldMode:effect==="particle-morph"?"Canvas2D morph · "+morphShape:"Interactive effect study"}</small></div>
    </div>
    <p className="ax-studio-note">{effect==="particle-morph"?(settings.reducedMotion?"Reduced motion is active: the selected particle form is rendered statically.":"Select Orbit, Grid, Wave or Spiral to morph the same particle set. The Canvas2D loop pauses off-screen or when the document is hidden."):(settings.reducedMotion?"Reduced motion is active: the field is rendered as a static composition.":"Pointer movement drives the selected field mode; the canvas pauses when off-screen or the document is hidden.")} VFX remain isolated to the Studio and never obscure portfolio figures or legal data.</p>
   </section>
  </div>}
  {tab==="techniques"&&<section className="ax-technique-library" aria-label="Source-derived technique and reference library">
   <header className="ax-technique-library-head">
    <div><span className="section-kicker">SOURCE REGISTER / CREATIVE ENGINEERING</span><h3>462 mixed source references</h3><p>This is a mixed source-derived reference bank—not a count of pure techniques. It combines interaction patterns, motion and VFX concepts, design styles, visualisation forms, AI and architecture references, validation requirements and showcase ideas. The exact source categories and counts are documented separately. Nothing here is claimed as shipped merely because it appears in the register.</p></div>
    <div className="ax-technique-library-count"><strong>{TECHNIQUE_ENTRIES.length}</strong><small>mixed references · not implementations</small></div>
   </header>
   <div className="ax-technique-toolbar">
    <label className="ax-technique-search">Search the library<input type="search" value={techniqueQuery} onChange={event=>{setTechniqueQuery(event.target.value);setTechniqueLimit(36);}} placeholder="Search technique, benefit, method or source…"/></label>
    <label>Category<select aria-label="Technique category" value={techniqueCategory} onChange={event=>{setTechniqueCategory(event.target.value);setTechniqueLimit(36);}}><option value="all">All categories</option>{TECHNIQUE_CATEGORIES.map(category=><option key={category} value={category}>{category}</option>)}</select></label>
    <label>Decision status<select aria-label="Technique status" value={techniqueStatus} onChange={event=>{setTechniqueStatus(event.target.value);setTechniqueLimit(36);}}><option value="all">All statuses</option>{TECHNIQUE_STATUSES.map(status=><option key={status} value={status}>{status}</option>)}</select></label>
   </div>
   <div className="ax-technique-summary" aria-live="polite"><strong>{filteredTechniques.length.toLocaleString("en-IN")}</strong> matching entries <span>·</span> {TECHNIQUE_CATEGORIES.length} categories <span>·</span> Source count is parsed from the checked catalogue file.</div>
   <div className="ax-technique-grid">{filteredTechniques.slice(0,techniqueLimit).map(item=><article className="ax-technique-card" key={item.id}>
    <div className="ax-technique-card-meta"><span>{item.category}</span><b data-status={item.status.toLowerCase().replace(/[^a-z]+/g,"-")}>{item.status}</b></div>
    <h4>{item.name}</h4><p>{item.benefit}</p>
    <details><summary>Implementation and quality gates</summary><p><strong>Method / repository fit:</strong> {item.method}</p><p><strong>Licence / quality gate:</strong> {item.qualityGate}</p></details>
   </article>)}</div>
   {filteredTechniques.length>techniqueLimit&&<button type="button" className="ax-technique-load-more" onClick={()=>setTechniqueLimit(value=>Math.min(value+36,filteredTechniques.length))}>Show next {Math.min(36,filteredTechniques.length-techniqueLimit)} entries</button>}
   <div className="ax-technique-source-note"><strong>Source-integrity rule</strong><p>462 is the total mixed-reference count, not the number of pure techniques, effects or shipped capabilities. Design styles, data/AI/architecture references, quality requirements and showcase categories remain distinct from implementable techniques. Each candidate must pass product-fit, licence, performance, responsive, accessibility and evidence checks before adoption.</p></div>
   <section className="ax-open-source-pack" aria-label="Verified open-source creative engineering sources">
    <header><span className="section-kicker">PUBLIC REPOSITORIES / SELECTIVE REUSE</span><h3>Open-source acceleration pack</h3><p>These are source projects, not wholesale dependencies. Existing AXIVESTRA components and data contracts stay in place.</p></header>
    <div className="ax-open-source-grid">
     <article><strong>React Bits</strong><span>MIT + Commons Clause</span><p>SpotlightCard and GlareHover adapters are retained here as isolated experiments only. Live workspaces do not use glare, spotlight or magnetic CTA effects; operational screens keep predictable pointer behaviour. Further source reuse must preserve its no-redistribution restriction.</p><a href="https://github.com/DavidHDev/react-bits" target="_blank" rel="noreferrer">Source repository ↗</a></article>
     <article><strong>Magic UI</strong><span>MIT</span><p>Copy-paste React component patterns for selective surfaces. The upstream project is a pnpm / Tailwind registry; do not add its whole stack to AXIVESTRA.</p><a href="https://github.com/magicuidesign/magicui" target="_blank" rel="noreferrer">Source repository ↗</a></article>
     <article><strong>Motion Primitives</strong><span>MIT · Motion + Tailwind</span><p>Useful interaction and transition patterns. AXIVESTRA keeps native CSS / browser APIs unless a measured workflow gap justifies adding dependencies.</p><a href="https://github.com/ibelick/motion-primitives" target="_blank" rel="noreferrer">Source repository ↗</a></article>
     <article><strong>HyperFrames</strong><span>Apache-2.0</span><p>Separate deterministic HTML/CSS-to-MP4 production path for demos and explainers; requires its own Node / FFmpeg / Bun toolchain, not an in-app renderer.</p><a href="https://github.com/heygen-com/hyperframes" target="_blank" rel="noreferrer">Source repository ↗</a></article>
     <article><strong>Hallmark</strong><span>MIT · developer-time skill</span><p>Design and rendered-browser audit reference. Used as a review method, not as a replacement theme system or an automatic redesign of existing screens.</p><a href="https://github.com/Nutlope/hallmark" target="_blank" rel="noreferrer">Source repository ↗</a></article>
     <article><strong>VoiceStudio</strong><span>AGPL-3.0 · separate local tool</span><p>Voice creation, dubbing and transcription are an adjacent workflow. Keep it outside the AXIVESTRA runtime; evaluate AGPL and model/voice rights before any distribution.</p><a href="https://github.com/debpalash/VoiceStudio" target="_blank" rel="noreferrer">Current source repository ↗</a></article>
    </div>
   </section>
  </section>}
  {tab==="concepts"&&<CreativeConceptsLab reducedMotion={settings.reducedMotion}/>}
  {tab==="visual"&&<VisualSystemsLab reducedMotion={settings.reducedMotion}/>}
  {tab==="map"&&<div className="ax-capability-grid">
   <article><Palette/><strong>Design token engine</strong><p>26 local theme presets and global CSS semantic tokens.</p><b>Implemented</b></article>
   <article><Activity/><strong>Motion preferences</strong><p>Intensity, speed, configurable preview duration, easing, direction and trigger.</p><b>Implemented</b></article>
   <article><Waves/><strong>Canvas2D particles</strong><p>Quality tiers, resize cleanup and reduced-motion pause.</p><b>Implemented</b></article>
   <article><Activity/><strong>Device quality tiers</strong><p>Manual profile selection; automatic GPU benchmarking is not enabled.</p><b className="partial">Manual profile</b></article>
   <article><Layers3/><strong>WebGL / WebGPU / 3D</strong><p>No new renderer was added; model viewer and shader pipeline require a separate validated slice.</p><b className="planned">Not implemented</b></article>
   <article><Aperture/><strong>Audio / WebXR / cinematic VFX</strong><p>No microphone capture, WebXR session or heavy post-processing is activated.</p><b className="planned">Not implemented</b></article>
  </div>}
 </section>;
}
