import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = path => readFileSync(path, "utf8");
const app = read("src/App.tsx");
const synopsis = read("src/DocumentSynopsisStudio.tsx");
const location = read("src/RecordLocationPicker.tsx");
const assignment = read("src/WorkAssignmentDirectory.tsx");
const whatsapp = read("src/WhatsAppScheduler.tsx");
const intelligenceDocs = read("docs/DOCUMENT-INTELLIGENCE.md");
const androidWorkflow = read(".github/workflows/axivestra-stacked-validation.yml");

const propertyStart = app.indexOf("function PropertyForm(");
const propertyEnd = app.indexOf("function ContactForm(", propertyStart);
assert.ok(propertyStart >= 0 && propertyEnd > propertyStart, "Shared module PropertyForm must exist.");
const propertyForm = app.slice(propertyStart, propertyEnd);

// Standalone Synopsis Creator and Document Vault integration.
assert.match(app, /name: "Synopsis Creator"/, "Synopsis Creator must have its own navigation entry.");
assert.match(app, /active === "Synopsis Creator"/, "Synopsis Creator must have its own page.");
assert.match(app, /<DocumentSynopsisStudio documents=\{documents\}/, "Synopsis Creator must use the real vault document collection.");
assert.match(synopsis, /Analyze selected files/, "AI document analysis action must exist.");
assert.match(synopsis, /Create combined synopsis/, "Combined synopsis action must exist.");
assert.match(synopsis, /selectedIds/, "Source selection must be explicit.");
assert.match(synopsis, /allSelected/, "The operator must be able to select all vault files.");
assert.match(synopsis, /MAX_SOURCE_CHARS = 90000/, "Analysis input must have a bounded source-text limit.");
assert.match(synopsis, /extractPdf/, "Text PDF extraction must exist.");
assert.match(synopsis, /extractOffice/, "DOCX/PPTX extraction must exist.");
assert.match(synopsis, /extractTextFile/, "TXT/CSV/Markdown extraction must exist.");
assert.match(synopsis, /Image OCR is not available yet/, "Unsupported image OCR must be disclosed, not silently claimed.");
assert.match(synopsis, /Legacy \.doc extraction is not enabled/, "Unsupported legacy DOC extraction must be disclosed.");
assert.match(synopsis, /downloadMarkdown/, "Synopsis Markdown export must exist.");
assert.match(synopsis, /window\.print\(\)/, "Synopsis print/PDF flow must exist.");
assert.match(intelligenceDocs, /Ollama connection, not an embedded model/, "Local inference dependency must be disclosed.");

// GPS is provided by the single shared record form, with explicit permission and saved metadata.
assert.match(androidWorkflow, /ACCESS_COARSE_LOCATION/, "Android APK workflow must add coarse location permission.");
assert.match(androidWorkflow, /ACCESS_FINE_LOCATION/, "Android APK workflow must add fine location permission.");
assert.match(androidWorkflow, /ACCESS_NETWORK_STATE/, "Android APK workflow must add network state permission.");
assert.ok(androidWorkflow.includes(String.raw\`declaration + "\n    <application"\`), "Android permissions must be inserted with a real newline in the manifest.");

assert.match(propertyForm, /data-testid="module-gps-capture"/, "Shared module record form must expose GPS controls.");
assert.match(propertyForm, /const captureGps=async/, "Device GPS capture action must exist.");
assert.match(propertyForm, /Geolocation\.checkPermissions/, "Native location permission must be checked.");
assert.match(propertyForm, /Geolocation\.requestPermissions/, "Native location permission must be requested on demand.");
assert.match(propertyForm, /Geolocation\.getCurrentPosition/, "Native device coordinates must be captured.");
assert.match(propertyForm, /navigator\.geolocation\.getCurrentPosition/, "Browser device coordinates must be supported.");
assert.match(propertyForm, /__gpsLatitude/, "Latitude must be stored in module metadata.");
assert.match(propertyForm, /__gpsLongitude/, "Longitude must be stored in module metadata.");
assert.match(propertyForm, /__gpsAccuracyMeters/, "GPS accuracy must be retained.");
assert.match(propertyForm, /__gpsCapturedAt/, "GPS capture time must be retained.");
assert.match(propertyForm, /const normalizedModuleData=\{\.\.\.form\.moduleData\}/, "GPS metadata must flow through the existing save payload.");
assert.match(propertyForm, /availableModules\.map\(module=>/, "The shared GPS form must serve the selected standard/custom module.");
assert.match(location, /leaflet/, "Map picker must render a real map.");
assert.match(location, /nominatim/, "Map picker must support address/landmark search.");
assert.match(location, /Geolocation\.getCurrentPosition/, "Map picker must support current device location.");
assert.match(intelligenceDocs, /shared module record form/, "Shared per-module GPS scope must be documented.");

// WhatsApp document and shared-location handoff.
assert.match(app, /onImportWhatsAppDocuments=/, "WhatsApp-selected documents must enter Document Vault.");
assert.match(app, /onImportWhatsAppLocation=/, "WhatsApp shared locations must enter a new module record.");
assert.match(app, /locationPrefill=\{whatsAppLocationPrefill\}/, "WhatsApp coordinates must prefill the record form.");
assert.match(whatsapp, /listChatMessages/, "WhatsApp chat browsing integration must exist.");
assert.match(whatsapp, /downloadChatMedia/, "WhatsApp attachment retrieval must require explicit selection.");

// Work assignment uses the existing task collection and carries assignee history.
assert.match(app, /name: "Work Assignment Directory"/, "Work Assignment Directory must be in navigation.");
assert.match(app, /active === "Work Assignment Directory"/, "Work Assignment Directory must have a route.");
assert.match(app, /assignmentHistory/, "Task assignment history must be saved.");
assert.match(app, /Assigned to \(person's name\)/, "Task form must capture an assignee name.");
assert.match(app, /moduleName:initial\?\.moduleName/, "Task form must retain AXIVESTRA module association.");
assert.match(assignment, /person-wise|assignedTo|assignmentHistory/i, "Work Assignment Directory must group/filter by people and preserve history.");

console.log("AXIVESTRA document intelligence, standalone synopsis, GPS, WhatsApp intake and work-assignment contract: PASS");
