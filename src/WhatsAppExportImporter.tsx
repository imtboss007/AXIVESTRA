import { useMemo, useRef, useState } from "react";
import JSZip, { type JSZipObject } from "jszip";
import { Archive, Building2, CheckCircle2, FileArchive, FileImage, FileSearch, FileText, MapPin, Upload, Users } from "lucide-react";
import { analyzeWhatsAppExport, parseWhatsAppExportText, type WhatsAppExportAnalysis } from "./lib/whatsapp-export.mjs";
import { extractWhatsAppAttachmentFiles, type WhatsAppAttachmentExtraction } from "./DocumentSynopsisStudio";

export type WhatsAppExportImportPayload = {
  archiveFile: File;
  transcriptFile: File;
  attachments: File[];
  attachmentPaths: string[];
  attachmentExtractions: WhatsAppAttachmentExtraction[];
  attachmentAnalysis: WhatsAppExportAnalysis | null;
  selectedAttachmentAssetIds: string[];
  selectedAttachmentFinancialMentionIds: string[];
  selectedAttachmentActionMentionIds: string[];
  chatTitle: string;
  chatKind: "individual" | "group";
  transcriptPath: string;
  analysis: WhatsAppExportAnalysis;
  selectedAssetIds: string[];
  selectedFinancialMentionIds: string[];
  selectedActionMentionIds: string[];
  includeParticipants: boolean;
};

type Props = {
  onImport: (payload: WhatsAppExportImportPayload) => Promise<void> | void;
  onNotice: (message: string) => void;
  busy?: boolean;
};

type ZipEntry = { name:string; entry:JSZipObject };
const baseName = (path:string) => path.split("/").pop() || path;
const extension = (name:string) => (name.toLowerCase().match(/\.([a-z0-9]+)$/)||[])[1]||"";
const mimeFor = (name:string) => {
  const ext=extension(name);
  const types:Record<string,string>={pdf:"application/pdf",jpg:"image/jpeg",jpeg:"image/jpeg",png:"image/png",webp:"image/webp",gif:"image/gif",heic:"image/heic",mp4:"video/mp4",mov:"video/quicktime",mp3:"audio/mpeg",m4a:"audio/mp4",opus:"audio/ogg",ogg:"audio/ogg",amr:"audio/amr",doc:"application/msword",docx:"application/vnd.openxmlformats-officedocument.wordprocessingml.document",xls:"application/vnd.ms-excel",xlsx:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",pptx:"application/vnd.openxmlformats-officedocument.presentationml.presentation",txt:"text/plain",csv:"text/csv",vcf:"text/vcard",zip:"application/zip"};
  return types[ext]||"application/octet-stream";
};
const kindFromName = (name:string):"individual"|"group" => /\b(group|groups)\b/i.test(name) ? "group" : "individual";

export default function WhatsAppExportImporter({onImport,onNotice,busy=false}:Props) {
  const inputRef=useRef<HTMLInputElement|null>(null);
  const [archiveFile,setArchiveFile]=useState<File|null>(null);
  const [entries,setEntries]=useState<ZipEntry[]>([]);
  const [transcriptPath,setTranscriptPath]=useState("");
  const [chatTitle,setChatTitle]=useState("");
  const [chatKind,setChatKind]=useState<"individual"|"group">("individual");
  const [analysis,setAnalysis]=useState<WhatsAppExportAnalysis|null>(null);
  const [transcriptText,setTranscriptText]=useState("");
  const [selectedAssetIds,setSelectedAssetIds]=useState<string[]>([]);
  const [selectedFinancialMentionIds,setSelectedFinancialMentionIds]=useState<string[]>([]);
  const [selectedActionMentionIds,setSelectedActionMentionIds]=useState<string[]>([]);
  const [includeParticipants,setIncludeParticipants]=useState(true);
  const [attachmentExtractions,setAttachmentExtractions]=useState<WhatsAppAttachmentExtraction[]>([]);
  const [attachmentAnalysis,setAttachmentAnalysis]=useState<WhatsAppExportAnalysis|null>(null);
  const [selectedAttachmentAssetIds,setSelectedAttachmentAssetIds]=useState<string[]>([]);
  const [selectedAttachmentFinancialMentionIds,setSelectedAttachmentFinancialMentionIds]=useState<string[]>([]);
  const [selectedAttachmentActionMentionIds,setSelectedAttachmentActionMentionIds]=useState<string[]>([]);
  const [extractBusy,setExtractBusy]=useState(false);
  const [extractStatus,setExtractStatus]=useState("");
  const [zipBusy,setZipBusy]=useState(false);
  const [zipStatus,setZipStatus]=useState("");
  const [zipError,setZipError]=useState("");

  const transcriptChoices=useMemo(()=>entries.filter(item=>/\.txt$/i.test(item.name)),[entries]);
  const attachmentEntries=useMemo(()=>entries.filter(item=>item.name!==transcriptPath),[entries,transcriptPath]);

  const parseZip = async (file:File, preferredPath?:string) => {
    setZipBusy(true);setZipError("");setZipStatus("Opening ZIP archive…");
    try {
      if(file.size>250*1024*1024)throw new Error("This ZIP is larger than 250 MB. Split it into smaller exports before importing.");
      const zip=await JSZip.loadAsync(file,{checkCRC32:true});
      const all=Object.values(zip.files).filter(entry=>!entry.dir && !/^__MACOSX\//.test(entry.name) && !/(^|\/)\.DS_Store$/i.test(entry.name));
      const texts=all.filter(entry=>/\.txt$/i.test(entry.name)).sort((a,b)=>{
        const preferred=(name:string)=>/whatsapp chat with/i.test(name)?0:1;
        return preferred(a.name)-preferred(b.name)||a.name.localeCompare(b.name);
      });
      if(!texts.length)throw new Error("No WhatsApp .txt chat transcript was found inside this ZIP. Use WhatsApp → Export chat → Include media.");
      const selected=texts.find(item=>item.name===preferredPath)||texts[0];
      setEntries(all.map(entry=>({name:entry.name,entry})));
      setTranscriptPath(selected.name);
      setZipStatus("Reading conversation transcript…");
      const transcript=await selected.async("string");
      if(transcript.length>50*1024*1024)throw new Error("The transcript is larger than 50 MB. Split the conversation into smaller exports.");
      const parsed=parseWhatsAppExportText(transcript,selected.name);
      if(!parsed.messages.length)throw new Error("The ZIP transcript was found, but no dated WhatsApp messages could be recognised. Keep the original .txt unchanged and try again.");
      const mediaNames=all.filter(entry=>entry!==selected).map(entry=>entry.name);
      const result=analyzeWhatsAppExport(parsed,mediaNames);
      setArchiveFile(file);setTranscriptText(transcript);setAnalysis(result);
      setAttachmentExtractions([]);setAttachmentAnalysis(null);
      setSelectedAttachmentAssetIds([]);setSelectedAttachmentFinancialMentionIds([]);setSelectedAttachmentActionMentionIds([]);
      setExtractStatus("");
      setChatTitle(parsed.chatName);setChatKind(kindFromName(file.name+" "+selected.name));
      setSelectedAssetIds(result.assets.map(item=>item.id));
      setSelectedFinancialMentionIds(result.financialMentions.map(item=>item.id));
      setSelectedActionMentionIds(result.actionMentions.map(item=>item.id));
      setZipStatus("Read "+result.messageCount.toLocaleString("en-IN")+" messages from "+selected.name+". All "+mediaNames.length+" media / document files are listed for vault import.");
    } catch(error) {
      setAnalysis(null);setEntries([]);setTranscriptText("");setArchiveFile(null);
      const message=error instanceof Error?error.message:String(error);
      setZipError(message);setZipStatus("");
    } finally {setZipBusy(false);}
  };

  const handleFile = (file?:File) => {
    if(!file)return;
    if(!/\.zip$/i.test(file.name) && file.type!=="application/zip") {
      setZipError("Choose the .zip file produced by WhatsApp Export Chat, not a screenshot or a standalone text file.");return;
    }
    void parseZip(file);
  };

  const chooseTranscript = (path:string) => {
    const chosen=entries.find(item=>item.name===path);
    if(!archiveFile||!chosen)return;
    void parseZip(archiveFile,path);
  };

  const extractAttachmentContents = async () => {
    if(!attachmentEntries.length){setExtractStatus("This ZIP has no media or supporting files to extract.");return;}
    setExtractBusy(true);setZipError("");setExtractStatus("Preparing source files for local document analysis…");
    try{
      const files:File[]=[];
      let total=0;
      for(const item of attachmentEntries){
        const blob=await item.entry.async("blob");
        total+=blob.size;
        if(total>500*1024*1024)throw new Error("The extracted media exceeds 500 MB. Import a smaller ZIP or split the export.");
        files.push(new File([blob],baseName(item.name),{type:mimeFor(item.name),lastModified:archiveFile?.lastModified||Date.now()}));
      }
      const results=await extractWhatsAppAttachmentFiles(files,setExtractStatus);
      const documentMessages=results.filter(item=>item.content.trim()).map((item,index)=>({
        id:"wa-attachment-"+index,
        timestamp:"",
        date:"",
        sender:"Attachment: "+item.name,
        text:item.content,
        lineCount:item.content.split("\n").length
      }));
      const documentResult=analyzeWhatsAppExport({messages:documentMessages},[]);
      const prefix = <T extends { id: string },>(kind: string, rows: T[]): T[] =>
        rows.map((item,index)=>({...item,id:"wa-doc-"+kind+"-"+index}));
      const normalized:WhatsAppExportAnalysis={
        ...documentResult,
        participants:[],
        assets:prefix("asset",documentResult.assets) as WhatsAppExportAnalysis["assets"],
        financialMentions:prefix("money",documentResult.financialMentions) as WhatsAppExportAnalysis["financialMentions"],
        actionMentions:prefix("action",documentResult.actionMentions) as WhatsAppExportAnalysis["actionMentions"],
        contactMentions:prefix("contact",documentResult.contactMentions) as WhatsAppExportAnalysis["contactMentions"],
        locations:prefix("location",documentResult.locations) as WhatsAppExportAnalysis["locations"],
        messageCount:documentMessages.length
      };
      setAttachmentExtractions(results);
      setAttachmentAnalysis(normalized);
      setSelectedAttachmentAssetIds(normalized.assets.map(item=>item.id));
      setSelectedAttachmentFinancialMentionIds(normalized.financialMentions.map(item=>item.id));
      setSelectedAttachmentActionMentionIds(normalized.actionMentions.map(item=>item.id));
      const extracted=results.filter(item=>item.content.trim()).length;
      const ocrPages=results.reduce((sum,item)=>sum+Number(item.ocrPages||0),0);
      const failed=results.filter(item=>item.error).length;
      setExtractStatus(extracted+" attachment(s) had searchable text extracted · "+ocrPages+" OCR page(s) · "+failed+" file(s) preserved without text extraction.");
    }catch(error){
      setZipError(error instanceof Error?error.message:String(error));
      setExtractStatus("");
    }finally{setExtractBusy(false);}
  };

  const submit = async () => {
    if(!archiveFile||!analysis||!transcriptText||!transcriptPath)return;
    setZipBusy(true);setZipError("");
    try {
      setZipStatus("Extracting the original transcript and media files…");
      const files:File[]=[];
      const attachmentPaths:string[]=[];
      let total=0;
      for(const item of attachmentEntries) {
        const blob=await item.entry.async("blob");
        total+=blob.size;
        if(total>500*1024*1024)throw new Error("The extracted media exceeds 500 MB. Import smaller ZIP exports to protect device storage.");
        files.push(new File([blob],baseName(item.name),{type:mimeFor(item.name),lastModified:archiveFile.lastModified}));
        attachmentPaths.push(item.name);
      }
      const transcriptFile=new File([transcriptText],baseName(transcriptPath),{type:"text/plain",lastModified:archiveFile.lastModified});
      await onImport({
        archiveFile,transcriptFile,attachments:files,attachmentPaths,chatTitle:chatTitle.trim()||analysis.participants[0]||"WhatsApp chat",
        chatKind,transcriptPath,analysis,
        attachmentExtractions,attachmentAnalysis,
        selectedAttachmentAssetIds,selectedAttachmentFinancialMentionIds,selectedAttachmentActionMentionIds,
        selectedAssetIds,selectedFinancialMentionIds,selectedActionMentionIds,includeParticipants
      });
      setZipStatus("Import sent to the AXIVESTRA registers. The archive and source evidence are being saved.");
      onNotice("WhatsApp export submitted for organisation. Check WhatsApp Import Register, Contacts, Work Assignment Directory and Document Vault.");
    } catch(error) {
      setZipError(error instanceof Error?error.message:String(error));
      setZipStatus("");
    } finally {setZipBusy(false);}
  };

  const toggle = (list:string[],id:string,setter:(value:string[])=>void,checked:boolean) =>
    setter(checked?[...list,id]:list.filter(item=>item!==id));

  return <details className="wa-export-importer" data-testid="whatsapp-export-importer">
    <summary><span className="wa-export-importer__summary-icon"><Archive size={17}/></span><span><strong>Import an individual or group WhatsApp ZIP</strong><small>Read the exported .txt chat, inventory every attachment, and organise people, properties, amounts, locations and follow-ups.</small></span><Upload size={16}/></summary>
    <div className="wa-export-importer__body">
      <div className="wa-export-importer__steps"><span>01 · Select ZIP</span><span>02 · Review extracted data</span><span>03 · Import to registers</span></div>
      <div className="wa-export-importer__upload" onDragOver={event=>event.preventDefault()} onDrop={event=>{event.preventDefault();handleFile(event.dataTransfer.files[0]);}}>
        <FileArchive size={28}/>
        <strong>{archiveFile?.name||"Choose WhatsApp Export ZIP"}</strong>
        <span>WhatsApp → Open chat → Export chat → Include media → ZIP</span>
        <input ref={inputRef} type="file" accept=".zip,application/zip" onChange={event=>handleFile(event.target.files?.[0])} aria-label="Select WhatsApp export ZIP"/>
        <button type="button" className="secondary-button" onClick={()=>inputRef.current?.click()} disabled={zipBusy||busy}><Upload size={15}/> Browse ZIP file</button>
      </div>
      {zipBusy&&<div className="wa-export-importer__progress" role="status"><span className="wa-export-spinner"/>{zipStatus||"Processing export…"}</div>}
      {zipError&&<p className="wa-export-importer__error" role="alert">{zipError}</p>}
      {!analysis&&<p className="wa-export-importer__help">The ZIP stays on this device while it is unpacked. AXIVESTRA keeps the original archive, the transcript and each media file as separate evidence items. No WhatsApp messages are sent by this importer.</p>}
      {analysis&&archiveFile&&<>
        <div className="wa-export-importer__chat-fields">
          <label>Conversation / group name<input value={chatTitle} onChange={event=>setChatTitle(event.target.value)}/></label>
          <label>Conversation type<select value={chatKind} onChange={event=>setChatKind(event.target.value as "individual"|"group")}><option value="individual">Individual person</option><option value="group">WhatsApp group</option></select></label>
          {transcriptChoices.length>1&&<label>Transcript file<select value={transcriptPath} onChange={event=>chooseTranscript(event.target.value)}>{transcriptChoices.map(item=><option key={item.name} value={item.name}>{item.name}</option>)}</select></label>}
        </div>
        <div className="wa-export-importer__stats">
          <div><small>Messages</small><strong>{analysis.messageCount.toLocaleString("en-IN")}</strong></div>
          <div><small>People</small><strong>{analysis.participants.length}</strong></div>
          <div><small>Properties / unit mentions</small><strong>{analysis.assets.length}</strong></div>
          <div><small>Amount / rate mentions</small><strong>{analysis.financialMentions.length}</strong></div>
          <div><small>Action suggestions</small><strong>{analysis.actionMentions.length}</strong></div>
          <div><small>Media / files</small><strong>{attachmentEntries.length}</strong></div>
        </div>
        <label className="wa-export-importer__include"><input type="checkbox" checked={includeParticipants} onChange={event=>setIncludeParticipants(event.target.checked)}/> Add chat participants to Contacts if they do not already exist.</label>
        {analysis.participants.length>0&&<section className="wa-export-review-section"><h4><Users size={15}/> People found</h4><p>Names are read from message senders. AXIVESTRA will not invent phone numbers if none are present in the export.</p><div className="wa-export-chip-list">{analysis.participants.map(name=><span key={name}>{name}</span>)}</div></section>}
        {analysis.contactMentions.length>0&&<section className="wa-export-review-section"><div className="wa-export-review-heading"><h4><Users size={15}/> Phone / email mentions</h4><small>{analysis.contactMentions.length} unverified details</small></div><p>These details appeared in message text. They may belong to a third party. Verify the owner before adding them to Contacts or using them for outreach.</p>{analysis.contactMentions.map(item=><article className="wa-export-contact-mention" key={item.id}><div><strong>{item.kind} · {item.value}</strong><small>{item.sender} · {item.date||"Date unavailable"}</small><em>{item.excerpt}</em></div><span>Not verified</span></article>)}</section>}
        {analysis.assets.length>0&&<section className="wa-export-review-section"><div className="wa-export-review-heading"><h4><Building2 size={15}/> Property / unit references</h4><small>{selectedAssetIds.length} selected</small></div>{analysis.assets.map(item=><label className="wa-export-candidate" key={item.id}><input type="checkbox" checked={selectedAssetIds.includes(item.id)} onChange={event=>toggle(selectedAssetIds,item.id,setSelectedAssetIds,event.target.checked)}/><span><strong>{item.category}{item.configuration?" · "+item.configuration:""}{item.areaValue?" · "+item.areaValue+" "+item.areaUnit:""}</strong><small>{item.excerpt}</small><em>{item.sourceSender} · {item.date||"Date unavailable"} · review before relying on extracted values</em></span></label>)}</section>}
        {analysis.financialMentions.length>0&&<section className="wa-export-review-section"><div className="wa-export-review-heading"><h4><FileText size={15}/> Money, rate & settlement mentions</h4><small>{selectedFinancialMentionIds.length} selected</small></div>{analysis.financialMentions.map(item=><label className="wa-export-candidate" key={item.id}><input type="checkbox" checked={selectedFinancialMentionIds.includes(item.id)} onChange={event=>toggle(selectedFinancialMentionIds,item.id,setSelectedFinancialMentionIds,event.target.checked)}/><span><strong>{item.amount} · {item.kind}</strong><small>{item.excerpt}</small><em>{item.sender} · {item.date||"Date unavailable"} · mention only, not a verified payment</em></span></label>)}</section>}
        {analysis.actionMentions.length>0&&<section className="wa-export-review-section"><div className="wa-export-review-heading"><h4><CheckCircle2 size={15}/> Follow-up / action suggestions</h4><small>{selectedActionMentionIds.length} selected</small></div>{analysis.actionMentions.map(item=><label className="wa-export-candidate" key={item.id}><input type="checkbox" checked={selectedActionMentionIds.includes(item.id)} onChange={event=>toggle(selectedActionMentionIds,item.id,setSelectedActionMentionIds,event.target.checked)}/><span><strong>{item.title}</strong><small>{item.excerpt}</small><em>{item.sender} · source message {item.date||"date unavailable"} · confirm due date and assignee</em></span></label>)}</section>}
        {analysis.locations.length>0&&<section className="wa-export-review-section"><h4><MapPin size={15}/> Shared map locations</h4>{analysis.locations.map(item=><div className="wa-export-location" key={item.id}><span>{item.latitude}, {item.longitude}</span><small>{item.sender} · {item.date}</small></div>)}</section>}
        {analysis.addressMentions.length>0&&<section className="wa-export-review-section"><div className="wa-export-review-heading"><h4><MapPin size={15}/> Textual property addresses</h4><small>{analysis.addressMentions.length} source mentions</small></div><p>Addresses are shown with their source message. A property candidate receives an address only when exactly one address mention shares its source-message link; ambiguous addresses remain in this review record.</p>{analysis.addressMentions.map(item=><article className="wa-export-contact-mention" key={item.id}><div><strong>{item.address}</strong><small>{item.sender} · {item.date||"Date unavailable"}</small><em>{item.excerpt}</em></div><span>Verify</span></article>)}</section>}
        {analysis.links.length>0&&<section className="wa-export-review-section"><h4>Links found · {analysis.links.length}</h4><div className="wa-export-link-list">{analysis.links.slice(0,15).map(item=><a key={item.url} href={item.url} target="_blank" rel="noreferrer">{item.url}</a>)}</div></section>}
        <section className="wa-export-review-section"><div className="wa-export-review-heading"><h4><FileImage size={15}/> Attachment inventory</h4><small>{attachmentEntries.length} source files</small></div><div className="wa-export-media-grid">{Object.entries(analysis.attachments).filter(([,items])=>items.length>0).map(([category,items])=><div key={category}><strong>{category} · {items.length}</strong><small>{items.slice(0,4).map(name=>name.split("/").pop()).join(" · ")}{items.length>4?" · +"+(items.length-4)+" more":""}</small></div>)}</div><p>The original ZIP and every extracted file are preserved. Use local extraction to read PDF, Office, spreadsheets, VCF, text and supported images. Audio/video are saved as evidence but are not automatically transcribed.</p>
          <button type="button" className="secondary-button" disabled={extractBusy||zipBusy||attachmentEntries.length===0} onClick={()=>void extractAttachmentContents()}><FileSearch size={15}/>{extractBusy?"Reading attachments…":"Read document & photo contents (local OCR)"}</button>
          {extractStatus&&<small role="status" aria-live="polite">{extractStatus}</small>}
          {attachmentExtractions.length>0&&<div className="wa-export-extraction-results">{attachmentExtractions.map(item=><article key={item.name}><div><strong>{item.name}</strong><small>{item.kind} · {item.pages} page/sheet · {item.ocrPages} OCR page(s)</small></div>{item.error&&<p>{item.error}</p>}{item.content&&<details><summary>Extracted text preview</summary><pre>{item.content.slice(0,1800)}{item.content.length>1800?"…":""}</pre></details>}</article>)}</div>}
        </section>
        {attachmentAnalysis&&<section className="wa-export-review-section"><div className="wa-export-review-heading"><h4><Building2 size={15}/> Properties found inside attachments</h4><small>{selectedAttachmentAssetIds.length} selected</small></div>{attachmentAnalysis.assets.length===0&&<p>No property/unit candidates were detected in extracted file text. The original files remain saved.</p>}{attachmentAnalysis.assets.map(item=><label className="wa-export-candidate" key={item.id}><input type="checkbox" checked={selectedAttachmentAssetIds.includes(item.id)} onChange={event=>toggle(selectedAttachmentAssetIds,item.id,setSelectedAttachmentAssetIds,event.target.checked)}/><span><strong>{item.category}{item.configuration?" · "+item.configuration:""}{item.areaValue?" · "+item.areaValue+" "+item.areaUnit:""}</strong><small>{item.excerpt}</small><em>Source: {item.sourceSender} · verify against original file before relying on extracted values</em></span></label>)}</section>}
        {attachmentAnalysis&&attachmentAnalysis.financialMentions.length>0&&<section className="wa-export-review-section"><div className="wa-export-review-heading"><h4><FileText size={15}/> Amount / rate mentions in attachments</h4><small>{selectedAttachmentFinancialMentionIds.length} selected</small></div>{attachmentAnalysis.financialMentions.map(item=><label className="wa-export-candidate" key={item.id}><input type="checkbox" checked={selectedAttachmentFinancialMentionIds.includes(item.id)} onChange={event=>toggle(selectedAttachmentFinancialMentionIds,item.id,setSelectedAttachmentFinancialMentionIds,event.target.checked)}/><span><strong>{item.amount} · {item.kind}</strong><small>{item.excerpt}</small><em>Source: {item.sender} · extraction suggestion, not a verified transaction</em></span></label>)}</section>}
        {attachmentAnalysis&&attachmentAnalysis.actionMentions.length>0&&<section className="wa-export-review-section"><div className="wa-export-review-heading"><h4><CheckCircle2 size={15}/> Action mentions in attachments</h4><small>{selectedAttachmentActionMentionIds.length} selected</small></div>{attachmentAnalysis.actionMentions.map(item=><label className="wa-export-candidate" key={item.id}><input type="checkbox" checked={selectedAttachmentActionMentionIds.includes(item.id)} onChange={event=>toggle(selectedAttachmentActionMentionIds,item.id,setSelectedAttachmentActionMentionIds,event.target.checked)}/><span><strong>{item.title}</strong><small>{item.excerpt}</small><em>Source: {item.sender} · remains unscheduled and unassigned</em></span></label>)}</section>}
        {attachmentAnalysis&&attachmentAnalysis.contactMentions.length>0&&<section className="wa-export-review-section"><h4><Users size={15}/> Phone / email mentions inside attachments</h4><p>These details came from file text or OCR. They are unverified and are not automatically assigned to a person.</p>{attachmentAnalysis.contactMentions.map(item=><article className="wa-export-contact-mention" key={item.id}><div><strong>{item.kind} · {item.value}</strong><small>{item.sender}</small><em>{item.excerpt}</em></div><span>Not verified</span></article>)}</section>}
        {attachmentAnalysis&&attachmentAnalysis.locations.length>0&&<section className="wa-export-review-section"><h4><MapPin size={15}/> Locations found inside attachments</h4>{attachmentAnalysis.locations.map(item=><div className="wa-export-location" key={item.id}><span>{item.latitude}, {item.longitude}</span><small>{item.sender}</small></div>)}</section>}
        {attachmentAnalysis&&attachmentAnalysis.addressMentions.length>0&&<section className="wa-export-review-section"><div className="wa-export-review-heading"><h4><MapPin size={15}/> Textual addresses inside attachments</h4><small>{attachmentAnalysis.addressMentions.length} source mentions</small></div><p>Address text is kept with its attachment evidence. Property addresses are linked only when a single source-matched candidate exists.</p>{attachmentAnalysis.addressMentions.map(item=><article className="wa-export-contact-mention" key={item.id}><div><strong>{item.address}</strong><small>{item.sender} · {item.date||"Date unavailable"}</small><em>{item.excerpt}</em></div><span>Verify</span></article>)}</section>}
        {attachmentAnalysis&&attachmentAnalysis.links.length>0&&<section className="wa-export-review-section"><h4>Links found inside attachments · {attachmentAnalysis.links.length}</h4><div className="wa-export-link-list">{attachmentAnalysis.links.slice(0,15).map(item=><a key={item.url} href={item.url} target="_blank" rel="noreferrer">{item.url}</a>)}</div></section>}

        <details className="wa-export-message-preview"><summary>Preview conversation timeline · {analysis.messages.length} messages</summary><div>{analysis.messages.slice(0,30).map(item=><article key={item.id}><small>{item.date} {item.timestamp?new Date(item.timestamp).toLocaleTimeString():""}</small><strong>{item.sender}</strong><p>{item.text}</p></article>)}{analysis.messages.length>30&&<small>Full transcript, including all remaining messages, is saved in the original chat TXT and ZIP.</small>}</div></details>
        <div className="wa-export-importer__commit"><span>The source ZIP and the complete transcript are always preserved. Only the selected suggestions are added to their registers.</span><button type="button" className="primary-button" disabled={zipBusy||busy} onClick={()=>void submit()}><CheckCircle2 size={16}/>{busy?"Saving to registers…":"Import & organise chat"}</button></div>
      </>}
    </div>
  </details>;
}
