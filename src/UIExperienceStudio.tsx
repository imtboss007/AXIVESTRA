import {useEffect,useRef,useState,type CSSProperties} from "react";
import {Activity,Aperture,Check,Layers3,Palette,RotateCcw,Sparkles,Waves} from "lucide-react";
import {UI_THEME_PRESETS,type UIExperienceSettings} from "./lib/ui-experience.mjs";
import UXPrinciplesLab from "./UXPrinciplesLab";
import "./ui-experience.css";

type Props={settings:UIExperienceSettings;onChange:(s:UIExperienceSettings)=>void};
type PreviewDirection="left"|"right"|"up"|"down";
type PreviewTrigger="manual"|"focus"|"change";
const EFFECTS=[["bloom","Bloom / glow","Soft light around highlights"],["grain","Film grain","Analog texture"],["hologram","Holographic","Iridescent sweep"],["scanlines","CRT scanlines","Display texture"],["liquid","Liquid glass","Layered translucent surface"],["particles","Particle field","Canvas2D network particles"]] as const;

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
 const [tab,setTab]=useState<"presets"|"motion"|"principles"|"vfx"|"map">("presets");
 const [effect,setEffect]=useState<string>("bloom");
 const [replay,setReplay]=useState(0);
 const [showAllThemes,setShowAllThemes]=useState(false);
 const [previewDuration,setPreviewDuration]=useState(420);
 const [previewEasing,setPreviewEasing]=useState("cubic-bezier(0.2,0.8,0.2,1)");
 const [previewDirection,setPreviewDirection]=useState<PreviewDirection>("left");
 const [previewTrigger,setPreviewTrigger]=useState<PreviewTrigger>("manual");
 const [previewEnabled,setPreviewEnabled]=useState(true);
 const theme=UI_THEME_PRESETS.find(x=>x.id===settings.themeId)||UI_THEME_PRESETS[0];
 const featuredThemeIds=["night-marine","minimal-premium","enterprise-saas","bento-grid"];
 const displayedThemes=showAllThemes?UI_THEME_PRESETS:UI_THEME_PRESETS.filter(t=>featuredThemeIds.includes(t.id));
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
  onChange({themeId:"night-marine",motionIntensity:55,motionSpeed:100,vfxQuality:"balanced",reducedMotion:false});
  setEffect("bloom");setReplay(x=>x+1);setPreviewDuration(420);setPreviewEasing("cubic-bezier(0.2,0.8,0.2,1)");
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
   <button type="button" className={tab==="vfx"?"active":""} aria-pressed={tab==="vfx"} onClick={()=>setTab("vfx")}><Aperture size={15}/> VFX</button>
   <button type="button" className={tab==="map"?"active":""} aria-pressed={tab==="map"} onClick={()=>setTab("map")}><Layers3 size={15}/> Capabilities</button>
  </nav>
  {tab==="presets"&&<div className="ax-studio-layout">
   <section className="ax-studio-controls">
    <div className="ax-studio-title"><div><strong>Signature visual direction</strong><small>Four curated styles first; open the full library when you need it</small></div><span>{UI_THEME_PRESETS.length} styles</span></div>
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
  {tab==="vfx"&&<div className="ax-studio-layout">
   <section className="ax-studio-controls">
    <div className="ax-studio-title"><div><strong>Effect modules</strong><small>One preview effect at a time</small></div><span>Optional</span></div>
    <div className="ax-effect-list">{EFFECTS.map(([id,name,detail])=><button type="button" key={id} className={effect===id?"selected":""} aria-pressed={effect===id} onClick={()=>setEffect(id)}><span><strong>{name}</strong><small>{detail}</small></span>{effect===id&&<Check size={15}/>}</button>)}</div>
    <label className="ax-range">Quality<select aria-label="VFX preview quality" value={settings.vfxQuality} onChange={e=>update({vfxQuality:e.target.value as UIExperienceSettings["vfxQuality"]})}><option value="low">Low</option><option value="balanced">Balanced</option><option value="high">High</option></select></label>
   </section>
   <section className="ax-vfx-stage"><div className="ax-studio-label"><span>● EFFECT PREVIEW</span><span>{effect}</span></div>
    <div className={"ax-vfx-preview ax-vfx-"+effect}>{effect==="particles"&&<ParticleField quality={settings.vfxQuality} reducedMotion={settings.reducedMotion}/>}<div className="ax-vfx-core"><span>AX</span><strong>{effect==="bloom"?"Luminous layer":effect==="grain"?"Analog texture":effect==="hologram"?"Iridescent material":effect==="scanlines"?"Display surface":"Refraction surface"}</strong><small>Interactive effect study</small></div></div>
    <p className="ax-studio-note">Browser-native previews only; not full cinematic compositing or a native 3D renderer.</p>
   </section>
  </div>}
  {tab==="map"&&<div className="ax-capability-grid">
   <article><Palette/><strong>Design token engine</strong><p>26 local theme presets and global CSS semantic tokens.</p><b>Implemented</b></article>
   <article><Activity/><strong>Motion preferences</strong><p>Intensity, speed, configurable preview duration, easing, direction and trigger.</p><b>Implemented</b></article>
   <article><Waves/><strong>Canvas2D particles</strong><p>Quality tiers, resize cleanup and reduced-motion pause.</p><b>Implemented</b></article>
   <article><Sparkles/><strong>Device quality tiers</strong><p>Manual profile selection; automatic GPU benchmarking is not enabled.</p><b className="partial">Manual profile</b></article>
   <article><Layers3/><strong>WebGL / WebGPU / 3D</strong><p>No new renderer was added; model viewer and shader pipeline require a separate validated slice.</p><b className="planned">Not implemented</b></article>
   <article><Aperture/><strong>Audio / WebXR / cinematic VFX</strong><p>No microphone capture, WebXR session or heavy post-processing is activated.</p><b className="planned">Not implemented</b></article>
  </div>}
 </section>;
}
