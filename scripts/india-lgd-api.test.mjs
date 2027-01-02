import assert from "node:assert/strict";
import {
  buildIndiaLgdSelection,
  clearIndiaLgdMemoryCache,
  loadIndiaLgdDistrict,
  loadIndiaLgdIndex,
  loadIndiaLgdState,
  loadIndiaLgdSubdistrict,
  lookupIndiaLgdPincode
} from "../src/lib/india-lgd-api.mjs";

const originalFetch = globalThis.fetch;
const calls = [];
const responses = new Map();
function json(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: () => "application/json" },
    json: async () => payload
  };
}
globalThis.fetch = async (url, options = {}) => {
  calls.push({ url: String(url), options });
  const response = responses.get(String(url));
  return response || json({ error: "unexpected URL" }, 404);
};

try {
  clearIndiaLgdMemoryCache();
  const base = "https://mchittineni.github.io/india-village-finder/api/v1";
  responses.set(base + "/index.json", json({
    api_version: "v1",
    generated_at: "2027-01-01T00:00:00Z",
    licence: { name: "Government Open Data License - India" },
    attribution: "Sample attribution",
    counts: { states: 6 },
    states: [
      { code: 29, slug: "karnataka", name: "Karnataka", counts: { districts: 31 } },
      { code: 28, slug: "andhra_pradesh", name: "Andhra Pradesh", counts: { districts: 28 } }
    ]
  }));
  const index = await loadIndiaLgdIndex();
  assert.equal(index.apiVersion, "v1");
  assert.equal(index.generatedAt, "2027-01-01T00:00:00Z");
  assert.deepEqual(index.states.map(item => item.slug), ["andhra_pradesh", "karnataka"]);
  assert.equal((await loadIndiaLgdIndex()).states.length, 2, "index response should be cached");
  assert.equal(calls.filter(item => item.url.endsWith("/index.json")).length, 1);

  responses.set(base + "/states/karnataka.json", json({
    code: 29, slug: "karnataka", name: "Karnataka", subdistrict_type: "taluk",
    source: { date: "2026-12-01", generated_at: "2027-01-01T00:00:00Z" },
    districts: [{ code: 572, name: "Bengaluru Urban", url: base + "/districts/572.json", village_count: 500 }]
  }));
  const state = await loadIndiaLgdState("karnataka");
  assert.equal(state.name, "Karnataka");
  assert.equal(state.sourceDate, "2026-12-01");
  assert.deepEqual(state.districts.map(item => item.code), [572]);

  responses.set(base + "/districts/572.json", json({
    code: 572, name: "Bengaluru Urban", subdistrict_type: "taluk",
    state: { code: 29, slug: "karnataka", name: "Karnataka" },
    subdistricts: [{ code: 582, name: "Bengaluru North", village_count: 120, url: base + "/subdistricts/582.json" }]
  }));
  const district = await loadIndiaLgdDistrict(572);
  assert.equal(district.subdistrictType, "taluk");
  assert.equal(district.subdistricts[0].name, "Bengaluru North");

  responses.set(base + "/subdistricts/582.json", json({
    code: 582, name: "Bengaluru North", type: "taluk",
    district: { code: 572, name: "Bengaluru Urban" },
    state: { code: 29, slug: "karnataka", name: "Karnataka" },
    villages: [
      { code: 7001, name: "Sample Village", native_name: null, native_source: null, category: "rural", pincode: "560001", lat: null, lon: null },
      { code: 7002, name: "Another Village", category: "urban", pincode: "560002", lat: 12.9, lon: 77.5 }
    ]
  }));
  const subdistrict = await loadIndiaLgdSubdistrict(582);
  assert.equal(subdistrict.type, "taluk");
  assert.equal(subdistrict.villages.length, 2);
  const sampleVillage = subdistrict.villages.find(item => item.code === 7001);
  const coordinateVillage = subdistrict.villages.find(item => item.code === 7002);
  assert.ok(sampleVillage);
  assert.ok(coordinateVillage);
  assert.equal(sampleVillage.latitude, null, "missing LGD coordinates must remain null, not become 0");
  assert.equal(sampleVillage.longitude, null, "missing LGD coordinates must remain null, not become 0");
  assert.equal(coordinateVillage.latitude, 12.9);
  assert.equal(coordinateVillage.longitude, 77.5);

  responses.set(base + "/pincodes/560001.json", json({
    pincode: "560001",
    villages: [{
      code: 7001, name: "Sample Village",
      subdistrict: { code: 582, name: "Bengaluru North", type: "taluk" },
      district: { code: 572, name: "Bengaluru Urban" },
      state: { code: 29, slug: "karnataka", name: "Karnataka" }
    }]
  }));
  const pin = await lookupIndiaLgdPincode("560001");
  assert.equal(pin.villages[0].state.slug, "karnataka");
  assert.equal(pin.villages[0].district.code, 572);

  const selection = buildIndiaLgdSelection({
    state: { code: 29, slug: "karnataka", name: "Karnataka" },
    district: { code: 572, name: "Bengaluru Urban" },
    subdistrict: { code: 582, name: "Bengaluru North", type: "taluk" },
    village: { code: 7001, name: "Sample Village", pincode: "560001" }
  });
  assert.equal(selection.label, "Sample Village, Bengaluru North, Bengaluru Urban, Karnataka");
  assert.equal(selection.codes, "29 / 572 / 582 / 7001");
  assert.equal(selection.source, "india-village-finder-lgd");

  const callsBeforeInvalid = calls.length;
  await assert.rejects(() => loadIndiaLgdState("../karnataka"), /Invalid state slug/);
  await assert.rejects(() => loadIndiaLgdDistrict("572?admin=true"), /Invalid district code/);
  await assert.rejects(() => lookupIndiaLgdPincode("56001"), /Invalid six-digit PIN code/);
  assert.equal(calls.length, callsBeforeInvalid, "invalid path segments must be rejected before network access");

  responses.set(base + "/villages/999999.json", json({ message: "Not found" }, 404));
  // A missing-resource response is represented consistently and safely.
  responses.set(base + "/pincodes/999999.json", json({ message: "Not found" }, 404));
  await assert.rejects(() => lookupIndiaLgdPincode("999999"), /not present in the current directory snapshot/);

  console.log("India LGD API adapter tests passed.");
} finally {
  globalThis.fetch = originalFetch;
  clearIndiaLgdMemoryCache();
}
