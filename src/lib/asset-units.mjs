export const ASSET_CATEGORIES = [
  "Apartment / Flat","Villa","Penthouse","Independent House","Plot / Site","Agricultural Land",
  "Commercial Unit","Office","Retail / Shop","Warehouse","Industrial Property","Mixed-use","Other"
];

export const UNIT_CONFIGURATIONS = [
  "Studio","1 BHK","2 BHK","3 BHK","4 BHK","5+ BHK","Duplex","Triplex","Penthouse","Villa","Independent house","Plot only","Other"
];

const AREA_TO_SQFT = {
  "sq ft": 1, "sq yd": 9, "sq m": 10.7639104167, acre: 43560,
  gunta: 1089, hectare: 107639.104167, cent: 435.6
};
let generatedId = 0;
const clean = value => String(value ?? "").trim();
const numberValue = value => {
  const raw = clean(value).toLowerCase().replace(/[₹,\s]/g, "");
  if (!raw) return 0;
  const match = raw.match(/^(-?\d+(?:\.\d+)?)(k|thousand|lakh|lac|l|crore|cr|c)?$/i);
  if (!match) return 0;
  const factors = { k: 1000, thousand: 1000, lakh: 100000, lac: 100000, l: 100000, crore: 10000000, cr: 10000000, c: 10000000 };
  return Number(match[1]) * (factors[(match[2] || "").toLowerCase()] || 1);
};

export function createAssetUnit(overrides = {}) {
  generatedId += 1;
  return {
    id: clean(overrides.id) || "asset-unit-" + Date.now().toString(36) + "-" + generatedId,
    name: clean(overrides.name),
    category: ASSET_CATEGORIES.includes(overrides.category) ? overrides.category : "Apartment / Flat",
    configuration: UNIT_CONFIGURATIONS.includes(overrides.configuration) ? overrides.configuration : "",
    unitNumber: clean(overrides.unitNumber),
    tower: clean(overrides.tower),
    floor: clean(overrides.floor),
    bedrooms: clean(overrides.bedrooms),
    bathrooms: clean(overrides.bathrooms),
    areaValue: clean(overrides.areaValue),
    areaUnit: AREA_TO_SQFT[overrides.areaUnit] ? overrides.areaUnit : "sq ft",
    carpetArea: clean(overrides.carpetArea),
    plotArea: clean(overrides.plotArea),
    plotAreaUnit: AREA_TO_SQFT[overrides.plotAreaUnit] ? overrides.plotAreaUnit : "sq ft",
    surveyNumber: clean(overrides.surveyNumber),
    address: clean(overrides.address),
    latitude: clean(overrides.latitude),
    longitude: clean(overrides.longitude),
    gpsAccuracyMeters: clean(overrides.gpsAccuracyMeters),
    gpsQuality: clean(overrides.gpsQuality),
    gpsCapturedAt: clean(overrides.gpsCapturedAt),
    gpsSource: clean(overrides.gpsSource),
    gpsResolvedAddress: clean(overrides.gpsResolvedAddress),
    srRate: clean(overrides.srRate),
    srValue: clean(overrides.srValue),
    marketRate: clean(overrides.marketRate),
    marketValue: clean(overrides.marketValue),
    settlementRate: clean(overrides.settlementRate),
    settlementValue: clean(overrides.settlementValue),
    notes: clean(overrides.notes),
    sourceMessageIds: Array.isArray(overrides.sourceMessageIds) ? overrides.sourceMessageIds.map(String) : []
  };
}

export function parseAssetUnits(raw) {
  let source = raw;
  if (typeof raw === "string") {
    if (!raw.trim()) return [];
    try { source = JSON.parse(raw); } catch { return []; }
  }
  if (!Array.isArray(source)) return [];
  return source.filter(item => item && typeof item === "object" && !Array.isArray(item))
    .map(item => createAssetUnit(item));
}

export function serializeAssetUnits(units) {
  return JSON.stringify((Array.isArray(units) ? units : []).map(item => createAssetUnit(item)));
}

export function areaInSquareFeet(value, unit = "sq ft") {
  const amount = Number(String(value ?? "").replace(/,/g, ""));
  if (!Number.isFinite(amount) || amount < 0) return 0;
  return amount * (AREA_TO_SQFT[unit] || 1);
}

export function assetUnitRollup(units) {
  const rows = Array.isArray(units) ? units : [];
  const sum = key => rows.reduce((total, row) => total + numberValue(row[key]), 0);
  return {
    count: rows.length,
    builtUpSqFt: rows.reduce((total,row)=>total+areaInSquareFeet(row.areaValue,row.areaUnit),0),
    plotSqFt: rows.reduce((total,row)=>total+areaInSquareFeet(row.plotArea,row.plotAreaUnit),0),
    srValue: sum("srValue"),
    marketValue: sum("marketValue"),
    settlementValue: sum("settlementValue")
  };
}

export function assetUnitSummary(raw) {
  const rows = parseAssetUnits(raw);
  if (!rows.length) return "";
  const types = [...new Set(rows.map(row => row.category))];
  return rows.length === 1 ? "1 property / unit · " + types.join(", ") : rows.length + " properties / units · " + types.join(", ");
}
