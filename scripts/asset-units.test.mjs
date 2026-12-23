import assert from "node:assert/strict";
import { createAssetUnit, parseAssetUnits, serializeAssetUnits, assetUnitRollup, assetUnitSummary, areaInSquareFeet } from "../src/lib/asset-units.mjs";

const units = [
  createAssetUnit({ name: "Flat A-101", category: "Apartment / Flat", configuration: "2 BHK", areaValue: "1250", srValue: "85 lakh", marketValue: "1.2 crore", settlementValue: "95 lakh" }),
  createAssetUnit({ name: "Penthouse PH-1", category: "Penthouse", configuration: "Penthouse", areaValue: "2600", areaUnit: "sq ft", srValue: "1.4 crore", marketValue: "2 crore", settlementValue: "1.65 crore" }),
  createAssetUnit({ name: "Villa V-2", category: "Villa", configuration: "Villa", areaValue: "300", areaUnit: "sq yd", plotArea: "400", plotAreaUnit: "sq yd", srValue: "1 crore", marketValue: "1.5 crore", settlementValue: "1.2 crore" })
];
const serialized = serializeAssetUnits(units);
const restored = parseAssetUnits(serialized);
assert.equal(restored.length, 3);
assert.equal(restored[0].configuration, "2 BHK");
assert.equal(restored[1].category, "Penthouse");
assert.equal(restored[2].category, "Villa");
assert.equal(areaInSquareFeet("300", "sq yd"), 2700);
const rollup = assetUnitRollup(restored);
assert.equal(rollup.count, 3);
assert.equal(rollup.builtUpSqFt, 1250 + 2600 + 2700);
assert.equal(rollup.srValue, 8500000 + 14000000 + 10000000);
assert.equal(rollup.marketValue, 12000000 + 20000000 + 15000000);
assert.equal(rollup.settlementValue, 9500000 + 16500000 + 12000000);
assert.match(assetUnitSummary(serialized), /3 properties \/ units/);
assert.equal(parseAssetUnits("not-json").length, 0);
assert.equal(parseAssetUnits(JSON.stringify({bad:true})).length, 0);
console.log("AXIVESTRA repeatable asset/unit data contract passed.");
