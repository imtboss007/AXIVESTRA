export type RecordGpsFix = {
  latitude: string; longitude: string; accuracyMeters: number;
  capturedAt: string; quality: "Precise" | "Good" | "Approximate";
};
export type AddressMatch = { id: string; latitude: string; longitude: string; label: string; country?: string };
export function captureReliableDeviceLocation(onStatus?: (message:string)=>void, maxAccuracyMeters?:number): Promise<RecordGpsFix>;
export function searchRecordAddresses(query:string, limit?:number): Promise<AddressMatch[]>;
export function reverseGeocodeRecordLocation(latitude:string, longitude:string): Promise<string>;
