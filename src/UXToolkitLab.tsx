import {useMemo,useState} from "react";
import "./ux-toolkit-lab.css";

const RECENT_DESTINATIONS=["Property register","Document vault","Follow-up registry","Financial overview","Contact directory"];
const ADDRESS_EXAMPLES=["Bengaluru, Karnataka","Mysuru, Karnataka","Chennai, Tamil Nadu","Coimbatore, Tamil Nadu"];
const SEARCH_EXAMPLES=["Residential property","Commercial property","Document vault","Ownership register","Capital overview","Follow-up registry"];
const LOADERS=[
 ["portfolio-zoom","Portfolio zoom","Depth layers pull forward into the portfolio."],
 ["sliced-letters","Sliced letters","The wordmark resolves in offset typographic slices."],
 ["curtain-lift","Curtain lift","A covering plane lifts to reveal the workspace."],
 ["gradient-sweep","Gradient sweep","A restrained colour band travels across the loading surface."],
 ["spinning-cube","Spinning cube","A small dimensional marker rotates while content is prepared."],
 ["blurred-clip","Blurred clip","A blurred surface sharpens through a vertical reveal."],
 ["hero-drop","Hero drop","The page identity lands into place before the content appears."]
] as const;

function localDate(){
 const date=new Date();
 return date.getFullYear()+"-"+String(date.getMonth()+1).padStart(2,"0")+"-"+String(date.getDate()).padStart(2,"0");
}
function normalize(value:string){
 return value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase().trim();
}

export default function UXToolkitLab({reducedMotion}:{reducedMotion:boolean}){
 const [closure,setClosure]=useState(false);
 const [tasks,setTasks]=useState([false,false,false]);
 const [emptyCreated,setEmptyCreated]=useState(false);
 const [hintVisible,setHintVisible]=useState(true);
 const [hierarchyDone,setHierarchyDone]=useState(false);
 const [stickySaved,setStickySaved]=useState(false);
 const [primaryStep,setPrimaryStep]=useState(0);
 const [quantity,setQuantity]=useState(2);
 const [liveTitle,setLiveTitle]=useState("Property acquisition review");
 const [search,setSearch]=useState("");
 const [validationValue,setValidationValue]=useState("");
 const [validationTried,setValidationTried]=useState(false);
 const [address,setAddress]=useState("");
 const [addressOpen,setAddressOpen]=useState(false);
 const [targetDate,setTargetDate]=useState(localDate);
 const [recent,setRecent]=useState(RECENT_DESTINATIONS.slice(0,3));
 const [loadRuns,setLoadRuns]=useState<Record<string,number>>({});
 const taskDone=tasks.filter(Boolean).length;
 const searchResults=useMemo(()=>SEARCH_EXAMPLES.filter(item=>normalize(item).includes(normalize(search))),[search]);
 const addressResults=useMemo(()=>ADDRESS_EXAMPLES.filter(item=>normalize(item).includes(normalize(address))),[address]);
 const validationError=validationValue.trim().length<4;
 const playLoader=(id:string)=>setLoadRuns(current=>({...current,[id]:(current[id]||0)+1}));
 return <section className={"ax-ux-toolkit"+(reducedMotion?" is-reduced":"")} aria-label="Foundational UX principles, practical UI patterns and loading animations">
  <header className="ax-uxt-header"><div><span className="section-kicker">PRODUCT UX · REFERENCE WORKBENCH</span><h3>Principles, patterns and pre-loaders</h3><p>Interactive, isolated studies based on the supplied references. Each control changes its preview; none writes to AXIVESTRA business data or changes production navigation.</p></div><span className="ax-uxt-count">5 principles · 10 patterns · 7 loaders</span></header>

  <section className="ax-uxt-section" aria-labelledby="ax-uxt-principles-title">
   <div className="ax-uxt-section-head"><div><span>01 / FOUNDATIONS</span><h4 id="ax-uxt-principles-title">Five UI principles</h4></div><p>Recognition, progress and hierarchy should make a task easier to understand—not add decoration.</p></div>
   <div className="ax-uxt-principles">
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>01</b><h5>Law of closure</h5></div><p>Let the eye complete a familiar shape from partial information.</p><div className="ax-uxt-preview ax-uxt-closure-preview"><div className={"ax-uxt-closure-shape"+(closure?" complete":"")} aria-label={closure?"Complete circle":"Circle with intentional gaps"} role="img"><i/><i/><i/><i/></div><button type="button" onClick={()=>setClosure(value=>!value)} aria-pressed={closure}>{closure?"Show open form":"Complete the shape"}</button></div></article>
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>02</b><h5>Zeigarnik effect</h5></div><p>Keep unfinished steps visible so people can resume without reconstructing progress.</p><div className="ax-uxt-preview"><div className="ax-uxt-progress"><strong>{taskDone} of 3 steps</strong><span>{Math.round(taskDone/3*100)}% complete</span></div><div className="ax-uxt-progress-track"><i style={{width:(taskDone/3*100)+"%"}}/></div>{["Confirm property identity","Review ownership details","Attach supporting documents"].map((item,index)=><label className="ax-uxt-check" key={item}><input type="checkbox" checked={tasks[index]} onChange={event=>setTasks(current=>current.map((value,i)=>i===index?event.target.checked:value))}/><span>{item}</span></label>)}</div></article>
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>03</b><h5>Empty states</h5></div><p>Explain why a view is empty and give a useful next action or recovery route.</p><div className="ax-uxt-preview"><div className="ax-uxt-empty"><span aria-hidden="true">＋</span><strong>{emptyCreated?"Sample record ready":"No records yet"}</strong><small>{emptyCreated?"The preview now contains a local example.":"Start with one record; saved content will appear here."}</small><button type="button" onClick={()=>setEmptyCreated(value=>!value)}>{emptyCreated?"Reset empty state":"Create sample record"}</button></div></div></article>
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>04</b><h5>Banner blindness</h5></div><p>Place relevant guidance beside the task instead of relying on a large promotional banner.</p><div className="ax-uxt-preview"><div className="ax-uxt-context"><strong>Ownership review</strong><p>Check that the recorded allocation totals 100% before saving.</p>{hintVisible?<aside role="status"><span>Context tip</span><p>Review each property independently; do not combine percentages across unrelated assets.</p><button type="button" onClick={()=>setHintVisible(false)}>Dismiss tip</button></aside>:<button type="button" onClick={()=>setHintVisible(true)}>Show contextual tip</button>}</div></div></article>
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>05</b><h5>Visual hierarchy</h5></div><p>Make the next useful action clear while keeping supporting actions quieter.</p><div className="ax-uxt-preview"><div className="ax-uxt-hierarchy"><span>PROPERTY / REVIEW</span><strong>Verify the title documents</strong><small>Three documents are ready for review.</small><button type="button" onClick={()=>setHierarchyDone(value=>!value)}>{hierarchyDone?"Review again":"Review documents"}</button><span className="ax-uxt-secondary">View property · Export register</span><em role="status">{hierarchyDone?"Review opened in this local preview.":"One clear primary action."}</em></div></div></article>
   </div>
  </section>

  <section className="ax-uxt-section" aria-labelledby="ax-uxt-patterns-title">
   <div className="ax-uxt-section-head"><div><span>02 / PRACTICAL UI</span><h4 id="ax-uxt-patterns-title">Ten design tips for better UX</h4></div><p>Each example is operable and labelled. Sample values are illustrative and separate from saved properties and financial records.</p></div>
   <div className="ax-uxt-patterns">
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>01</b><h5>Sticky action bar</h5></div><p>Keep the next and save actions available in long forms.</p><div className="ax-uxt-scroll-demo" tabIndex={0} aria-label="Scrollable long-form preview"><div><strong>Property details</strong><p>Ownership, location, documents and follow-up information are arranged in a longer workflow.</p><p>Scroll this preview to see the action row remain available.</p><p>Long forms should preserve context and make progress reversible.</p><p>Required fields and validation messages stay adjacent to their inputs.</p></div><div className="ax-uxt-sticky-actions"><span role="status">{stickySaved?"Preview saved":"Unsaved preview"}</span><button type="button" onClick={()=>setStickySaved(value=>!value)}>{stickySaved?"Undo save":"Save preview"}</button></div></div></article>
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>02</b><h5>One primary button</h5></div><p>Give the main task one unmistakable action; keep alternatives secondary.</p><div className="ax-uxt-preview"><div className="ax-uxt-action-demo"><button type="button" onClick={()=>setPrimaryStep(value=>value+1)}>Continue workflow</button><button type="button" className="quiet" onClick={()=>setPrimaryStep(0)}>Back / reset</button><small role="status">{primaryStep? "Preview step "+primaryStep+" completed":"Ready for the next step"}</small></div></div></article>
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>03</b><h5>Total price upfront</h5></div><p>Show the full illustrative total before the user commits.</p><div className="ax-uxt-preview"><label className="ax-uxt-range">Units <output>{quantity}</output><input type="range" min="1" max="8" value={quantity} onChange={event=>setQuantity(Number(event.target.value))}/></label><div className="ax-uxt-total"><small>Illustrative total · ₹18,500 per unit</small><strong>₹{(quantity*18500).toLocaleString("en-IN")}</strong><span>Taxes and third-party costs are not included in this sample.</span></div></div></article>
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>04</b><h5>Live preview</h5></div><p>Show the effect of an edit while the user is making it.</p><div className="ax-uxt-preview"><label className="ax-uxt-field">Workspace title<input value={liveTitle} onChange={event=>setLiveTitle(event.target.value)} maxLength={52}/></label><div className="ax-uxt-live-preview"><small>LIVE PREVIEW</small><strong>{liveTitle||"Untitled workspace"}</strong><span>Property intelligence workspace</span></div></div></article>
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>05</b><h5>Forgiving search</h5></div><p>Allow partial, case-insensitive and accent-normalised matching.</p><div className="ax-uxt-preview"><label className="ax-uxt-field">Search destinations<input type="search" value={search} onChange={event=>setSearch(event.target.value)} placeholder="Try “prop”, “DOC” or “capital”"/></label><div className="ax-uxt-results" role="listbox" aria-label="Forgiving search results">{searchResults.length?searchResults.map(item=><button type="button" role="option" aria-selected="false" key={item} onClick={()=>setSearch(item)}>{item}</button>):<span role="status">No match. Try fewer characters.</span>}</div></div></article>
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>06</b><h5>Icons need labels</h5></div><p>Never make an unfamiliar icon carry the entire meaning of an action.</p><div className="ax-uxt-preview"><div className="ax-uxt-labelled-actions"><button type="button"><span aria-hidden="true">⌂</span>Properties</button><button type="button"><span aria-hidden="true">⌕</span>Search</button><button type="button"><span aria-hidden="true">⇩</span>Export</button></div><small>Icon + visible text + semantic button name.</small></div></article>
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>07</b><h5>Inline validation</h5></div><p>Explain what needs attention beside the field before submission.</p><div className="ax-uxt-preview"><label className="ax-uxt-field">Record title<input value={validationValue} onChange={event=>setValidationValue(event.target.value)} onBlur={()=>setValidationTried(true)} placeholder="Enter at least 4 characters" aria-invalid={validationTried&&validationError}/></label><button type="button" className="ax-uxt-secondary-button" onClick={()=>setValidationTried(true)}>Validate field</button>{validationTried&&<small className={validationError?"ax-uxt-error":"ax-uxt-valid"} role={validationError?"alert":"status"}>{validationError?"Enter at least 4 characters to continue.":"Looks good — the title is long enough."}</small>}</div></article>
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>08</b><h5>Address autocomplete</h5></div><p>Suggest known address matches as the user types; do not invent geocoded results.</p><div className="ax-uxt-preview"><label className="ax-uxt-field">Location<input value={address} onFocus={()=>setAddressOpen(true)} onChange={event=>{setAddress(event.target.value);setAddressOpen(true);}} placeholder="Type a sample city or state" aria-expanded={addressOpen} aria-controls="ax-uxt-address-options" autoComplete="off"/></label>{addressOpen&&<div id="ax-uxt-address-options" className="ax-uxt-results" role="listbox" aria-label="Illustrative address suggestions">{addressResults.map(item=><button type="button" role="option" aria-selected={address===item} key={item} onClick={()=>{setAddress(item);setAddressOpen(false);}}>{item}</button>)}{!addressResults.length&&<span role="status">No local sample match. Keep typing or enter your own location.</span>}</div>}<small>Demo suggestions only · no geocoder or AXIVESTRA address data is connected.</small></div></article>
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>09</b><h5>Smart defaults</h5></div><p>Offer a useful starting value while keeping it easy to change.</p><div className="ax-uxt-preview"><label className="ax-uxt-field">Target date<input type="date" value={targetDate} onChange={event=>setTargetDate(event.target.value)}/></label><button type="button" className="ax-uxt-secondary-button" onClick={()=>setTargetDate(localDate())}>Use today as default</button><small>Suggested from the device's current local date; user can edit or clear it.</small></div></article>
    <article className="ax-uxt-card"><div className="ax-uxt-card-title"><b>10</b><h5>Recently viewed</h5></div><p>Help users return to the workspace they were just using.</p><div className="ax-uxt-preview"><div className="ax-uxt-recent">{recent.map(item=><button type="button" key={item} onClick={()=>setRecent(current=>[item,...current.filter(entry=>entry!==item).slice(0,2)])}><span aria-hidden="true">◷</span>{item}</button>)}</div><small role="status">Selected locally in this preview. Production history is not written.</small></div></article>
   </div>
  </section>

  <section className="ax-uxt-section" aria-labelledby="ax-uxt-loaders-title">
   <div className="ax-uxt-section-head"><div><span>03 / LOADING MOTION</span><h4 id="ax-uxt-loaders-title">Seven preloader directions</h4></div><p>Use these only when a real route or asset is loading. Content-shaped skeletons remain the default for data-heavy workspaces.</p></div>
   <div className="ax-uxt-loaders">{LOADERS.map(([id,name,description])=><article className="ax-uxt-loader-card" key={id}><div className="ax-uxt-loader-top"><strong>{name}</strong><button type="button" onClick={()=>playLoader(id)} aria-label={"Replay "+name+" preloader"}>Replay</button></div><div key={id+"-"+(loadRuns[id]||0)} className={"ax-uxt-loader-preview "+id+(loadRuns[id]?" replay":"")} role="img" aria-label={name+" animation preview"}>{id==="sliced-letters"?<strong aria-hidden="true">AXIVESTRA</strong>:id==="spinning-cube"?<span className="cube" aria-hidden="true"><i/><i/><i/><i/><i/><i/></span>:id==="portfolio-zoom"?<span className="portfolio" aria-hidden="true"><i/><i/><i/></span>:id==="curtain-lift"?<span className="curtain" aria-hidden="true"/>:id==="gradient-sweep"?<span className="sweep" aria-hidden="true"/>:id==="blurred-clip"?<span className="blurred" aria-hidden="true"/>:<span className="hero" aria-hidden="true">AX</span>}</div><p>{description}</p></article>)}</div>
   <p className="ax-uxt-foot">Preloader previews are opt-in studies, not a claim that all seven have been wired to production loading events. Reduced-motion mode keeps their final visual state static.</p>
  </section>
 </section>;
}
