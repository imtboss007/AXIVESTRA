import { useMemo, useState } from "react";
import { Building2, Check, ChevronDown, ExternalLink, MapPin, Search, ShieldCheck } from "lucide-react";
import {
  buildIndiaLgdSelection,
  loadIndiaLgdDistrict,
  loadIndiaLgdIndex,
  loadIndiaLgdState,
  loadIndiaLgdSubdistrict,
  lookupIndiaLgdPincode
} from "./lib/india-lgd-api.mjs";

export type SelectedIndianJurisdiction = {
  source: "india-village-finder-lgd";
  sourceUrl: string;
  documentationUrl: string;
  apiVersion: "v1";
  dataGeneratedAt: string;
  attribution: string;
  licenceName: string;
  state: { code: number; slug: string; name: string };
  district: { code: number; name: string } | null;
  subdistrict: { code: number; name: string; type: string } | null;
  village: { code: number; name: string; nativeName?: string | null; nativeSource?: string | null; category?: string; pincode?: string } | null;
  pincode: string;
  label: string;
  codes: string;
};

type StateOption = { code: number; slug: string; name: string; counts?: Record<string, number> };
type DistrictOption = { code: number; name: string; villageCount?: number };
type SubdistrictOption = { code: number; name: string; type?: string; villageCount?: number };
type VillageOption = { code: number; name: string; nativeName?: string | null; nativeSource?: string | null; category?: string; pincode?: string };
type PinVillage = {
  code: number; name: string; nativeName?: string | null; pincode: string;
  subdistrict: { code: number; name: string; type?: string } | null;
  district: { code: number; name: string } | null;
  state: { code: number; slug: string; name: string } | null;
};

const DOCUMENTATION_URL = "https://github.com/mchittineni/india-village-finder/blob/main/docs/public-api.md";
const REPOSITORY_URL = "https://github.com/mchittineni/india-village-finder";

type Props = {
  onAttach: (selection: SelectedIndianJurisdiction) => void;
};

export default function IndianJurisdictionLookup({ onAttach }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [indexLoaded, setIndexLoaded] = useState(false);
  const [states, setStates] = useState<StateOption[]>([]);
  const [generatedAt, setGeneratedAt] = useState("");
  const [attribution, setAttribution] = useState("");
  const [licenceName, setLicenceName] = useState("");
  const [selectedStateSlug, setSelectedStateSlug] = useState("");
  const [stateData, setStateData] = useState<any>(null);
  const [selectedDistrictCode, setSelectedDistrictCode] = useState("");
  const [districtData, setDistrictData] = useState<any>(null);
  const [selectedSubdistrictCode, setSelectedSubdistrictCode] = useState("");
  const [subdistrictData, setSubdistrictData] = useState<any>(null);
  const [selectedVillageCode, setSelectedVillageCode] = useState("");
  const [villageQuery, setVillageQuery] = useState("");
  const [pin, setPin] = useState("");
  const [pinResults, setPinResults] = useState<PinVillage[]>([]);
  const [attached, setAttached] = useState<SelectedIndianJurisdiction | null>(null);

  const selectedState = states.find(item => item.slug === selectedStateSlug) || null;
  const selectedDistrict = districtData ? { code: districtData.code, name: districtData.name } : null;
  const selectedSubdistrict = subdistrictData ? { code: subdistrictData.code, name: subdistrictData.name, type: subdistrictData.type } : null;
  const selectedVillage = (subdistrictData?.villages || []).find((item: VillageOption) => String(item.code) === selectedVillageCode) || null;
  const villages = (subdistrictData?.villages || []) as VillageOption[];
  const filteredVillages = useMemo(() => {
    const query = villageQuery.trim().toLocaleLowerCase("en-IN");
    if (query.length < 2) return [];
    return villages.filter(item =>
      item.name.toLocaleLowerCase("en-IN").includes(query)
      || String(item.pincode || "").includes(query)
      || String(item.code).includes(query)
    ).slice(0, 20);
  }, [villages, villageQuery]);

  const loadDirectoryIndex = async () => {
    if (indexLoaded || busy) return;
    setBusy(true);
    setStatus("Connecting to the public Local Government Directory data mirror…");
    try {
      const index = await loadIndiaLgdIndex();
      setStates(index.states);
      setGeneratedAt(index.generatedAt);
      setAttribution(index.attribution);
      setLicenceName(String(index.licence?.name || "Government Open Data License - India"));
      setIndexLoaded(true);
      setStatus("Directory ready. Select a state, district and mandal/taluk; village selection is optional.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "The public jurisdiction directory is unavailable. Address search and map selection still work.");
    } finally {
      setBusy(false);
    }
  };

  const openLookup = () => {
    const next = !expanded;
    setExpanded(next);
    if (next && !indexLoaded) void loadDirectoryIndex();
  };

  const selectState = async (slug: string) => {
    setSelectedStateSlug(slug);
    setStateData(null);
    setSelectedDistrictCode("");
    setDistrictData(null);
    setSelectedSubdistrictCode("");
    setSubdistrictData(null);
    setSelectedVillageCode("");
    setVillageQuery("");
    setPinResults([]);
    setAttached(null);
    if (!slug) return;
    setBusy(true);
    setStatus("Loading the districts for the selected state…");
    try {
      const value = await loadIndiaLgdState(slug);
      setStateData(value);
      setStatus(value.districts.length + " districts loaded for " + value.name + ".");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not load this state's districts.");
    } finally {
      setBusy(false);
    }
  };

  const selectDistrict = async (code: string) => {
    setSelectedDistrictCode(code);
    setDistrictData(null);
    setSelectedSubdistrictCode("");
    setSubdistrictData(null);
    setSelectedVillageCode("");
    setVillageQuery("");
    setAttached(null);
    if (!code) return;
    setBusy(true);
    setStatus("Loading mandals / taluks for the selected district…");
    try {
      const value = await loadIndiaLgdDistrict(code);
      setDistrictData(value);
      setStatus(value.subdistricts.length + " mandals / taluks loaded for " + value.name + ".");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not load this district's mandals / taluks.");
    } finally {
      setBusy(false);
    }
  };

  const selectSubdistrict = async (code: string) => {
    setSelectedSubdistrictCode(code);
    setSubdistrictData(null);
    setSelectedVillageCode("");
    setVillageQuery("");
    setAttached(null);
    if (!code) return;
    setBusy(true);
    setStatus("Loading villages for the selected mandal / taluk…");
    try {
      const value = await loadIndiaLgdSubdistrict(code);
      setSubdistrictData(value);
      setStatus(value.villages.length + " villages loaded. Search by name, PIN code or LGD code.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not load the village list.");
    } finally {
      setBusy(false);
    }
  };

  const attachSelection = (selection: Record<string, unknown>) => {
    const result: SelectedIndianJurisdiction = {
      ...selection,
      source: "india-village-finder-lgd",
      sourceUrl: "https://mchittineni.github.io/india-village-finder/api/v1",
      documentationUrl: DOCUMENTATION_URL,
      apiVersion: "v1",
      dataGeneratedAt: generatedAt,
      attribution,
      licenceName
    } as SelectedIndianJurisdiction;
    onAttach(result);
    setAttached(result);
    setStatus("Official administrative jurisdiction attached to this record. It is not a title, ownership, survey-boundary or GPS verification.");
  };

  const attachCascadeSelection = () => {
    if (!selectedState || !stateData) {
      setStatus("Choose a state first.");
      return;
    }
    const result = buildIndiaLgdSelection({
      state: stateData,
      district: districtData,
      subdistrict: subdistrictData,
      village: selectedVillage
    });
    attachSelection(result);
  };

  const searchPin = async () => {
    if (!/^\d{6}$/.test(pin.trim())) {
      setStatus("Enter a valid six-digit Indian PIN code.");
      setPinResults([]);
      return;
    }
    setBusy(true);
    setPinResults([]);
    setStatus("Looking up villages associated with PIN " + pin.trim() + "…");
    try {
      const result = await lookupIndiaLgdPincode(pin.trim());
      setPinResults(result.villages);
      setStatus(result.villages.length
        ? result.villages.length + " LGD village entries match PIN " + result.pincode + ". Choose the correct village; a PIN may cover multiple places."
        : "No village entries were returned for this PIN in the current six-state dataset.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "PIN-code lookup failed. You can still use the state/district selectors.");
    } finally {
      setBusy(false);
    }
  };

  const attachPinResult = (item: PinVillage) => {
    if (!item.state) {
      setStatus("This PIN result does not contain a state reference. Choose the location through the jurisdiction selectors.");
      return;
    }
    const result = buildIndiaLgdSelection({
      state: item.state,
      district: item.district,
      subdistrict: item.subdistrict,
      village: {
        code: item.code,
        name: item.name,
        nativeName: item.nativeName || null,
        pincode: item.pincode
      }
    });
    attachSelection(result);
  };

  return <section className="ax-lgd-lookup" aria-label="Official Indian administrative jurisdiction lookup">
    <div className="ax-lgd-lookup__heading">
      <div>
        <span className="ax-lgd-lookup__kicker"><ShieldCheck size={13}/> OPEN GOVERNMENT DATA</span>
        <strong>Indian jurisdiction directory</strong>
        <p>Attach state, district, mandal / taluk, village and LGD codes to the property record.</p>
      </div>
      <button type="button" className="ax-lgd-lookup__toggle" aria-expanded={expanded} onClick={openLookup}>
        {expanded ? "Hide directory" : "Find by village / PIN"} <ChevronDown size={15}/>
      </button>
    </div>
    {expanded && <div className="ax-lgd-lookup__body">
      <div className="ax-lgd-lookup__notice">
        <span>Coverage: Andhra Pradesh, Telangana, Karnataka, Tamil Nadu, Kerala and Maharashtra only.</span>
        <small>LGD administrative reference data · no API key required · read-only</small>
      </div>
      {!indexLoaded ? <div className="ax-lgd-lookup__empty">
        {busy ? <p>Connecting to the public jurisdiction directory…</p> : <button type="button" className="secondary-button" onClick={()=>void loadDirectoryIndex()}>Retry connection</button>}
      </div> : <>
        <div className="ax-lgd-lookup__cascade">
          <label>State / union territory
            <select value={selectedStateSlug} disabled={busy} onChange={event=>void selectState(event.target.value)}>
              <option value="">Choose state</option>
              {states.map(item=><option key={item.slug} value={item.slug}>{item.name}</option>)}
            </select>
          </label>
          <label>District
            <select value={selectedDistrictCode} disabled={busy || !stateData} onChange={event=>void selectDistrict(event.target.value)}>
              <option value="">Choose district</option>
              {(stateData?.districts || []).map((item: DistrictOption)=><option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          </label>
          <label>{districtData?.subdistrictType === "taluk" ? "Taluk / sub-district" : "Mandal / sub-district"}
            <select value={selectedSubdistrictCode} disabled={busy || !districtData} onChange={event=>void selectSubdistrict(event.target.value)}>
              <option value="">Choose mandal / taluk</option>
              {(districtData?.subdistricts || []).map((item: SubdistrictOption)=><option key={item.code} value={item.code}>{item.name}</option>)}
            </select>
          </label>
        </div>
        {subdistrictData && <div className="ax-lgd-lookup__village">
          <label>Village / locality search
            <input value={villageQuery} onChange={event=>{setVillageQuery(event.target.value);setSelectedVillageCode("");setAttached(null);}} placeholder="Type at least 2 letters, PIN or LGD code"/>
          </label>
          <div className="ax-lgd-lookup__results" role="listbox" aria-label="Villages in selected mandal or taluk">
            {filteredVillages.length ? filteredVillages.map(item=><button type="button" role="option" aria-selected={selectedVillageCode===String(item.code)} key={item.code} onClick={()=>{setSelectedVillageCode(String(item.code));setAttached(null);}}>
              <strong>{item.name}</strong>
              <small>{item.nativeName ? item.nativeName + " · " : ""}{item.pincode ? "PIN " + item.pincode + " · " : ""}LGD {item.code}</small>
              {selectedVillageCode===String(item.code)&&<Check size={15}/>}
            </button>) : <p>{villageQuery.trim().length < 2 ? "Enter two or more characters to search the village list." : "No village matches this search in the selected mandal / taluk."}</p>}
          </div>
          <button type="button" className="ax-lgd-lookup__attach" disabled={busy || !selectedState || !selectedDistrict || !selectedSubdistrict || !selectedVillage} onClick={attachCascadeSelection}>
            <Check size={15}/> Attach selected village and LGD codes
          </button>
          {selectedVillage && <p className="ax-lgd-lookup__selected">{selectedVillage.name} · {selectedSubdistrict?.name} · {selectedDistrict?.name} · {selectedState?.name}{selectedVillage.pincode ? " · " + selectedVillage.pincode : ""}</p>}
        </div>}
        <div className="ax-lgd-lookup__pin">
          <label>Or look up by six-digit PIN
            <input value={pin} maxLength={6} inputMode="numeric" onChange={event=>{setPin(event.target.value.replace(/\D/g,"").slice(0,6));setPinResults([]);}} placeholder="e.g. 560001"/>
          </label>
          <button type="button" className="secondary-button" disabled={busy || pin.length!==6} onClick={()=>void searchPin()}><Search size={14}/> Find PIN</button>
        </div>
        {pinResults.length>0 && <div className="ax-lgd-lookup__results ax-lgd-lookup__pin-results" role="listbox" aria-label="Villages found for PIN code">
          {pinResults.map(item=><button type="button" role="option" key={item.code} onClick={()=>attachPinResult(item)}>
            <strong>{item.name}</strong>
            <small>{item.subdistrict?.name || "Sub-district not listed"} · {item.district?.name || "District not listed"} · {item.state?.name || "State not listed"} · PIN {item.pincode} · LGD {item.code}</small>
            <span>Attach</span>
          </button>)}
        </div>}
      </>}
      {attached && <div className="ax-lgd-lookup__attached"><Check size={15}/><div><strong>Jurisdiction attached to this record</strong><span>{attached.label}</span><small>LGD codes: {attached.codes}</small></div></div>}
      <p className="ax-lgd-lookup__status" role="status" aria-live="polite">{busy ? "Loading public government-reference data…" : status || "Choose a state and district or search a PIN. The directory never sets or verifies the property's GPS point."}</p>
      <div className="ax-lgd-lookup__source">
        <span>Source: Ministry of Panchayati Raj Local Government Directory via India Village Finder's read-only API.</span>
        <div><a href={REPOSITORY_URL} target="_blank" rel="noreferrer">Source repository <ExternalLink size={11}/></a><a href={DOCUMENTATION_URL} target="_blank" rel="noreferrer">API and licence <ExternalLink size={11}/></a></div>
        {generatedAt && <small>Snapshot generated {new Date(generatedAt).toLocaleString("en-IN")}{licenceName ? " · " + licenceName : ""}</small>}
      </div>
    </div>}
  </section>;
}
