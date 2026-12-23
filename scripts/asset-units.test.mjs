import assert from "node:assert/strict";
import { createAssetUnit, parseAssetUnits, serializeAssetUnits, assetUnitRollup, assetUnitSummary, areaInSquareFeet } from "../src/lib/asset-units.mjs";

const units = [
  createAssetUnit({ name: "Flat A-101", category: "Apartment / Flat", configuration: "2 BHK", areaValue: "1250", srValue: "85 lakh", marketValue: "1.2 crore", settlementValue: "95 lakh" }),
  createAssetUnit({ name: "Penthouse PH-1", category: "Penthouse", configuration: "Penthouse", areaValue: "2600", areaUnit: "sq ft", srValue: "1.4 crore", marketValue: "2 crore", settlementValue: "1.65 crore" }),
  createAssetUnit({ name: "Villa V-2", category: "Villa", configuration: "Villa", areaValue: "300", areaUnit: "sq yd", plotArea: "400", plotAreaUnit: "sq yd", address:"Villa Road, Bengaluru",latitude:"12.9716000",longitude:"77.5946000",gpsAccuracyMeters:"15",gpsQuality:"Precise",gpsCapturedAt:"2026-12-23T08:00:00Z",gpsSource:"device",gpsResolvedAddress:"Villa Road, Bengaluru, Karnataka", srValue: "1 crore", marketValue: "1.5 crore", settlementValue: "1.2 crore" })
];
const serialized = serializeAssetUnits(units);
const restored = parseAssetUnits(serialized);
assert.equal(restored.length, 3);
assert.equal(restored[0].configuration, "2 BHK");
assert.equal(restored[1].category, "Penthouse");
assert.equal(restored[2].category, "Villa");
assert.equal(restored[2].latitude,"12.9716000");
assert.equal(restored[2].longitude,"77.5946000");
assert.equal(restored[2].gpsAccuracyMeters,"15");
assert.equal(restored[2].gpsQuality,"Precise");
assert.equal(restored[2].address,"Villa Road, Bengaluru");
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

import { readFile } from "node:fs/promises";
const app = await readFile(new URL("../src/App.tsx", import.meta.url), "utf8");
const editor = await readFile(new URL("../src/AssetPortfolioEditor.tsx", import.meta.url), "utf8");
const workbench = await readFile(new URL("../src/ModuleWorkbench.tsx", import.meta.url), "utf8");
assert.match(app, /<AssetPortfolioEditor value=\{form\.moduleData\.__assetUnits/, "Every standard and custom module must use the same repeatable property editor.");
assert.match(app, /normalizedModuleData\.__assetUnits=serializeAssetUnits\(assetUnits\)/, "Property/unit rows must persist in the record's module data.");
assert.match(editor, /Add property \/ unit/, "Users must have a visible plus action to add more than one property/unit.");
assert.match(editor, /3 separate valuations|three separate valuations/, "The editor must keep the three valuation tracks separate.");
for (const token of ["srRate","srValue","marketRate","marketValue","settlementRate","settlementValue","2 BHK","3 BHK","Penthouse","Villa","Duplex","Triplex"]) {
  assert.ok(editor.includes(token) || JSON.stringify(await import("../src/lib/asset-units.mjs")).includes(token), "Missing unit field or category: "+token);
}
assert.match(workbench, /parseAssetUnits\(inspectedRecord\.moduleData\?\.__assetUnits/, "Record detail must show the separate property/unit rows.");
assert.match(workbench, /unit\.srValue[\s\S]*?unit\.marketValue[\s\S]*?unit\.settlementValue/, "Each unit must show its own SR, market and settlement values.");
console.log("AXIVESTRA shared multi-property form and unit detail contract passed.");

assert.match(editor, /captureReliableDeviceLocation\(message=>/, "Each property/unit must request its own precise GPS fix.");
assert.match(editor, /gpsResolvedAddress/, "Each unit keeps a separate detected address suggestion.");
assert.match(editor, /Use detected address/, "A detected per-unit address must only be copied after explicit user action.");
assert.match(editor, /RecordLocationPicker/, "Each property/unit must be independently selectable on the map.");
assert.match(workbench, /unit\.latitude&&unit\.longitude/, "Unit detail must display its own GPS coordinates.");
console.log("AXIVESTRA per-unit GPS and address contract passed.");
