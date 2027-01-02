import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatIndianCompactAmount, isIndianAmountLabel, parseIndianAmount } from "./lib/indian-amount.mjs";
import { downloadIntelligencePdf, downloadIntelligencePptx, downloadExcelWorkbook } from "./lib/report-export.mjs";
import { parseFollowUps } from "./lib/follow-ups";
import { assetUnitSummary, parseAssetUnits } from "./lib/asset-units.mjs";
import WorkspaceProspectDiscovery from "./WorkspaceProspectDiscovery";
import { normalizeSearchText } from "./lib/normalize-search.mjs";
import { Activity, ArrowDownRight, BarChart3, CalendarClock, CheckCircle2, ClipboardList, Download, Eye, FileDown, LayoutGrid, ListFilter, MessageCircle, Pencil, PieChart, Plus, Search, ShieldCheck, Table2, TrendingUp, Trash2, Users } from "lucide-react";

type ModuleRecord = {
  id: string; title: string; module: string; location: string; value: string; status: string;
  contact: string; primaryContactId?: string; targetDeadline?: string; nextFollowUpDate?: string;
  nextAction?: string; notes: string; createdAt: string; surveyNumber: string; ownershipDetails: string;
  areaValue: string; areaUnit: string; dimensions: string; ratePerUnit: string; moduleData: Record<string, string>;
};
type ModuleField = { key: string; label: string; placeholder: string; type?: "text" | "textarea" | "number" | "date" | "select" | "contact" | "contacts"; options?: string[]; required?: boolean };
type Contact = { id: string; name: string; phone: string; role: string; notes: string };
type Group = {id:string;jid:string;name:string};
type RelatedDocument = { id:string; propertyId:string; property:string; name:string; category:string; expiresOn:string; notes:string };
type RelatedTask = { id:string; title:string; date:string; time:string; type:string; property:string; propertyId?:string; done:boolean; notes:string };
type RelatedFinancial = { id:string; propertyId:string; property:string; type:string; amount:string; date:string; party:string; reference:string };
type RelatedRisk = { id:string; title:string; category:string; severity:string; status:string; dueDate:string; owner:string; propertyId?:string };
type RelatedApproval = { id:string; title:string; area:string; status:string; priority:string; approver:string; propertyId?:string };
type Props = {
  moduleName: string;
  description: string;
  records: ModuleRecord[];
  fields: ModuleField[];
  contacts: Contact[];
  groups: Group[];
  documents: RelatedDocument[];
  tasks: RelatedTask[];
  financials: RelatedFinancial[];
  risks: RelatedRisk[];
  approvals: RelatedApproval[];
  allProperties: ModuleRecord[];
  discoveryRecords?: Array<Record<string, unknown> & { id: string; kind: string }>;
  onDiscoveryRecordsChange?: (records: Array<Record<string, unknown> & { id: string; kind: string }>) => void;
  companyId?: string;
  companyRole?: string;
  onOpenSection?: (section:string)=>void;
  onEditModule?: () => void;
  onDeleteModule?: () => void;
  onAdd: () => void;
  onEdit: (record: ModuleRecord) => void;
  onDelete: (id: string) => void;
  onSchedule: (record: ModuleRecord, contact?: Contact) => void;
  onAddFollowUp: (record: ModuleRecord, contact?: Contact) => void;
  onWhatsApp: (contactId?: string, propertyId?: string) => void;
  onUpdateFollowUpContacts: (record: ModuleRecord, contactIds: string[]) => void;
};

const CLOSED = new Set(["completed", "closed", "settled", "rejected", "cancelled"]);
const currency = (value: number | string) => formatIndianCompactAmount(value) || "—";
const numericINR = (value: number | string | null | undefined) => parseIndianAmount(value ?? "") ?? 0;
const dateLabel = (value?: string) => value ? new Date(value + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "Not scheduled";
const shareAllocationsFor = (record: ModuleRecord) => {
  try {
    const rows = JSON.parse(record.moduleData?.__shareAllocations || "[]");
    return Array.isArray(rows) ? rows.filter(row => row && typeof row === "object" && row.contactId).map(row => ({
      contactId: String(row.contactId), sharePercent: String(row.sharePercent || "")
    })) : [];
  } catch { return []; }
};
const contactIds = (record: ModuleRecord) => [
  ...shareAllocationsFor(record).map(row=>row.contactId),
  record.primaryContactId || "",
  ...(record.moduleData?.__linkedContactIds || "").split(","),
  ...(record.moduleData?.__followUpContactIds || "").split(","),
  ...Object.entries(record.moduleData || {}).filter(([key]) => key.startsWith("__contact_")).flatMap(([,value]) => String(value || "").split(","))
].filter(Boolean);
const followUpContactIds = (record: ModuleRecord) => Array.from(new Set([
  ...(record.moduleData?.__followUpContactIds || "").split(",").map(id => id.trim()).filter(Boolean),
  ...parseFollowUps(record.moduleData).flatMap(entry => entry.contactIds)
]));

function ModuleEmptyChartPreview({ type }: { type: "donut" | "bar" | "line" }) {
  if (type === "donut") return <svg className="ax-empty-chart-ring" viewBox="0 0 180 180" role="img" aria-label="Empty donut chart preview"><circle cx="90" cy="90" r="62" fill="none" stroke="#1a354a" strokeWidth="21" strokeDasharray="6 7"/><circle cx="90" cy="90" r="45" fill="#0b1d2d"/><text x="90" y="86" textAnchor="middle" fill="#69879c" fontSize="9" letterSpacing="1">NO DATA</text><text x="90" y="105" textAnchor="middle" fill="#89a7bb" fontSize="14" fontWeight="800">0</text></svg>;
  if (type === "bar") return <div className="ax-empty-chart-bars" aria-label="Empty bar chart preview">{[0,1,2,3].map(item=><span key={item}><i/><b/></span>)}</div>;
  return <svg className="ax-empty-chart-line" viewBox="0 0 220 150" role="img" aria-label="Empty trend chart preview">{[0,1,2,3].map(n=><line key={n} x1="24" x2="208" y1={18+n*32} y2={18+n*32} stroke="#1a354a" strokeDasharray="4 6"/>)}<polyline points="24,114 80,92 136,104 208,72" fill="none" stroke="#244b61" strokeWidth="2" strokeDasharray="5 7"/><text x="116" y="139" textAnchor="middle" fill="#6b8ca2" fontSize="9">EMPTY TREND PREVIEW</text></svg>;
}

function ModuleAnalyticsChart({ items, total, type, metric, onSelect }: {
  items: { name: string; value: number; color: string; records: number }[];
  total: number;
  type: "donut" | "bar" | "line";
  metric: "status" | "value" | "followup";
  onSelect: (name: string) => void;
}) {
  const max = Math.max(1,...items.map(item=>item.value));
  if(type==="donut"){
    const radius=70, circumference=2*Math.PI*radius;
    let offset=0;
    return <div className="ax-module-donut-chart"><svg viewBox="0 0 220 220" role="img" aria-label={metric==="value"?"Value allocation by status":"Record distribution by status"}>
      <circle cx="110" cy="110" r={radius} fill="none" stroke="#142c41" strokeWidth="23"/>
      {items.map(item=>{const length=total>0?circumference*item.value/total:0;const currentOffset=offset;offset+=length;return <circle key={item.name} cx="110" cy="110" r={radius} fill="none" stroke={item.color} strokeWidth="23" strokeDasharray={length+" "+Math.max(0,circumference-length)} strokeDashoffset={-currentOffset} transform="rotate(-90 110 110)" strokeLinecap="butt" onClick={()=>onSelect(item.name)} className="ax-donut-segment"><title>{item.name}: {metric==="value"?currency(item.value):item.value}</title></circle>})}
      <circle cx="110" cy="110" r="51" fill="#0b1d2d"/><text x="110" y="103" textAnchor="middle" fill="#80a5bf" fontSize="9" letterSpacing="1">TOTAL</text><text x="110" y="125" textAnchor="middle" fill="#f0faff" fontSize={metric==="value"?"14":"19"} fontWeight="800">{metric==="value"?currency(total):total}</text>
    </svg><div className="ax-module-chart-center-note"><strong>{items.length} data segments</strong><small>Tap any segment or legend to filter records.</small></div></div>;
  }
  if(type==="bar")return <div className="ax-module-chart-bars">{items.map(item=><button className="ax-module-chart-bar" key={item.name} onClick={()=>onSelect(item.name)}><span>{item.name}</span><i><b style={{width:(item.value/max*100)+"%",background:item.color}}/></i><strong>{metric==="value"?currency(item.value):item.value}</strong></button>)}</div>;
  const width=600,height=260,left=40,right=20,top=26,bottom=42;
  const points=items.map((item,index)=>({...item,x:left+(items.length<2?(width-left-right)/2:index*(width-left-right)/(items.length-1)),y:top+(1-item.value/max)*(height-top-bottom)}));
  return <div className="ax-module-chart-line"><svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Module records trend"><defs><linearGradient id="axModuleLineFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#20d9ef" stopOpacity=".22"/><stop offset="100%" stopColor="#20d9ef" stopOpacity="0"/></linearGradient></defs>{[0,1,2,3,4].map(n=><line key={n} x1={left} x2={width-right} y1={top+n*(height-top-bottom)/4} y2={top+n*(height-top-bottom)/4} stroke="#203e55" strokeDasharray="4 6"/>)}{points.length>1&&<polygon points={points.map(point=>point.x+","+point.y).join(" ")+" "+points[points.length-1].x+","+(height-bottom)+" "+points[0].x+","+(height-bottom)} fill="url(#axModuleLineFill)"/>}<polyline points={points.map(point=>point.x+","+point.y).join(" ")} fill="none" stroke="#20d9ef" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"/>{points.map(point=><g key={point.name} tabIndex={0} role="button" onClick={()=>onSelect(point.name)} className="ax-chart-point"><circle cx={point.x} cy={point.y} r="5" fill={point.color} stroke="#071827" strokeWidth="2"/><text x={point.x} y={point.y-13} textAnchor="middle" fill="#e7f8ff" fontSize="10">{metric==="value"?currency(point.value):point.value}</text><text x={point.x} y={height-15} textAnchor="middle" fill="#8aa9bf" fontSize="10">{point.name.length>12?point.name.slice(0,11)+"…":point.name}</text></g>)}</svg></div>;
}

export default function ModuleWorkbench({ moduleName, description, records, fields, contacts, groups, documents, tasks, financials, risks, approvals, allProperties, discoveryRecords = [], onDiscoveryRecordsChange, companyId, companyRole, onOpenSection, onEditModule, onDeleteModule, onAdd, onEdit, onDelete, onSchedule, onWhatsApp, onUpdateFollowUpContacts, onAddFollowUp }: Props) {
  const [view, setView] = useState<"overview" | "table" | "pipeline" | "analytics" | "data" | "ownership">("overview");
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"default" | "title" | "value-desc" | "follow-up">("default");
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [expanded, setExpanded] = useState<string[]>([]);
  const [inspectedRecord,setInspectedRecord] = useState<ModuleRecord|null>(null);
  const inspectedRecordDialogRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!inspectedRecord) return;
    const previousBodyOverflow = document.body.style.overflow;
    const previousRootOverflow = document.documentElement.style.overflow;
    const returnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const appRoot = document.getElementById("root");
    const previousInert = appRoot?.inert ?? false;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    if (appRoot) appRoot.inert = true;

    const focusFrame = window.requestAnimationFrame(() => {
      const dialog = inspectedRecordDialogRef.current;
      if (dialog) dialog.scrollTop = 0;
      document.getElementById("ax-module-detail-title")?.focus({ preventScroll: true });
    });
    const handleDialogKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setInspectedRecord(null);
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = inspectedRecordDialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )).filter(element => element.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleDialogKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleDialogKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow = previousRootOverflow;
      if (appRoot) appRoot.inert = previousInert;
      returnFocus?.focus({ preventScroll: true });
    };
  }, [inspectedRecord]);
  const [showAllFields, setShowAllFields] = useState(false);
  const [moduleChartType, setModuleChartType] = useState<"donut" | "bar" | "line">("donut");
  const [moduleMetric, setModuleMetric] = useState<"status" | "value" | "followup">("status");
  const [reportGroupBy,setReportGroupBy]=useState("all");
  const [includePrimaryName,setIncludePrimaryName]=useState(true);
  const [includeFollowName,setIncludeFollowName]=useState(true);
  const [includePrimaryGroup,setIncludePrimaryGroup]=useState(true);
  const [includeFollowGroup,setIncludeFollowGroup]=useState(true);
  const contactsById = useMemo(() => new Map<string, Contact>(contacts.map(contact => [contact.id, contact] as const)), [contacts]);
  const sortedContacts = useMemo(() => [...contacts].sort((a,b) => a.name.localeCompare(b.name)), [contacts]);

  const needsAttention = (record: ModuleRecord) => !record.location || !record.value || (fields.length > 0 && fields.some(field => !String(record.moduleData?.[field.key] || "").trim()));
  const filtered = useMemo(() => {
    const search = normalizeSearchText(query);
    const matching = records.filter(record => {
      const text = normalizeSearchText([record.title, record.location, record.status, record.contact, record.nextAction, record.notes, ...Object.values(record.moduleData || {})].join(" "));
      const matchesFilter = filter === "All" ||
        record.status === filter ||
        (filter === "Follow-up set" && Boolean(record.nextFollowUpDate)) ||
        (filter === "No follow-up" && !record.nextFollowUpDate) ||
        (filter === "Needs attention" && needsAttention(record));
      return matchesFilter && (!search || text.includes(search));
    });
    if (sortBy === "title") return [...matching].sort((a,b) => a.title.localeCompare(b.title));
    if (sortBy === "value-desc") return [...matching].sort((a,b) => numericINR(b.value) - numericINR(a.value));
    if (sortBy === "follow-up") return [...matching].sort((a,b) => {
      const left = a.nextFollowUpDate || "9999-12-31";
      const right = b.nextFollowUpDate || "9999-12-31";
      return left.localeCompare(right);
    });
    return matching;
  }, [records, filter, query, fields, sortBy]);
  const totalValue = records.reduce((sum, row) => sum + (numericINR(row.value)), 0);
  const active = records.filter(row => !CLOSED.has(String(row.status).toLowerCase())).length;
  const followups = records.filter(row => row.nextFollowUpDate).length;
  const missingData = records.filter(needsAttention).length;
  const followUpMissingCount = records.filter(row => !row.nextFollowUpDate).length;
  const clearRecordView = () => { setFilter("All"); setQuery(""); setSortBy("default"); };
  const statuses = Array.from(new Set(records.map(row => row.status || "Unspecified")));
  const stageCounts = statuses.map(status => ({ status, count: records.filter(row => row.status === status).length })).sort((a,b) => b.count-a.count);
  const coreDataFields: ModuleField[] = [
    { key: "location", label: "Manual address / jurisdiction", placeholder: "" },
    { key: "gpsCoordinates", label: "GPS coordinates", placeholder: "" },
    { key: "assetUnitsSummary", label: "Property / unit schedule", placeholder: "" },
    { key: "value", label: "Value / exposure", placeholder: "" },
    { key: "targetDeadline", label: "Target deadline", placeholder: "" },
    { key: "nextFollowUpDate", label: "Next follow-up", placeholder: "" },
    { key: "nextAction", label: "Next action", placeholder: "" },
    { key: "ownershipDetails", label: "Ownership / parties", placeholder: "" },
    { key: "notes", label: "Notes / evidence", placeholder: "" }
  ];
  const dataFields = [...coreDataFields, ...fields.filter(field => !coreDataFields.some(core => core.key === field.key))];
  const inspectorSummaryFieldKeys = new Set([
    "location", "value", "targetDeadline", "nextFollowUpDate", "nextAction",
    "ownershipDetails", "notes", "surveyNumber", "areaValue", "areaUnit",
    "contact", "primaryContactId", "srRate", "marketRate", "settlementValue",
    "assetUnitsSummary"
  ]);
  const inspectorSummaryFieldLabels = new Set([
    "manual address / jurisdiction", "value / exposure", "sr / guidance rate",
    "market rate", "settlement value", "area", "primary contact", "follow-up contacts",
    "primary groups", "follow-up groups", "survey / property id", "ownership / parties",
    "target deadline", "next follow-up", "next action", "notes / evidence",
    "property / unit schedule"
  ]);
  const getFieldValue = (record: ModuleRecord, key: string) => {
    const coreValue = key === "gpsCoordinates"
      ? [record.moduleData?.__gpsLatitude,record.moduleData?.__gpsLongitude].filter(Boolean).join(", ")
      : key === "assetUnitsSummary"
        ? assetUnitSummary(record.moduleData?.__assetUnits || "")
        : key === "location" || key === "value" || key === "targetDeadline" || key === "nextFollowUpDate" || key === "nextAction" || key === "ownershipDetails" || key === "notes"
          ? String(record[key as keyof ModuleRecord] || "")
          : String(record.moduleData?.[key] || "");
    const field = fields.find(item => item.key === key);
    if (field?.type === "contact") return contactsById.get(coreValue)?.name || "";
    if (field?.type === "contacts") return coreValue.split(",").map(id => contactsById.get(id.trim())?.name).filter(Boolean).join(", ");
    return coreValue;
  };
  const presentFields = (record: ModuleRecord) => dataFields.filter(field => getFieldValue(record, field.key).trim()).length;
  const moduleChartData = (() => {
    const groups = new Map<string, { name: string; value: number; color: string; records: number }>();
    records.forEach(record => {
      const name = moduleMetric === "followup" ? (record.nextFollowUpDate ? "Follow-up set" : "No follow-up") : (record.status || "Unspecified");
      const existing = groups.get(name) || { name, value: 0, color: ["#20d9ef","#2877ff","#8171ff","#28c78a","#ffbf68","#fc7796"][groups.size%6], records: 0 };
      existing.records += 1;
      existing.value += moduleMetric === "value" ? (numericINR(record.value)) : 1;
      groups.set(name,existing);
    });
    return Array.from(groups.values()).sort((a,b)=>b.value-a.value);
  })();
  const moduleChartTotal = moduleChartData.reduce((sum,item)=>sum+item.value,0);
  const isSharingProperty = moduleName === "Sharing Property";
  const ownershipRegisterRows = useMemo(() => filtered.map(record => {
    const allocations = shareAllocationsFor(record).map(row => ({
      ...row,
      ownerName: contactsById.get(row.contactId)?.name || "Unresolved contact",
      percentage: Number(row.sharePercent)
    }));
    const total = allocations.reduce((sum, row) => sum + (Number.isFinite(row.percentage) ? row.percentage : 0), 0);
    const complete = allocations.length > 0 &&
      allocations.every(row => Number.isFinite(row.percentage) && row.percentage >= 0 && row.percentage <= 100 && contactsById.has(row.contactId)) &&
      Math.abs(total - 100) <= 0.0001;
    return { record, allocations, total, complete };
  }), [filtered, contactsById]);
  const ownershipUniqueOwners = new Set(ownershipRegisterRows.flatMap(row => row.allocations.map(item => item.contactId))).size;
  const ownershipCompleteCount = ownershipRegisterRows.filter(row => row.complete).length;
  const ownershipNeedsReview = ownershipRegisterRows.length - ownershipCompleteCount;
  const expandedHas = (id: string) => expanded.includes(id);
  const toggleExpanded = (id: string) => {
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
    const cards = !reducedMotion
      ? Array.from(document.querySelectorAll<HTMLElement>(".ax-module-record-card[data-record-id]"))
      : [];
    const before = new Map(cards.map(card => [card.dataset.recordId || "", card.getBoundingClientRect()]));
    setExpanded(previous => previous.includes(id) ? previous.filter(item => item !== id) : [...previous, id]);
    if (!cards.length) return;
    requestAnimationFrame(() => {
      cards.forEach(card => {
        const first = before.get(card.dataset.recordId || "");
        if (!first || !card.isConnected) return;
        const last = card.getBoundingClientRect();
        const dx = first.left - last.left;
        const dy = first.top - last.top;
        const sx = last.width ? first.width / last.width : 1;
        const sy = last.height ? first.height / last.height : 1;
        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(sx - 1) < 0.005 && Math.abs(sy - 1) < 0.005) return;
        card.animate(
          [
            { transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
            { transform: "translate(0, 0) scale(1, 1)" }
          ],
          { duration: 220, easing: "cubic-bezier(.2,.8,.2,1)" }
        );
      });
    });
  };
  const linkedGroups = (record:ModuleRecord,kind:"primary"|"follow") => {
    const key=kind==="primary"?"__primaryGroupIds":"__followUpGroupIds";
    return String(record.moduleData?.[key]||"").split(",").map(id=>id.trim()).filter(Boolean).map(id=>groups.find(group=>group.id===id||group.jid===id)?.name||id);
  };
  const linkedContacts = (record: ModuleRecord) => {
    const ids = contactIds(record);
    const linked = ids.map(id => contactsById.get(id)).filter((item): item is Contact => Boolean(item));
    if (!linked.length && record.contact) {
      const legacy = contacts.find(contact => contact.name.trim().toLowerCase() === record.contact.trim().toLowerCase());
      if (legacy) linked.push(legacy);
    }
    return linked.filter((contact,index) => linked.findIndex(other=>other.id===contact.id)===index);
  };

  const moduleAmount = (record: ModuleRecord, exactKeys: string[], labelPattern: RegExp) => {
    for (const key of exactKeys) {
      const value = record.moduleData?.[key];
      if (String(value ?? "").trim()) return String(value);
    }
    const field = fields.find(item => labelPattern.test(item.label) && String(record.moduleData?.[item.key] ?? "").trim());
    if (field) return String(record.moduleData[field.key]);
    const entry = Object.entries(record.moduleData || {}).find(([key,value]) => labelPattern.test(key) && String(value ?? "").trim());
    return entry ? String(entry[1]) : "";
  };
  const srRateFor = (record: ModuleRecord) => record.ratePerUnit || moduleAmount(record, ["srRate","guidanceRate","settlementRate"], /(?:sr|guidance).*(?:rate|value)|(?:rate|guidance).*(?:sr)/i);
  const marketRateFor = (record: ModuleRecord) => moduleAmount(record, ["marketRatePerUnit","marketRate","marketValue","marketAmount"], /market.*(?:rate|value|amount)|(?:rate|value|amount).*market/i);
  const settlementValueFor = (record: ModuleRecord) => moduleAmount(record, ["settlementAmount","settlementValue","agreedSettlementAmount"], /settlement.*(?:amount|value)|(?:amount|value).*settlement/i);
  const formatField = (field: ModuleField, value: string) => {
    if (!value.trim()) return value;
    return field.key === "value" || field.key === "ratePerUnit" || isIndianAmountLabel(field.label)
      ? currency(value)
      : value;
  };

  const exportModuleExcel = () => {
    const rows = filtered.map(record => {
      const { moduleData = {}, ...core } = record;
      const primaryContactName = record.primaryContactId
        ? contactsById.get(record.primaryContactId)?.name || ""
        : record.contact || "";
      const followUpContactNames = followUpContactIds(record)
        .map(id => contactsById.get(id)?.name || "")
        .filter(Boolean).join(", ");
      const definedFields = Object.fromEntries(fields.map(field => [
        field.label,
        String(moduleData[field.key] ?? "")
      ]));
      const extraFields = Object.fromEntries(Object.entries(moduleData)
        .filter(([key]) => !key.startsWith("__") && !fields.some(field => field.key === key))
        .map(([key, value]) => ["Additional: " + key, value]));
      const shareRows = shareAllocationsFor(record);
      const ownershipAllocationSummary = shareRows.map(row => (contactsById.get(row.contactId)?.name || "Unresolved contact") + " (" + row.sharePercent + "%)").join("; ");
      const ownershipAllocationTotal = shareRows.reduce((sum, row) => sum + (Number.isFinite(Number(row.sharePercent)) ? Number(row.sharePercent) : 0), 0);
      return {
        ...core, primaryContactName, followUpContactNames,
        ...(moduleName === "Sharing Property" ? { ownershipAllocationSummary, ownershipAllocationTotal: ownershipAllocationTotal.toFixed(2) + "%" } : {}),
        ...definedFields, ...extraFields
      };
    });
    const columns = [
      { key: "id", label: "Record ID" },
      { key: "title", label: "Record title" },
      { key: "module", label: "Module" },
      { key: "location", label: "Location" },
      { key: "value", label: "Value / exposure (INR)" },
      { key: "status", label: "Status" },
      { key: "contact", label: "Contact" },
      { key: "primaryContactName", label: "Primary contact" },
      { key: "followUpContactNames", label: "Follow-up contacts" },
      { key: "targetDeadline", label: "Target deadline" },
      { key: "nextFollowUpDate", label: "Next follow-up" },
      { key: "nextAction", label: "Next action" },
      { key: "notes", label: "Notes" },
      { key: "surveyNumber", label: "Survey / reference number" },
      { key: "ownershipDetails", label: "Ownership details" },
      { key: "areaValue", label: "Area" },
      { key: "areaUnit", label: "Area unit" },
      { key: "dimensions", label: "Dimensions" },
      { key: "ratePerUnit", label: "Rate per unit" },
      ...(moduleName === "Sharing Property" ? [
        { key: "ownershipAllocationSummary", label: "Ownership allocation · named owners and shares" },
        { key: "ownershipAllocationTotal", label: "Ownership allocation total" }
      ] : []),
      ...fields.map(field => ({ key: field.label, label: field.label }))
    ];
    const additional = Array.from(new Set(rows.flatMap(row => Object.keys(row)
      .filter(key => key.startsWith("Additional: ")))))
      .map(key => ({ key, label: key.replace(/^Additional: /, "") }));
    downloadExcelWorkbook(moduleName, [{
      name: moduleName,
      columns: [...columns, ...additional],
      rows
    }]);
  };

  const exportModule = (kind:"pdf"|"pptx") => {
    const rows=filtered.map(record=>{
      const primary=record.primaryContactId?contactsById.get(record.primaryContactId)?.name||"":record.contact||"";
      const follow=followUpContactIds(record).map(id=>contactsById.get(id)?.name||"").filter(Boolean).join(", ");
      const readGroups=(key:string)=>String(record.moduleData?.[key]||"").split(",").map(id=>id.trim()).filter(Boolean).map(id=>groups.find(group=>group.id===id||group.jid===id)?.name||id).join(", ");
      const primaryGroup=includePrimaryGroup?readGroups("__primaryGroupIds"):"";
      const followUpGroup=includeFollowGroup?readGroups("__followUpGroupIds"):"";
      return {
        title:record.title,module:record.module,location:record.location||"",
        value:currency(record.value),srRate:currency(srRateFor(record)),
        marketRate:currency(marketRateFor(record)),settlementValue:currency(settlementValueFor(record)),
        area:record.areaValue?record.areaValue+" "+(record.areaUnit||"sq ft"):"",
        primaryContact:includePrimaryName?primary:"",
        followUpContact:includeFollowName?follow:"",
        primaryGroup,followUpGroup,
        contactSummary:[includePrimaryName&&primary?"Primary: "+primary:"",primaryGroup?"Primary group: "+primaryGroup:""].filter(Boolean).join(" | "),
        followUpSummary:[record.nextFollowUpDate?"Next date: "+record.nextFollowUpDate:"",...parseFollowUps(record.moduleData).map(entry=>entry.date+(entry.time?" "+entry.time:"")+" · "+entry.description+" ("+entry.status+")")].filter(Boolean).join("; "),
        detailsSummary:[
          "Status: "+record.status,
          record.targetDeadline?"Target deadline: "+record.targetDeadline:"",
          record.nextAction?"Next action: "+record.nextAction:"",
          ...fields.filter(field=>String(record.moduleData?.[field.key]||"").trim()).map(field=>field.label+": "+formatField(field,String(record.moduleData[field.key]))),
          ...(record.module === "Sharing Property" ? ["Ownership allocation: " + shareAllocationsFor(record).map(row => (contactsById.get(row.contactId)?.name || "Unresolved contact") + " " + row.sharePercent + "%").join("; ")] : []),
          record.notes?"Notes: "+record.notes:""
        ].filter(Boolean).join("\n")
      };
    });
    if(reportGroupBy==="primary")rows.sort((a,b)=>a.contactSummary.localeCompare(b.contactSummary));
    if(reportGroupBy==="follow")rows.sort((a,b)=>a.followUpContact.localeCompare(b.followUpContact)||a.title.localeCompare(b.title));
    if(reportGroupBy==="date")rows.sort((a,b)=>a.followUpSummary.localeCompare(b.followUpSummary));
    const subtitle=moduleName+" · "+rows.length+" filtered records · "+(reportGroupBy==="all"?"All visible":reportGroupBy==="primary"?"Primary-contact-wise":reportGroupBy==="follow"?"Follow-up-contact-wise":"Follow-up date-wise");
    if(kind==="pdf")downloadIntelligencePdf(moduleName,subtitle,rows);
    else downloadIntelligencePptx(moduleName,subtitle,rows);
  };

  return <section className="ax-module-workbench">
    <div className="ax-module-hero">
      <div className="ax-module-hero-grid"/>
      <div className="ax-module-hero-copy">
        <h2>{moduleName}</h2><p>{description}</p>
        <div className="ax-module-hero-actions">
          <button className="ax-action-primary" onClick={onAdd}><Plus size={15}/> Create record</button>
          <button className="ax-action-ghost" onClick={()=>setView("data")}><ClipboardList size={15}/> Data completeness</button>
          {onEditModule && <button className="ax-action-ghost" onClick={onEditModule}><Pencil size={15}/> Configure workspace</button>}
          {onDeleteModule && <button className="ax-action-ghost ax-custom-module-delete" onClick={onDeleteModule}><Trash2 size={15}/> Delete empty workspace</button>}
        </div>
        <div className="ax-module-export-tools">
          <label>Report grouping<select value={reportGroupBy} onChange={event=>setReportGroupBy(event.target.value)}><option value="all">All filtered records</option><option value="primary">Primary-contact-wise</option><option value="follow">Follow-up-contact-wise</option><option value="date">Follow-up date-wise</option></select></label>
          <label><input type="checkbox" checked={includePrimaryName} onChange={event=>setIncludePrimaryName(event.target.checked)}/> Primary names</label>
          <label><input type="checkbox" checked={includeFollowName} onChange={event=>setIncludeFollowName(event.target.checked)}/> Follow-up names</label>
          <label><input type="checkbox" checked={includePrimaryGroup} onChange={event=>setIncludePrimaryGroup(event.target.checked)}/> Primary groups</label>
          <label><input type="checkbox" checked={includeFollowGroup} onChange={event=>setIncludeFollowGroup(event.target.checked)}/> Follow-up groups</label>
          <button type="button" className="ax-action-ghost" disabled={!filtered.length} onClick={()=>exportModule("pdf")}><FileDown size={14}/> PDF</button>
          <button type="button" className="ax-action-ghost" disabled={!filtered.length} onClick={()=>exportModule("pptx")}><Download size={14}/> PPT</button>
          <button type="button" className="ax-action-ghost" onClick={exportModuleExcel}><Table2 size={14}/> Excel</button>
        </div>
      </div>
    </div>
    {onDiscoveryRecordsChange && <WorkspaceProspectDiscovery
      moduleName={moduleName}
      description={description}
      records={discoveryRecords}
      onChange={onDiscoveryRecordsChange}
      companyId={companyId}
      companyRole={companyRole}
      onOpenSourceCatalogue={()=>onOpenSection?.("Capital Intelligence")}
    />}
    <div className="ax-module-kpis">
      <div className="ax-module-kpi"><span>Open workstreams</span><strong>{active}</strong><small>{records.length ? Math.round(active / records.length * 100) : 0}% of saved records</small></div>
      <div className="ax-module-kpi"><span>Recorded value / exposure</span><strong>{currency(totalValue)}</strong><small>Sum of values entered for this module</small></div>
      <div className="ax-module-kpi"><span>Follow-up coverage</span><strong>{records.length ? Math.round(followups / records.length * 100) : 0}%</strong><small>{followups} records have a follow-up date</small></div>
      <div className={"ax-module-kpi " + (missingData ? "attention" : "healthy")}><span>Data quality items</span><strong>{missingData}</strong><small>{missingData ? "Records need review" : "No obvious missing fields"}</small></div>
    </div>
    <div className="ax-module-controlbar">
      <div className="ax-module-view-switch" role="tablist" aria-label="Module view">
        <button className={view==="overview"?"active":""} onClick={()=>setView("overview")} role="tab" aria-selected={view==="overview"}><LayoutGrid size={15}/> Register</button>
        <button className={view==="table"?"active":""} onClick={()=>setView("table")} role="tab" aria-selected={view==="table"}><Table2 size={15}/> Table</button>
        <button className={view==="pipeline"?"active":""} onClick={()=>setView("pipeline")} role="tab" aria-selected={view==="pipeline"}><Activity size={15}/> Pipeline</button>
        <button className={view==="analytics"?"active":""} onClick={()=>setView("analytics")} role="tab" aria-selected={view==="analytics"}><TrendingUp size={15}/> Analytics</button>
        <button className={view==="data"?"active":""} onClick={()=>setView("data")} role="tab" aria-selected={view==="data"}><ShieldCheck size={15}/> Data health</button>
        {isSharingProperty && <button className={view==="ownership"?"active":""} onClick={()=>setView("ownership")} role="tab" aria-selected={view==="ownership"}><Users size={15}/> Share register</button>}
      </div>
      <label className="ax-module-search"><Search size={15}/><input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder={"Search " + moduleName.toLowerCase() + " records"} aria-label={"Search " + moduleName + " records"} />{query && <button type="button" className="ax-module-search-clear" onClick={()=>setQuery("")} aria-label="Clear record search">×</button>}</label>
      <div className="ax-module-filter"><ListFilter size={14}/><select aria-label="Filter by status" value={filter==="Follow-up set"||filter==="No follow-up"||filter==="Needs attention"?"All":filter} onChange={event=>setFilter(event.target.value)}><option>All</option>{statuses.map(status=><option key={status}>{status}</option>)}</select></div>
    </div>
    <div className="ax-module-workbench-tools">
      <div className="ax-module-quick-filters" role="group" aria-label="Quick record filters">
        <button type="button" className={filter==="All"?"selected":""} aria-pressed={filter==="All"} onClick={()=>setFilter("All")}>All <b>{records.length}</b></button>
        <button type="button" className={filter==="Follow-up set"?"selected":""} aria-pressed={filter==="Follow-up set"} onClick={()=>setFilter("Follow-up set")}>Follow-up set <b>{followups}</b></button>
        <button type="button" className={filter==="No follow-up"?"selected":""} aria-pressed={filter==="No follow-up"} onClick={()=>setFilter("No follow-up")}>No follow-up <b>{followUpMissingCount}</b></button>
        <button type="button" className={filter==="Needs attention"?"selected":""} aria-pressed={filter==="Needs attention"} onClick={()=>setFilter("Needs attention")}>Needs attention <b>{missingData}</b></button>
      </div>
      <div className="ax-module-result-tools">
        <label className="ax-module-sort">Sort
          <select value={sortBy} onChange={event=>setSortBy(event.target.value as typeof sortBy)} aria-label="Sort records">
            <option value="default">Default order</option><option value="title">Name A–Z</option><option value="value-desc">Highest value</option><option value="follow-up">Next follow-up</option>
          </select>
        </label>
        {view==="overview" && <div className="ax-module-density" role="group" aria-label="Record density">
          <button type="button" className={density==="comfortable"?"selected":""} aria-pressed={density==="comfortable"} onClick={()=>setDensity("comfortable")}>Comfortable</button>
          <button type="button" className={density==="compact"?"selected":""} aria-pressed={density==="compact"} onClick={()=>setDensity("compact")}>Compact</button>
        </div>}
        <span className="ax-module-result-count" aria-live="polite">{filtered.length} of {records.length} records</span>
        {(filter!=="All"||query.trim()||sortBy!=="default") && <button type="button" className="ax-module-reset-view" onClick={clearRecordView}>Reset view</button>}
      </div>
    </div>
    {records.length > 0 && <div className="ax-stage-strip">
      <button className={filter==="All"?"selected":""} onClick={()=>setFilter("All")}><span>All records</span><strong>{records.length}</strong></button>
      {stageCounts.slice(0,6).map((item,index)=><button key={item.status} className={filter===item.status?"selected":""} onClick={()=>setFilter(filter===item.status?"All":item.status)}><i className={"ax-stage-dot ax-stage-"+(index+1)}/><span>{item.status}</span><strong>{item.count}</strong></button>)}
    </div>}
    {filtered.length===0 && view!=="analytics" ? <div className="ax-module-empty"><div className="ax-empty-orbit"><ClipboardList size={26}/></div><h3>{records.length ? "No records match these filters" : "This workspace is ready for its first record"}</h3><p>{records.length ? "Clear the search or change the status filter to see other records." : "Start with one record. AXIVESTRA will surface the fields, stakeholders and follow-ups that need attention."}</p><div><button className="ax-action-primary" onClick={records.length ? ()=>{setFilter("All");setQuery("");} : onAdd}>{records.length ? "Clear filters" : "Create first record"}</button></div></div>
    : view==="ownership" && isSharingProperty ? <section className="ax-share-register" aria-label="Property ownership register">
       <div className="ax-share-register-heading">
         <div><span className="ax-kicker"><Users size={13}/> PROPERTY OWNERSHIP REGISTER</span><h3>Owners and share positions</h3><p>Each property is checked independently. Percentages are not added across different properties.</p></div>
         <button type="button" className="ax-action-primary" onClick={onAdd}><Plus size={14}/> Add property share</button>
       </div>
       <div className="ax-share-register-summary">
         <article><span>PROPERTIES IN VIEW</span><strong>{ownershipRegisterRows.length}</strong><small>Filtered property-sharing records</small></article>
         <article><span>COMPLETE SHARE SPLITS</span><strong>{ownershipCompleteCount}</strong><small>Linked owners add to 100%</small></article>
         <article><span>UNIQUE LINKED OWNERS</span><strong>{ownershipUniqueOwners}</strong><small>Across the visible properties</small></article>
         <article className={ownershipNeedsReview ? "needs-review" : "review-clear"}><span>NEEDS REVIEW</span><strong>{ownershipNeedsReview}</strong><small>Missing, unresolved or non-100% splits</small></article>
       </div>
       <div className="ax-share-register-note"><ShieldCheck size={16}/><p>Use the allocation as a recorded or proposed share position, not as a legal opinion. Verify the registered instrument, encumbrances, mutation/khata and local stamp-duty treatment with your conveyancing professional.</p></div>
       <div className="ax-share-register-table-wrap"><table className="ax-share-register-table">
         <thead><tr><th>Property / asset</th><th>Arrangement</th><th>Owners and share split</th><th>Transfer status</th><th>Deed / registration</th><th>Allocation check</th><th>Action</th></tr></thead>
         <tbody>{ownershipRegisterRows.map(({record,allocations,total,complete}) => <tr key={record.id}>
           <td><strong>{record.title}</strong><small>{record.location || "Location not entered"}{record.surveyNumber ? " · " + record.surveyNumber : ""}</small></td>
           <td>{record.moduleData?.sharingArrangement || record.moduleData?.ownershipArrangement || record.moduleData?.transferType || "Not recorded"}</td>
           <td>{allocations.length ? <div className="ax-share-register-owners">{allocations.map(row=><span key={row.contactId}><strong>{row.ownerName}</strong><b>{row.sharePercent}%</b></span>)}</div> : <span className="ax-share-register-muted">No owner allocation recorded</span>}</td>
           <td>{record.moduleData?.transferStatus || record.status || "Not recorded"}</td>
           <td>{record.moduleData?.deedNumber || "Deed not recorded"}<small>{record.moduleData?.registrationDate || "Registration date not recorded"}</small></td>
           <td><span className={"ax-share-register-state " + (complete ? "complete" : "incomplete")}>{complete ? "100% allocated" : "Needs review · " + total.toFixed(2) + "%"}</span></td>
           <td><button type="button" className="ax-share-register-edit" onClick={()=>onEdit(record)} aria-label={"Edit ownership record for " + record.title}><Pencil size={14}/> Edit</button></td>
         </tr>)}</tbody>
       </table></div>
       <p className="ax-share-register-foot">The register reflects information saved in AXIVESTRA. It does not independently verify title, beneficial ownership, deed validity or lender consent.</p>
     </section>
     : view==="analytics" ? <div className="ax-module-analytics">
      <div className="ax-module-analytics-head"><div><span className="ax-kicker"><TrendingUp size={13}/> MODULE ANALYTICS</span><h3>{moduleMetric==="status"?"Record distribution":moduleMetric==="value"?"Value / exposure by status":"Follow-up coverage"}</h3><p>Derived only from saved {moduleName.toLowerCase()} records. Select a status in the chart to filter the workbench.</p></div>
        <div className="ax-module-chart-types" role="group" aria-label="Module chart type">
          <button className={moduleChartType==="donut"?"active":""} onClick={()=>setModuleChartType("donut")} aria-label="Donut chart" title="Donut chart"><PieChart size={15}/></button>
          <button className={moduleChartType==="bar"?"active":""} onClick={()=>setModuleChartType("bar")} aria-label="Bar chart" title="Bar chart"><BarChart3 size={15}/></button>
          <button className={moduleChartType==="line"?"active":""} onClick={()=>setModuleChartType("line")} aria-label="Trend chart" title="Trend chart"><TrendingUp size={15}/></button>
        </div>
      </div>
      <div className="ax-module-chart-focus">
        <div className="ax-module-metric-tabs"><button className={moduleMetric==="status"?"active":""} onClick={()=>{setModuleMetric("status");setFilter("All")}}>Record status</button><button className={moduleMetric==="value"?"active":""} onClick={()=>{setModuleMetric("value");setFilter("All")}}>Value / exposure</button><button className={moduleMetric==="followup"?"active":""} onClick={()=>{setModuleMetric("followup");setFilter("All")}}>Follow-ups</button></div>
        {records.length===0?<div className="ax-empty-module-analytics"><ModuleEmptyChartPreview type={moduleChartType}/><div><strong>No records to chart yet</strong><p>Add the first {moduleName.toLowerCase()} record to activate this module’s chart. The preview stays empty rather than inventing sample metrics.</p></div></div>:<ModuleAnalyticsChart items={moduleChartData} total={moduleChartTotal} type={moduleChartType} metric={moduleMetric} onSelect={name=>{setFilter(moduleMetric==="followup"?name:(statuses.includes(name)?name:"All"));setView("overview")}}/>}
      </div>
      <div className="ax-module-chart-legend">{moduleChartData.map(item=><button key={item.name} onClick={()=>{setFilter(moduleMetric==="followup"?item.name:(statuses.includes(item.name)?item.name:"All"));setView("overview")}}><i style={{background:item.color}}/><span>{item.name}</span><strong>{moduleMetric==="value"?currency(item.value):item.value}</strong><small>{item.records} record{item.records===1?"":"s"}</small></button>)}</div>
      <div className="ax-module-analytics-note"><CheckCircle2 size={14}/> Chart is linked to this module’s saved records. Changes in records update these views automatically.</div>
    </div>
    : view==="table" ? <>
    <div className="ax-record-table-wrap"><table className="ax-record-table"><thead><tr><th>Record / opportunity</th><th>Status</th><th>Location / collateral</th><th>Value / exposure</th><th>SR rate</th><th>Market rate</th><th>Settlement value</th><th>Next action</th><th>Completeness</th><th>Actions</th></tr></thead><tbody>{filtered.map(record=><tr key={record.id}><td><strong>{record.title}</strong><small>{record.module}</small></td><td><span className={"ax-status-chip " + (CLOSED.has(String(record.status).toLowerCase())?"closed":"open")}>{record.status}</span></td><td>{record.location || "Not entered"}</td><td>{currency(numericINR(record.value))}</td><td>{currency(srRateFor(record))}</td><td>{currency(marketRateFor(record))}</td><td>{currency(settlementValueFor(record))}</td><td>{record.nextAction || (record.nextFollowUpDate ? "Follow-up due " + dateLabel(record.nextFollowUpDate) : "Not scheduled")}</td><td><span className="ax-completeness">{presentFields(record)}/{dataFields.length}</span></td><td><div className="ax-row-actions"><button onClick={()=>onAddFollowUp(record,linkedContacts(record)[0])} title="Add follow-up" aria-label={"Add follow-up for "+record.title}><Plus size={14}/></button><button type="button" onClick={()=>setInspectedRecord(record)} title="View record details" aria-label={"View details for "+record.title}><Eye size={14}/></button><button onClick={()=>onEdit(record)} title="Edit record" aria-label="Edit record"><Pencil size={14}/></button><button className="danger" onClick={()=>onDelete(record.id)} title="Delete record" aria-label={"Delete "+record.title}><Trash2 size={14}/></button></div></td></tr>)}</tbody></table></div>
</>
    : view==="pipeline" ? <div className="ax-kanban">
      {stageCounts.filter(stage=>filter==="All"||stage.status===filter).map(stage=><div className="ax-kanban-column" key={stage.status}><header><span>{stage.status}</span><strong>{filtered.filter(record=>record.status===stage.status).length}</strong></header>{filtered.filter(record=>record.status===stage.status).map(record=><article className="ax-kanban-card" key={record.id}><small>{record.location || "Location to be captured"}</small><h3>{record.title}</h3><strong>{currency(numericINR(record.value))}</strong><p>{record.nextAction || "No next action recorded"}</p><div><button onClick={()=>onAddFollowUp(record,linkedContacts(record)[0])}><Plus size={13}/> Follow-up</button><button onClick={()=>onEdit(record)}><Pencil size={13}/> Edit</button><button onClick={()=>toggleExpanded(record.id)}><Eye size={13}/> Details</button></div>{expandedHas(record.id)&&<section className="ax-kanban-details">{dataFields.filter(field=>getFieldValue(record,field.key).trim()).map(field=><p key={field.key}><span>{field.label}</span><strong>{formatField(field,getFieldValue(record,field.key))}</strong></p>)}</section>}</article>)}</div>)}
    </div>
    : view==="data" ? <div className="ax-data-health">
      <div className="ax-data-health-head"><div><span className="ax-kicker"><ShieldCheck size={13}/> RECORD COMPLETENESS AUDIT</span><h3>Fields that keep deals moving</h3><p>Use this review to spot gaps before follow-up, negotiation, disbursal or registration.</p></div><label className="ax-inline-check"><input type="checkbox" checked={showAllFields} onChange={event=>setShowAllFields(event.target.checked)}/> Show empty fields too</label></div>
      {filtered.map(record=>{const completeness=presentFields(record);return <article className="ax-health-record" key={record.id}><div className="ax-health-record-head"><div><h4>{record.title}</h4><small>{record.status} · {completeness} of {dataFields.length} field groups populated</small></div><div className="ax-health-progress"><i style={{width:(dataFields.length?completeness/dataFields.length*100:0)+"%"}}/></div><div className="ax-health-actions"><button className="ax-row-action-text" onClick={()=>onAddFollowUp(record,linkedContacts(record)[0])}><Plus size={13}/> Follow-up</button><button className="ax-row-action-text" onClick={()=>onEdit(record)}><Pencil size={13}/> Edit</button></div></div><div className="ax-field-audit-grid">{dataFields.filter(field=>showAllFields||getFieldValue(record,field.key).trim()).map(field=><div className={getFieldValue(record,field.key).trim()?"present":"missing"} key={field.key}><span>{field.label}</span><strong>{formatField(field,getFieldValue(record,field.key).trim()||"Not captured yet")}</strong>{!getFieldValue(record,field.key).trim()&&<small><ArrowDownRight size={12}/> Needs attention</small>}</div>)}</div></article>})}
    </div>
    : <div className={"ax-module-record-register "+(density==="compact"?"is-compact":"")}>{filtered.map(record=>{
      const linked=linkedContacts(record);
      const followUpIds=followUpContactIds(record);
      const followUpPeople=followUpIds.map(id=>contactsById.get(id)).filter((person): person is Contact => Boolean(person));
      const expandedRow=expandedHas(record.id);
      const fieldsShown=dataFields.filter(field=>getFieldValue(record,field.key).trim());
      const relatedDocs=documents.filter(item=>item.propertyId===record.id || (!item.propertyId && item.property===record.title));
      const relatedTasks=tasks.filter(item=>item.propertyId===record.id || (!item.propertyId && item.property===record.title));
      const relatedMoney=financials.filter(item=>item.propertyId===record.id || (!item.propertyId && item.property===record.title));
      const relatedRisks=risks.filter(item=>item.propertyId===record.id);
      const relatedApprovals=approvals.filter(item=>item.propertyId===record.id);
      const relatedPropertyIds=String(record.moduleData?.__associatedPropertyIds || "").split(",").map(id=>id.trim()).filter(Boolean);
      const linkedAssets=relatedPropertyIds.map(id=>allProperties.find(item=>item.id===id)).filter((item): item is ModuleRecord => Boolean(item));
      return <article className="ax-module-record-card ax-module-record-row" key={record.id} data-record-id={record.id}
        >
        <div className="ax-record-topline"><span className={"ax-status-chip "+(CLOSED.has(String(record.status).toLowerCase())?"closed":"open")}>{record.status}</span></div>
        <h3><button type="button" className="ax-record-title-open" onClick={()=>setInspectedRecord(record)}>{record.title}</button></h3><p className="ax-record-location">{record.location || "Location / collateral not entered"}</p>
        <strong className="ax-record-value">{currency(numericINR(record.value))}</strong>
        {record.module==="Sharing Property" && <div className="ax-card-ownership-preview"><span>OWNERSHIP</span>{shareAllocationsFor(record).length ? shareAllocationsFor(record).slice(0,3).map(row=><span className="ax-card-ownership-owner" key={row.contactId}>{contactsById.get(row.contactId)?.name || "Unresolved contact"} <b>{row.sharePercent}%</b></span>) : <small>Share split not recorded</small>}</div>}
        <div className="ax-record-progress"><span className="ax-progress-track"><i style={{width:(dataFields.length?presentFields(record)/dataFields.length*100:0)+"%"}}/></span><span>{presentFields(record)}/{dataFields.length} field groups</span></div>
        <div className="ax-record-next"><CalendarClock size={14}/><span>{record.nextAction || (record.nextFollowUpDate ? "Next follow-up " + dateLabel(record.nextFollowUpDate) : "No next action captured")}</span></div>
        <div className="ax-record-related-activity" aria-label="Connected workspace activity">
          <button type="button" onClick={()=>onOpenSection?.("Schedule & Tasks")}>{relatedTasks.length} tasks</button>
          <button type="button" onClick={()=>onOpenSection?.("Documents")}>{relatedDocs.length} documents</button>
          <button type="button" onClick={()=>onOpenSection?.("Financials")}>{relatedMoney.length} transactions</button>
          <button type="button" onClick={()=>onOpenSection?.("Risk & Compliance")}>{relatedRisks.length} risks</button>
          <button type="button" onClick={()=>onOpenSection?.("Approvals")}>{relatedApprovals.length} approvals</button>
        </div>
        {linkedAssets.length>0 && <div className="ax-record-associated-assets"><span>LINKED PROPERTY / COLLATERAL</span>{linkedAssets.map(asset=><button type="button" key={asset.id} onClick={()=>onEdit(asset)}>{asset.title} · {asset.module}</button>)}</div>}
        <div className="ax-record-followup-people">
          <div className="ax-record-followup-people__heading"><Users size={13}/><span>FOLLOW-UP CONTACTS</span><small>{followUpPeople.length}</small></div>
          <div className="ax-record-followup-people__content">
            {followUpPeople.map(person=><span className="ax-followup-contact" key={person.id}>
              <button type="button" className="ax-followup-contact__name" onClick={()=>onSchedule(record,person)} title={"Schedule a follow-up with "+person.name}>{person.name}</button>
              <button type="button" className="ax-followup-contact__remove" onClick={()=>onUpdateFollowUpContacts(record,followUpIds.filter(id=>id!==person.id))} aria-label={"Remove "+person.name+" from follow-up contacts"}>×</button>
            </span>)}
            <label className="ax-followup-contact-add" title="Add another follow-up person"><Plus size={15}/><span>Add person</span><select value="" aria-label={"Add follow-up contact for "+record.title} onChange={event=>{const id=event.target.value;if(id)onUpdateFollowUpContacts(record,Array.from(new Set([...followUpIds,id])));}}>
              <option value="">Add follow-up person</option>
              {sortedContacts.filter(contact=>!followUpIds.includes(contact.id)).map(contact=><option key={contact.id} value={contact.id}>{contact.name}{contact.role?" · "+contact.role:""}</option>)}
            </select></label>
            {!followUpPeople.length && <small className="ax-followup-contact-empty">No follow-up person linked</small>}
          </div>
        </div>
        
        {expandedRow&&<div className="ax-record-expanded">{fieldsShown.map(field=><p key={field.key}><span>{field.label}</span><strong>{formatField(field,getFieldValue(record,field.key))}</strong></p>)}{record.moduleData?.__lgdJurisdiction&&<p><span>Official jurisdiction (LGD)</span><strong>{record.moduleData.__lgdJurisdiction} · {record.moduleData.__lgdCodes||""}</strong></p>}{record.module==="Sharing Property"&&shareAllocationsFor(record).length>0&&<div className="ax-share-allocation-readout"><span>OWNERSHIP ALLOCATION</span>{shareAllocationsFor(record).map(row=><p key={row.contactId}><strong>{contactsById.get(row.contactId)?.name||"Unresolved contact"}</strong><b>{row.sharePercent}%</b></p>)}</div>}{record.notes&&<p><span>Notes / evidence</span><strong>{record.notes}</strong></p>}<div className="ax-linked-people">{linked.length ? linked.map(contact=><span key={contact.id}><Users size={12}/>{contact.name} · {contact.role}</span>) : <span>No named stakeholder linked</span>}</div></div>}
        <div className="ax-record-actions"><button onClick={()=>setInspectedRecord(record)}><Eye size={14}/>Open record</button><button onClick={()=>onEdit(record)}><Pencil size={14}/>Edit</button><button className="danger" onClick={()=>onDelete(record.id)}><Trash2 size={14}/>Delete</button></div>
        <div className="ax-record-quick-actions"><button onClick={()=>onSchedule(record,followUpPeople[0]||linked[0])}><CalendarClock size={13}/>Add follow-up</button>{linked.length ? linked.map(contact=><button key={contact.id} onClick={()=>onWhatsApp(contact.id,record.id)}><MessageCircle size={13}/>Message {contact.name.split(" ")[0]}</button>) : <button onClick={()=>onWhatsApp(undefined,record.id)}><MessageCircle size={13}/>WhatsApp</button>}</div>
      </article>;
    })}</div>}
    <div className="ax-module-footer"><span>{filtered.length} of {records.length} records</span><button onClick={onAdd}><Plus size={15}/> Add {moduleName.toLowerCase()} record</button></div>
    {inspectedRecord&&createPortal(<div className="ax-modern-shell ax-module-detail-portal"><div className="ax-hub-modal-backdrop ax-module-detail-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setInspectedRecord(null);}}><section ref={inspectedRecordDialogRef} className="ax-hub-record-modal ax-module-detail-modal" role="dialog" aria-modal="true" aria-label={"Record details: "+inspectedRecord.title}>
      <div className="ax-hub-record-modal__head"><div><span className="section-kicker">{inspectedRecord.module}</span><h2 id="ax-module-detail-title" tabIndex={-1}>{inspectedRecord.title}</h2><p>{inspectedRecord.location||"Location not entered"} · {inspectedRecord.status}</p></div><button type="button" aria-label="Close record details" onClick={()=>setInspectedRecord(null)}>×</button></div>
      <div className="ax-hub-record-modal__grid">{[["Value / exposure",currency(inspectedRecord.value)],["SR / guidance rate",currency(srRateFor(inspectedRecord))],["Market rate",currency(marketRateFor(inspectedRecord))],["Settlement value",currency(settlementValueFor(inspectedRecord))],["Area",inspectedRecord.areaValue?inspectedRecord.areaValue+" "+(inspectedRecord.areaUnit||"sq ft"):"—"],["Primary contact",linkedContacts(inspectedRecord).find(person=>person.id===inspectedRecord.primaryContactId)?.name||inspectedRecord.contact||"—"],["Follow-up contacts",followUpContactIds(inspectedRecord).map(id=>contactsById.get(id)?.name||"").filter(Boolean).join(", ")||"—"],["Primary groups",linkedGroups(inspectedRecord,"primary").join(", ")||"—"],["Follow-up groups",linkedGroups(inspectedRecord,"follow").join(", ")||"—"],["Survey / property ID",inspectedRecord.surveyNumber||"—"],["Ownership / parties",inspectedRecord.ownershipDetails||"—"],["Target deadline",inspectedRecord.targetDeadline||"—"],["Next follow-up",inspectedRecord.nextFollowUpDate?dateLabel(inspectedRecord.nextFollowUpDate):"—"],["Next action",inspectedRecord.nextAction||"—"],...(inspectedRecord.moduleData?.__lgdJurisdiction?[["Official jurisdiction (LGD)",inspectedRecord.moduleData.__lgdJurisdiction],["LGD codes",inspectedRecord.moduleData.__lgdCodes||"—"],["LGD source snapshot",inspectedRecord.moduleData.__lgdDataGeneratedAt||"Date not supplied"]]:[])].map(([label,value])=><article key={label}><span>{label}</span><strong>{value}</strong></article>)}
      {dataFields.filter(field=>{
        const normalizedLabel=field.label.trim().replace(/\\s+/g," ").toLowerCase();
        return !inspectorSummaryFieldKeys.has(field.key)
          && !inspectorSummaryFieldLabels.has(normalizedLabel)
          && Boolean(getFieldValue(inspectedRecord,field.key).trim());
      }).map(field=><article key={field.key}><span>{field.label}</span><strong>{formatField(field,getFieldValue(inspectedRecord,field.key))}</strong></article>)}</div>
      {parseAssetUnits(inspectedRecord.moduleData?.__assetUnits || "").length>0&&<section className="ax-module-detail-assets">
        <div className="ax-module-detail-assets__head"><div><strong>Properties & individual units</strong><small>{parseAssetUnits(inspectedRecord.moduleData?.__assetUnits || "").length} separately valued property / unit records</small></div><span>Saved per unit</span></div>
        {parseAssetUnits(inspectedRecord.moduleData?.__assetUnits || "").map((unit,index)=><article key={unit.id} className="ax-module-detail-asset">
          <div><span>{String(index+1).padStart(2,"0")}</span><strong>{unit.name||unit.unitNumber||unit.category}</strong><small>{unit.category}{unit.configuration?" · "+unit.configuration:""}{unit.tower?" · "+unit.tower:""}{unit.floor?" · "+unit.floor:""}</small></div>
          <dl>
            <dt>Size</dt><dd>{unit.areaValue?unit.areaValue+" "+unit.areaUnit:"—"}{unit.carpetArea?" · Carpet "+unit.carpetArea+" sq ft":""}{unit.plotArea?" · Plot "+unit.plotArea+" "+unit.plotAreaUnit:""}</dd>
            <dt>Unit address</dt><dd>{unit.address||"—"}</dd>
            <dt>Unit GPS</dt><dd>{unit.latitude&&unit.longitude?unit.latitude+", "+unit.longitude+(unit.gpsAccuracyMeters?" · ±"+unit.gpsAccuracyMeters+" m":""):"—"}</dd>
            <dt>SR value</dt><dd>{unit.srValue||"—"}{unit.srRate?" · Rate "+unit.srRate:""}</dd>
            <dt>Market value</dt><dd>{unit.marketValue||"—"}{unit.marketRate?" · Rate "+unit.marketRate:""}</dd>
            <dt>Settlement</dt><dd>{unit.settlementValue||"—"}{unit.settlementRate?" · Rate "+unit.settlementRate:""}</dd>
          </dl>
          {unit.notes&&<p>{unit.notes}</p>}
        </article>)}
      </section>}
      {parseFollowUps(inspectedRecord.moduleData).length>0&&<div className="ax-module-detail-notes"><strong>Follow-up history</strong>{parseFollowUps(inspectedRecord.moduleData).map(entry=><p key={entry.id}>{entry.date}{entry.time?" · "+entry.time:""} · {entry.description} · {entry.status} · {entry.priority}{entry.nextAction?" · Next: "+entry.nextAction:""}</p>)}</div>}
      {inspectedRecord.notes&&<div className="ax-module-detail-notes"><strong>Notes / evidence</strong><p>{inspectedRecord.notes}</p></div>}
      <div className="ax-hub-modal-actions"><button type="button" className="secondary-button" onClick={()=>setInspectedRecord(null)}>Close</button><button type="button" className="primary-button" onClick={()=>{const record=inspectedRecord;if(record){setInspectedRecord(null);onEdit(record);}}}>Edit record</button></div>
    </section></div></div>, document.body)}
  </section>;
}
