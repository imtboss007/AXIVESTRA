import assert from "node:assert/strict";
import { parseWhatsAppExportText, analyzeWhatsAppExport } from "../src/lib/whatsapp-export.mjs";

const transcript = [
  "31/12/2025, 10:30 am - Ravi: We are discussing 3 BHK Flat A-1202, built-up 1,650 sq ft.",
  "31/12/2025, 10:31 am - Ravi: SR rate ₹5,500 per sq ft, market value 2.4 crore, settlement amount ₹2 crore.",
  "31/12/2025, 10:32 am - Ravi: Contact number mentioned: +91 98765 43210.",
  "31/12/2025, 10:33 am - Mohan: Please call the owner tomorrow and collect the sale deed.",
  "31/12/2025, 10:34 am - Ravi: Location https://maps.google.com/?q=12.9716000,77.5946000",
  "31/12/2025, 10:34 am - Ravi: Property address: #18, 3rd Main Road, Indiranagar, Bengaluru 560038.",
  "31/12/2025, 10:35 am - Ravi: Email me at ravi@example.com and see https://example.com/property",
  "31/12/2025, 10:36 am - Ravi: IMG-20251231-WA0001.jpg (file attached)",
  "[31/12/2025, 10:37:00 am] Sushma: The villa is 4,000 sq ft and needs review."
].join("\n");
const parsed = parseWhatsAppExportText(transcript,"WhatsApp Chat with Ravi.txt");
assert.equal(parsed.chatName,"Ravi");
assert.equal(parsed.messages.length,9);
assert.equal(parsed.participants.length,3);
assert.equal(parsed.messages[0].date,"2025-12-31");
assert.equal(parsed.messages[8].sender,"Sushma");
const analysis = analyzeWhatsAppExport(parsed,["IMG-20251231-WA0001.jpg","deed.pdf","voice.opus","tour.mp4"]);
assert.ok(analysis.assets.some(item=>item.configuration==="3 BHK" && item.areaValue==="1650"));
assert.ok(analysis.assets.some(item=>item.category==="Villa"));
const flat = analysis.assets.find(item=>item.configuration==="3 BHK");
assert.ok(flat && flat.srRate.includes("5,500") && flat.marketValue.includes("2.4 crore") && flat.settlementValue.includes("2 crore"), "An apartment mention must collect nearby SR, market and settlement amounts before the next asset mention.");
assert.ok(analysis.contactMentions.some(item=>item.kind==="Phone number mentioned" && item.value==="+91 98765 43210"));
assert.ok(analysis.financialMentions.some(item=>item.amount.includes("₹5,500")));
assert.ok(analysis.financialMentions.some(item=>item.kind==="Settlement mention"));
assert.ok(analysis.actionMentions.some(item=>/call the owner/i.test(item.title)));
assert.ok(analysis.locations.some(item=>item.latitude==="12.9716000"));
assert.ok(analysis.addressMentions.some(item=>item.address.includes("Indiranagar") && item.address.includes("560038")));
assert.ok(analysis.links.some(item=>item.url==="https://example.com/property"));
assert.ok(!analysis.participants.includes("+91 98765 43210"), "A number mentioned in chat text must not be assumed to belong to a participant.");
assert.ok(analysis.contactMentions.some(item=>item.kind==="Email mentioned" && item.value==="ravi@example.com"));
assert.equal(analysis.attachments.images.length,1);
assert.equal(analysis.attachments.documents.length,1);
assert.equal(analysis.attachments.audio.length,1);
assert.equal(analysis.attachments.videos.length,1);
console.log("AXIVESTRA WhatsApp ZIP transcript and extraction parser passed.");
