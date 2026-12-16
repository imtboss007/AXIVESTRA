import { Capacitor } from "@capacitor/core";
import { Geolocation } from "@capacitor/geolocation";
import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LocateFixed, MapPin, Search } from "lucide-react";

export type SelectedRecordLocation = {
  latitude: string;
  longitude: string;
  address: string;
  source: "map" | "address" | "device" | "whatsapp";
};

type Props = {
  initialLatitude?: string;
  initialLongitude?: string;
  initialAddress?: string;
  onSelect: (location: SelectedRecordLocation) => void;
  onClose: () => void;
};

const FALLBACK_CENTER: L.LatLngExpression = [20.5937, 78.9629];

export default function RecordLocationPicker({ initialLatitude, initialLongitude, initialAddress, onSelect, onClose }: Props) {
  const mapElement = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.CircleMarker | null>(null);
  const selectedRef = useRef<SelectedRecordLocation | null>(null);
  const [query, setQuery] = useState(initialAddress || "");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!mapElement.current || mapRef.current) return;
    const hasInitial = Number.isFinite(Number(initialLatitude)) && Number.isFinite(Number(initialLongitude))
      && Boolean(initialLatitude && initialLongitude);
    const initialPoint: L.LatLngExpression = hasInitial
      ? [Number(initialLatitude), Number(initialLongitude)]
      : FALLBACK_CENTER;
    const map = L.map(mapElement.current, { zoomControl: true }).setView(initialPoint, hasInitial ? 16 : 5);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>'
    }).addTo(map);
    mapRef.current = map;
    const placeMarker = (latitude: number, longitude: number, address: string, source: SelectedRecordLocation["source"]) => {
      markerRef.current?.remove();
      markerRef.current = L.circleMarker([latitude, longitude], {
        radius: 9, color: "#8af0ec", weight: 3, fillColor: "#1fa8a5", fillOpacity: 0.9
      }).addTo(map);
      map.setView([latitude, longitude], Math.max(map.getZoom(), 16));
      const selected = { latitude: latitude.toFixed(7), longitude: longitude.toFixed(7), address, source };
      selectedRef.current = selected;
      setQuery(address);
      onSelect(selected);
      setStatus("Location selected. Save the record to keep these coordinates.");
    };
    if (hasInitial) {
      placeMarker(Number(initialLatitude), Number(initialLongitude), initialAddress || "", "map");
    }
    map.on("click", async event => {
      const latitude = Number(event.latlng.lat.toFixed(7));
      const longitude = Number(event.latlng.lng.toFixed(7));
      placeMarker(latitude, longitude, "", "map");
      setStatus("Map point selected. Looking up its address…");
      try {
        const params = new URLSearchParams({ format: "jsonv2", lat: String(latitude), lon: String(longitude), zoom: "18", addressdetails: "1" });
        const response = await fetch("https://nominatim.openstreetmap.org/reverse?" + params.toString(), {
          headers: { Accept: "application/json" }
        });
        if (!response.ok) throw new Error("Address lookup returned HTTP " + response.status);
        const data = await response.json() as { display_name?: string };
        const address = String(data.display_name || "");
        if (address) {
          placeMarker(latitude, longitude, address, "map");
          setStatus("Address found. Confirm the selected point and save the record.");
        } else setStatus("Coordinates selected; no address name was returned.");
      } catch {
        setStatus("Coordinates selected. Address lookup is unavailable; you can enter the address manually.");
      }
    });
    const timer = window.setTimeout(() => map.invalidateSize(), 100);
    return () => {
      window.clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, []);

  const searchAddress = async () => {
    const term = query.trim();
    if (!term) { setStatus("Enter a place, address, landmark or postal code."); return; }
    setBusy(true);
    setStatus("Searching OpenStreetMap for the address…");
    try {
      const params = new URLSearchParams({ format: "jsonv2", q: term, limit: "5", addressdetails: "1" });
      const response = await fetch("https://nominatim.openstreetmap.org/search?" + params.toString(), {
        headers: { Accept: "application/json" }
      });
      if (!response.ok) throw new Error("Address search returned HTTP " + response.status);
      const results = await response.json() as Array<{ lat: string; lon: string; display_name?: string }>;
      if (!results.length) { setStatus("No matching place found. Try a more specific address or tap the map."); return; }
      const first = results[0];
      const latitude = Number(first.lat), longitude = Number(first.lon);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !mapRef.current) throw new Error("The geocoder returned invalid coordinates.");
      markerRef.current?.remove();
      markerRef.current = L.circleMarker([latitude, longitude], {
        radius: 9, color: "#8af0ec", weight: 3, fillColor: "#1fa8a5", fillOpacity: 0.9
      }).addTo(mapRef.current);
      mapRef.current.setView([latitude, longitude], 17);
      const address = String(first.display_name || term);
      const selected = { latitude: latitude.toFixed(7), longitude: longitude.toFixed(7), address, source: "address" as const };
      selectedRef.current = selected;
      setQuery(address);
      onSelect(selected);
      setStatus(results.length > 1 ? "First match selected. Check the pin before saving." : "Address selected. Check the pin before saving.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : String(error));
    } finally { setBusy(false); }
  };

  const useDeviceLocation = async () => {
    setBusy(true);
    setStatus("Requesting device location permission…");
    try {
      let latitude = 0;
      let longitude = 0;
      let address = "";
      if (Capacitor.isNativePlatform()) {
        let permission = await Geolocation.checkPermissions();
        if (permission.location !== "granted" && permission.coarseLocation !== "granted") {
          permission = await Geolocation.requestPermissions();
        }
        if (permission.location !== "granted" && permission.coarseLocation !== "granted") {
          throw new Error("Location permission denied. Allow location access for AXIVESTRA in Android settings.");
        }
        const position = await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
        latitude = position.coords.latitude;
        longitude = position.coords.longitude;
      } else {
        if (!navigator.geolocation) throw new Error("Device location is unavailable in this browser.");
        const position = await new Promise<GeolocationPosition>((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
        });
        latitude = position.coords.latitude;
        longitude = position.coords.longitude;
      }
      try {
        const params = new URLSearchParams({ format: "jsonv2", lat: String(latitude), lon: String(longitude), zoom: "18" });
        const response = await fetch("https://nominatim.openstreetmap.org/reverse?" + params.toString());
        if (response.ok) address = String((await response.json() as { display_name?: string }).display_name || "");
      } catch {}
      const selected = { latitude: latitude.toFixed(7), longitude: longitude.toFixed(7), address, source: "device" as const };
      markerRef.current?.remove();
      if (mapRef.current) {
        markerRef.current = L.circleMarker([latitude, longitude], { radius: 9, color: "#8af0ec", weight: 3, fillColor: "#1fa8a5", fillOpacity: 0.9 }).addTo(mapRef.current);
        mapRef.current.setView([latitude, longitude], 17);
      }
      selectedRef.current = selected;
      setQuery(address);
      onSelect(selected);
      setStatus("Your current device location is selected. Save the record to retain it.");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not read device location.");
    } finally {
      setBusy(false);
    }
  };

  return <section className="ax-map-picker">
    <div className="ax-map-search">
      <label>Find an address or place<input value={query} onChange={event => setQuery(event.target.value)} placeholder="Street, area, landmark, village or PIN code"/></label>
      <button type="button" className="secondary-button" disabled={busy} onClick={() => void searchAddress()}><Search size={15}/> Search</button>
      <button type="button" className="secondary-button" disabled={busy} onClick={useDeviceLocation}><LocateFixed size={15}/> Use my location</button>
    </div>
    <div ref={mapElement} className="ax-record-map" role="application" aria-label="Choose a record location by tapping the map"/>
    {selectedRef.current && <p className="ax-map-coordinates"><MapPin size={14}/> {selectedRef.current.latitude}, {selectedRef.current.longitude}{selectedRef.current.address ? " · " + selectedRef.current.address : ""}</p>}
    <p className="ax-map-status" role="status">{status || "Search for a place or tap anywhere on the map to select a point."}</p>
    <div className="ax-map-picker-actions"><small>Map data © OpenStreetMap contributors. Address search uses OpenStreetMap Nominatim.</small><button type="button" className="secondary-button" onClick={onClose}>Close map</button></div>
  </section>;
}
