const API_BASE = "https://mchittineni.github.io/india-village-finder/api/v1";
const CACHE_TTL_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 12000;
const cache = new Map();
const inFlight = new Map();

function cleanSegment(value, pattern, label) {
  const text = String(value ?? "").trim();
  if (!pattern.test(text)) throw new Error("Invalid " + label + " supplied to the Indian jurisdiction directory.");
  return encodeURIComponent(text);
}

async function requestJson(path) {
  const cached = cache.get(path);
  if (cached && cached.expiresAt > Date.now()) return cached.value;
  if (inFlight.has(path)) return inFlight.get(path);

  const request = (async () => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(API_BASE + path, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller.signal
      });
      if (response.status === 404) throw new Error("The selected LGD code or PIN code is not present in the current directory snapshot.");
      if (!response.ok) throw new Error("Indian jurisdiction directory returned HTTP " + response.status + ".");
      const contentType = response.headers?.get?.("content-type") || "";
      if (contentType && !/application\/json/i.test(contentType)) {
        throw new Error("Indian jurisdiction directory returned an unexpected response format.");
      }
      const payload = await response.json();
      if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
        throw new Error("Indian jurisdiction directory returned an invalid JSON record.");
      }
      cache.set(path, { value: payload, expiresAt: Date.now() + CACHE_TTL_MS });
      return payload;
    } catch (error) {
      if (error?.name === "AbortError") {
        throw new Error("Indian jurisdiction directory timed out. You can continue using address search or the map.");
      }
      throw error instanceof Error ? error : new Error("Could not load the Indian jurisdiction directory.");
    } finally {
      clearTimeout(timeout);
      inFlight.delete(path);
    }
  })();
  inFlight.set(path, request);
  return request;
}

function requireArray(value, label) {
  if (!Array.isArray(value)) throw new Error("The directory response did not include " + label + ".");
  return value;
}

export async function loadIndiaLgdIndex() {
  const payload = await requestJson("/index.json");
  if (payload.api_version !== "v1") throw new Error("Unsupported Indian jurisdiction directory API version.");
  return {
    apiVersion: "v1",
    generatedAt: String(payload.generated_at || ""),
    licence: payload.licence || null,
    attribution: String(payload.attribution || ""),
    counts: payload.counts || {},
    states: requireArray(payload.states, "the state directory")
      .filter(item => item && /^[a-z_]+$/.test(String(item.slug || "")) && Number.isInteger(Number(item.code)))
      .map(item => ({
        code: Number(item.code),
        slug: String(item.slug),
        name: String(item.name || ""),
        counts: item.counts || {}
      }))
      .filter(item => item.name)
      .sort((a, b) => a.name.localeCompare(b.name))
  };
}

export async function loadIndiaLgdState(slug) {
  const safeSlug = cleanSegment(slug, /^[a-z_]+$/, "state slug");
  const payload = await requestJson("/states/" + safeSlug + ".json");
  return {
    code: Number(payload.code),
    slug: String(payload.slug || slug),
    name: String(payload.name || ""),
    nativeName: payload.native_name || null,
    subdistrictType: String(payload.subdistrict_type || "subdistrict"),
    sourceDate: payload.source?.date || null,
    generatedAt: payload.source?.generated_at || null,
    districts: requireArray(payload.districts, "the district directory")
      .filter(item => item && Number.isInteger(Number(item.code)) && item.name && item.url)
      .map(item => ({ code: Number(item.code), name: String(item.name), url: String(item.url), villageCount: Number(item.village_count || 0) }))
      .sort((a, b) => a.name.localeCompare(b.name))
  };
}

export async function loadIndiaLgdDistrict(districtCode) {
  const code = cleanSegment(districtCode, /^\d+$/, "district code");
  const payload = await requestJson("/districts/" + code + ".json");
  return {
    code: Number(payload.code),
    name: String(payload.name || ""),
    state: payload.state || null,
    subdistrictType: String(payload.subdistrict_type || "subdistrict"),
    subdistricts: requireArray(payload.subdistricts, "the mandal/taluk directory")
      .filter(item => item && Number.isInteger(Number(item.code)) && item.name)
      .map(item => ({ code: Number(item.code), name: String(item.name), villageCount: Number(item.village_count || 0), url: String(item.url || "") }))
      .sort((a, b) => a.name.localeCompare(b.name))
  };
}

export async function loadIndiaLgdSubdistrict(subdistrictCode) {
  const code = cleanSegment(subdistrictCode, /^\d+$/, "sub-district code");
  const payload = await requestJson("/subdistricts/" + code + ".json");
  return {
    code: Number(payload.code),
    name: String(payload.name || ""),
    type: String(payload.type || "subdistrict"),
    district: payload.district || null,
    state: payload.state || null,
    villages: requireArray(payload.villages, "the village directory")
      .filter(item => item && Number.isInteger(Number(item.code)) && item.name)
      .map(item => ({
        code: Number(item.code),
        name: String(item.name),
        nativeName: item.native_name || null,
        nativeSource: item.native_source || null,
        category: String(item.category || ""),
        pincode: item.pincode ? String(item.pincode) : "",
        latitude: item.lat !== null && item.lat !== undefined && Number.isFinite(Number(item.lat)) ? Number(item.lat) : null,
        longitude: item.lon !== null && item.lon !== undefined && Number.isFinite(Number(item.lon)) ? Number(item.lon) : null
      }))
      .sort((a, b) => a.name.localeCompare(b.name))
  };
}

export async function lookupIndiaLgdPincode(pin) {
  const safePin = cleanSegment(pin, /^\d{6}$/, "six-digit PIN code");
  const payload = await requestJson("/pincodes/" + safePin + ".json");
  return {
    pincode: String(payload.pincode || pin),
    villages: requireArray(payload.villages, "the PIN-code village results")
      .filter(item => item && Number.isInteger(Number(item.code)) && item.name)
      .map(item => ({
        code: Number(item.code),
        name: String(item.name),
        nativeName: item.native_name || null,
        pincode: String(payload.pincode || pin),
        subdistrict: item.subdistrict || null,
        district: item.district || null,
        state: item.state || null
      }))
      .sort((a, b) => {
        const left = [a.state?.name, a.district?.name, a.subdistrict?.name, a.name].join("|");
        const right = [b.state?.name, b.district?.name, b.subdistrict?.name, b.name].join("|");
        return left.localeCompare(right);
      })
  };
}

export function buildIndiaLgdSelection({ state, district, subdistrict, village }) {
  if (!state?.slug || !state?.name || !Number.isInteger(Number(state.code))) {
    throw new Error("Choose a valid state from the Indian jurisdiction directory.");
  }
  const parts = [village?.name, subdistrict?.name, district?.name, state.name].filter(Boolean);
  const codes = [state.code, district?.code, subdistrict?.code, village?.code].filter(value => value !== undefined && value !== null && value !== "");
  return {
    source: "india-village-finder-lgd",
    sourceUrl: API_BASE,
    state: { code: Number(state.code), slug: String(state.slug), name: String(state.name) },
    district: district ? { code: Number(district.code), name: String(district.name) } : null,
    subdistrict: subdistrict ? { code: Number(subdistrict.code), name: String(subdistrict.name), type: String(subdistrict.type || "subdistrict") } : null,
    village: village ? {
      code: Number(village.code), name: String(village.name),
      nativeName: village.nativeName || null, nativeSource: village.nativeSource || null,
      category: village.category || "", pincode: village.pincode || ""
    } : null,
    pincode: String(village?.pincode || ""),
    label: parts.join(", "),
    codes: codes.map(String).join(" / ")
  };
}

export function clearIndiaLgdMemoryCache() {
  cache.clear();
}
