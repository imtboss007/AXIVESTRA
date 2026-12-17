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
const documentAgentEngine = read("electron/document-agent-engine.cjs");
const uploadBlock = app.slice(app.indexOf("const uploadDocuments = async"), app.indexOf("const downloadDocument = async"));

const propertyStart = app.indexOf("function PropertyForm(");
const propertyEnd = app.indexOf("function ContactForm(", propertyStart);
assert.ok(propertyStart >= 0 && propertyEnd > propertyStart, "Shared module PropertyForm must exist.");
const propertyForm = app.slice(propertyStart, propertyEnd);

// Standalone Synopsis Creator and Document Vault integration.
assert.match(app, /name: "Synopsis Creator"/, "Synopsis Creator must have its own navigation entry.");
assert.match(app, /active === "Synopsis Creator"/, "Synopsis Creator must have its own page.");
assert.match(app, /<DocumentSynopsisStudio documents=\{documents\}/, "Synopsis Creator must use the real vault document collection.");
assert.match(synopsis, /AI deep review/, "AI document analysis action must exist.");
assert.match(synopsis, /Create combined synopsis/, "Combined synopsis action must exist.");
assert.match(synopsis, /selectedIds/, "Source selection must be explicit.");
assert.match(synopsis, /allSelected/, "The operator must be able to select all vault files.");
assert.match(synopsis, /MAX_AGENT_CHUNK_CHARS = 100000/, "Large sources must use larger bounded sections to reduce repeated AI calls.");
assert.match(synopsis, /AI specialist connections/, "The document analyzer must expose four text specialists and one vision specialist.");
assert.match(synopsis, /Visual document & layout analysis/, "The analyzer must provide a visual document specialist.");
assert.match(synopsis, /qwen2\.5vl:3b/, "The default visual model must be a vision-language model.");
assert.match(synopsis, /createWorker/, "Local multilingual OCR must be initialized.");
assert.match(synopsis, /Default: English only for speed/, "English-only OCR must be the fast default.");
assert.match(synopsis, /recognizeCanvas/, "Rendered page images must be passed through OCR.");
assert.match(synopsis, /extractImage/, "Image files must be OCR-readable.");
assert.match(synopsis, /extractSpreadsheet/, "XLS/XLSX statements must be parsed.");
assert.match(synopsis, /images: batch\.map/, "Page images must be sent to the visual model.");
assert.match(synopsis, /generateInstantSynopsis/, "A no-AI instant synopsis path must be available.");
assert.match(synopsis, /buildProfessionalSynopsis/, "Fast synopsis must use a structured professional report.");
assert.match(synopsis, /sourceExtractionCache/, "Extracted text must be reused between fast and AI review.");
assert.match(synopsis, /makeLazyOcrWorker/, "OCR must initialize only when a scanned/image page requires it.");
assert.match(synopsis, /fastTextAgents/, "AI deep review must avoid four model calls on every text section.");
assert.match(synopsis, /finalAuditAgents/, "Legal and cross-document specialists must consolidate the chunk results.");
assert.match(synopsis, /visualSamplePages\(pdf\.numPages, 12\)/, "Deep visual inspection must be bounded to representative pages.");
assert.match(synopsis, /if \(total <= limit\) return new Set\(Array\.from\(\{ length: total \}/, "All page images must be reviewed when a PDF has twelve pages or fewer.");
assert.match(synopsis, /Math\.round\(index \* \(total - 1\) \/ \(limit - 1\)\)/, "Larger PDFs must sample evenly across the full page range.");
assert.match(synopsis, /setVisualReview\] = useState\(true\)/, "AI page-image review must be enabled by default for the deep-review action.");
assert.match(synopsis, /Include AI page-image analysis · ON/, "The user must see that visual analysis is enabled.");
assert.match(synopsis, /offset \+= 4/, "Visual analysis must batch up to four page images per request.");
assert.match(synopsis, /canvasJpegBase64\(canvas: HTMLCanvasElement, quality = 0\.84\)/, "Page images must retain enough detail for visual analysis.");
const pdfExtractor = synopsis.slice(synopsis.indexOf("async function extractPdf"), synopsis.indexOf("async function extractImage"));
assert.match(pdfExtractor, /const nativeQuality = scoreTextLayerQuality\(nativeText\)/, "Embedded PDF text quality must be measured before it is trusted.");
assert.match(pdfExtractor, /const needsOcr = nativeText\.length < 80 \|\| nativeQuality\.score < 65/, "Short or corrupted embedded text pages must be re-OCRed.");
assert.match(pdfExtractor, /if \(needsOcr \|\| needsVisual\)[\s\S]*await page\.render/, "PDF pages must render only for OCR or opt-in visual review.");
assert.match(synopsis, /androidLoopbackMisconfigured/, "Android loopback AI configuration must be explained before a slow failed request.");
assert.match(synopsis, /Create combined synopsis · fast/, "The fast synopsis must be the primary document action.");
assert.match(synopsis, /AI deep review/, "The slower multi-model review must remain a separate action.");
assert.match(synopsis, /openai-compatible/, "The analyzer must support OpenAI-compatible providers as well as Ollama.");
assert.match(synopsis, /buildProfessionalSynopsis/, "A professional local synopsis must be available without an AI server.");
assert.match(synopsis, /chunkExtractedSources/, "All extracted document text must be chunked and retained.");
assert.match(synopsis, /distinct provider\/endpoint\/model configurations/, "Multi-AI mode must require distinct model configurations.");
assert.doesNotMatch(synopsis, /MAX_SOURCE_CHARS|Source text clipped because the analysis context limit was reached/, "The previous 90,000-character silent clipping path must be removed.");
assert.match(documentAgentEngine, /runMultiAgentDocumentAnalysis/, "Desktop and paired-PC inference must run through the multi-agent orchestrator.");
assert.match(documentAgentEngine, /distinct.size < 2/, "One model cannot be counted as multiple independent AI agents.");
assert.match(documentAgentEngine, /openai-compatible/, "Server-side inference must support compatible hosted/local endpoints.");
assert.match(documentAgentEngine, /MAX_IMAGES_PER_REQUEST/, "Image payload limits must be enforced.");
assert.match(uploadBlock, /250 \* 1024 \* 1024/, "The local vault must accept files up to 250 MB.");
assert.match(uploadBlock, /500 \* 1024 \* 1024/, "The local vault must allow a 500 MB batch.");
assert.match(uploadBlock, /xls\|xlsx/, "The vault must accept Excel spreadsheets.");
assert.match(uploadBlock, /webp\|bmp/, "The vault must accept BMP scans.");
assert.match(synopsis, /VISUAL-ONLY/, "Image-only office files must still be routed to visual review.");
assert.match(synopsis, /extractPdf/, "Text PDF extraction must exist.");
assert.match(synopsis, /extractOffice/, "DOCX/PPTX extraction must exist.");
assert.match(synopsis, /extractTextFile/, "TXT/CSV/Markdown extraction must exist.");
assert.doesNotMatch(synopsis, /Image OCR is not available yet/, "Image OCR must no longer be marked unavailable.");
assert.match(synopsis, /Legacy \.doc extraction is not enabled/, "Unsupported legacy DOC extraction must be disclosed.");
assert.match(synopsis, /downloadMarkdown/, "Synopsis Markdown export must exist.");
assert.match(synopsis, /window\.print\(\)/, "Synopsis print/PDF flow must exist.");
assert.match(intelligenceDocs, /Two core text specialists/, "Four text and one visual specialist must be documented.");
assert.match(intelligenceDocs, /OCR worker is lazy-loaded/, "OCR must be loaded only for scanned pages.");
assert.match(intelligenceDocs, /qwen2\.5vl:3b/, "Local vision-language analysis must be documented.");
assert.match(intelligenceDocs, /250 MB per file/, "The increased per-file vault limit must be documented.");
assert.match(intelligenceDocs, /XLSX/, "Spreadsheet parsing must be documented.");
assert.match(intelligenceDocs, /two distinct configured models/, "Multi-AI minimum must be documented.");
assert.match(intelligenceDocs, /deterministic local extraction/, "Offline fallback must be documented.");
assert.match(intelligenceDocs, /100,000 characters/, "Larger source-section processing must be documented.");
assert.match(intelligenceDocs, /Ollama/, "Open-source local inference must be documented.");

// GPS is provided by the single shared record form, with explicit permission and saved metadata.
assert.match(androidWorkflow, /ACCESS_COARSE_LOCATION/, "Android APK workflow must add coarse location permission.");
assert.match(androidWorkflow, /ACCESS_FINE_LOCATION/, "Android APK workflow must add fine location permission.");
assert.match(androidWorkflow, /ACCESS_NETWORK_STATE/, "Android APK workflow must add network state permission.");
assert.ok(androidWorkflow.includes('declaration + "\\n    <application"'), "Android permissions must be inserted with a real newline in the manifest.");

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
