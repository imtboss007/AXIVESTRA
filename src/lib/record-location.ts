import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { Geolocation } from "@capacitor/geolocation";

export type RecordGpsFix = {
  latitude: string;
  longitude: string;
  accuracyMeters: number;
  capturedAt: string;
  quality: "Precise" | "Good" | "Approximate";
};
export type AddressMatch = { id: string; latitude: string; longitude: string; label: string; country?: string };
export type RecordAddressContext = { name: "Bengaluru"; latitude: number; longitude: number; zoom: number };

/** A city hint focuses search/map results only; it never creates or saves a GPS pin. */
export function inferRecordAddressContext(query: string): RecordAddressContext | null {
  const value = String(query || "").normalize("NFKC").toLocaleLowerCase("en-IN");
  const hasBengaluruHint = /\b(?:bengaluru|bangalore)\b/.test(value) || /\b560[0-9]{3}\b/.test(value);
  return hasBengaluruHint ? { name: "Bengaluru", latitude: 12.9716, longitude: 77.5946, zoom: 12 } : null;
}

function distanceKm(latitudeA: number, longitudeA: number, latitudeB: number, longitudeB: number): number {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const dLat = radians(latitudeB - latitudeA);
  const dLon = radians(longitudeB - longitudeA);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(radians(latitudeA)) * Math.cos(radians(latitudeB)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function qualityFor(accuracy: number): RecordGpsFix["quality"] {
  return accuracy <= 25 ? "Precise" : accuracy <= 50 ? "Good" : "Approximate";
}

export async function captureReliableDeviceLocation(
  onStatus: (message: string) => void = () => {},
  maxAccuracyMeters = 100
): Promise<RecordGpsFix> {
  const native = Capacitor.isNativePlatform();
  if (native) {
    let permission = await Geolocation.checkPermissions();
    if (permission.location !== "granted" && permission.coarseLocation !== "granted") {
      onStatus("Requesting precise device location permission…");
      permission = await Geolocation.requestPermissions();
    }
    if (permission.location !== "granted") {
      if (permission.coarseLocation === "granted") {
        throw new Error("Android granted approximate location only. Open App info → Permissions → Location and enable Precise location, then retry.");
      }
      throw new Error("Location permission was denied. Allow AXIVESTRA to access location while using the app.");
    }
  } else if (!navigator.geolocation) {
    throw new Error("This browser/device does not provide GPS. Type the address or choose a point on the map.");
  }

  let best: RecordGpsFix | null = null;
  const attempts = 2;
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    onStatus(attempt === 1 ? "Waiting for a fresh high-accuracy GPS fix…" : "GPS fix is still approximate. Rechecking for a better satellite position…");
    try {
      const position = native
        ? await Geolocation.getCurrentPosition({ enableHighAccuracy: true, timeout: 18000, maximumAge: 0 })
        : await new Promise<GeolocationPosition>((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 18000, maximumAge: 0 });
          });
      const accuracy = Number(position.coords.accuracy);
      const latitude = Number(position.coords.latitude);
      const longitude = Number(position.coords.longitude);
      if (!Number.isFinite(accuracy) || !Number.isFinite(latitude) || !Number.isFinite(longitude)
        || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) {
        throw new Error("The device returned invalid GPS coordinates.");
      }
      if (!best || accuracy < best.accuracyMeters) {
        best = {
          latitude: latitude.toFixed(7),
          longitude: longitude.toFixed(7),
          accuracyMeters: Math.round(accuracy),
          capturedAt: new Date(position.timestamp || Date.now()).toISOString(),
          quality: qualityFor(accuracy)
        };
      }
      if (accuracy <= 50) break;
    } catch (error) {
      if (!best && attempt === attempts) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(/timeout/i.test(message)
          ? "GPS timed out. Turn on device Location, step outdoors or near a window, and try again."
          : message || "Could not obtain a GPS fix.");
      }
    }
  }
  if (!best) throw new Error("No GPS fix was received. Turn on device Location and retry.");
  if (best.accuracyMeters > maxAccuracyMeters) {
    throw new Error("The best GPS reading is only accurate to about " + best.accuracyMeters + " metres. No point was saved. Move outdoors, enable Precise location and retry, or choose the address on the map.");
  }
  onStatus(best.quality + " GPS fix captured (±" + best.accuracyMeters + " m).");
  return best;
}

async function geocoderJson(url: string): Promise<unknown> {
  if (Capacitor.isNativePlatform()) {
    const response = await CapacitorHttp.get({ url, headers: { Accept: "application/json" } });
    if (response.status < 200 || response.status >= 300) throw new Error("Address service returned HTTP " + response.status + ".");
    return typeof response.data === "string" ? JSON.parse(response.data) as unknown : response.data as unknown;
  }
  const response = await fetch(url, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error("Address service returned HTTP " + response.status + ".");
  return await response.json() as unknown;
}

function formatPhotonAddress(properties: Record<string, unknown>): string {
  const parts = [
    properties.name, properties.housenumber, properties.street, properties.locality,
    properties.district, properties.city, properties.state, properties.postcode, properties.country
  ].map(value => String(value || "").trim()).filter(Boolean);
  return [...new Set(parts)].join(", ");
}

export async function searchRecordAddresses(query: string, limit = 6): Promise<AddressMatch[]> {
  const term = query.trim();
  if (term.length < 3) return [];
  const context = inferRecordAddressContext(term);
  const terms = context && !/\b(?:india|karnataka)\b/i.test(term) ? [term, term + ", Bengaluru, Karnataka, India"] : [term];
  const maximum = Math.max(1, Math.min(limit, 10));
  const matches: AddressMatch[] = [];
  for (const candidate of terms) {
    const params = new URLSearchParams({ q: candidate, limit: String(Math.min(10, maximum * 2)), lang: "en" });
    if (context) {
      params.set("lat", String(context.latitude));
      params.set("lon", String(context.longitude));
      params.set("zoom", String(context.zoom));
      params.set("location_bias_scale", "0.2");
    }
    const result = await geocoderJson("https://photon.komoot.io/api/?" + params.toString()) as {
      features?: Array<{ geometry?: { coordinates?: number[] }; properties?: Record<string, unknown> }>
    };
    for (const feature of result.features || []) {
      const coordinates = feature.geometry?.coordinates || [];
      const longitude = Number(coordinates[0]), latitude = Number(coordinates[1]);
      const properties = feature.properties || {};
      const label = formatPhotonAddress(properties);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || !label) continue;
      if (context && distanceKm(context.latitude, context.longitude, latitude, longitude) > 120) continue;
      const id = "address-" + latitude.toFixed(5) + "-" + longitude.toFixed(5);
      if (matches.some(match => match.id === id)) continue;
      matches.push({ id, latitude: latitude.toFixed(7), longitude: longitude.toFixed(7), label, country: String(properties.country || "") });
      if (matches.length >= maximum) return matches;
    }
    if (matches.length) break;
  }
  return matches;
}

export async function reverseGeocodeRecordLocation(latitude: string, longitude: string): Promise<string> {
  const params = new URLSearchParams({ lat: latitude, lon: longitude, lang: "en" });
  const result = await geocoderJson("https://photon.komoot.io/reverse/?" + params.toString()) as {
    features?: Array<{ properties?: Record<string, unknown> }>
  };
  const properties = result.features?.[0]?.properties || {};
  return formatPhotonAddress(properties);
}
