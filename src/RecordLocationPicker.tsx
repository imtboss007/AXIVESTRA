import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Check, LocateFixed, Search } from "lucide-react";
import IndianJurisdictionLookup, { type SelectedIndianJurisdiction } from "./IndianJurisdictionLookup";
import { captureReliableDeviceLocation, inferRecordAddressContext, reverseGeocodeRecordLocation, searchRecordAddresses, type AddressMatch } from "./lib/record-location";

export type SelectedRecordLocation = {
  latitude: string;
  longitude: string;
  address: string;
  source: "map" | "address" | "device" | "whatsapp";
  accuracyMeters?: number;
  capturedAt?: string;
};

type Props = {
  initialLatitude?: string;
  initialLongitude?: string;
  initialAddress?: string;
  onSelect: (location: SelectedRecordLocation) => void;
  onSelectJurisdiction?: (jurisdiction: SelectedIndianJurisdiction) => void;
  onClose: () => void;
};

const FALLBACK_CENTER: L.LatLngExpression = [20.5937,78.9629];

export default function RecordLocationPicker({initialLatitude,initialLongitude,initialAddress,onSelect,onSelectJurisdiction,onClose}:Props) {
  const mapElement=useRef<HTMLDivElement|null>(null);
  const mapRef=useRef<L.Map|null>(null);
  const markerRef=useRef<L.CircleMarker|null>(null);
  const [query,setQuery]=useState(initialAddress||"");
  const [status,setStatus]=useState("");
  const [busy,setBusy]=useState(false);
  const [matches,setMatches]=useState<AddressMatch[]>([]);
  const [selected,setSelected]=useState<SelectedRecordLocation|null>(
    initialLatitude&&initialLongitude?{
      latitude:initialLatitude,longitude:initialLongitude,address:"",source:"map"
    }:null
  );

  const placeMarker=(latitude:number,longitude:number,address:string,source:SelectedRecordLocation["source"],accuracyMeters?:number,capturedAt?:string)=>{
    const map=mapRef.current;
    if(!map)return;
    markerRef.current?.remove();
    markerRef.current=L.circleMarker([latitude,longitude],{
      radius:9,color:"#8af0ec",weight:3,fillColor:"#1fa8a5",fillOpacity:.9
    }).addTo(map);
    map.setView([latitude,longitude],Math.max(map.getZoom(),16));
    const next:SelectedRecordLocation={
      latitude:latitude.toFixed(7),longitude:longitude.toFixed(7),address,source,
      ...(accuracyMeters!==undefined?{accuracyMeters}:{}),
      ...(capturedAt?{capturedAt}:{})
    };
    setSelected(next);
    onSelect(next);
  };

  useEffect(()=>{
    if(!mapElement.current||mapRef.current)return;
    const hasInitial=Boolean(initialLatitude&&initialLongitude&&Number.isFinite(Number(initialLatitude))&&Number.isFinite(Number(initialLongitude)));
    const addressContext = inferRecordAddressContext(initialAddress || "");
    const center:L.LatLngExpression=hasInitial ? [Number(initialLatitude),Number(initialLongitude)] : addressContext ? [addressContext.latitude,addressContext.longitude] : FALLBACK_CENTER;
    const map=L.map(mapElement.current,{zoomControl:true}).setView(center,hasInitial?16:addressContext?addressContext.zoom:5);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{
      maxZoom:19,
      attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>'
    }).addTo(map);
    mapRef.current=map;
    if(hasInitial){
      markerRef.current=L.circleMarker(center,{radius:9,color:"#8af0ec",weight:3,fillColor:"#1fa8a5",fillOpacity:.9}).addTo(map);
    }
    const onMapClick=(event:L.LeafletMouseEvent)=>{
      const latitude=Number(event.latlng.lat.toFixed(7));
      const longitude=Number(event.latlng.lng.toFixed(7));
      const capturedAt=new Date().toISOString();
      placeMarker(latitude,longitude,"","map");
      setBusy(true);
      setStatus("Map point selected. Looking up the nearest address…");
      void reverseGeocodeRecordLocation(latitude.toFixed(7),longitude.toFixed(7)).then(address=>{
        if(address){
          placeMarker(latitude,longitude,address,"map",undefined,capturedAt);
          setQuery(address);
          setStatus("Address suggestion found. Your manual record address is unchanged.");
        }else{
          setStatus("Map coordinates selected. No address name was returned; the manual address field remains separate.");
        }
      }).catch(()=>{
        setStatus("Map coordinates selected. Address lookup is unavailable; the manual address field remains separate.");
      }).finally(()=>setBusy(false));
    };
    map.on("click",onMapClick);
    const timer=window.setTimeout(()=>map.invalidateSize(),120);
    return ()=>{
      window.clearTimeout(timer);
      map.off("click",onMapClick);
      map.remove();
      mapRef.current=null;
      markerRef.current=null;
    };
  },[]);

  useEffect(()=>{
    if(selected || !mapRef.current)return;
    const context=inferRecordAddressContext(query);
    if(context)mapRef.current.setView([context.latitude,context.longitude],context.zoom);
  },[query,selected]);

  const searchAddress=async()=>{
    const term=query.trim();
    if(term.length<3){setStatus("Enter at least three characters of an address, landmark, area or PIN code.");return;}
    setBusy(true);setMatches([]);setStatus("Searching near the city or PIN code in your address…");
    try{
      const results=await searchRecordAddresses(term,8);
      setMatches(results);
      const context=inferRecordAddressContext(term);
      setStatus(results.length
        ? results.length+" possible locations found. Select the exact address that matches your property; no result is selected automatically."
        : context ? "No exact match was returned. The typed address is retained and the map is focused on "+context.name+". No GPS point has been saved; try a nearby landmark or select the correct point manually."
          : "No address matches found. Try a more complete address, PIN code or choose a point on the map.");
    }catch(error){
      setStatus(error instanceof Error?error.message:"Address search is unavailable. Your typed address is retained; you can still choose the point directly on the map.");
    }finally{setBusy(false);}
  };

  const chooseMatch=(match:AddressMatch)=>{
    const capturedAt=new Date().toISOString();
    placeMarker(Number(match.latitude),Number(match.longitude),match.label,"address",undefined,capturedAt);
    setQuery(match.label);setMatches([]);
    setStatus("Selected address: "+match.label+". The manual address field has not been changed.");
  };

  const useDeviceLocation=async()=>{
    if(busy)return;
    setBusy(true);setStatus("Requesting a fresh precise device location…");
    try{
      const fix=await captureReliableDeviceLocation(setStatus,100);
      const address=await reverseGeocodeRecordLocation(fix.latitude,fix.longitude).catch(()=> "");
      placeMarker(Number(fix.latitude),Number(fix.longitude),address,"device",fix.accuracyMeters,fix.capturedAt);
      if(address)setQuery(address);
      setMatches([]);
      setStatus(fix.quality+" GPS point selected (±"+fix.accuracyMeters+" m). The detected address is separate from your manual record address.");
    }catch(error){
      setStatus(error instanceof Error?error.message:"Could not capture an accurate GPS point. Check Precise location permissions and retry.");
    }finally{setBusy(false);}
  };

  return <section className="ax-map-picker" data-testid="record-location-picker">
    <div className="ax-map-search">
      <label>Find an exact address<input value={query} onChange={event=>{setQuery(event.target.value);setMatches([]);}} placeholder="Full street address, locality, PIN code or landmark" onKeyDown={event=>{if(event.key==="Enter"){event.preventDefault();void searchAddress();}}}/></label>
      <button type="button" className="secondary-button" disabled={busy} onClick={()=>void searchAddress()}><Search size={15}/> Search</button>
      <button type="button" className="secondary-button" disabled={busy} onClick={()=>void useDeviceLocation()}><LocateFixed size={15}/> Precise GPS</button>
    </div>
    {matches.length>0&&<div className="ax-map-address-matches" role="listbox" aria-label="Address search results">
      {matches.map((match,index)=><button type="button" role="option" aria-selected={selected?.latitude===match.latitude&&selected?.longitude===match.longitude} key={match.id} onClick={()=>chooseMatch(match)}>
        <span>{index+1}</span><strong>{match.label}</strong><small>{match.latitude}, {match.longitude}</small>
        {selected?.latitude===match.latitude&&selected?.longitude===match.longitude&&<Check size={15}/>}
      </button>)}
    </div>}
    {onSelectJurisdiction && <IndianJurisdictionLookup onAttach={onSelectJurisdiction}/>}\n    <div ref={mapElement} className="ax-record-map" role="application" aria-label="Choose a record GPS point by tapping the map"/>
    {selected&&<div className="ax-map-selected-point">
      <div><strong>{selected.source==="device"?"Device GPS":selected.source==="address"?"Selected address":"Selected map point"}</strong><small>{selected.latitude}, {selected.longitude}{selected.accuracyMeters!==undefined?" · ±"+selected.accuracyMeters+" m":""}</small>{selected.address&&<small>{selected.address}</small>}</div>
      <a href={"https://www.openstreetmap.org/?mlat="+encodeURIComponent(selected.latitude)+"&mlon="+encodeURIComponent(selected.longitude)+"#map=18/"+encodeURIComponent(selected.latitude)+"/"+encodeURIComponent(selected.longitude)} target="_blank" rel="noreferrer">Open map ↗</a>
    </div>}
    <p className="ax-map-status" role="status" aria-live="polite">{busy?"Working…":status||"Search for an address, select one result, use precise GPS, or tap the map. Nothing here overwrites the manual address field."}</p>
    <div className="ax-map-picker-actions"><small>Map tiles © OpenStreetMap contributors. Address search uses Photon/OpenStreetMap data with city bias when recognized; always verify the selected pin. A typed address is never converted into coordinates unless you select a result or map point.</small><button type="button" className="secondary-button" onClick={onClose}>Close map</button></div>
  </section>;
}
