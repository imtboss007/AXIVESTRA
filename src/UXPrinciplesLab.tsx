import {useEffect,useRef,useState} from "react";
import type {CSSProperties,ReactNode,MouseEvent,PointerEvent} from "react";

const PRINCIPLES=[
 ["Rolling Numbers","Animate only real, changing metrics; the demo counter is isolated from business data."],
 ["Staggering","Reveal related items in a short, ordered sequence."],
 ["Exaggeration","Use a stronger but brief cue for an important action, never for routine navigation."],
 ["Shared Element Transitions","Carry a selected item between compact and detail views when the browser supports View Transitions."],
 ["Origin Awareness","Anchor an interaction cue to the actual pointer or keyboard activation origin."],
 ["Morph","Change a control between clearly related states while preserving its identity."],
 ["Scroll Snap","Keep horizontal collections aligned at meaningful item boundaries."],
 ["Squash and Stretch","Give a pressed control subtle tactile feedback without distorting its text or data."],
 ["Rubber Banding","Use bounded overscroll feedback; retain native platform scrolling and avoid trapping gestures."],
 ["Labor Illusion","Show real workflow stages and completed work; never invent percentages or artificial delays."],
 ["Doherty Threshold","Measure the immediate action response and provide fast feedback before longer work continues."],
 ["Anticipation","Preview the consequence of a consequential action before it is committed."],
 ["Skeleton Screens","Use content-shaped placeholders only while real content is loading."],
 ["Fitts's Law","Keep primary interactive targets comfortably large and easy to reach."],
 ["Von Restorff Effect","Give one primary action a clear visual distinction without competing accents."],
 ["Change Blindness","Show explicit before/after or changed-field feedback when records update."],
 ["Interruptible Motion","Allow a user to reverse or retarget an in-progress visual state."],
 ["Peak-End Rule","Finish workflows with a clear outcome, next step and recovery path."],
 ["Fling","Use native momentum scrolling for touch collections, with keyboard and button alternatives."]
] as const;

function PrincipleCard({index,name,description,children}:{index:number;name:string;description:string;children:ReactNode}){
 return <article className="ax-principle-card"><div className="ax-principle-meta"><span>{String(index+1).padStart(2,"0")}</span><strong>{name}</strong></div><p>{description}</p><div className="ax-principle-demo">{children}</div></afunction NavigationPatternsLab({reducedMotion}:{reducedMotion:boolean}){
 const [pattern,setPattern]=useState("morph");
 const [drawer,setDrawer]=useState(false),[searchOpen,setSearchOpen]=useState(false),[searchQuery,setSearchQuery]=useState("");
 const [active,setActive]=useState("Overview"),[collapsed,setCollapsed]=useState(true),[pushed,setPushed]=useState(false);
 const [scrollCompact,setScrollCompact]=useState(false),[growOpen,setGrowOpen]=useState(false),[tabIndex,setTabIndex]=useState(0);
 const [holdOpen,setHoldOpen]=useState(false),[titleCollapsed,setTitleCollapsed]=useState(false),[swipeStack,setSwipeStack]=useState(["Overview"]);
 const holdTimer=useRef<ReturnType<typeof setTimeout>|null>(null),holdTriggered=useRef(false);
 const swipeStart=useRef<{x:number;y:number;edge:boolean}|null>(null),tabSwipeStart=useRef<{x:number;y:number}|null>(null);
 const items=["Overview","Properties","Documents","Activity","Approvals"],tabItems=["Overview","Portfolio","Signals","Timeline"];
 const choices=[
  ["morph","Morphing navigation"],["top","Top morphing navigation"],["bottom","Bottom morphing navigation"],["layered","Layered drawer"],["right","Right-side drawer"],["serif","Serif side drawer"],["diagonal","Diagonal full-screen"],["push","Push-down drawer"],["pill","Floating pill"],["search","Bottom search"],["minimal","Minimal top morph"],["page","Page-drop navigation"],
  ["shrink","Shrinking-on-scroll"],["grow","Grow-into-menu"],["swipe-tabs","Swipe between tabs"],["animated-icons","Animated navigation icons"],["push-over","Push-over drawer"],["hold","Hold shortcuts"],["collapse-title","Collapsing title"],["swipe-back","Swipe-back"]
 ] as const;
 const drawerPatterns=["layered","right","serif","diagonal","push","page","push-over"];
 const searchResults=items.filter(item=>!searchQuery.trim()||item.toLocaleLowerCase().includes(searchQuery.trim().toLocaleLowerCase()));
 const currentSwipe=swipeStack[swipeStack.length-1]||"Overview";
 const clearHoldTimer=()=>{if(holdTimer.current!==null){clearTimeout(holdTimer.current);holdTimer.current=null;}};
 useEffect(()=>()=>clearHoldTimer(),[]);
 const selectDestination=(item:string)=>{setActive(item);setDrawer(false);setSearchOpen(false);setSearchQuery("");setPushed(false);};
 const selectPattern=(id:string)=>{
  clearHoldTimer();holdTriggered.current=false;swipeStart.current=null;tabSwipeStart.current=null;
  setPattern(id);setDrawer(false);setSearchOpen(false);setSearchQuery("");setPushed(false);setCollapsed(true);
  setScrollCompact(false);setGrowOpen(false);setTabIndex(0);setHoldOpen(false);setTitleCollapsed(false);setSwipeStack(["Overview"]);
 };
 const startHold=()=>{clearHoldTimer();holdTriggered.current=false;holdTimer.current=setTimeout(()=>{setHoldOpen(true);holdTriggered.current=true;holdTimer.current=null;},450);};
 const finishHold=()=>clearHoldTimer();
 const handleTabPointerDown=(event:PointerEvent<HTMLDivElement>)=>{tabSwipeStart.current={x:event.clientX,y:event.clientY};};
 const handleTabPointerUp=(event:PointerEvent<HTMLDivElement>)=>{
  const begin=tabSwipeStart.current;tabSwipeStart.current=null;if(!begin)return;
  const dx=event.clientX-begin.x,dy=event.clientY-begin.y;
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.25)setTabIndex(index=>Math.max(0,Math.min(tabItems.length-1,index+(dx<0?1:-1))));
 };
 const handleSwipeBackDown=(event:PointerEvent<HTMLDivElement>)=>{
  const rect=event.currentTarget.getBoundingClientRect();
  swipeStart.current={x:event.clientX-rect.left,y:event.clientY-rect.top,edge:event.clientX-rect.left<=32};
 };
 const goBackPreview=()=>setSwipeStack(stack=>stack.length>1?stack.slice(0,-1):stack);
 const handleSwipeBackUp=(event:PointerEvent<HTMLDivElement>)=>{
  const begin=swipeStart.current;swipeStart.current=null;if(!begin||!begin.edge)return;
  const rect=event.currentTarget.getBoundingClientRect(),dx=event.clientX-(rect.left+begin.x),dy=event.clientY-(rect.top+begin.y);
  if(dx>62&&Math.abs(dy)<Math.abs(dx))goBackPreview();
 };
 return <section className="ax-navigation-lab" aria-label="Navigation pattern interaction lab">
  <header className="ax-principles-head"><div><span className="section-kicker">NAVIGATION SYSTEM · INTERACTION LAB</span><h3>Navigation that feels intentional</h3><p>Twenty selectable navigation patterns: ten deduplicated Image 3/4 concepts, two original Image 8 previews and eight additional Image 8 studies. All are isolated prototypes—not production route changes.</p></div><span className="ax-principles-count">20 patterns</span></header>
  <div className="ax-nav-lab-layout">
   <nav className="ax-nav-pattern-picker" aria-label="Choose navigation pattern">{choices.map(([id,label])=><button type="button" key={id} className={pattern===id?"active":""} onClick={()=>selectPattern(id)} aria-pressed={pattern===id}>{label}</button>)}</nav>
   <div className={"ax-nav-stage "+(reducedMotion?"reduce":"")} data-pattern={pattern} onKeyDown={event=>{if(event.key==="Escape"){setDrawer(false);setSearchOpen(false);setPushed(false);setSearchQuery("");setGrowOpen(false);setHoldOpen(false);}}}>
    <div className={"ax-nav-preview-page "+(pushed?"pushed":"")+(pattern==="push-over"&&drawer?" pushed-over":"")+(collapsed?" collapsed":"")}>
     <div className="ax-nav-preview-top"><strong>AXIVESTRA</strong><button type="button" onClick={()=>setCollapsed(v=>!v)} aria-label="Toggle compact navigation" aria-expanded={!collapsed} aria-pressed={collapsed}>☰</button></div>
     <div className="ax-nav-preview-content"><span className="section-kicker">WORKSPACE</span><h4>{active}</h4><p>Contextual navigation keeps the current workspace visible while the destination changes.</p><div className="ax-nav-preview-metrics"><span>Portfolio</span><span>Records</span><span>Activity</span></div></div>
     {pattern==="morph"?<div className="ax-nav-morph">
       <button type="button" className="ax-nav-morph-trigger" aria-expanded={!collapsed} onClick={()=>setCollapsed(v=>!v)}>{active}<span aria-hidden="true">⌄</span></button>
       {!collapsed&&<nav className="ax-nav-morph-menu" aria-label="Morphing navigation destinations">{items.map(x=><button type="button" key={x} aria-label={x} aria-pressed={active===x} className={active===x?"selected":""} onClick={()=>{setActive(x);setCollapsed(true);}}>{x}</button>)}</nav>}
      </div>:null}
     {pattern==="top"||pattern==="minimal"?<nav className={"ax-nav-topbar "+(pattern==="minimal"?"minimal":"")} aria-label="Top navigation destinations">{items.slice(0,4).map(x=><button type="button" key={x} aria-label={x} aria-pressed={active===x} className={active===x?"selected":""} onClick={()=>setActive(x)}>{x}</button>)}</nav>:null}
     {pattern==="bottom"?<nav className="ax-nav-bottom" aria-label="Bottom navigation destinations">{items.slice(0,4).map((x,i)=><button type="button" key={x} aria-label={x} aria-pressed={active===x} className={active===x?"selected":""} onClick={()=>setActive(x)}><span aria-hidden="true">{["⌂","▦","▤","◷"][i]}</span>{x}</button>)}</nav>:null}
     {pattern==="pill"?<nav className="ax-nav-floating" aria-label="Floating navigation destinations">{items.slice(0,3).map(x=><button type="button" key={x} aria-label={x} aria-pressed={active===x} className={active===x?"selected":""} onClick={()=>setActive(x)}>{x}</button>)}</nav>:null}
     {pattern==="search"&&searchOpen?<form id="ax-nav-searchbar" role="search" className="ax-nav-searchbar" aria-label="Bottom navigation search" onSubmit={event=>{event.preventDefault();if(searchResults[0])selectDestination(searchResults[0]);}}>
       <input type="search" aria-label="Search destinations" placeholder="Search workspace…" autoFocus value={searchQuery} onChange={event=>setSearchQuery(event.target.value)} onKeyDown={event=>{if(event.key==="Escape"){event.preventDefault();setSearchOpen(false);setSearchQuery("");}}}/>
       <button type="button" onClick={()=>{setSearchOpen(false);setSearchQuery("");}} aria-label="Close bottom search">Close</button>
       <div className="ax-nav-search-results" role="listbox" aria-label="Navigation search results">
        {searchResults.length?searchResults.map(item=><button type="button" role="option" aria-label={item} aria-selected={active===item} key={item} onClick={()=>selectDestination(item)}>{item}<span aria-hidden="true">↗</span></button>):<p role="status">No matching destinations</p>}
       </div>
      </form>:null}
     {pattern==="shrink"?<div className="ax-nav-scroll-demo" role="region" aria-label="Scroll region for shrinking navigation" onScroll={event=>setScrollCompact(event.currentTarget.scrollTop>28)}>
       <div className={"ax-nav-shrink-header "+(scrollCompact?"compact":"")}><strong>AXIVESTRA</strong><span>{scrollCompact?"Portfolio":"Asset Intelligence"}</span></div>
       <div className="ax-nav-scroll-content"><p>Scroll inside this preview to compact its local navigation header.</p>{["Portfolio overview","Property register","Documents and diligence","Activity and follow-ups","Approvals and decisions"].map((x,i)=><article key={x}><b>0{i+1}</b><span>{x}</span></article>)}</div>
      </div>:null}
     {pattern==="grow"?<div className="ax-nav-grow-demo">
       <button type="button" className="ax-nav-grow-trigger" aria-expanded={growOpen} aria-controls="ax-nav-grow-menu" onClick={()=>setGrowOpen(v=>!v)}><span aria-hidden="true">＋</span>{growOpen?"Close workspace menu":"Grow into workspace menu"}</button>
       {growOpen&&<nav id="ax-nav-grow-menu" className="ax-nav-grow-menu" aria-label="Expanded workspace destinations">{items.map(x=><button type="button" key={x} aria-pressed={active===x} onClick={()=>{setActive(x);setGrowOpen(false);}}>{x}</button>)}</nav>}
      </div>:null}
     {pattern==="swipe-tabs"?<div className="ax-nav-swipe-tabs-demo">
       <div className="ax-nav-swipe-tabs" role="tablist" aria-label="Swipe between preview tabs" onPointerDown={handleTabPointerDown} onPointerUp={handleTabPointerUp} onPointerCancel={()=>{tabSwipeStart.current=null;}}>
        {tabItems.map((x,i)=><button type="button" role="tab" id={"ax-swipe-tab-"+i} aria-controls="ax-swipe-panel" aria-selected={tabIndex===i} tabIndex={tabIndex===i?0:-1} key={x} onClick={()=>setTabIndex(i)} onKeyDown={event=>{if(event.key==="ArrowRight"||event.key==="ArrowLeft"){event.preventDefault();setTabIndex(index=>Math.max(0,Math.min(tabItems.length-1,index+(event.key==="ArrowRight"?1:-1))));}}}>{x}</button>)}
       </div>
       <div id="ax-swipe-panel" role="tabpanel" aria-labelledby={"ax-swipe-tab-"+tabIndex} className="ax-nav-swipe-panel"><strong>{tabItems[tabIndex]}</strong><p>Swipe horizontally in this preview, or use the tab and step controls.</p></div>
       <div className="ax-nav-swipe-controls"><button type="button" disabled={tabIndex===0} onClick={()=>setTabIndex(i=>Math.max(0,i-1))}>Previous</button><button type="button" disabled={tabIndex===tabItems.length-1} onClick={()=>setTabIndex(i=>Math.min(tabItems.length-1,i+1))}>Next</button></div>
      </div>:null}
     {pattern==="animated-icons"?<nav className="ax-nav-animated-icons" aria-label="Animated navigation icon preview">{["Overview","Properties","Documents","Activity","Approvals"].map((x,i)=><button type="button" key={x} aria-label={x} aria-pressed={active===x} className={active===x?"selected":""} onClick={()=>setActive(x)}><span aria-hidden="true" className="ax-nav-icon-glyph">{["⌂","▦","▤","◷","✦"][i]}</span><small>{x}</small></button>)}</nav>:null}
     {pattern==="hold"?<div className="ax-nav-hold-demo">
       <button type="button" className="ax-nav-hold-trigger" aria-expanded={holdOpen} aria-controls="ax-nav-hold-menu" onPointerDown={startHold} onPointerUp={finishHold} onPointerLeave={finishHold} onPointerCancel={finishHold} onClick={()=>{if(holdTriggered.current){holdTriggered.current=false;return;}setHoldOpen(v=>!v);}} onKeyDown={event=>{if(event.key==="Escape")setHoldOpen(false);}}>Press and hold for shortcuts <span aria-hidden="true">⌁</span></button>
       {holdOpen&&<nav id="ax-nav-hold-menu" className="ax-nav-hold-menu" aria-label="Quick workspace shortcuts">{["Create record","Search workspace","Open follow-ups"].map(x=><button type="button" key={x} onClick={()=>{setActive(x);setHoldOpen(false);}}>{x}</button>)}</nav>}
       <small>Hold for 450 ms, or activate with click/keyboard.</small>
      </div>:null}
     {pattern==="collapse-title"?<div className="ax-nav-collapse-title-demo">
       <button type="button" className={"ax-nav-collapse-title "+(titleCollapsed?"compact":"")} aria-expanded={!titleCollapsed} aria-pressed={titleCollapsed} onClick={()=>setTitleCollapsed(v=>!v)}><strong>{titleCollapsed?"AX":"AXIVESTRA"}</strong><span>{titleCollapsed?"Expand workspace title":"Collapse workspace title"}</span></button>
       <p>Only this preview title changes; the app header and route remain untouched.</p>
      </div>:null}
     {pattern==="swipe-back"?<div className="ax-nav-swipeback-demo">
       <div className="ax-nav-swipeback-bar"><button type="button" disabled={swipeStack.length<=1} onClick={goBackPreview}>Back</button><strong>{currentSwipe}</strong><small>{swipeStack.length} preview step{swipeStack.length===1?"":"s"}</small></div>
       <div className="ax-nav-swipeback-panel" role="region" aria-label="Local swipe-back preview panel" onPointerDown={handleSwipeBackDown} onPointerUp={handleSwipeBackUp} onPointerCancel={()=>{swipeStart.current=null;}}>
        <p>Swipe right from the left edge to return to the prior preview destination. Vertical scrolling and browser history are unchanged.</p>
        <nav aria-label="Preview history destinations">{items.map(x=><button type="button" key={x} aria-pressed={currentSwipe===x} onClick={()=>setSwipeStack(stack=>[...stack,x])}>{x}</button>)}</nav>
       </div>
      </div>:null}
    </div>
    {drawerPatterns.includes(pattern)?<>
      <button type="button" className="ax-nav-open" onClick={()=>{setDrawer(v=>!v);setPushed(pattern==="push"?!drawer:false);}} aria-expanded={drawer} aria-controls="ax-nav-drawer-preview">{drawer?"Close navigation":"Open navigation"}</button>
      <nav id="ax-nav-drawer-preview" aria-label="Drawer destinations" aria-hidden={!drawer} className={"ax-nav-drawer "+pattern+(drawer?" open":"")}>
       <div><strong>{pattern==="serif"?"Workspace":"Navigate"}</strong><button type="button" onClick={()=>{setDrawer(false);setPushed(false);}} aria-label="Close navigation">×</button></div>
       {items.map(x=><button type="button" key={x} aria-label={x} aria-current={active===x?"page":undefined} className={active===x?"selected":""} onClick={()=>selectDestination(x)}>{x}<span aria-hidden="true">↗</span></button>)}
      </nav>
     </>:null}
    {pattern==="search"&&!searchOpen?<button type="button" className="ax-nav-search-trigger" aria-expanded={searchOpen} aria-controls="ax-nav-searchbar" onClick={()=>{setSearchOpen(true);setSearchQuery("");}}>Open bottom search</button>:null}
   </div>
  </div>
  <p className="ax-principles-foot">Mouse, keyboard and touch alternatives · 44px minimum control targets · reduced-motion-safe previews · Escape closes temporary menus · swipe-back stays inside this demo and never changes browser history or business routes.</p>
 </section>;
}/section>;
}

function CreativeEffectsLab({reducedMotion}:{reducedMotion:boolean}){
 const [spiral,setSpiral]=useState(false),[float,setFloat]=useState(false),[tilt,setTilt]=useState(false),[dust,setDust]=useState(false);
 const [pointer,setPointer]=useState({x:50,y:50});
 const gallery=useRef<HTMLDivElement>(null);
 return <section className="ax-creative-effects-lab" aria-label="Creative effects prototypes">
  <header className="ax-principles-head"><div><span className="section-kicker">CREATIVE ENGINEERING · EFFECTS LAB</span><h3>Selective visual effects</h3><p>Six references translated into lightweight, optional prototypes. Heavy 3D and GPU effects are not simulated as production capabilities.</p></div><span className="ax-principles-count">6 prototypes</span></header>
  <div className="ax-effects-grid">
   <article><strong>Action spiral</strong><button type="button" className={"ax-effect-spiral "+(spiral&&!reducedMotion?"active":"")} onClick={()=>setSpiral(v=>!v)} aria-pressed={spiral}><i>↗</i><span>{spiral?"Reset":"Activate"}</span></button><small>Short CSS orbit cue; reduced-motion fallback is static.</small></article>
   <article><strong>Dynamic hand / cursor reveal</strong><div className="ax-effect-reveal" role="group" aria-label="Dynamic hand / cursor reveal preview" tabIndex={0} onPointerMove={e=>{const r=e.currentTarget.getBoundingClientRect();setPointer({x:(e.clientX-r.left)/r.width*100,y:(e.clientY-r.top)/r.height*100});}} onKeyDown={event=>{const step=event.shiftKey?10:4;if(event.key==="ArrowRight"||event.key==="ArrowLeft"){event.preventDefault();setPointer(current=>({...current,x:Math.max(0,Math.min(100,current.x+(event.key==="ArrowRight"?step:-step)))}));}else if(event.key==="ArrowUp"||event.key==="ArrowDown"){event.preventDefault();setPointer(current=>({...current,y:Math.max(0,Math.min(100,current.y+(event.key==="ArrowDown"?step:-step)))}));}}} style={{"--px":pointer.x+"%","--py":pointer.y+"%"} as CSSProperties}><span>Move pointer, touch or use arrow keys</span></div><small>Pointer/touch spotlight with keyboard arrow control; all tracking is local to this preview.</small></article>
   <article><strong>Infinite gallery</strong><div className="ax-effect-gallery" ref={gallery} tabIndex={0} aria-label="Horizontally scrollable visual gallery">{["Overview","Signals","Portfolio","Documents","Network","Activity"].map((x,i)=><span key={x}><b>0{i+1}</b>{x}</span>)}</div><small>Native horizontal scroll and keyboard navigation.</small></article>
   <article><strong>Zero gravity</strong><button type="button" className={"ax-effect-float "+(float&&!reducedMotion?"active":"")} onClick={()=>setFloat(v=>!v)} aria-pressed={float}>{["Records","Signals","Assets"].map(x=><i key={x}>{x}</i>)}</button><small>Opt-in floating motion; no movement when reduced motion is enabled.</small></article>
   <article><strong>3D environment</strong><button type="button" className={"ax-effect-3d "+(tilt&&!reducedMotion?"active":"")} onClick={()=>setTilt(v=>!v)} aria-pressed={tilt}><span>AXIVESTRA</span><small>Spatial preview</small></button><small>CSS perspective card only; not a WebGL renderer.</small></article>
   <article><strong>Dust hologram</strong><button type="button" className={"ax-effect-hologram "+(dust&&!reducedMotion?"active":"")} onClick={()=>setDust(v=>!v)} aria-pressed={dust}><span>INTELLIGENCE</span><i/><i/><i/></button><small>Decorative CSS particle treatment; disabled by default.</small></article>
  </div>
  {reducedMotion&&<p className="ax-principles-foot">Reduced-motion preference is active: all effects remain static or use immediate state changes.</p>}
 </section>;
}

export default function UXPrinciplesLab({reducedMotion}:{reducedMotion:boolean}){
 const [count,setCount]=useState(1284),[stagger,setStagger]=useState(0),[emphasis,setEmphasis]=useState(false),[shared,setShared]=useState(false);
 const [origin,setOrigin]=useState({x:50,y:50}),[morphed,setMorphed]=useState(false),[snap,setSnap]=useState(0),[pressed,setPressed]=useState(false);
 const [bounded,setBounded]=useState(false),[stage,setStage]=useState(0),[latency,setLatency]=useState<number|null>(null),[preview,setPreview]=useState(false);
 const [loading,setLoading]=useState(false),[highlight,setHighlight]=useState(false),[changed,setChanged]=useState(false),[interrupt,setInterrupt]=useState(35),[complete,setComplete]=useState(false);
 const scrollRef=useRef<HTMLDivElement>(null);
 useEffect(()=>{if(reducedMotion||!stagger)return;const id=window.setTimeout(()=>setStagger(0),1100);return()=>window.clearTimeout(id);},[stagger,reducedMotion]);
 const startProgress=()=>{setStage(0);let n=0;const step=()=>{n+=1;setStage(n);if(n<3)window.setTimeout(step,350);};step();};
 const measure=()=>{const start=performance.now();window.requestAnimationFrame(()=>window.requestAnimationFrame(()=>setLatency(Math.max(0,Math.round(performance.now()-start)))));};
 const revealLoading=()=>{setLoading(true);window.setTimeout(()=>setLoading(false),650);};
 const moveOrigin=(event:MouseEvent<HTMLButtonElement>)=>{const r=event.currentTarget.getBoundingClientRect();setOrigin({x:Math.round((event.clientX-r.left)/r.width*100),y:Math.round((event.clientY-r.top)/r.height*100)});};
 const sharedChange=()=>{const doc=document as Document&{startViewTransition?:(cb:()=>void)=>unknown};if(!reducedMotion&&doc.startViewTransition)doc.startViewTransition(()=>setShared(v=>!v));else setShared(v=>!v);};
 return <section className="ax-principles-lab" aria-label="Nineteen UX principles interactive implementation lab">
  <header className="ax-principles-head"><div><span className="section-kicker">INTERACTION ENGINE · QA LAB</span><h3>19 UX principles</h3><p>Each principle has an interactive, keyboard-operable example. Product workflows use the same rules only where they improve clarity or task completion.</p></div><span className="ax-principles-count">19 / 19 demos</span></header>
  <div className="ax-principles-grid">
   <PrincipleCard index={0} name={PRINCIPLES[0][0]} description={PRINCIPLES[0][1]}><strong className="ax-principle-number" aria-live="polite">{count.toLocaleString("en-IN")}</strong><button onClick={()=>setCount(v=>v+1)}>Increase sample counter</button><small>Demo-only value · not a live AXIVESTRA metric</small></PrincipleCard>
   <PrincipleCard index={1} name={PRINCIPLES[1][0]} description={PRINCIPLES[1][1]}><button onClick={()=>setStagger(v=>v+1)}>Replay sequence</button><div className={"ax-stagger-row "+(stagger?"play":"")}>{["Records","Relationships","Tasks","Signals"].map((x,i)=><span key={x} style={{"--stagger":i} as CSSProperties}>{x}</span>)}</div></PrincipleCard>
   <PrincipleCard index={2} name={PRINCIPLES[2][0]} description={PRINCIPLES[2][1]}><button className={emphasis?"ax-emphasis-active":""} onClick={()=>setEmphasis(v=>!v)} aria-pressed={emphasis}>Toggle priority emphasis</button><small>{emphasis?"Priority state highlighted":"Neutral state"}</small></PrincipleCard>
   <PrincipleCard index={3} name={PRINCIPLES[3][0]} description={PRINCIPLES[3][1]}><button onClick={sharedChange}>Open / close detail</button><div className={"ax-shared-demo "+(shared?"expanded":"")}><span>AX</span><strong>{shared?"Asset detail":"Asset row"}</strong></div><small>View Transition API with instant fallback</small></PrincipleCard>
   <PrincipleCard index={4} name={PRINCIPLES[4][0]} description={PRINCIPLES[4][1]}><button className="ax-origin-demo" onClick={moveOrigin} style={{"--origin-x":origin.x+"%","--origin-y":origin.y+"%"} as CSSProperties}>Tap / click to set origin</button><small>Origin: {origin.x}% × {origin.y}%</small></PrincipleCard>
   <PrincipleCard index={5} name={PRINCIPLES[5][0]} description={PRINCIPLES[5][1]}><button onClick={()=>setMorphed(v=>!v)} aria-expanded={morphed}>{morphed?"Collapse":"Expand"} related details</button><div className={"ax-morph-demo "+(morphed?"open":"")}><span>Asset identity</span>{morphed&&<small>Owner · status · next action</small>}</div></PrincipleCard>
   <PrincipleCard index={6} name={PRINCIPLES[6][0]} description={PRINCIPLES[6][1]}><div className="ax-snap-demo" ref={scrollRef} tabIndex={0} aria-label="Scroll-snap examples">{["Overview","Documents","Activity","Approvals"].map((x,i)=><span key={x} className={snap===i?"selected":""}>{x}</span>)}</div><div className="ax-inline-actions"><button onClick={()=>{const n=Math.max(0,snap-1);setSnap(n);scrollRef.current?.children[n]?.scrollIntoView({block:"nearest",inline:"start"});}}>Previous</button><button onClick={()=>{const n=Math.min(3,snap+1);setSnap(n);scrollRef.current?.children[n]?.scrollIntoView({block:"nearest",inline:"start"});}}>Next</button></div></PrincipleCard>
   <PrincipleCard index={7} name={PRINCIPLES[7][0]} description={PRINCIPLES[7][1]}><button className={"ax-squash-demo "+(pressed?"pressed":"")} onPointerDown={()=>setPressed(true)} onPointerUp={()=>setPressed(false)} onPointerLeave={()=>setPressed(false)} onBlur={()=>setPressed(false)}>Press feedback</button><small>Subtle scale only; text remains undistorted</small></PrincipleCard>
   <PrincipleCard index={8} name={PRINCIPLES[8][0]} description={PRINCIPLES[8][1]}><div className={"ax-bounded-demo "+(bounded?"bounce":"")}><span>Bounded panel</span><button onClick={()=>setBounded(v=>!v)}>Show boundary feedback</button></div><small>Native scroll remains available</small></PrincipleCard>
   <PrincipleCard index={9} name={PRINCIPLES[9][0]} description={PRINCIPLES[9][1]}><button onClick={startProgress}>Run real staged demo</button><div className="ax-stage-track" aria-label={"Demo stage "+stage+" of 3"}>{[1,2,3].map(n=><span key={n} className={stage>=n?"done":""}>{stage>n?"✓":n}</span>)}</div><small>{stage===3?"All demo stages complete":stage?"Stage "+stage+" of 3":"Idle"}</small></PrincipleCard>
   <PrincipleCard index={10} name={PRINCIPLES[10][0]} description={PRINCIPLES[10][1]}><button onClick={measure}>Measure immediate response</button><small>{latency===null?"Not measured":"Measured two-frame UI response: "+latency+" ms"}</small></PrincipleCard>
   <PrincipleCard index={11} name={PRINCIPLES[11][0]} description={PRINCIPLES[11][1]}><button onClick={()=>setPreview(v=>!v)}>{preview?"Hide":"Preview"} consequence</button><div className="ax-anticipation-demo">{preview?"This action will mark the record for review.":"No change will be made until you confirm."}</div></PrincipleCard>
   <PrincipleCard index={12} name={PRINCIPLES[12][0]} description={PRINCIPLES[12][1]}><button onClick={revealLoading} disabled={loading}>Load sample content</button>{loading?<div className="ax-skeleton-demo"><i/><i/><i/></div>:<small>Sample content ready</small>}</PrincipleCard>
   <PrincipleCard index={13} name={PRINCIPLES[13][0]} description={PRINCIPLES[13][1]}><button className="ax-fitts-demo">44px minimum target</button><small>Keyboard focus and pointer operation</small></PrincipleCard>
   <PrincipleCard index={14} name={PRINCIPLES[14][0]} description={PRINCIPLES[14][1]}><button className={highlight?"":"ax-unique-action"} onClick={()=>setHighlight(v=>!v)} aria-pressed={!highlight}>{highlight?"Reset":"Primary action"}</button><small>One standout action; supporting controls stay neutral</small></PrincipleCard>
   <PrincipleCard index={15} name={PRINCIPLES[15][0]} description={PRINCIPLES[15][1]}><button onClick={()=>setChanged(v=>!v)}>Change sample record</button><div className="ax-change-demo"><span>Status</span><strong>{changed?"In review":"Draft"}</strong><small aria-live="polite">{changed?"Changed just now · previous: Draft":"No recent changes"}</small></div></PrincipleCard>
   <PrincipleCard index={16} name={PRINCIPLES[16][0]} description={PRINCIPLES[16][1]}><label className="ax-interrupt-control">Transition position <input type="range" min="0" max="100" value={interrupt} onChange={e=>setInterrupt(Number(e.target.value))}/></label><div className="ax-interrupt-track"><i style={{left:interrupt+"%"}}/></div><small>Retarget at any time · {interrupt}%</small></PrincipleCard>
   <PrincipleCard index={17} name={PRINCIPLES[17][0]} description={PRINCIPLES[17][1]}><button onClick={()=>setComplete(v=>!v)}>{complete?"Reset outcome":"Complete demo task"}</button><div className="ax-completion-demo" role="status">{complete?"Completed · next step: review the saved result.":"Task not yet completed."}</div></PrincipleCard>
   <PrincipleCard index={18} name={PRINCIPLES[18][0]} description={PRINCIPLES[18][1]}><div className="ax-fling-demo" tabIndex={0} aria-label="Touch-scroll cards with native momentum">{["One","Two","Three","Four","Five"].map(x=><span key={x}>{x}</span>)}</div><small>Native touch momentum · scroll-snap · keyboard scroll</small></PrincipleCard>
  </div>
  <NavigationPatternsLab reducedMotion={reducedMotion}/>
  <CreativeEffectsLab reducedMotion={reducedMotion}/>
  <p className="ax-principles-foot">Reduced motion: decorative transitions are removed; all actions remain available without animation. Demo-only timings do not represent live workflow performance.</p>
 </section>;
}
