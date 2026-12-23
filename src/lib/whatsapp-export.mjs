const DATE_TIME = /^\u200e?\[?(\d{1,2}[./-]\d{1,2}[./-]\d{2,4}),?\s+(\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?)\]?\s*(?:-\s*)?(.*)$/i;
const MONEY = /(?:₹\s*|\bINR\s*|\bRs\.?\s*)(\d[\d,]*(?:\.\d+)?(?:\s*(?:thousand|k|lakh|lac|l|crore|cr))?)/ig;
const MONEY_SUFFIX = /\b(\d[\d,]*(?:\.\d+)?)\s*(lakh|lac|crore|cr|thousand)\b/ig;
const AREA = /\b(\d[\d,]*(?:\.\d+)?)\s*(sq\.?\s*ft|sqft|sft|sq\.?\s*yd|sq\.?\s*yards?|sq\.?\s*m|acres?|gunta?s?|cents?)\b/i;
const BHK = /\b(studio|[1-9]\s*bhk|[1-9]\s*bed(?:room)?s?|duplex|triplex|penthouse|villa)\b/i;
const PROPERTY = /\b(apartment|flat|villa|penthouse|plot|site|land|house|warehouse|office|shop|retail|commercial|industrial|property|building|farmhouse)\b/i;
const ACTION = /\b(call|send|share|forward|visit|meet|meeting|pay|transfer|collect|submit|register|remind|follow[ -]?up|confirm|arrange|prepare|provide|bring|check|review|discuss|schedule|book|file|sign|execute)\b/i;
const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/ig;
const URL = /https?:\/\/[^\s<>]+/ig;
const COORDINATES = /(?:geo:|[?&](?:q|query)=|@)(-?\d{1,2}\.\d{4,})[,; ]+(-?\d{1,3}\.\d{4,})/ig;
const ADDRESS_LABEL = /(?:property\s+address|site\s+address|address|site\s+location|property\s+location|location)\s*[:=-]\s*([^\n]{8,180})/i;
const ADDRESS_CONTEXT = /\b(?:located at|situated at|address is|site at|property at|flat at|villa at)\s+([^\n]{8,160})/i;
const PHONE = /(?:\+?\d[\d\s().-]{7,}\d)/g;
const clean = value => String(value ?? "").replace(/\u200e/g,"").trim();
const stripPunctuation = value => String(value || "").replace(/[.,;:!?]+$/g,"").trim();

function parseDateTime(dateText,timeText) {
  const parts = dateText.split(/[./-]/).map(Number);
  if (parts.length !== 3 || parts.some(value=>!Number.isFinite(value))) return "";
  let [first,second,year] = parts;
  if (year < 100) year += year >= 70 ? 1900 : 2000;
  let day,month;
  if (first > 12 && second <= 12) { day=first; month=second; }
  else if (second > 12 && first <= 12) { month=first; day=second; }
  else { day=first; month=second; } // WhatsApp exports on Indian devices commonly use DD/MM.
  const match = timeText.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return "";
  let hour=Number(match[1]), minute=Number(match[2]), secondPart=Number(match[3]||0);
  const suffix=(match[4]||"").toUpperCase();
  if (suffix==="PM" && hour<12) hour+=12;
  if (suffix==="AM" && hour===12) hour=0;
  const value = new Date(year,month-1,day,hour,minute,secondPart);
  if (value.getFullYear()!==year || value.getMonth()!==month-1 || value.getDate()!==day) return "";
  return value.toISOString();
}

function getMoneyMentions(text) {
  const found = [];
  const seen = new Set();
  for (const match of text.matchAll(MONEY)) {
    const token = stripPunctuation(match[0]);
    if (!seen.has(token.toLowerCase())) { seen.add(token.toLowerCase()); found.push(token); }
  }
  for (const match of text.matchAll(MONEY_SUFFIX)) {
    const token = stripPunctuation(match[0]);
    if (!seen.has(token.toLowerCase())) { seen.add(token.toLowerCase()); found.push(token); }
  }
  return found;
}

function getPhoneCandidates(text) {
  return [...new Set((text.match(PHONE)||[]).map(value=>value.trim().replace(/[.,;:!?]+$/g,"")).filter(value=>{
    const digits=value.replace(/\D/g,"");
    return digits.length>=10 && digits.length<=15 && /[+()\s-]/.test(value);
  }))];
}

function classifyAsset(text) {
  const lower=text.toLowerCase();
  if (/penthouse/.test(lower)) return "Penthouse";
  if (/villa|farmhouse/.test(lower)) return "Villa";
  if (/apartment|flat|bhk|bedroom/.test(lower)) return "Apartment / Flat";
  if (/warehouse/.test(lower)) return "Warehouse";
  if (/industrial/.test(lower)) return "Industrial Property";
  if (/office/.test(lower)) return "Office";
  if (/shop|retail/.test(lower)) return "Retail / Shop";
  if (/commercial/.test(lower)) return "Commercial Unit";
  if (/agricultur|farm|gunta|acre/.test(lower)) return "Agricultural Land";
  if (/plot|site/.test(lower)) return "Plot / Site";
  if (/land/.test(lower)) return "Plot / Site";
  return "Other";
}

export function parseWhatsAppExportText(text, fileName = "WhatsApp Chat") {
  const source = String(text || "").replace(/^\uFEFF/,"").replace(/\r\n?/g,"\n");
  const lines = source.split("\n");
  const messages = [];
  for (const line of lines) {
    const match = line.match(DATE_TIME);
    if (!match) {
      if (messages.length && clean(line)) messages[messages.length-1].text += "\n" + line;
      continue;
    }
    const timestamp = parseDateTime(match[1],match[2]);
    const header = clean(match[3]);
    const separator = header.indexOf(":");
    let sender = "System", body = header;
    if (separator > 0) {
      sender = clean(header.slice(0,separator));
      body = clean(header.slice(separator+1));
    }
    messages.push({ id:"wa-msg-"+messages.length, timestamp, date:timestamp?timestamp.slice(0,10):"", sender, text:body, lineCount:1 });
  }
  const chatName = clean(fileName.replace(/\\/g,"/").split("/").pop().replace(/\.txt$/i,"").replace(/^WhatsApp Chat with\s*/i,"")) || "WhatsApp chat";
  const participants = [...new Set(messages.map(item=>item.sender).filter(name=>name && name!=="System" && !/^(you|me)$/i.test(name)))].sort((a,b)=>a.localeCompare(b));
  return { chatName, messages, participants, messageCount:messages.length };
}

export function analyzeWhatsAppExport(parsed, attachmentNames = []) {
  const messages = parsed.messages || [];
  const assets = [], financialMentions = [], actionMentions = [], locations = [], links = [], contactMentions = [], addressMentions = [];
  const seenAssets = new Set(), seenFinancial = new Set(), seenActions = new Set(), seenLocations = new Set(), seenLinks = new Set(), seenContacts = new Set(), seenAddresses = new Set();
  for (const message of messages) {
    const text = clean(message.text);
    if (!text) continue;
    const money = getMoneyMentions(text);
    const addressMatch = text.match(ADDRESS_LABEL) || text.match(ADDRESS_CONTEXT);
    if(addressMatch){
      const address=stripPunctuation(addressMatch[1]);
      const key=address.toLocaleLowerCase();
      if(address.length>=8 && !/^https?:\/\//i.test(address) && !seenAddresses.has(key)){
        seenAddresses.add(key);
        addressMentions.push({id:"wa-address-"+addressMentions.length,address,sender:message.sender,date:message.date,timestamp:message.timestamp,messageId:message.id,excerpt:text.slice(0,500),reviewRequired:true});
      }
    }
    for (const phone of getPhoneCandidates(text)) {
      const key=message.id+"|phone|"+phone;
      if(!seenContacts.has(key)){seenContacts.add(key);contactMentions.push({id:"wa-contact-"+contactMentions.length,kind:"Phone number mentioned",value:phone,sender:message.sender,date:message.date,messageId:message.id,excerpt:text.slice(0,360),verified:false});}
    }
    for (const email of text.match(EMAIL)||[]) {
      const key=message.id+"|email|"+email.toLowerCase();
      if(!seenContacts.has(key)){seenContacts.add(key);contactMentions.push({id:"wa-contact-"+contactMentions.length,kind:"Email mentioned",value:email,sender:message.sender,date:message.date,messageId:message.id,excerpt:text.slice(0,360),verified:false});}
    }
    for (const amount of money) {
      const key=message.id+"|"+amount;
      if (seenFinancial.has(key)) continue;
      seenFinancial.add(key);
      const lower=text.toLowerCase();
      const kind=/settle|settlement|compromise/.test(lower)?"Settlement mention":/loan|lender|borrow|interest|emi/.test(lower)?"Loan / interest mention":/paid|payment|transfer|advance|received|deposit/.test(lower)?"Payment mention":/market|rate|guidance|sr rate|per sq/.test(lower)?"Rate / value mention":"Amount mentioned";
      financialMentions.push({ id:"wa-money-"+financialMentions.length, amount, kind, sender:message.sender, date:message.date, timestamp:message.timestamp, excerpt:text.slice(0,420), messageId:message.id, verified:false });
    }
    const areaMatch=text.match(AREA), bhkMatch=text.match(BHK), propertyMatch=text.match(PROPERTY);
    if (areaMatch || bhkMatch || propertyMatch) {
      const signature=text.toLocaleLowerCase().replace(/\s+/g," ").slice(0,240);
      if (!seenAssets.has(signature)) {
        seenAssets.add(signature);
        const extract = pattern => {
          const match=text.match(pattern);
          return match ? match[1].trim() : "";
        };
        const fields={
          srRate:extract(/\b(?:sr|guidance|circle)\s*rate\s*[:=-]?\s*(₹?\s*[\d,.]+(?:\s*(?:lakh|lac|crore|cr|k))?)/i),
          srValue:extract(/\b(?:sr|guidance|circle)\s*value\s*[:=-]?\s*(₹?\s*[\d,.]+(?:\s*(?:lakh|lac|crore|cr|k))?)/i),
          marketRate:extract(/\bmarket\s*rate\s*[:=-]?\s*(₹?\s*[\d,.]+(?:\s*(?:lakh|lac|crore|cr|k))?)/i),
          marketValue:extract(/\bmarket\s*value\s*[:=-]?\s*(₹?\s*[\d,.]+(?:\s*(?:lakh|lac|crore|cr|k))?)/i),
          settlementRate:extract(/\bsettlement\s*rate\s*[:=-]?\s*(₹?\s*[\d,.]+(?:\s*(?:lakh|lac|crore|cr|k))?)/i),
          settlementValue:extract(/\bsettlement\s*(?:value|amount)\s*[:=-]?\s*(₹?\s*[\d,.]+(?:\s*(?:lakh|lac|crore|cr|k))?)/i)
        };
        assets.push({
          id:"wa-asset-"+assets.length,category:classifyAsset(text),
          configuration:bhkMatch?stripPunctuation(bhkMatch[0]).toUpperCase().replace(/\s+/g," "):"",
          areaValue:areaMatch?areaMatch[1].replace(/,/g,""):"",areaUnit:areaMatch?areaMatch[2]:"",
          ...fields,
          sourceSender:message.sender,date:message.date,timestamp:message.timestamp,excerpt:text.slice(0,600),
          messageId:message.id,sourceMessageIds:[message.id],sourceIndex:messages.indexOf(message),reviewRequired:true
        });
      }
    }
    if (ACTION.test(text) && (money.length===0 || /call|send|share|visit|meet|remind|follow|confirm|collect|submit|register|sign|arrange|prepare/i.test(text))) {
      const signature=message.id+"|"+text;
      if (!seenActions.has(signature)) {
        seenActions.add(signature);
        actionMentions.push({ id:"wa-action-"+actionMentions.length, title:text.replace(/\s+/g," ").slice(0,150), sender:message.sender, date:message.date, timestamp:message.timestamp, excerpt:text.slice(0,600), messageId:message.id, reviewRequired:true });
      }
    }
    for (const match of text.matchAll(COORDINATES)) {
      const latitude=Number(match[1]),longitude=Number(match[2]);
      if (Math.abs(latitude)<=90 && Math.abs(longitude)<=180) {
        const key=latitude.toFixed(6)+","+longitude.toFixed(6);
        if (!seenLocations.has(key)) {
          seenLocations.add(key);
          locations.push({id:"wa-location-"+locations.length,latitude:latitude.toFixed(7),longitude:longitude.toFixed(7),address:"",url:text.match(URL)?.[0]||"",sender:message.sender,date:message.date,messageId:message.id,excerpt:text.slice(0,400)});
        }
      }
    }
    for (const url of text.match(URL)||[]) {
      const normalized=url.replace(/[),.]+$/g,"");
      if (!seenLinks.has(normalized)) { seenLinks.add(normalized); links.push({url:normalized,sender:message.sender,date:message.date,messageId:message.id}); }
    }
  }
  const ratePatterns = {
    srRate:/\b(?:sr|guidance|circle)\s*rate\s*[:=-]?\s*(₹?\s*[\d,.]+(?:\s*(?:lakh|lac|crore|cr|k))?)/i,
    srValue:/\b(?:sr|guidance|circle)\s*value\s*[:=-]?\s*(₹?\s*[\d,.]+(?:\s*(?:lakh|lac|crore|cr|k))?)/i,
    marketRate:/\bmarket\s*rate\s*[:=-]?\s*(₹?\s*[\d,.]+(?:\s*(?:lakh|lac|crore|cr|k))?)/i,
    marketValue:/\bmarket\s*value\s*[:=-]?\s*(₹?\s*[\d,.]+(?:\s*(?:lakh|lac|crore|cr|k))?)/i,
    settlementRate:/\bsettlement\s*rate\s*[:=-]?\s*(₹?\s*[\d,.]+(?:\s*(?:lakh|lac|crore|cr|k))?)/i,
    settlementValue:/\bsettlement\s*(?:value|amount)\s*[:=-]?\s*(₹?\s*[\d,.]+(?:\s*(?:lakh|lac|crore|cr|k))?)/i
  };
  assets.forEach((asset,index)=>{
    const nextAsset=assets[index+1];
    const startIndex=Number(asset.sourceIndex||0);
    const endIndex=nextAsset?Number(nextAsset.sourceIndex):messages.length;
    const context=messages.slice(startIndex,Math.min(endIndex,startIndex+8));
    for(const message of context){
      const contextText=clean(message.text);
      if(!contextText)continue;
      for(const [key,pattern] of Object.entries(ratePatterns)){
        if(!asset[key]){
          const match=contextText.match(pattern);
          if(match){asset[key]=match[1].trim();if(!asset.sourceMessageIds.includes(message.id))asset.sourceMessageIds.push(message.id);}
        }
      }
      if(!asset.areaValue){
        const area=contextText.match(AREA);
        if(area){asset.areaValue=area[1].replace(/,/g,"");asset.areaUnit=area[2];if(!asset.sourceMessageIds.includes(message.id))asset.sourceMessageIds.push(message.id);}
      }
      if(!asset.configuration){
        const configuration=contextText.match(BHK);
        if(configuration){asset.configuration=stripPunctuation(configuration[0]).toUpperCase().replace(/\s+/g," ");if(!asset.sourceMessageIds.includes(message.id))asset.sourceMessageIds.push(message.id);}
      }
      if(addressMentions.some(item=>item.messageId===message.id) && !asset.sourceMessageIds.includes(message.id)){
        asset.sourceMessageIds.push(message.id);
      }
    }
    delete asset.sourceIndex;
  });
  const senders = [...new Set(messages.map(message=>message.sender).filter(name=>name && name!=="System" && !/^(you|me)$/i.test(name)))];
  const firstDate = messages.find(item=>item.date)?.date || "";
  const lastDate = [...messages].reverse().find(item=>item.date)?.date || "";
  const attachmentGroups = {images:[],videos:[],audio:[],documents:[],other:[]};
  for (const name of attachmentNames) {
    const lower=String(name).toLowerCase();
    const ext=(lower.match(/\.([a-z0-9]+)$/)||[])[1]||"";
    const target=/^(jpe?g|png|gif|webp|bmp|heic)$/.test(ext)?"images":/^(mp4|mov|3gp|mkv|webm)$/.test(ext)?"videos":/^(opus|mp3|m4a|aac|ogg|wav|amr)$/.test(ext)?"audio":/^(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv|vcf)$/.test(ext)?"documents":"other";
    attachmentGroups[target].push(name);
  }
  return { messages, participants:senders, firstDate, lastDate, assets, financialMentions, actionMentions, locations, links, contactMentions, addressMentions, attachments:attachmentGroups, messageCount:messages.length };
}
