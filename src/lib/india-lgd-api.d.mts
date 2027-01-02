export type IndiaLgdStateRef = {
  code: number;
  slug: string;
  name: string;
};

export type IndiaLgdDistrictRef = {
  code: number;
  name: string;
  url?: string;
  villageCount?: number;
};

export type IndiaLgdSubdistrictRef = {
  code: number;
  name: string;
  type?: string;
  villageCount?: number;
  url?: string;
};

export type IndiaLgdVillageRef = {
  code: number;
  name: string;
  nativeName?: string | null;
  nativeSource?: string | null;
  category?: string;
  pincode?: string;
  latitude?: number | null;
  longitude?: number | null;
};

export type IndiaLgdIndex = {
  apiVersion: "v1";
  generatedAt: string;
  licence: Record<string, unknown> | null;
  attribution: string;
  counts: Record<string, number>;
  states: Array<IndiaLgdStateRef & { counts: Record<string, number> }>;
};

export type IndiaLgdState = IndiaLgdStateRef & {
  nativeName: string | null;
  subdistrictType: string;
  sourceDate: string | null;
  generatedAt: string | null;
  districts: IndiaLgdDistrictRef[];
};

export type IndiaLgdDistrict = {
  code: number;
  name: string;
  state: IndiaLgdStateRef | null;
  subdistrictType: string;
  subdistricts: IndiaLgdSubdistrictRef[];
};

export type IndiaLgdSubdistrict = {
  code: number;
  name: string;
  type: string;
  district: { code: number; name: string } | null;
  state: IndiaLgdStateRef | null;
  villages: IndiaLgdVillageRef[];
};

export type IndiaLgdPincodeVillage = {
  code: number;
  name: string;
  nativeName: string | null;
  pincode: string;
  subdistrict: { code: number; name: string; type?: string } | null;
  district: { code: number; name: string } | null;
  state: IndiaLgdStateRef | null;
};

export type IndiaLgdPincode = {
  pincode: string;
  villages: IndiaLgdPincodeVillage[];
};

export type IndiaLgdSelectionInput = {
  state: IndiaLgdStateRef;
  district?: { code: number; name: string } | null;
  subdistrict?: { code: number; name: string; type?: string } | null;
  village?: {
    code: number;
    name: string;
    nativeName?: string | null;
    nativeSource?: string | null;
    category?: string;
    pincode?: string;
  } | null;
};

export type IndiaLgdSelection = {
  source: "india-village-finder-lgd";
  sourceUrl: string;
  state: IndiaLgdStateRef;
  district: { code: number; name: string } | null;
  subdistrict: { code: number; name: string; type: string } | null;
  village: {
    code: number;
    name: string;
    nativeName: string | null;
    nativeSource: string | null;
    category: string;
    pincode: string;
  } | null;
  pincode: string;
  label: string;
  codes: string;
};

export function loadIndiaLgdIndex(): Promise<IndiaLgdIndex>;
export function loadIndiaLgdState(slug: string): Promise<IndiaLgdState>;
export function loadIndiaLgdDistrict(districtCode: string | number): Promise<IndiaLgdDistrict>;
export function loadIndiaLgdSubdistrict(subdistrictCode: string | number): Promise<IndiaLgdSubdistrict>;
export function lookupIndiaLgdPincode(pin: string): Promise<IndiaLgdPincode>;
export function buildIndiaLgdSelection(input: IndiaLgdSelectionInput): IndiaLgdSelection;
export function clearIndiaLgdMemoryCache(): void;
