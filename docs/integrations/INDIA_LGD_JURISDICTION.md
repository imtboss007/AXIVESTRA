# Indian LGD administrative-jurisdiction lookup

**AXIVESTRA feature:** Property record location picker  
**Integration type:** Read-only public JSON API  
**Provider/API project:** [India Village Finder](https://github.com/mchittineni/india-village-finder)  
**API contract:** [Public API v1](https://github.com/mchittineni/india-village-finder/blob/main/docs/public-api.md)

## What AXIVESTRA uses

The property location picker can attach an administrative jurisdiction to a property record:

- State / Union Territory
- District
- Mandal / taluk / sub-district
- Village
- PIN code, when supplied by the source
- LGD identifiers for the selected hierarchy

The API is a read-only tree of static JSON documents hosted on GitHub Pages. AXIVESTRA uses its documented v1 endpoints for the six states currently covered by the source project: Andhra Pradesh, Telangana, Karnataka, Tamil Nadu, Kerala and Maharashtra. The feature does not require an API key and does not send an AXIVESTRA user's property or personal data to the provider.

## Source and licence

The API project states that its jurisdiction data is derived from the Ministry of Panchayati Raj's Local Government Directory (LGD) open data. The upstream software repository is MIT licensed; the underlying government dataset is separately licensed under the Government Open Data License - India (GODL-India). AXIVESTRA therefore treats code licensing and data licensing as separate matters and retains the upstream attribution supplied by the API index response.

The integration stores the API version, API base URL, source documentation URL, data snapshot generation time, attribution and licence name with the saved jurisdiction metadata. The upstream project may change its state coverage or refresh cadence. AXIVESTRA must always show the snapshot date returned by the API rather than implying that the data is real-time.

## Explicit limitations

This is an administrative directory, not a land-title or cadastral service.

It does **not** establish:
- ownership, title, possession, encumbrances, mutation or litigation status;
- survey-number boundaries, plot corners, land area or a legally surveyed parcel;
- building approval, zoning, land use, valuation or market price;
- a precise property GPS point.

The upstream API documentation says village coordinates are null for most villages. AXIVESTRA therefore never converts the village's optional coordinate values into a saved GPS fix. Map selection, precise device GPS and manually entered address remain separate data sources. The LGD selection is stored as administrative metadata only.

The six-state coverage is not pan-India. A district/village absent from this API must not be inferred or silently substituted. The user can continue with manual address entry, Photon address search or map/GPS selection.

## Runtime and failure behaviour

- Client requests use only the documented public v1 JSON endpoints.
- Requests have a 12-second timeout and share in-flight requests.
- Successful responses are cached in memory for ten minutes.
- HTTP 404 and network/timeout failures are shown to the user; they do not block manual address entry or GPS/map selection.
- The API is read-only. No write, registration, key, or Supabase Edge Function is required.
- The browser does not pass record details, account IDs, contact data or property values to this API.

## AXIVESTRA implementation files

- `src/lib/india-lgd-api.mjs` — request validation, timeout, caching, response normalization and selection building.
- `src/IndianJurisdictionLookup.tsx` — state/district/mandal/village and PIN lookup UI.
- `src/RecordLocationPicker.tsx` — combines jurisdiction reference lookup with separate Photon and Leaflet location selection.
- `src/App.tsx` — persists LGD identifiers and provenance in the property's `moduleData`.
- `src/ModuleWorkbench.tsx` — exposes the saved LGD jurisdiction/codes in record detail.
- `scripts/india-lgd-api.test.mjs` — deterministic API-adapter contract tests.

## Upstream references

- [India Village Finder repository](https://github.com/mchittineni/india-village-finder)
- [Public JSON API v1 and CORS/cache contract](https://github.com/mchittineni/india-village-finder/blob/main/docs/public-api.md)
- [OpenAPI 3.1 schema](https://github.com/mchittineni/india-village-finder/blob/main/docs/openapi.yaml)
- [Government Open Data License - India](https://data.gov.in/government-open-data-license-india)
- [Official LGD catalogue on data.gov.in](https://data.gov.in/catalog/local-government-directory-lgd)
