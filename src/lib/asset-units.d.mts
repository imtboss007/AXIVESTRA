export const ASSET_CATEGORIES: string[];
export const UNIT_CONFIGURATIONS: string[];
export type AssetUnit = {
  id: string; name: string; category: string; configuration: string; unitNumber: string;
  tower: string; floor: string; bedrooms: string; bathrooms: string; areaValue: string;
  areaUnit: string; carpetArea: string; plotArea: string; plotAreaUnit: string;
  surveyNumber: string; address: string; latitude: string; longitude: string; gpsAccuracyMeters: string; gpsQuality: string; gpsCapturedAt: string; gpsSource: string; gpsResolvedAddress: string; srRate: string; srValue: string;
  marketRate: string; marketValue: string; settlementRate: string; settlementValue: string;
  notes: string; sourceMessageIds: string[];
};
export function createAssetUnit(overrides?: Partial<AssetUnit>): AssetUnit;
export function parseAssetUnits(raw: unknown): AssetUnit[];
export function serializeAssetUnits(units: AssetUnit[]): string;
export function areaInSquareFeet(value: string | number, unit?: string): number;
export function assetUnitRollup(units: AssetUnit[]): {
  count: number; builtUpSqFt: number; plotSqFt: number;
  srValue: number; marketValue: number; settlementValue: number;
};
export function assetUnitSummary(raw: unknown): string;
