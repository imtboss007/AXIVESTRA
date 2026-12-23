import { ArrowDownRight, Building2, Plus, Trash2 } from "lucide-react";
import { formatIndianCompactAmount } from "./lib/indian-amount.mjs";
import {
  ASSET_CATEGORIES, UNIT_CONFIGURATIONS, parseAssetUnits, serializeAssetUnits, assetUnitRollup,
  type AssetUnit
} from "./lib/asset-units.mjs";

type Props = { value: string; onChange: (value: string) => void; readOnly?: boolean };
const areaUnits = ["sq ft","sq yd","sq m","acre","gunta","hectare","cent"];
const money = (value: number) => value ? formatIndianCompactAmount(value) : "—";
const area = (value: number) => value ? new Intl.NumberFormat("en-IN",{maximumFractionDigits:2}).format(value) + " sq ft" : "—";

export default function AssetPortfolioEditor({value,onChange,readOnly=false}:Props) {
  const units = parseAssetUnits(value);
  const rollup = assetUnitRollup(units);
  const update = (id:string,key:keyof AssetUnit,next:string) =>
    onChange(serializeAssetUnits(units.map(unit=>unit.id===id?{...unit,[key]:next}:unit)));
  const add = () => onChange(serializeAssetUnits([...units, {
    id: "asset-unit-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2,7),
    name:"",category:"Apartment / Flat",configuration:"",unitNumber:"",tower:"",floor:"",
    bedrooms:"",bathrooms:"",areaValue:"",areaUnit:"sq ft",carpetArea:"",plotArea:"",
    plotAreaUnit:"sq ft",surveyNumber:"",address:"",srRate:"",srValue:"",
    marketRate:"",marketValue:"",settlementRate:"",settlementValue:"",notes:"",sourceMessageIds:[]
  }]));
  const remove = (id:string) => onChange(serializeAssetUnits(units.filter(unit=>unit.id!==id)));
  return <section className="ax-asset-portfolio-editor" data-testid="asset-portfolio-editor">
    <div className="ax-asset-portfolio-editor__head">
      <div><span className="section-kicker">REPEATABLE PROPERTY / UNIT REGISTER</span><h3>Properties & individual units</h3>
        <p>One deal or module record can contain one property, multiple properties, or many apartment units. Each unit has its own size and three separate valuations.</p>
      </div>
      <button type="button" className="primary-button" onClick={add} disabled={readOnly}><Plus size={15}/> Add property / unit</button>
    </div>
    {units.length===0
      ? <div className="ax-asset-portfolio-empty"><Building2 size={22}/><strong>No individual properties or units added yet</strong><span>Add a plot, apartment, villa, penthouse or any number of separate units. This section is optional for modules without property assets.</span><button type="button" className="secondary-button" onClick={add} disabled={readOnly}><Plus size={14}/> Add first property</button></div>
      : <>
        <div className="ax-asset-portfolio-totals">
          <div><small>Properties / units</small><strong>{rollup.count}</strong></div>
          <div><small>Total built-up area</small><strong>{area(rollup.builtUpSqFt)}</strong></div>
          <div><small>Total SR value</small><strong>{money(rollup.srValue)}</strong></div>
          <div><small>Total market value</small><strong>{money(rollup.marketValue)}</strong></div>
          <div><small>Total settlement value</small><strong>{money(rollup.settlementValue)}</strong></div>
        </div>
        <div className="ax-asset-portfolio-list">
          {units.map((unit,index)=><article className="ax-asset-unit-card" key={unit.id} data-testid="asset-unit-card">
            <div className="ax-asset-unit-card__head">
              <div className="ax-asset-unit-card__number">{String(index+1).padStart(2,"0")}</div>
              <div><strong>{unit.name || unit.unitNumber || "Property / unit "+(index+1)}</strong><small>{unit.category}{unit.configuration?" · "+unit.configuration:""}{unit.areaValue?" · "+unit.areaValue+" "+unit.areaUnit:""}</small></div>
              <button type="button" className="ax-asset-unit-remove" aria-label={"Remove property / unit "+(index+1)} onClick={()=>remove(unit.id)} disabled={readOnly}><Trash2 size={15}/></button>
            </div>
            <div className="ax-asset-unit-fields">
              <label>Property / unit name<input value={unit.name} onChange={e=>update(unit.id,"name",e.target.value)} placeholder="e.g. Residency Road property / Flat A-1202" disabled={readOnly}/></label>
              <label>Asset category<select value={unit.category} onChange={e=>update(unit.id,"category",e.target.value)} disabled={readOnly}>{ASSET_CATEGORIES.map(item=><option key={item}>{item}</option>)}</select></label>
              <label>Unit type / configuration<select value={unit.configuration} onChange={e=>update(unit.id,"configuration",e.target.value)} disabled={readOnly}><option value="">Select configuration</option>{UNIT_CONFIGURATIONS.map(item=><option key={item}>{item}</option>)}</select></label>
              <label>Unit / door number<input value={unit.unitNumber} onChange={e=>update(unit.id,"unitNumber",e.target.value)} placeholder="Flat 1202 / Site 18" disabled={readOnly}/></label>
              <label>Tower / block<input value={unit.tower} onChange={e=>update(unit.id,"tower",e.target.value)} placeholder="Tower A / Block 2" disabled={readOnly}/></label>
              <label>Floor<input value={unit.floor} onChange={e=>update(unit.id,"floor",e.target.value)} placeholder="12th floor / Ground" disabled={readOnly}/></label>
              <label>Bedrooms<input type="number" min="0" max="20" value={unit.bedrooms} onChange={e=>update(unit.id,"bedrooms",e.target.value)} placeholder="2" disabled={readOnly}/></label>
              <label>Bathrooms<input type="number" min="0" max="20" value={unit.bathrooms} onChange={e=>update(unit.id,"bathrooms",e.target.value)} placeholder="2" disabled={readOnly}/></label>
              <label>Built-up / land area<input type="number" min="0" step="any" value={unit.areaValue} onChange={e=>update(unit.id,"areaValue",e.target.value)} placeholder="1250" disabled={readOnly}/></label>
              <label>Area unit<select value={unit.areaUnit} onChange={e=>update(unit.id,"areaUnit",e.target.value)} disabled={readOnly}>{areaUnits.map(item=><option key={item}>{item}</option>)}</select></label>
              <label>Carpet area (sq ft)<input type="number" min="0" step="any" value={unit.carpetArea} onChange={e=>update(unit.id,"carpetArea",e.target.value)} placeholder="950" disabled={readOnly}/></label>
              <label>Plot area<input type="number" min="0" step="any" value={unit.plotArea} onChange={e=>update(unit.id,"plotArea",e.target.value)} placeholder="For land / villa" disabled={readOnly}/></label>
              <label>Plot area unit<select value={unit.plotAreaUnit} onChange={e=>update(unit.id,"plotAreaUnit",e.target.value)} disabled={readOnly}>{areaUnits.map(item=><option key={item}>{item}</option>)}</select></label>
              <label>Survey / property ID<input value={unit.surveyNumber} onChange={e=>update(unit.id,"surveyNumber",e.target.value)} placeholder="Survey / PID / khata" disabled={readOnly}/></label>
              <label className="ax-asset-unit-fields__wide">Unit-specific address<input value={unit.address} onChange={e=>update(unit.id,"address",e.target.value)} placeholder="Only if different from the main record address" disabled={readOnly}/></label>
            </div>
            <div className="ax-asset-unit-valuations">
              <div className="ax-asset-unit-valuations__heading"><strong>SR, market & settlement — this property only</strong><small>Keep rate and total value separately for each property or apartment.</small></div>
              <div className="ax-asset-unit-valuations__grid">
                <div><span>SR / guidance</span><label>Rate (₹)<input value={unit.srRate} onChange={e=>update(unit.id,"srRate",e.target.value)} placeholder="Rate per sq ft / unit" disabled={readOnly}/></label><label>Total SR value (₹)<input value={unit.srValue} onChange={e=>update(unit.id,"srValue",e.target.value)} placeholder="e.g. 85 lakh" disabled={readOnly}/></label></div>
                <div><span>Market value</span><label>Rate (₹)<input value={unit.marketRate} onChange={e=>update(unit.id,"marketRate",e.target.value)} placeholder="Rate per sq ft / unit" disabled={readOnly}/></label><label>Total market value (₹)<input value={unit.marketValue} onChange={e=>update(unit.id,"marketValue",e.target.value)} placeholder="e.g. 1.2 crore" disabled={readOnly}/></label></div>
                <div><span>Settlement</span><label>Rate (₹)<input value={unit.settlementRate} onChange={e=>update(unit.id,"settlementRate",e.target.value)} placeholder="Rate per sq ft / unit" disabled={readOnly}/></label><label>Total settlement value (₹)<input value={unit.settlementValue} onChange={e=>update(unit.id,"settlementValue",e.target.value)} placeholder="e.g. 95 lakh" disabled={readOnly}/></label></div>
              </div>
            </div>
            <label className="ax-asset-unit-notes">Unit-specific notes / parties<textarea rows={2} value={unit.notes} onChange={e=>update(unit.id,"notes",e.target.value)} placeholder="Owner, tenant, advance, document reference, condition…" disabled={readOnly}/></label>
          </article>)}
        </div>
        <div className="ax-asset-portfolio-footer"><span>{rollup.count} separately valued properties / units in this record.</span><button type="button" className="secondary-button" onClick={add} disabled={readOnly}><Plus size={14}/> Add another property / unit</button></div>
      </>}
  </section>;
}
