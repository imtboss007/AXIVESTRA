export type UIThemePreset={id:string;name:string;category:string;description:string;tokens:{bg:string;surface:string;text:string;muted:string;border:string;accent:string;accentSoft:string;sidebar:string;sidebarText:string;radius:string;font:string}};
export type UIExperienceSettings={themeId:string;motionIntensity:number;motionSpeed:number;vfxQuality:"low"|"balanced"|"high";reducedMotion:boolean};
export const UI_THEME_PRESETS:readonly UIThemePreset[];
export const DEFAULT_UI_EXPERIENCE_SETTINGS:Readonly<UIExperienceSettings>;
export function normalizeUIExperienceSettings(value?:Partial<UIExperienceSettings>):UIExperienceSettings;
export function loadUIExperienceSettings(storage?:Pick<Storage,"getItem">):UIExperienceSettings;
export function applyUIExperienceSettings(settings:UIExperienceSettings,root?:HTMLElement):UIExperienceSettings;
