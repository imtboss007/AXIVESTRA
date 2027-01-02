import { useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent, ReactNode, MouseEvent } from "react";
import { Capacitor, CapacitorHttp } from "@capacitor/core";

import { BarcodeFormat, BarcodeScanner } from "@capacitor-mlkit/barcode-scanning";
import QRCode from "qrcode";
import {
  reconcileDeviceSync, deviceSyncSnapshotsEqual,
  type DeviceSyncSnapshot
} from "./lib/device-sync";
import { localDb, loadDeviceSyncBaseline, saveDeviceSyncBaseline } from "./lib/local-db";
import { supabase, softDeleteCompanyRecords, syncCompanyWorkspace, syncPersonalWorkspace, personalStorageKey, type WorkspaceCompany, type WorkspaceCollections } from "./lib/supabase";
import WhatsAppScheduler from "./WhatsAppScheduler";
import type { WhatsAppExportImportPayload } from "./WhatsAppExportImporter";
import DocumentSynopsisStudio from "./DocumentSynopsisStudio";
import RecordLocationPicker, { type SelectedRecordLocation } from "./RecordLocationPicker";
import type { SelectedIndianJurisdiction } from "./IndianJurisdictionLookup";
import AssetPortfolioEditor from "./AssetPortfolioEditor";
import { captureReliableDeviceLocation, reverseGeocodeRecordLocation, type RecordGpsFix } from "./lib/record-location";
import { createAssetUnit, parseAssetUnits, serializeAssetUnits } from "./lib/asset-units.mjs";
import PortfolioAnalytics from "./PortfolioAnalytics";
import { OverviewCommandDeck, ContactsRelationshipSnapshot, FinancialsFlowPanel } from "./WorkspaceInsightPanels";
import IntentCanvas from "./IntentCanvas";
import IntelligenceHubExplorer from "./IntelligenceHubExplorer";
import RelationshipIntelligencePanel from "./RelationshipIntelligencePanel";
import CrossWorkspaceNetworkPanel from "./CrossWorkspaceNetworkPanel";
import CapitalIntelligence from "./CapitalIntelligence";
import ModuleWorkbench from "./ModuleWorkbench";
import AgentSkillsStudio from "./AgentSkillsStudio";
import WorkspaceProspectDiscovery from "./WorkspaceProspectDiscovery";
import SharingPropertyWorkspace from "./SharingPropertyWorkspace";
import CustomModuleBuilder from "./CustomModuleBuilder";
import { normalizeCustomModules, type CustomModuleDefinition, type CustomModuleFieldType } from "./lib/custom-modules";
import UniversalInterface, { type UniversalEntity, type QuickAddAction } from "./UniversalInterface";
import { persistCaptureSource } from "./lib/capture-pipeline";
import FollowUpRegistry from "./FollowUpRegistry";
import FollowUpForm, { type FollowUpDraft } from "./FollowUpForm";
import { isFollowUpClosed, legacyRecordFollowUp, parseFollowUps, serializeFollowUps, type FollowUpEntry } from "./lib/follow-ups";
import { requestNativeReminderPermission, syncNativeFollowUps } from "./lib/follow-up-native";
import { parsePropertyRangeQueries, propertyMatchesRange, getPropertyPriceForRangeSearch, getPropertyAreaInSquareFeet } from "./lib/property-range-search";
import { parseIndianAmount, normalizeIndianAmount, formatIndianCompactAmount } from "./lib/indian-amount.mjs";
import { normalizeSearchText } from "./lib/normalize-search.mjs";
import { canonicalContactPhone, deduplicateMasterContacts, remapWorkspaceContactReferences } from "./lib/contact-directory.mjs";
import { parseContactImport, contactsToVCard } from "./lib/contact-portability.mjs";
import { createWorkspaceBackup, parseWorkspaceBackup, mergeWorkspaceRecords, normalizeWorkspaceModuleRecords, groupWorkspaceRecordsByModule } from "./lib/workspace-backup.mjs";
import { downloadExcelWorkbook } from "./lib/report-export.mjs";
import {
  Building2, LayoutDashboard, LandPlot, HandCoins, Handshake, Calculator,
  Wheat, Store, CalendarClock, MessageCircle, Users, FileText, Settings,
  Search, Plus, ArrowUpRight, Clock3, CheckCircle2, Menu, X, ChevronDown,
  Trash2, Phone, CalendarDays, CircleCheck, Pencil, Download,
  Rocket, PieChart, BriefcaseBusiness, UserRound, House, Scale, ShieldCheck, ClipboardCheck,
  BrainCircuit, Workflow, ListTodo, Orbit, Network, Palette, MapPin, LocateFixed, FileSearch, FolderPlus, Share2, Inbox, Sparkles
} from "lucide-react";
import UIExperienceStudio from "./UIExperienceStudio";
import WorkAssignmentDirectory from "./WorkAssignmentDirectory";
import SharingCenter from "./SharingCenter";
import { loadUIExperienceSettings, normalizeUIExperienceSettings, applyUIExperienceSettings, type UIExperienceSettings } from "./lib/ui-experience.mjs";
import "./axivestra-product-system.css";

function jumpToSettingsSection(event: MouseEvent<HTMLAnchorElement>) {
  const href = event.currentTarget.getAttribute("href") || "";
  if (!href.startsWith("#")) return;
  const target = document.getElementById(href.slice(1));
  if (!target) return;
  event.preventDefault();
  window.history.replaceState(null, "", href);
  target.scrollIntoView({
    behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    block: "start"
  });
}

type PropertyRecord = {
  id: string; title: string; module: string; location: string; value: string;
  status: string; contact: string; primaryContactId?: string; targetDeadline?: string; nextFollowUpDate?: string; nextAction?: string; notes: string; createdAt: string;
  surveyNumber: string; ownershipDetails: string; areaValue: string; areaUnit: string; dimensions: string; ratePerUnit: string;
  moduleData: Record<string, string>;
};
type ContactRecord = { id: string; name: string; phone: string; role: string; roles?: string[]; customRoles?: string; email?: string; address?: string; profession?: string; employer?: string; designation?: string; businessType?: string; incomeSources?: string; associatedCompany?: string; relationshipNotes?: string; notes: string; whatsappName?: string; whatsappJid?: string };
type SavedWhatsAppGroup = { id: string; jid: string; name: string; subject?: string; description?: string; size?: number; lastSyncedAt?: string };
type SyncedWhatsAppContact = { id: string; jid: string; phone: string; name: string; whatsappName?: string; notify?: string; verifiedName?: string };
type TaskRecord = { id: string; title: string; date: string; time: string; type: string; property: string; propertyId?: string; contactId?: string; contactName?: string; notes: string; done: boolean; followUpContactIds?: string[]; priority?: "Low"|"Normal"|"High"|"Urgent"; nextAction?: string; createdAt?: string; assignedAt?: string; assignedTo?: string; moduleName?: string; assignmentHistory?: Array<{ assignedTo: string; assignedAt: string }> };
type DocumentRecord = { id: string; propertyId: string; property: string; contactId?: string; name: string; category: string; storagePath: string; mimeType: string; sizeBytes: number; expiresOn: string; notes: string; createdAt: string };

type FinancialRecord = { id: string; propertyId: string; property: string; contactId?: string; type: string; amount: string; date: string; party: string; reference: string; notes: string };
type RiskRecord = { id: string; title: string; category: string; severity: string; status: string; owner: string; dueDate: string; entity: string; propertyId?: string; contactId?: string; mitigation: string; createdAt: string };
type ApprovalRequest = { id: string; title: string; area: string; entity: string; propertyId?: string; contactId?: string; requestedBy: string; approver: string; priority: string; status: string; rationale: string; decisionNotes: string; requestedAt: string; decidedAt: string };
type AuditEvent = { id: string; at: string; action: "created" | "updated" | "deleted"; entity: string; recordId: string; label: string };
type CapitalIntelligenceCollectionRecord = Record<string, unknown> & { id: string; kind: string; rights?: { automatedAccess?: boolean; internalUse?: boolean; commercialUse?: boolean; redistribution?: boolean } };
type Section = "Overview" | "All Properties" | "Contacts" | "Documents" | "Schedule & Tasks" | "WhatsApp Automation" | "Risk & Compliance" | "Approvals" | "Settings" | string;

type SearchableContactPickerProps = {
  label: string;
  contacts: ContactRecord[];
  value: string | string[];
  onChange: (value: string | string[]) => void;
  multiple?: boolean;
  placeholder?: string;
  help?: string;
};

function SearchableContactPicker({ label, contacts, value, onChange, multiple = false, placeholder, help }: SearchableContactPickerProps) {
  const [query, setQuery] = useState("");
  const selectedIds = Array.isArray(value) ? value : value ? [value] : [];
  const selected = contacts.filter(contact => selectedIds.includes(contact.id));
  const filtered = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return contacts
      .filter(contact => !search || [
        contact.name, contact.whatsappName, contact.phone, contact.role,
        ...(contact.roles || []), contact.customRoles, contact.email, contact.address,
        contact.profession, contact.employer, contact.designation, contact.businessType,
        contact.associatedCompany, contact.whatsappJid
      ].filter(Boolean).join(" ").toLocaleLowerCase().includes(search))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [contacts, query]);
  const labelFor = (contact: ContactRecord) => {
    const roles = Array.from(new Set([...(contact.roles || []), contact.role, ...(contact.customRoles || "").split(",").map(role => role.trim())].filter(Boolean))).join(", ");
    return `${contact.name}${contact.whatsappName && contact.whatsappName !== contact.name ? " · WhatsApp: " + contact.whatsappName : ""} · ${roles || "Contact"}${contact.phone ? " · " + contact.phone : ""}`;
  };
  const toggle = (id: string, checked: boolean) => {
    const next = checked ? Array.from(new Set([...selectedIds, id])) : selectedIds.filter(item => item !== id);
    onChange(next);
  };

  return <div className={"searchable-contact-picker"+(multiple ? " searchable-contact-picker--multiple" : "")}>
    <span className="searchable-contact-picker__label">{label}</span>
    <div className="searchable-contact-picker__search"><Search size={15}/><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder={placeholder || "Search contacts by name, WhatsApp name, role or phone…"} aria-label={"Search contacts for " + label}/>{query && <button type="button" className="searchable-contact-picker__clear" onClick={() => setQuery("")} aria-label={"Clear search for " + label}>×</button>}</div>
    {multiple
      ? <div className="searchable-contact-picker__options" role="group" aria-label={label + " results"}>
          {filtered.length === 0 ? <p className="searchable-contact-picker__empty">No matching contacts.</p> : filtered.map(contact => <label className="searchable-contact-picker__option" key={contact.id}><input type="checkbox" checked={selectedIds.includes(contact.id)} onChange={event => toggle(contact.id, event.target.checked)}/><span><strong>{contact.name}</strong><small>{contact.whatsappName && contact.whatsappName !== contact.name ? "WhatsApp: " + contact.whatsappName + " · " : ""}{contact.role}{contact.phone ? " · " + contact.phone : ""}</small></span></label>)}
        </div>
      : <select className="searchable-contact-picker__select" size={1} value={Array.isArray(value) ? "" : value} onChange={event => onChange(event.target.value)}>
          <option value="">{placeholder || "No contact linked"}</option>
          {selected.filter(contact => !filtered.some(item => item.id === contact.id)).map(contact => <option key={contact.id} value={contact.id}>{labelFor(contact)}</option>)}
          {filtered.map(contact => <option key={contact.id} value={contact.id}>{labelFor(contact)}</option>)}
        </select>}
    {multiple && <small className="searchable-contact-picker__count">{selectedIds.length} selected · {filtered.length} matching contacts</small>}
    {help && <small className="searchable-contact-picker__help">{help}</small>}
  </div>;
}

const standardModules = [
  { name: "Property Sale", icon: Building2, color: "mint", group: "Real Assets", description: "Sales pipeline, price, counterparty and closing milestones." },
  { name: "Property Loans", icon: HandCoins, color: "blue", group: "Credit", description: "Secured facilities, collateral, balances and repayments." },
  { name: "JV / JDA / JD", icon: Handshake, color: "violet", group: "Development", description: "Landowner and developer terms, shares and obligations." },
  { name: "SR Rate Settlement", icon: Calculator, color: "amber", group: "Settlement", description: "Rate-based settlements, supporting records and approvals." },
  { name: "Agricultural Land", icon: Wheat, color: "green", group: "Real Assets", description: "Survey details, extent, ownership and due diligence." },
  { name: "Commercial Land", icon: Store, color: "rose", group: "Real Assets", description: "Commercial assets, counterparties and transaction stages." },
  { name: "Sharing Property", icon: Building2, color: "violet", group: "Ownership & Transfer", description: "Co-ownership shares, gifts, deeds, mortgage and settlement details." },
  { name: "Startup", icon: Rocket, color: "violet", group: "Capital & Ventures", description: "Founders, funding rounds, valuation and capital requirements." },
  { name: "Equity", icon: PieChart, color: "blue", group: "Capital & Ventures", description: "Shares, instruments, ownership, entry cost and valuation." },
  { name: "Unsecured Company Loan", icon: BriefcaseBusiness, color: "amber", group: "Credit & Lending", description: "Company borrowing, lender terms, guarantees and covenants." },
  { name: "Personal Loan", icon: UserRound, color: "mint", group: "Credit & Lending", description: "Borrower terms, EMI, guarantors and repayment milestones." },
  { name: "Housing Loan", icon: House, color: "green", group: "Credit & Lending", description: "Mortgage terms, LTV, interest type, EMI and balance." },
  { name: "House Purchase", icon: House, color: "rose", group: "Acquisitions", description: "Offer, advance, due diligence, registration and possession." },
  { name: "Litigation", icon: Scale, color: "amber", group: "Legal & Risk", description: "Case chronology, exposure, counsel and hearing deadlines." },
  { name: "Fund & Portfolio Management", icon: PieChart, color: "blue", group: "Portfolio & Funds", description: "Commitments, deployed capital, NAV, fees, hurdle rates and benchmarks." },
  { name: "Investor Relations", icon: Users, color: "mint", group: "Investor Services", description: "LPs, investors, commitments, paid-in capital, KYC status and reporting." },
  { name: "Compliance & KYC", icon: ShieldCheck, color: "violet", group: "Governance", description: "Counterparty onboarding, beneficial ownership, screening and review dates." },
  { name: "WhatsApp Import Register", icon: MessageCircle, color: "green", group: "Communications", description: "Imported individual and group chats, source evidence, people, property references, financial mentions and follow-up actions." }
];
const navigation = [
  { name: "Overview", label: "Asset Intelligence", icon: LayoutDashboard },
  { name: "Capture Inbox", icon: Inbox },
  { name: "Work Assignment Directory", icon: ListTodo },
  { name: "Capital Intelligence", icon: Network },
  { name: "AXIVESTRA Shift", icon: Workflow },
  { name: "UI Experience Studio", icon: Palette },
  { name: "Agent Skills Studio", label: "Agent Skills", icon: Sparkles },
  { name: "All Properties", icon: LandPlot },
  { name: "Contacts", icon: Users },
  { name: "Follow-up Registry", icon: ListTodo },
  { name: "Client & Deal Hub", icon: Handshake },
  { name: "Financials", icon: Calculator },
  { name: "Documents", icon: FileText },
  { name: "Synopsis Creator", icon: FileSearch },
  { name: "Sharing & Access", icon: Share2 },
  { name: "Schedule & Tasks", icon: CalendarClock },
  { name: "Risk & Compliance", icon: ShieldCheck },
  { name: "Approvals", icon: ClipboardCheck },
  { name: "WhatsApp Automation", icon: MessageCircle }
];

type ModuleField = { key: string; label: string; placeholder: string; type?: CustomModuleFieldType; options?: string[]; required?: boolean };
const moduleFields: Record<string, ModuleField[]> = {
  "Property Sale": [
    { key: "seller", label: "Seller / owner", placeholder: "Seller contact or legal entity" },
    { key: "buyer", label: "Buyer", placeholder: "Buyer contact or legal entity" },
    { key: "askingPrice", label: "Asking price (₹)", placeholder: "Amount", type: "number" },
    { key: "agreedPrice", label: "Agreed price (₹)", placeholder: "Amount", type: "number" },
    { key: "offerDate", label: "Offer date", placeholder: "Date", type: "date" },
    { key: "targetClosingDate", label: "Target closing / registration date", placeholder: "Date", type: "date" },
    { key: "closingStage", label: "Closing stage", placeholder: "Offer / diligence / agreement / registration" }
  ],
  "Property Loans": [
    { key: "borrower", label: "Borrower / applicant", placeholder: "Client or company" },
    { key: "lender", label: "Lender / loan provider", placeholder: "Bank, NBFC or private lender" },
    { key: "loanType", label: "Loan type", placeholder: "Mortgage / LAP / business / construction" },
    { key: "loanAmount", label: "Loan amount requested (₹)", placeholder: "Amount", type: "number" },
    { key: "sanctionedAmount", label: "Sanctioned amount (₹)", placeholder: "Amount", type: "number" },
    { key: "outstandingAmount", label: "Outstanding amount (₹)", placeholder: "Amount", type: "number" },
    { key: "interestRate", label: "Annual interest rate (%)", placeholder: "Rate", type: "number" },
    { key: "loanStage", label: "Loan processing stage", placeholder: "Lead / documents / valuation / legal / sanction / disbursal" },
    { key: "applicationDate", label: "Application date", placeholder: "Date", type: "date" },
    { key: "targetSanctionDate", label: "Target sanction date", placeholder: "Date", type: "date" },
    { key: "targetDisbursementDate", label: "Target disbursement / completion date", placeholder: "Date", type: "date" },
    { key: "loanOfficer", label: "Loan officer / person to call", placeholder: "Name / contact" },
    { key: "pendingDocuments", label: "Pending documents / blockers", placeholder: "KYC, bank statements, title, valuation…" }
  ],
  "JV / JDA / JD": [
    { key: "landowner", label: "Landowner / owner group", placeholder: "Names or entity" },
    { key: "developer", label: "Developer / partner", placeholder: "Company or contact" },
    { key: "sharingRatio", label: "Sharing ratio / allocation", placeholder: "e.g. 60:40" },
    { key: "projectValue", label: "Estimated project value (₹)", placeholder: "Amount", type: "number" },
    { key: "agreementStage", label: "Agreement stage", placeholder: "Term sheet / diligence / draft / signed" },
    { key: "targetSigningDate", label: "Target agreement signing", placeholder: "Date", type: "date" },
    { key: "targetHandoverDate", label: "Target handover / possession", placeholder: "Date", type: "date" },
    { key: "keyObligations", label: "Key obligations / blockers", placeholder: "Approvals, allocation, construction milestones" }
  ],
  "SR Rate Settlement": [
    { key: "settlementParties", label: "Settlement parties", placeholder: "Names / entities" },
    { key: "settlementBasis", label: "Settlement basis", placeholder: "Rate per unit / area / fixed amount" },
    { key: "srRate", label: "SR / guidance rate per unit (₹)", placeholder: "e.g. 4 Cr", type: "number" },
    { key: "marketRatePerUnit", label: "Market rate per unit (₹)", placeholder: "e.g. 8 Cr", type: "number" },
    { key: "settlementRate", label: "Agreed settlement rate per unit (₹)", placeholder: "Rate", type: "number" },
    { key: "settlementAmount", label: "Settlement amount / value (₹)", placeholder: "Amount", type: "number" },
    { key: "settlementStage", label: "Settlement stage", placeholder: "Proposal / negotiation / approved / paid" },
    { key: "targetSettlementDate", label: "Target settlement date", placeholder: "Date", type: "date" },
    { key: "supportingReference", label: "MOU / reference / supporting documents", placeholder: "Reference details" }
  ],
  "Agricultural Land": [
    { key: "landClassification", label: "Land classification", placeholder: "Agricultural / converted / restricted" },
    { key: "rtcStatus", label: "RTC / Pahani status", placeholder: "Available / pending / requires correction" },
    { key: "waterAndAccess", label: "Water, access and utilities", placeholder: "Borewell / road / power" },
    { key: "dueDiligenceStatus", label: "Due diligence status", placeholder: "Title / survey / mutation / conversion" },
    { key: "targetDueDiligenceDate", label: "Target due-diligence completion", placeholder: "Date", type: "date" },
    { key: "targetClosingDate", label: "Target acquisition / registration", placeholder: "Date", type: "date" }
  ],
  "Commercial Land": [
    { key: "zoning", label: "Zoning / permitted use", placeholder: "Commercial / industrial / mixed use" },
    { key: "currentUse", label: "Current use / tenant", placeholder: "Occupancy / lease" },
    { key: "titleStatus", label: "Title / encumbrance status", placeholder: "Clear / pending / issue identified" },
    { key: "dueDiligenceStage", label: "Due diligence stage", placeholder: "Title / zoning / access / approvals" },
    { key: "targetClosingDate", label: "Target closing / registration date", placeholder: "Date", type: "date" },
    { key: "commercialNotes", label: "Utilities / lease / access notes", placeholder: "Operational detail" }
  ],
  "Sharing Property": [
    { key: "propertyType", label: "Property type", placeholder: "Select property type", type: "select", options: ["Land","House","Apartment","Commercial","Agricultural","Industrial","Mixed-use","Other"] },
    { key: "sharingArrangement", label: "Sharing / transfer arrangement", placeholder: "Select arrangement", type: "select", options: ["Co-ownership","Joint purchase","Purchase of an ownership share","Share sale","Gift transfer","Gift / no consideration","Family settlement","Settlement","Partition / division","Release / relinquishment","Sale of jointly owned property","Property shared as mortgage security","Inheritance / succession","Other"] },
    { key: "sharingRatioPreset", label: "Share ratio", placeholder: "Choose a ratio", type: "select", options: ["50:50","60:40","70:30","75:25","80:20","90:10","Custom / multiple owners"] },
    { key: "giftAmount", label: "Gift amount / declared gift value (₹)", placeholder: "Gift amount, if applicable", type: "number" },
    { key: "considerationAmount", label: "Share purchase consideration (₹)", placeholder: "Amount paid for transferred share", type: "number" },
    { key: "transferInstrument", label: "Deed / instrument type", placeholder: "Choose deed", type: "select", options: ["Sale Deed","Gift Deed","Release / Relinquishment Deed","Partition Deed","Family Settlement Deed","Settlement Deed","Mortgage Deed","Memorandum of Deposit of Title Deeds","Other"] },
    { key: "mortgageType", label: "Mortgage type", placeholder: "Choose mortgage type", type: "select", options: ["No mortgage","Existing mortgage","Equitable mortgage / deposit of title deeds","Registered mortgage","Simple mortgage","English mortgage","Usufructuary mortgage","Mortgage by conditional sale","Other / verify with counsel"] },
    { key: "loanArrangement", label: "Linked loan arrangement", placeholder: "Choose loan arrangement", type: "select", options: ["No loan","Existing property loan","New loan against property","Co-borrower housing loan","Top-up / refinance","Loan takeover / balance transfer","Loan against jointly owned property","Other"] },
    { key: "lender", label: "Lender / mortgagee", placeholder: "Bank / NBFC / private lender" },
    { key: "loanAmount", label: "Loan / mortgage amount (₹)", placeholder: "Sanctioned / proposed amount", type: "number" },
    { key: "outstandingLoanAmount", label: "Outstanding loan amount (₹)", placeholder: "Current balance", type: "number" },
    { key: "interestRate", label: "Annual interest rate (%)", placeholder: "Rate", type: "number" },
    { key: "emi", label: "EMI / repayment amount (₹)", placeholder: "Monthly instalment", type: "number" },
    { key: "loanTenureMonths", label: "Loan tenure (months)", placeholder: "Months", type: "number" },
    { key: "deedNumber", label: "Deed / document number", placeholder: "Registered document number" },
    { key: "registrationDate", label: "Registration / execution date", placeholder: "Date", type: "date" },
    { key: "stampDutyAndFees", label: "Stamp duty & registration fees (₹)", placeholder: "Amount", type: "number" },
    { key: "transferStatus", label: "Transfer / sharing status", placeholder: "Choose status", type: "select", options: ["Proposed","Terms agreed","Due diligence","Draft deed","Ready for registration","Registered","Mutation / khata pending","Completed","Disputed","Cancelled"] },
    { key: "registeredDeedValue", label: "Registered deed value (₹)", placeholder: "Value recorded in the registered instrument", type: "number" },
    { key: "marketValue", label: "Current market value (₹)", placeholder: "Current assessed / negotiated value", type: "number" },
    { key: "encumbranceStatus", label: "Encumbrance / existing charge", placeholder: "Select encumbrance status", type: "select", options: ["None identified","Existing mortgage","Multiple charges","Court attachment / injunction","Other charge / notice","Disputed","Unknown / not verified"] },
    { key: "settlementAmount", label: "Settlement amount (₹)", placeholder: "Any balancing / settlement amount", type: "number" },
    { key: "settlementType", label: "Settlement type", placeholder: "Select settlement type", type: "select", options: ["Full and final","Part settlement","Staged settlement","Gift / no consideration","Disputed settlement","Other"] },
    { key: "settlementStatus", label: "Settlement status", placeholder: "Select settlement status", type: "select", options: ["Not started","Proposed","Negotiation","Agreed","Approved","Part-paid","Paid","Disputed","Cancelled"] },
    { key: "settlementDate", label: "Settlement date", placeholder: "Date", type: "date" },
    { key: "settlementReference", label: "Settlement reference / receipt", placeholder: "Agreement, MOU, receipt or payment reference" }
  ],
  "Startup": [
    { key: "stage", label: "Startup stage", placeholder: "Pre-seed, seed, Series A…" },
    { key: "sector", label: "Sector", placeholder: "Fintech, healthtech, climate…" },
    { key: "founders", label: "Founders / promoters", placeholder: "Names and roles" },
    { key: "round", label: "Funding round", placeholder: "Seed / Series A / bridge" },
    { key: "capitalSought", label: "Capital sought (₹)", placeholder: "Amount", type: "number" },
    { key: "preMoneyValuation", label: "Pre-money valuation (₹)", placeholder: "Amount", type: "number" },
    { key: "equityOffered", label: "Equity offered (%)", placeholder: "Percentage", type: "number" },
    { key: "targetCloseDate", label: "Target close date", placeholder: "Date", type: "date" }
  ],
  "Equity": [
    { key: "instrument", label: "Instrument / asset class", placeholder: "Listed equity, private shares, SAFE…" },
    { key: "tickerOrSecurityId", label: "Ticker / security ID", placeholder: "Ticker, ISIN or internal code" },
    { key: "sharesOrUnits", label: "Shares / units", placeholder: "Quantity", type: "number" },
    { key: "ownershipPercent", label: "Ownership (%)", placeholder: "Percentage", type: "number" },
    { key: "entryPrice", label: "Entry price per share (₹)", placeholder: "Price", type: "number" },
    { key: "currentValuation", label: "Current valuation (₹)", placeholder: "Amount", type: "number" },
    { key: "custodian", label: "Custodian / broker", placeholder: "Institution or account reference" },
    { key: "targetExitDate", label: "Target exit / review date", placeholder: "Date", type: "date" }
  ],
  "Unsecured Company Loan": [
    { key: "borrowerCompany", label: "Borrowing company", placeholder: "Legal company name" },
    { key: "lender", label: "Lender", placeholder: "Bank, NBFC or private lender" },
    { key: "facilityAmount", label: "Facility amount (₹)", placeholder: "Principal", type: "number" },
    { key: "interestRate", label: "Annual interest rate (%)", placeholder: "APR", type: "number" },
    { key: "tenureMonths", label: "Tenure (months)", placeholder: "Months", type: "number" },
    { key: "repaymentFrequency", label: "Repayment frequency", placeholder: "Monthly / quarterly / bullet" },
    { key: "guarantees", label: "Guarantees / covenants", placeholder: "Guarantees, DSCR, covenants…" },
    { key: "targetDisbursementDate", label: "Target disbursement date", placeholder: "Date", type: "date" },
    { key: "maturityDate", label: "Maturity date", placeholder: "Date", type: "date" }
  ],
  "Personal Loan": [
    { key: "borrower", label: "Borrower", placeholder: "Full legal name" },
    { key: "lender", label: "Lender", placeholder: "Bank / NBFC / lender" },
    { key: "principal", label: "Principal (₹)", placeholder: "Amount", type: "number" },
    { key: "interestRate", label: "Annual interest rate (%)", placeholder: "APR", type: "number" },
    { key: "tenureMonths", label: "Tenure (months)", placeholder: "Months", type: "number" },
    { key: "emi", label: "EMI (₹)", placeholder: "Monthly instalment", type: "number" },
    { key: "purpose", label: "Loan purpose", placeholder: "Purpose" },
    { key: "guarantor", label: "Guarantor / co-obligant", placeholder: "Optional" },
    { key: "targetSanctionDate", label: "Target sanction date", placeholder: "Date", type: "date" },
    { key: "targetDisbursementDate", label: "Target disbursement date", placeholder: "Date", type: "date" },
    { key: "firstEmiDate", label: "First EMI date", placeholder: "Date", type: "date" }
  ],
  "Housing Loan": [
    { key: "lender", label: "Lender", placeholder: "Bank / housing finance company" },
    { key: "originalPrincipal", label: "Original principal (₹)", placeholder: "Amount", type: "number" },
    { key: "outstandingPrincipal", label: "Outstanding principal (₹)", placeholder: "Amount", type: "number" },
    { key: "interestRate", label: "Annual interest rate (%)", placeholder: "APR", type: "number" },
    { key: "tenureMonths", label: "Original tenure (months)", placeholder: "Months", type: "number" },
    { key: "emi", label: "EMI (₹)", placeholder: "Monthly instalment", type: "number" },
    { key: "ltv", label: "Loan-to-value (%)", placeholder: "LTV ratio", type: "number" },
    { key: "rateType", label: "Interest rate type", placeholder: "Fixed / floating / hybrid" },
    { key: "applicationDate", label: "Application date", placeholder: "Date", type: "date" },
    { key: "targetSanctionDate", label: "Target sanction date", placeholder: "Date", type: "date" },
    { key: "targetDisbursementDate", label: "Target disbursement date", placeholder: "Date", type: "date" },
    { key: "firstEmiDate", label: "First EMI date", placeholder: "Date", type: "date" },
    { key: "maturityDate", label: "Maturity date", placeholder: "Date", type: "date" }
  ],
  "House Purchase": [
    { key: "buyer", label: "Buyer / purchaser", placeholder: "Buyer name" },
    { key: "seller", label: "Seller", placeholder: "Seller name" },
    { key: "agreedPrice", label: "Agreed purchase price (₹)", placeholder: "Amount", type: "number" },
    { key: "advancePaid", label: "Advance / deposit paid (₹)", placeholder: "Amount", type: "number" },
    { key: "stampDutyAndFees", label: "Stamp duty / registration estimate (₹)", placeholder: "Amount", type: "number" },
    { key: "dueDiligenceStage", label: "Due-diligence stage", placeholder: "Title, EC, tax, khata, approvals…" },
    { key: "targetRegistrationDate", label: "Target registration date", placeholder: "Date", type: "date" },
    { key: "possessionDate", label: "Possession date", placeholder: "Date", type: "date" }
  ],
  "Litigation": [
    { key: "caseNumber", label: "Case number / CNR", placeholder: "Court case reference" },
    { key: "court", label: "Court / tribunal", placeholder: "Court, bench or tribunal" },
    { key: "parties", label: "Parties and case title", placeholder: "Petitioner / respondent / claimant" },
    { key: "counsel", label: "Advocate / counsel", placeholder: "Counsel and contact" },
    { key: "caseType", label: "Case type / current stage", placeholder: "Civil, criminal, appeal, interim…" },
    { key: "claimExposure", label: "Claim / exposure (₹)", placeholder: "Amount in dispute", type: "number" },
    { key: "nextHearingDate", label: "Next hearing date", placeholder: "Date", type: "date" },
    { key: "limitationDate", label: "Limitation / next legal deadline", placeholder: "Date", type: "date" }
  ],
  "Fund & Portfolio Management": [
    { key: "fundName", label: "Fund / portfolio name", placeholder: "Legal fund or portfolio name" },
    { key: "legalStructure", label: "Legal structure", placeholder: "Trust, LLP, company, AIF, SPV…" },
    { key: "strategy", label: "Investment strategy", placeholder: "Private equity, real assets, credit…" },
    { key: "vintageYear", label: "Vintage year", placeholder: "YYYY", type: "number" },
    { key: "committedCapital", label: "Committed capital (₹)", placeholder: "Total investor commitments", type: "number" },
    { key: "deployedCapital", label: "Deployed capital (₹)", placeholder: "Invested / drawn capital", type: "number" },
    { key: "nav", label: "Net asset value (₹)", placeholder: "Reviewed NAV", type: "number" },
    { key: "managementFee", label: "Management fee (%)", placeholder: "Fee rate", type: "number" },
    { key: "performanceFee", label: "Performance / carry (%)", placeholder: "Carried interest", type: "number" },
    { key: "hurdleRate", label: "Hurdle rate (%)", placeholder: "Preferred return", type: "number" },
    { key: "benchmark", label: "Benchmark", placeholder: "Reference index or hurdle" },
    { key: "administrator", label: "Fund administrator / custodian", placeholder: "Service provider" },
    { key: "reportingPeriod", label: "Reporting period", placeholder: "Quarter / fiscal year" },
    { key: "nextReportingDate", label: "Next reporting deadline", placeholder: "Date", type: "date" }
  ],
  "Investor Relations": [
    { key: "investorType", label: "Investor type", placeholder: "LP, family office, VC, institution…" },
    { key: "investorEntity", label: "Investor legal entity", placeholder: "Registered legal name" },
    { key: "commitmentAmount", label: "Commitment (₹)", placeholder: "Committed amount", type: "number" },
    { key: "paidInCapital", label: "Paid-in capital (₹)", placeholder: "Capital called and received", type: "number" },
    { key: "investorClass", label: "Investor / share class", placeholder: "Class, series or terms" },
    { key: "jurisdiction", label: "Jurisdiction", placeholder: "Country / state" },
    { key: "kycStatus", label: "KYC status", placeholder: "Pending / in review / cleared / expired" },
    { key: "sourceOfFunds", label: "Source of funds", placeholder: "Documented source-of-funds summary" },
    { key: "riskRating", label: "Investor risk rating", placeholder: "Low / medium / high" },
    { key: "lastReportDate", label: "Last investor report date", placeholder: "Date", type: "date" },
    { key: "nextContactDate", label: "Next investor follow-up date", placeholder: "Date", type: "date" }
  ],
  "Compliance & KYC": [
    { key: "counterpartyLegalName", label: "Counterparty legal name", placeholder: "Name matching official records" },
    { key: "entityType", label: "Entity / customer type", placeholder: "Individual, company, trust, fund…" },
    { key: "jurisdiction", label: "Jurisdiction", placeholder: "Country / state of registration" },
    { key: "kycStatus", label: "KYC status", placeholder: "Not started / pending / cleared / expired" },
    { key: "beneficialOwner", label: "Beneficial owner(s)", placeholder: "Names and ownership / control" },
    { key: "sanctionsScreening", label: "Sanctions screening", placeholder: "Not run / clear / escalation required" },
    { key: "pepStatus", label: "PEP screening", placeholder: "Not run / negative / potential match" },
    { key: "riskRating", label: "Counterparty risk rating", placeholder: "Low / medium / high / critical" },
    { key: "reviewDueDate", label: "Next KYC review date", placeholder: "Date", type: "date" },
    { key: "evidenceStatus", label: "Evidence checklist", placeholder: "ID, registration, BO, source of funds…" }
  ],
  "WhatsApp Import Register": [
    { key: "__whatsappChatTitle", label: "Source conversation / group", placeholder: "WhatsApp individual or group name" },
    { key: "__whatsappChatKind", label: "Conversation type", placeholder: "Individual or group" },
    { key: "__whatsappMessageCount", label: "Messages extracted", placeholder: "Count", type: "number" },
    { key: "__whatsappFirstDate", label: "First message date", placeholder: "Date" },
    { key: "__whatsappLastDate", label: "Latest message date", placeholder: "Date" },
    { key: "__whatsappSourceZipName", label: "Original ZIP evidence", placeholder: "Original export filename" },
    { key: "__whatsappParticipants", label: "Participants", placeholder: "Names observed in the chat" },
    { key: "__whatsappAssetSummary", label: "Property / unit candidates", placeholder: "Candidate count and review status" },
    { key: "__whatsappFinancialSummary", label: "Money / rate mentions", placeholder: "Unverified message mentions — not transactions" },
    { key: "__whatsappActionSummary", label: "Work assignment suggestions", placeholder: "Unscheduled suggestions" },
    { key: "__whatsappLocationSummary", label: "Shared locations", placeholder: "Coordinate mentions" },
    { key: "__whatsappContactSummary", label: "Contact details mentioned", placeholder: "Unverified phone / email mentions" },
    { key: "__whatsappStructuredIndexName", label: "Structured message index", placeholder: "Saved JSON file in Document Vault" },
    { key: "__whatsappDocumentExtractionSummary", label: "Attachment text / OCR extraction", placeholder: "Readable files, OCR pages and files needing review" }
  ]
};
type ModuleContactField = { key: string; label: string };
const moduleContactFields: Record<string, ModuleContactField[]> = {
  "Property Sale": [
    { key: "__contact_seller", label: "Seller / property owner" },
    { key: "__contact_buyer", label: "Buyer" },
    { key: "__contact_broker", label: "Broker / agent" },
    { key: "__contact_legalCounsel", label: "Lawyer / conveyance" }
  ],
  "Property Loans": [
    { key: "__contact_borrower", label: "Borrower / applicant" },
    { key: "__contact_lender", label: "Lender / person providing loan" },
    { key: "__contact_loanOfficer", label: "Bank / loan officer to call" },
    { key: "__contact_guarantor", label: "Guarantor / co-borrower" },
    { key: "__contact_collateralOwner", label: "Collateral property owner" },
    { key: "__contact_valuator", label: "Valuer / technical agent" }
  ],
  "JV / JDA / JD": [
    { key: "__contact_landowner", label: "Landowner / owner representative" },
    { key: "__contact_developer", label: "Developer / JV partner" },
    { key: "__contact_broker", label: "Broker / facilitator" },
    { key: "__contact_legalCounsel", label: "Lawyer / drafting counsel" }
  ],
  "SR Rate Settlement": [
    { key: "__contact_client", label: "Client / instructing party" },
    { key: "__contact_counterparty", label: "Settlement counterparty" },
    { key: "__contact_mediator", label: "Mediator / facilitator" },
    { key: "__contact_settlementOfficer", label: "Settlement / accounts officer" }
  ],
  "Agricultural Land": [
    { key: "__contact_owner", label: "Landowner" },
    { key: "__contact_buyer", label: "Buyer / investor" },
    { key: "__contact_broker", label: "Broker / local representative" },
    { key: "__contact_legalCounsel", label: "Lawyer / title diligence" }
  ],
  "Commercial Land": [
    { key: "__contact_owner", label: "Property owner" },
    { key: "__contact_buyerTenant", label: "Buyer / tenant / occupier" },
    { key: "__contact_broker", label: "Broker / leasing agent" },
    { key: "__contact_legalCounsel", label: "Lawyer / title diligence" }
  ],
  "Sharing Property": [
    { key: "__contact_currentOwner", label: "Current owner / transferor" },
    { key: "__contact_incomingOwner", label: "Incoming owner / recipient" },
    { key: "__contact_coOwner", label: "Co-owner / shareholder" },
    { key: "__contact_lender", label: "Lender / mortgagee" },
    { key: "__contact_legalCounsel", label: "Lawyer / conveyance" },
    { key: "__contact_witness", label: "Witness / other party" }
  ],
  "Startup": [
    { key: "__contact_founder", label: "Founder / promoter" },
    { key: "__contact_investor", label: "Investor" },
    { key: "__contact_leadInvestor", label: "Lead investor / fund" },
    { key: "__contact_advisor", label: "Advisor / mentor" }
  ],
  "Equity": [
    { key: "__contact_issuer", label: "Issuer / company representative" },
    { key: "__contact_investor", label: "Investor / shareholder" },
    { key: "__contact_brokerCustodian", label: "Broker / custodian" },
    { key: "__contact_advisor", label: "Advisor" }
  ],
  "Unsecured Company Loan": [
    { key: "__contact_borrower", label: "Borrowing company representative" },
    { key: "__contact_lender", label: "Lender / loan provider" },
    { key: "__contact_loanOfficer", label: "Loan officer to call" },
    { key: "__contact_guarantor", label: "Guarantor / security provider" }
  ],
  "Personal Loan": [
    { key: "__contact_borrower", label: "Borrower" },
    { key: "__contact_lender", label: "Lender / loan provider" },
    { key: "__contact_loanOfficer", label: "Loan officer to call" },
    { key: "__contact_guarantor", label: "Guarantor / co-borrower" }
  ],
  "Housing Loan": [
    { key: "__contact_borrower", label: "Borrower / applicant" },
    { key: "__contact_lender", label: "Bank / housing lender contact" },
    { key: "__contact_loanOfficer", label: "Loan officer to call" },
    { key: "__contact_guarantor", label: "Co-borrower / guarantor" },
    { key: "__contact_collateralOwner", label: "Collateral property owner" }
  ],
  "House Purchase": [
    { key: "__contact_buyer", label: "Buyer / purchaser" },
    { key: "__contact_seller", label: "Seller" },
    { key: "__contact_broker", label: "Broker / agent" },
    { key: "__contact_legalCounsel", label: "Lawyer / conveyance" }
  ],
  "Litigation": [
    { key: "__contact_client", label: "Client / party represented" },
    { key: "__contact_advocate", label: "Advocate / counsel" },
    { key: "__contact_opposingParty", label: "Opposing party / counsel" },
    { key: "__contact_mediator", label: "Mediator / court-appointed contact" }
  ],
  "Fund & Portfolio Management": [
    { key: "__contact_fundManager", label: "Fund / portfolio manager" },
    { key: "__contact_administrator", label: "Fund administrator" },
    { key: "__contact_custodian", label: "Custodian / bank" },
    { key: "__contact_auditor", label: "Auditor / accountant" },
    { key: "__contact_investor", label: "Investor / LP contact" }
  ],
  "Investor Relations": [
    { key: "__contact_investor", label: "Investor / LP" },
    { key: "__contact_relationshipManager", label: "Relationship manager" },
    { key: "__contact_advisor", label: "Investor advisor" },
    { key: "__contact_compliance", label: "KYC / compliance contact" }
  ],
  "Compliance & KYC": [
    { key: "__contact_counterparty", label: "Customer / counterparty" },
    { key: "__contact_beneficialOwner", label: "Beneficial owner contact" },
    { key: "__contact_reviewer", label: "Compliance reviewer" },
    { key: "__contact_provider", label: "KYC / due-diligence provider" }
  ]
};
const uid = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, character => {
    const random = Math.random() * 16 | 0;
    return (character === "x" ? random : (random & 0x3 | 0x8)).toString(16);
  });
};
const storageKey = (key: string): string => {
  if (!key.startsWith("estateflow.")) return key;
  try {
    const companyId = localStorage.getItem("axivestra.activeCompanyId");
    if (companyId) return `axivestra.company.${companyId}.${key}`;
    const personalUserId = localStorage.getItem("axivestra.activePersonalUserId");
    return personalUserId ? personalStorageKey(personalUserId, key) : key;
  } catch { return key; }
};
const load = <T,>(key: string, fallback: T): T => {
  try { const value = localStorage.getItem(storageKey(key)); return value ? JSON.parse(value) as T : fallback; }
  catch { return fallback; }
};
const saveLocal = (key: string, value: unknown) => {
  try { localStorage.setItem(storageKey(key), JSON.stringify(value)); } catch { /* browser quota errors are handled by explicit backups */ }
};
const localDateInputValue = () => {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, "0"), String(now.getDate()).padStart(2, "0")].join("-");
};

type SyncSnapshot = DeviceSyncSnapshot;
type DeviceSyncReply = {
  ok?: boolean;
  conflict?: boolean;
  status?: number;
  error?: string;
  token?: string;
  revision?: number;
  updatedAt?: string;
  snapshot?: Partial<DeviceSyncSnapshot>;
};

function normalizeTrustedPcHost(value: string): string | null {
  try {
    const parsed = new URL(value);
    if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash || parsed.pathname !== "/") return null;
    const hostname = parsed.hostname.toLowerCase();
    const privateIp = /^10\./.test(hostname) || /^192\.168\./.test(hostname)
      || /^172\.(1[6-9]|2\d|3[01])\./.test(hostname);
    const localName = hostname.endsWith(".local");
    // The pairing token must never be sent to an arbitrary website.
    if (!privateIp && !localName) return null;
    return parsed.origin;
  } catch { return null; }
}

async function requestPcPair(host: string, pairCode: string): Promise<{ ok?: boolean; token?: string; error?: string }> {
  const url = host.replace(/\/+$/, "") + "/api/pair";
  if (Capacitor.getPlatform() === "android") {
    const response = await CapacitorHttp.post({ url, headers: { "Content-Type": "application/json" }, data: { pairCode } });
    let data: { ok?: boolean; token?: string; error?: string } = {};
    if (response.data && typeof response.data === "object") data = response.data as typeof data;
    else if (typeof response.data === "string") { try { data = JSON.parse(response.data) as typeof data; } catch {} }
    if (response.status < 200 || response.status >= 300 || data.ok !== true || !data.token) {
      throw new Error(data.error || "Could not pair with the Windows PC.");
    }
    return data;
  }
  const response = await fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pairCode })
  });
  let data: { ok?: boolean; token?: string; error?: string } = {};
  try { data = await response.json() as typeof data; } catch {}
  if (!response.ok || data.ok !== true || !data.token) throw new Error(data.error || "Could not pair with the Windows PC.");
  return data;
}

async function requestPcUnpair(host: string, token: string): Promise<void> {
  const url = host.replace(/\/+$/, "") + "/api/unpair";
  if (Capacitor.getPlatform() === "android") {
    const response = await CapacitorHttp.post({ url, headers: { "Content-Type": "application/json", "X-EstateFlow-Token": token }, data: {} });
    if (response.status < 200 || response.status >= 300) throw new Error("The PC did not confirm unlinking.");
    return;
  }
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "X-EstateFlow-Token": token }, body: "{}" });
  if (!response.ok) throw new Error("The PC did not confirm unlinking.");
}

type CompanionApiReply = {
  ok?: boolean; error?: string; documents?: Array<Record<string, unknown>>;
  id?: string; companyId?: string; deletedAt?: string;
  record?: Record<string, unknown>; base64?: string; sha256?: string; updatedAt?: string;
};

async function requestPcCompanionApi(
  host: string, token: string, route: string, method: "GET" | "POST",
  body?: Record<string, unknown>
): Promise<CompanionApiReply> {
  const url = host.replace(/\/+$/, "") + route;
  const headers = { "Content-Type": "application/json", "X-EstateFlow-Token": token };
  if (Capacitor.getPlatform() === "android") {
    const response = method === "GET"
      ? await CapacitorHttp.get({ url, headers })
      : await CapacitorHttp.post({ url, headers, data: body || {} });
    let data: CompanionApiReply = {};
    if (response.data && typeof response.data === "object") data = response.data as CompanionApiReply;
    else if (typeof response.data === "string") { try { data = JSON.parse(response.data) as CompanionApiReply; } catch {} }
    if (response.status < 200 || response.status >= 300 || data.ok === false) {
      throw new Error(data.error || "The Windows companion request failed.");
    }
    return data;
  }
  const response = await fetch(url, {
    method, headers, body: method === "POST" ? JSON.stringify(body || {}) : undefined
  });
  let data: CompanionApiReply = {};
  try { data = await response.json() as CompanionApiReply; } catch {}
  if (!response.ok || data.ok === false) throw new Error(data.error || "The Windows companion request failed.");
  return data;
}

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const chunkSize = 0x8000;
  let binary = "";
  for (let start = 0; start < bytes.length; start += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(start, Math.min(start + chunkSize, bytes.length)));
  }
  return btoa(binary);
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return new Blob([bytes], { type: mimeType || "application/octet-stream" });
}

async function readBrowserFileText(file: File): Promise<string> {
  if (typeof file.text === "function") {
    try { return await file.text(); } catch { /* Fall through to FileReader for older mobile WebViews. */ }
  }
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error || new Error("Could not read the selected file."));
    reader.onload = () => typeof reader.result === "string"
      ? resolve(reader.result)
      : reject(new Error("The selected file could not be decoded as text."));
    reader.readAsText(file);
  });
}

async function requestPcSync(host: string, token: string, method: "GET" | "POST", body?: Record<string, unknown>): Promise<DeviceSyncReply> {
  const url = host.replace(/\/+$/, "") + "/api/data-sync";
  const headers = { "Content-Type": "application/json", "X-EstateFlow-Token": token };
  if (Capacitor.getPlatform() === "android") {
    const response = method === "GET"
      ? await CapacitorHttp.get({ url, headers })
      : await CapacitorHttp.post({ url, headers, data: body || {} });
    let data: DeviceSyncReply = {};
    if (response.data && typeof response.data === "object") data = response.data as DeviceSyncReply;
    else if (typeof response.data === "string") {
      try { data = JSON.parse(response.data) as DeviceSyncReply; } catch {}
    }
    if (response.status === 409) return { ...data, status: response.status, conflict: true };
    if (response.status < 200 || response.status >= 300 || data.ok === false) {
      throw new Error(data.error || "Could not connect to the Windows PC.");
    }
    return { ...data, status: response.status };
  }
  const response = await fetch(url, {
    method,
    headers,
    body: method === "POST" ? JSON.stringify(body || {}) : undefined
  });
  let data: DeviceSyncReply = {};
  try { data = await response.json() as DeviceSyncReply; } catch {}
  if (response.status === 409) return { ...data, status: response.status, conflict: true };
  if (!response.ok || data.ok === false) throw new Error(data.error || "Could not connect to the Windows PC.");
  return { ...data, status: response.status };
}


type AppProps = { company?: WorkspaceCompany; userId?: string; personalUserId?: string; email?: string; onSignOut?: () => void; onSwitchCompany?: () => void };

export default function App({ company, userId, personalUserId, onSignOut, onSwitchCompany }: AppProps = {}) {
  const [active, setActive] = useState<Section>("Overview");
  const [recentSections, setRecentSections] = useState<string[]>(() => {
    const stored = load<unknown>("estateflow.recentSections", []);
    return Array.isArray(stored) ? stored.filter((item): item is string => typeof item === "string").slice(0, 8) : [];
  });
  const [customModules, setCustomModules] = useState<CustomModuleDefinition[]>(() => normalizeCustomModules(load("estateflow.customModules", [])));
  const [customModuleBuilderOpen, setCustomModuleBuilderOpen] = useState(false);
  const [editingCustomModule, setEditingCustomModule] = useState<CustomModuleDefinition | null>(null);
  const modules = useMemo(() => [...standardModules, ...customModules.map(item => ({ ...item, icon: FolderPlus }))], [customModules]);
  const recentWorkspaceNames = useMemo(() => {
    const available = new Set([...navigation.map(item => item.name), ...modules.map(item => item.name)]);
    return recentSections.filter(name => available.has(name) && name !== "Overview" && name !== "Settings").slice(0, 5);
  }, [recentSections, modules]);
  useEffect(() => { saveLocal("estateflow.recentSections", recentSections); }, [recentSections]);
  const moduleFieldsFor = (name: string): ModuleField[] => moduleFields[name] || customModules.find(item => item.name === name)?.fields || [];
  const [experienceSettings, setExperienceSettings] = useState<UIExperienceSettings>(() => loadUIExperienceSettings());
  useEffect(() => {
    applyUIExperienceSettings(experienceSettings);
    try { window.localStorage.setItem("axivestra.ui-experience.v1", JSON.stringify(experienceSettings)); } catch { /* Preference storage may be unavailable in restricted contexts. */ }
  }, [experienceSettings]);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [topbarCompact, setTopbarCompact] = useState(false);
  useEffect(() => {
    const updateTopbarDensity = () => setTopbarCompact(window.scrollY > 28);
    window.addEventListener("scroll", updateTopbarDensity, { passive: true });
    updateTopbarDensity();
    return () => window.removeEventListener("scroll", updateTopbarDensity);
  }, []);
  const mobileMenuToggleRef = useRef<HTMLButtonElement | null>(null);
  const mobileMenuWasOpenRef = useRef(false);
  const globalSearchRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState("");
  const [moduleDirectoryQuery, setModuleDirectoryQuery] = useState("");
  const [moduleCategory, setModuleCategory] = useState("All");
  const [showAllModuleCards, setShowAllModuleCards] = useState(false);
  const [workspaceExplorerQuery, setWorkspaceExplorerQuery] = useState("");
  const [workspaceExplorerCategory, setWorkspaceExplorerCategory] = useState("All");
  const [contactRoleFilters, setContactRoleFilters] = useState<string[]>([]);
  const [contactProfessionFilter, setContactProfessionFilter] = useState("");
  const [contactCompanyFilter, setContactCompanyFilter] = useState("");
  const contactImportInputRef = useRef<HTMLInputElement>(null);
  const [contactImportBusy, setContactImportBusy] = useState(false);
  const [rangeSort, setRangeSort] = useState<"best" | "price-low" | "price-high" | "area-low" | "area-high">("best");
  const [properties, setProperties] = useState<PropertyRecord[]>(() => normalizeWorkspaceModuleRecords(load("estateflow.properties", [])) as PropertyRecord[]);
  const propertiesByModule = useMemo(() => groupWorkspaceRecordsByModule(properties) as Map<string, PropertyRecord[]>, [properties]);
  const moduleRecordsFor = (name: string): PropertyRecord[] => propertiesByModule.get(name) || [];
  const moduleRecordCount = (name: string): number => moduleRecordsFor(name).length;
  const [contacts, setContacts] = useState<ContactRecord[]>(() => load("estateflow.contacts", []));
  const [savedWhatsAppGroups, setSavedWhatsAppGroups] = useState<SavedWhatsAppGroup[]>(() => load("estateflow.whatsappGroups", []));
  // Mutable references let background cache restoration merge with the latest records, never an initial render snapshot.
  const contactsRef = useRef(contacts);
  contactsRef.current = contacts;
  const contactIdRemapRef = useRef<Record<string, string>>({});
  const savedWhatsAppGroupsRef = useRef(savedWhatsAppGroups);
  savedWhatsAppGroupsRef.current = savedWhatsAppGroups;
  const [tasks, setTasks] = useState<TaskRecord[]>(() => load("estateflow.tasks", []));
  const [financials, setFinancials] = useState<FinancialRecord[]>(() => load("estateflow.financials", []));
  const [riskRecords, setRiskRecords] = useState<RiskRecord[]>(() => load("estateflow.risks", []));
  const [approvalRequests, setApprovalRequests] = useState<ApprovalRequest[]>(() => load("estateflow.approvals", []));
  const [capitalIntelligenceRecords, setCapitalIntelligenceRecords] = useState<CapitalIntelligenceCollectionRecord[]>(() => load("estateflow.capitalIntelligence", []));
  const [showRiskForm, setShowRiskForm] = useState(false);
  const [showApprovalForm, setShowApprovalForm] = useState(false);
  const [showFinancialForm, setShowFinancialForm] = useState(false);
  const [editingFinancial, setEditingFinancial] = useState<FinancialRecord | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [documentCategory, setDocumentCategory] = useState("Sale deed");
  const [documentProperty, setDocumentProperty] = useState("");
  const [documentExpiry, setDocumentExpiry] = useState("");
  const [documentNotes, setDocumentNotes] = useState("");
  const [uploadingDocument, setUploadingDocument] = useState(false);
  const [documentVaultBusy, setDocumentVaultBusy] = useState(false);
  const [showPropertyForm, setShowPropertyForm] = useState(false);
  const [showContactForm, setShowContactForm] = useState(false);
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [showFollowUpForm, setShowFollowUpForm] = useState(false);
  const [editingFollowUp, setEditingFollowUp] = useState<{ record: PropertyRecord; entry: FollowUpEntry } | null>(null);
  const [followUpDefault, setFollowUpDefault] = useState<{ propertyId?: string; contactId?: string } | null>(null);
  const [followUpPrefillDescription, setFollowUpPrefillDescription] = useState("");
  const [followUpPrefillNotes, setFollowUpPrefillNotes] = useState("");
  const [followUpPrefillDate, setFollowUpPrefillDate] = useState("");
  const [nextFollowUpPrompt, setNextFollowUpPrompt] = useState<{ record: PropertyRecord; contactId?: string; description: string; notes: string } | null>(null);
  const [followUpRegistryView, setFollowUpRegistryView] = useState<"All"|"Today"|"Overdue"|"Upcoming"|"Completed">("All");
  const [editingProperty, setEditingProperty] = useState<PropertyRecord | null>(null);
  const [editingContact, setEditingContact] = useState<ContactRecord | null>(null);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);
  const [taskPrefill, setTaskPrefill] = useState<Partial<TaskRecord> | null>(null);
  const [whatsAppPrefill, setWhatsAppPrefill] = useState<{ contactId?: string; propertyId?: string; taskId?: string; taskTitle?: string } | null>(null);
  const [whatsAppLocationPrefill, setWhatsAppLocationPrefill] = useState<SelectedRecordLocation | null>(null);
  const [waCompanionRevision, setWaCompanionRevision] = useState(0);
  const [hostedWhatsAppHubUrl, setHostedWhatsAppHubUrl] = useState(() => { try { return localStorage.getItem("estateflow.whatsapp.hubHost") || ""; } catch { return ""; } });
  const [hostedWhatsAppHubToken, setHostedWhatsAppHubToken] = useState(() => { try { return localStorage.getItem("estateflow.whatsapp.hubToken") || ""; } catch { return ""; } });
  const [hostedWhatsAppHubNotice, setHostedWhatsAppHubNotice] = useState("");
  const [documentContact, setDocumentContact] = useState("");
  const [notice, setNotice] = useState("");
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>(() => load("estateflow.auditEvents", []));
  const auditSnapshot = useRef<Record<string, Array<{ id: string; fingerprint: string; label: string }>> | null>(null);
  const cloudPreviousRef = useRef<Record<string, Set<string>> | null>(null);
  const cloudSyncSequenceRef = useRef(0);
  const cloudSyncInFlightRef = useRef(false);
  const cloudSyncPendingRef = useRef<(() => void) | null>(null);
  const cloudSyncRunRef = useRef<((manual?: boolean) => Promise<void>) | null>(null);
  const [cloudSyncBusy, setCloudSyncBusy] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState("");
  const [cloudLastSyncedAt, setCloudLastSyncedAt] = useState("");
  const documentSyncInFlightRef = useRef(false);
  const documentSyncRunRef = useRef<(() => Promise<void>) | null>(null);
  const [syncHost, setSyncHost] = useState(() => load("axivestra.syncHost", ""));
  const [syncToken, setSyncToken] = useState(() => load("axivestra.syncToken", ""));
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncStatus, setSyncStatus] = useState("");
  const [deviceSyncQr, setDeviceSyncQr] = useState("");
  const deviceSyncBusyRef = useRef(false);
  const deviceSyncPendingRef = useRef<(() => void) | null>(null);
  const deviceSyncRunRef = useRef<((manual?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && mobileMenu) {
        event.preventDefault();
        setMobileMenu(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenu]);

  useEffect(() => {
    if (mobileMenuWasOpenRef.current && !mobileMenu) {
      mobileMenuToggleRef.current?.focus();
    }
    mobileMenuWasOpenRef.current = mobileMenu;
  }, [mobileMenu]);

  // Local-first mode keeps the existing estateflow.* browser keys for backward compatibility.

  useEffect(() => {
    let cancelled = false;
    const activeCompanyId = company?.id || "";
    void localDb.documents.orderBy("createdAt").reverse().toArray().then(async saved => {
      const remap = contactIdRemapRef.current;
      const scoped = saved.filter(record => (record.companyId || "") === activeCompanyId);
      const updated = scoped.filter(record => record.contactId && remap[record.contactId]).map(record => ({
        ...record, contactId: remap[record.contactId!]
      }));
      if (updated.length) await localDb.documents.bulkPut(updated);
      if (!cancelled) setDocuments(scoped.map(({ file: _file, ...record }) => ({
        ...record, contactId: record.contactId ? (remap[record.contactId] || record.contactId) : record.contactId
      })));
    }).catch(error => {
      if (!cancelled) setNotice("Local document vault could not be opened: " + (error instanceof Error ? error.message : String(error)));
    });
    return () => { cancelled = true; };
  }, [company?.id]);

  useEffect(() => {
    saveLocal("estateflow.properties", properties);
  }, [properties]);

  useEffect(() => {
    saveLocal("estateflow.contacts", contacts);
  }, [contacts]);
  useEffect(() => {
    saveLocal("estateflow.whatsappGroups", savedWhatsAppGroups);
  }, [savedWhatsAppGroups]);

  useEffect(() => {
    saveLocal("estateflow.tasks", tasks);
  }, [tasks]);

  useEffect(() => {
    saveLocal("estateflow.financials", financials);
  }, [financials]);
  useEffect(() => {
    saveLocal("estateflow.risks", riskRecords);
  }, [riskRecords]);
  useEffect(() => {
    saveLocal("estateflow.approvals", approvalRequests);
  }, [approvalRequests]);

  useEffect(() => {
    saveLocal("estateflow.capitalIntelligence", capitalIntelligenceRecords);
  }, [capitalIntelligenceRecords]);

  useEffect(() => {
    saveLocal("estateflow.customModules", customModules);
  }, [customModules]);

  // Local audit trail: record entity-level changes without copying private field values into the log.
  useEffect(() => {
    saveLocal("estateflow.auditEvents", auditEvents);
  }, [auditEvents]);

  // In authenticated company mode, reconcile this device with the company-scoped cloud records.
  // A debounced write follows edits; a 30-second pull also discovers changes from other devices.
  // Documents and WhatsApp linked-device credentials remain device-local.
  useEffect(() => {
    if ((!company && !personalUserId) || !userId || !supabase) return;
    let disposed = false;
    const workspaceLastSyncKey = company
      ? `axivestra.company.${company.id}.estateflow.lastCloudSync`
      : personalStorageKey(personalUserId!, "estateflow.lastCloudSync");
    const cachedCloudSync = localStorage.getItem(workspaceLastSyncKey) || "";
    setCloudLastSyncedAt(cachedCloudSync);
    const runSync = async (manual = false) => {
      if (disposed) return;
      if (manual) { setCloudSyncBusy(true); setCloudSyncStatus(company ? "Syncing company data…" : "Syncing personal data…"); }
      // Coalesce edits that occur while a previous cloud sync is in flight. Keep the
      // newest effect's callback so a stale snapshot cannot suppress the latest sync.
      if (cloudSyncInFlightRef.current) {
        cloudSyncPendingRef.current = () => { if (!disposed) void runSync(); };
        return;
      }
      const sequence = ++cloudSyncSequenceRef.current;
      cloudSyncInFlightRef.current = true;
      const collections: WorkspaceCollections = {
        properties: properties as WorkspaceCollections["properties"],
        contacts: contacts as WorkspaceCollections["contacts"],
        whatsappGroups: savedWhatsAppGroups as WorkspaceCollections["whatsappGroups"],
        tasks: tasks as WorkspaceCollections["tasks"],
        financials: financials as WorkspaceCollections["financials"],
        riskRecords: riskRecords as WorkspaceCollections["riskRecords"],
        approvalRequests: approvalRequests as WorkspaceCollections["approvalRequests"],
        auditEvents: auditEvents as WorkspaceCollections["auditEvents"],
        capitalIntelligence: capitalIntelligenceRecords as WorkspaceCollections["capitalIntelligence"],
        customModules: customModules as WorkspaceCollections["customModules"]
      };
      const currentKeys: Record<string, Set<string>> = {
        property: new Set(properties.map(record => record.id)),
        contact: new Set(contacts.map(record => record.id)),
        whatsapp_group: new Set(savedWhatsAppGroups.map(record => record.id)),
        task: new Set(tasks.map(record => record.id)),
        financial: new Set(financials.map(record => record.id)),
        risk: new Set(riskRecords.map(record => record.id)),
        approval: new Set(approvalRequests.map(record => record.id)),
        audit_event: new Set(auditEvents.map(record => record.id)),
        capital_intelligence: new Set(capitalIntelligenceRecords.map(record => record.id)),
        custom_module: new Set(customModules.map(record => record.id))
      };
      try {
        const previousKeys = cloudPreviousRef.current;
        const deleted: Array<{ recordType: string; recordKey: string }> = [];
        if (previousKeys) {
          for (const [recordType, ids] of Object.entries(previousKeys)) {
            for (const id of ids) if (!currentKeys[recordType]?.has(id)) deleted.push({ recordType, recordKey: id });
          }
        }
        if (deleted.length && company) await softDeleteCompanyRecords(company, userId, deleted);
        const synced = company
          ? await syncCompanyWorkspace(company, userId, collections)
          : await syncPersonalWorkspace(personalUserId!, collections);
        if (disposed || cloudSyncSequenceRef.current !== sequence) return;

        const syncedProperties = normalizeWorkspaceModuleRecords(synced.properties as PropertyRecord[]) as PropertyRecord[];
        if (JSON.stringify(collections.properties) !== JSON.stringify(syncedProperties)) setProperties(syncedProperties);
        if (JSON.stringify(collections.contacts) !== JSON.stringify(synced.contacts)) setContacts(synced.contacts as ContactRecord[]);
        if (JSON.stringify(collections.whatsappGroups) !== JSON.stringify(synced.whatsappGroups)) setSavedWhatsAppGroups(synced.whatsappGroups as SavedWhatsAppGroup[]);
        if (JSON.stringify(collections.tasks) !== JSON.stringify(synced.tasks)) setTasks(synced.tasks as TaskRecord[]);
        if (JSON.stringify(collections.financials) !== JSON.stringify(synced.financials)) setFinancials(synced.financials as FinancialRecord[]);
        if (JSON.stringify(collections.riskRecords) !== JSON.stringify(synced.riskRecords)) setRiskRecords(synced.riskRecords as RiskRecord[]);
        if (JSON.stringify(collections.approvalRequests) !== JSON.stringify(synced.approvalRequests)) setApprovalRequests(synced.approvalRequests as ApprovalRequest[]);
        if (JSON.stringify(collections.auditEvents) !== JSON.stringify(synced.auditEvents)) setAuditEvents(synced.auditEvents as AuditEvent[]);
        if (JSON.stringify(collections.capitalIntelligence) !== JSON.stringify(synced.capitalIntelligence)) setCapitalIntelligenceRecords(synced.capitalIntelligence as CapitalIntelligenceCollectionRecord[]);
        if (JSON.stringify(collections.customModules) !== JSON.stringify(synced.customModules)) setCustomModules(normalizeCustomModules(synced.customModules));
        cloudPreviousRef.current = {
          property: new Set(synced.properties.map(record => record.id)),
          contact: new Set(synced.contacts.map(record => record.id)),
          whatsapp_group: new Set(synced.whatsappGroups.map(record => record.id)),
          task: new Set(synced.tasks.map(record => record.id)),
          financial: new Set(synced.financials.map(record => record.id)),
          risk: new Set(synced.riskRecords.map(record => record.id)),
          approval: new Set(synced.approvalRequests.map(record => record.id)),
          audit_event: new Set(synced.auditEvents.map(record => record.id)),
          capital_intelligence: new Set(synced.capitalIntelligence.map(record => record.id)),
          custom_module: new Set((synced.customModules || []).map(record => record.id))
        };
        const syncedAt = new Date().toISOString();
        localStorage.setItem(workspaceLastSyncKey, syncedAt);
        setCloudLastSyncedAt(syncedAt);
        setCloudSyncStatus("Up to date · " + new Date(syncedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }));
      } catch (error) {
        if (!disposed && cloudSyncSequenceRef.current === sequence) {
          const message = error instanceof Error ? error.message : String(error);
          setCloudSyncStatus("Sync needs attention · " + message);
          setNotice("Cloud sync needs attention. Your local copy remains on this device. " + message);
        }
      } finally {
        cloudSyncInFlightRef.current = false;
        if (manual) setCloudSyncBusy(false);
        const pendingSync = cloudSyncPendingRef.current;
        cloudSyncPendingRef.current = null;
        if (pendingSync) window.setTimeout(pendingSync, 0);
      }
    };

    cloudSyncRunRef.current = runSync;
    const debounce = window.setTimeout(() => { void runSync(); }, 900);
    const interval = window.setInterval(() => { void runSync(); }, 30000);
    return () => {
      disposed = true;
      cloudSyncSequenceRef.current += 1;
      if (cloudSyncRunRef.current === runSync) cloudSyncRunRef.current = null;
      window.clearTimeout(debounce);
      window.clearInterval(interval);
    };
  }, [company?.id, company?.role, personalUserId, userId, properties, contacts, savedWhatsAppGroups, tasks, financials, riskRecords, approvalRequests, auditEvents, capitalIntelligenceRecords, customModules]);

  // Windows publishes a local pairing QR. The Android app scans it once, then both
  // clients keep this shared snapshot synchronized automatically while they are connected.
  useEffect(() => {
    const desktopApi = window.estateflowWhatsApp;
    if (!desktopApi?.getBridgeInfo) return;
    let active = true;
    void desktopApi.getBridgeInfo().then(async info => {
      const urls = (info.urls || []).map(normalizeTrustedPcHost).filter((value): value is string => Boolean(value));
      if (!urls.length || !info.pairCode) {
        if (active) setSyncStatus("Connect the Windows PC and phone to the same Wi-Fi to link them.");
        return;
      }
      const qrText = JSON.stringify({ app: "AXIVESTRA", type: "device-sync", version: 1, urls, pairCode: info.pairCode, expiresAt: info.pairExpiresAt });
      const dataUrl = await QRCode.toDataURL(qrText, { width: 260, margin: 2, errorCorrectionLevel: "M" });
      if (active) setDeviceSyncQr(dataUrl);
    }).catch(error => {
      if (active) setSyncStatus("Phone sync is unavailable: " + (error instanceof Error ? error.message : String(error)));
    });
    const refreshCode = window.setInterval(() => {
      if (!active) return;
      void desktopApi.getBridgeInfo?.().then(async info => {
        if (!info) return;
        const urls = (info.urls || []).map(normalizeTrustedPcHost).filter((value): value is string => Boolean(value));
        if (!urls.length || !info.pairCode || !active) return;
        const qrText = JSON.stringify({ app: "AXIVESTRA", type: "device-sync", version: 1, urls, pairCode: info.pairCode, expiresAt: info.pairExpiresAt });
        const dataUrl = await QRCode.toDataURL(qrText, { width: 260, margin: 2, errorCorrectionLevel: "M" });
        if (active) setDeviceSyncQr(dataUrl);
      }).catch(() => {});
    }, 60000);
    return () => { active = false; window.clearInterval(refreshCode); };
  }, [company?.id]);

  useEffect(() => {
    if (company || personalUserId) return;
    const desktopApi = window.estateflowWhatsApp;
    const desktopTransport = Boolean(desktopApi?.getDataSync && desktopApi?.saveDataSync);
    const phoneTransport = !desktopTransport && Boolean(syncHost.trim() && syncToken.trim());
    if (!desktopTransport && !phoneTransport) return;

    let disposed = false;
    const localSnapshot: SyncSnapshot = {
      properties, contacts, whatsappGroups: savedWhatsAppGroups, tasks, financials,
      riskRecords, approvalRequests, auditEvents, capitalIntelligence: capitalIntelligenceRecords, customModules
    };
    const applySnapshot = (snapshot: Partial<SyncSnapshot>) => {
      const snapshotProperties = normalizeWorkspaceModuleRecords((snapshot.properties || []) as PropertyRecord[]) as PropertyRecord[];
      setProperties(current => JSON.stringify(current) === JSON.stringify(snapshotProperties) ? current : snapshotProperties);
      setContacts(current => JSON.stringify(current) === JSON.stringify(snapshot.contacts || []) ? current : (snapshot.contacts || []) as ContactRecord[]);
      setSavedWhatsAppGroups(current => JSON.stringify(current) === JSON.stringify(snapshot.whatsappGroups || []) ? current : (snapshot.whatsappGroups || []) as SavedWhatsAppGroup[]);
      setTasks(current => JSON.stringify(current) === JSON.stringify(snapshot.tasks || []) ? current : (snapshot.tasks || []) as TaskRecord[]);
      setFinancials(current => JSON.stringify(current) === JSON.stringify(snapshot.financials || []) ? current : (snapshot.financials || []) as FinancialRecord[]);
      setRiskRecords(current => JSON.stringify(current) === JSON.stringify(snapshot.riskRecords || []) ? current : (snapshot.riskRecords || []) as RiskRecord[]);
      setApprovalRequests(current => JSON.stringify(current) === JSON.stringify(snapshot.approvalRequests || []) ? current : (snapshot.approvalRequests || []) as ApprovalRequest[]);
      setAuditEvents(current => JSON.stringify(current) === JSON.stringify(snapshot.auditEvents || []) ? current : (snapshot.auditEvents || []) as AuditEvent[]);
      setCapitalIntelligenceRecords(current => JSON.stringify(current) === JSON.stringify(snapshot.capitalIntelligence || []) ? current : (snapshot.capitalIntelligence || []) as CapitalIntelligenceCollectionRecord[]);
      setCustomModules(current => JSON.stringify(current) === JSON.stringify(snapshot.customModules || []) ? current : normalizeCustomModules(snapshot.customModules));
    };
    const readRemote = async (): Promise<DeviceSyncReply> => {
      if (desktopTransport && desktopApi?.getDataSync) return await desktopApi.getDataSync();
      return requestPcSync(syncHost.trim(), syncToken.trim(), "GET");
    };
    const writeRemote = async (revision: number, snapshot: DeviceSyncSnapshot): Promise<DeviceSyncReply> => {
      if (desktopTransport && desktopApi?.saveDataSync) return await desktopApi.saveDataSync(revision, snapshot);
      return requestPcSync(syncHost.trim(), syncToken.trim(), "POST", { expectedRevision: revision, snapshot: snapshot as unknown as Record<string, unknown> });
    };
    const runSync = async (manual = false) => {
      if (disposed) return;
      if (deviceSyncBusyRef.current) {
        deviceSyncPendingRef.current = () => { if (!disposed) void runSync(manual); };
        return;
      }
      deviceSyncBusyRef.current = true;
      if (manual) setSyncBusy(true);
      try {
        let remote = await readRemote();
        const legacyBaselineKey = "axivestra.deviceSyncBaseline";
        let legacyBaselineValue: unknown = null;
        try { legacyBaselineValue = JSON.parse(localStorage.getItem(legacyBaselineKey) || "null"); } catch {}
        const baselineId = "device-sync:personal";
        const baseline = await loadDeviceSyncBaseline(baselineId, legacyBaselineValue);
        if (legacyBaselineValue) {
          try { localStorage.removeItem(legacyBaselineKey); } catch {}
        }
        let completed = false;
        for (let attempt = 0; attempt < 3; attempt++) {
          if (disposed) return;
          const result = reconcileDeviceSync(localSnapshot, remote.snapshot || {}, baseline);
          if (deviceSyncSnapshotsEqual(result.snapshot, remote.snapshot || {})) {
            await saveDeviceSyncBaseline(baselineId, result.baseline);
            if (!deviceSyncSnapshotsEqual(result.snapshot, localSnapshot)) applySnapshot(result.snapshot);
            completed = true;
            break;
          }
          const saved = await writeRemote(Number(remote.revision || 0), result.snapshot);
          if (saved.conflict) {
            remote = saved;
            continue;
          }
          if (saved.ok === false) throw new Error(saved.error || "The PC did not save the shared data.");
          if (disposed) return;
          await saveDeviceSyncBaseline(baselineId, result.baseline);
          try { localStorage.removeItem(legacyBaselineKey); } catch {}
          applySnapshot(result.snapshot);
          completed = true;
          break;
        }
        if (!completed) throw new Error("The shared data changed on both devices. Tap Sync now to retry.");
        if (!disposed) {
          setSyncStatus(previous => {
            if (!manual && (previous.startsWith("Connected · synced") || previous.startsWith("PC ready · synced"))) return previous;
            const time = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
            return desktopTransport ? "PC ready · synced " + time : "Connected · synced " + time;
          });
        }
      } catch (error) {
        if (!disposed) {
          const message = error instanceof Error ? error.message : String(error);
          setSyncStatus(manual ? "Sync failed: " + message : "Waiting for connection · " + message);
        }
      } finally {
        deviceSyncBusyRef.current = false;
        if (manual) setSyncBusy(false);
        const pending = deviceSyncPendingRef.current;
        deviceSyncPendingRef.current = null;
        if (pending) window.setTimeout(pending, 0);
      }
    };
    deviceSyncRunRef.current = runSync;
    const firstSync = window.setTimeout(() => { void runSync(false); }, 1200);
    const syncInterval = window.setInterval(() => { void runSync(false); }, 60000);
    return () => {
      disposed = true;
      window.clearTimeout(firstSync);
      window.clearInterval(syncInterval);
      if (deviceSyncRunRef.current === runSync) deviceSyncRunRef.current = null;
    };
  }, [company?.id, properties, contacts, savedWhatsAppGroups, tasks, financials, riskRecords, approvalRequests, auditEvents, capitalIntelligenceRecords, customModules, syncHost, syncToken]);

  useEffect(() => {
    let disposed = false;
    const getConnection = async (): Promise<{ host: string; token: string } | null> => {
      const desktopApi = window.estateflowWhatsApp;
      if (desktopApi?.getLocalSyncConnection) {
        const connection = await desktopApi.getLocalSyncConnection();
        return connection?.host && connection?.token ? connection : null;
      }
      return syncHost.trim() && syncToken.trim()
        ? { host: syncHost.trim(), token: syncToken.trim() } : null;
    };

    const runDocumentSync = async () => {
      if (disposed || documentSyncInFlightRef.current) return;
      documentSyncInFlightRef.current = true;
      try {
        const connection = await getConnection();
        if (!connection || disposed) return;
        const companyId = company?.id || "";
        const tombstoneKey = "axivestra.documentTombstones";
        let tombstones: Record<string, { companyId: string; deletedAt: string }> = {};
        try {
          const parsed = JSON.parse(localStorage.getItem(tombstoneKey) || "{}");
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) tombstones = parsed;
        } catch {}
        let remote = await requestPcCompanionApi(
          connection.host, connection.token, "/api/documents?companyId=" + encodeURIComponent(companyId), "GET"
        );
        let remoteRecords = Array.isArray(remote.documents) ? remote.documents : [];
        const remoteById = new Map(remoteRecords
          .filter(row => String(row.companyId || "") === companyId && typeof row.id === "string")
          .map(row => [String(row.id), row]));
        const localRecords = (await localDb.documents.toArray())
          .filter(record => String(record.companyId || "") === companyId);

        // Apply server tombstones first. A deleted file is never resurrected by an offline cache.
        for (const [id, row] of remoteById) {
          if (!row.deletedAt) continue;
          const local = localRecords.find(record => record.id === id);
          if (local) await localDb.documents.delete(id);
          delete tombstones[id];
        }

        // Send device-side deletions to the PC, creating a tombstone even if the upload never completed.
        for (const [id, tombstone] of Object.entries(tombstones)) {
          if (String(tombstone.companyId || "") !== companyId) continue;
          const remoteRow = remoteById.get(id);
          if (!remoteRow || !remoteRow.deletedAt) {
            const deleted = await requestPcCompanionApi(connection.host, connection.token, "/api/documents/delete", "POST", {
              id, companyId
            });
            remoteById.set(id, { id, companyId, deletedAt: String(deleted.deletedAt || tombstone.deletedAt), updatedAt: String(deleted.deletedAt || tombstone.deletedAt) });
          }
        }

        // Upload new files, and repair a metadata/file-size mismatch without repeating unchanged transfers.
        for (const local of localRecords) {
          if (disposed) return;
          if (tombstones[local.id] || remoteById.get(local.id)?.deletedAt) continue;
          const remoteRow = remoteById.get(local.id);
          if (remoteRow && Number((remoteRow.record as Record<string, unknown> | undefined)?.sizeBytes) === local.sizeBytes) continue;
          if (!local.file || local.file.size !== local.sizeBytes) {
            throw new Error("Document file missing or damaged: " + local.name);
          }
          const base64 = await blobToBase64(local.file);
          await requestPcCompanionApi(connection.host, connection.token, "/api/documents/upload", "POST", {
            record: {
              id: local.id, companyId, propertyId: local.propertyId, property: local.property,
              contactId: local.contactId || "", name: local.name, category: local.category,
              storagePath: local.storagePath, mimeType: local.mimeType, sizeBytes: local.sizeBytes,
              expiresOn: local.expiresOn, notes: local.notes, createdAt: local.createdAt
            },
            base64
          });
        }

        // Download files that exist only on the PC, including their full bytes and metadata.
        remote = await requestPcCompanionApi(connection.host, connection.token, "/api/documents?companyId=" + encodeURIComponent(companyId), "GET");
        remoteRecords = Array.isArray(remote.documents) ? remote.documents : [];
        const latestRemoteById = new Map(remoteRecords
          .filter(row => String(row.companyId || "") === companyId && typeof row.id === "string")
          .map(row => [String(row.id), row]));
        const currentLocal = (await localDb.documents.toArray())
          .filter(record => String(record.companyId || "") === companyId);
        for (const [id, row] of latestRemoteById) {
          if (disposed) return;
          if (row.deletedAt) {
            if (currentLocal.some(record => record.id === id)) await localDb.documents.delete(id);
            delete tombstones[id];
            continue;
          }
          const metadata = row.record as DocumentRecord | null;
          if (!metadata || typeof metadata.id !== "string") continue;
          const current = currentLocal.find(record => record.id === id);
          if (current && current.sizeBytes === metadata.sizeBytes) continue;
          const fetched = await requestPcCompanionApi(
            connection.host, connection.token,
            "/api/documents/file?id=" + encodeURIComponent(id) + "&companyId=" + encodeURIComponent(companyId),
            "GET"
          );
          if (!fetched.base64 || !fetched.record) continue;
          const record = fetched.record as DocumentRecord;
          const file = base64ToBlob(fetched.base64, record.mimeType);
          if (file.size !== record.sizeBytes) throw new Error("Downloaded file failed its size check: " + record.name);
          await localDb.documents.put({ ...record, companyId, file });
        }

        // Remove a tombstone from the local outbox once the server has confirmed it.
        for (const [id, row] of latestRemoteById) if (row.deletedAt) delete tombstones[id];
        localStorage.setItem(tombstoneKey, JSON.stringify(tombstones));
        const refreshed = (await localDb.documents.orderBy("createdAt").reverse().toArray())
          .filter(record => String(record.companyId || "") === companyId)
          .map(({ file: _file, ...record }) => record);
        if (!disposed) {
          setDocuments(previous => JSON.stringify(previous) === JSON.stringify(refreshed) ? previous : refreshed);
        }
      } catch (error) {
        if (!disposed && (error instanceof Error) && !/Could not connect|Failed to fetch|Network request failed/i.test(error.message)) {
          setNotice("Document sync needs attention: " + error.message);
        }
      } finally {
        documentSyncInFlightRef.current = false;
      }
    };
    documentSyncRunRef.current = runDocumentSync;
    const first = window.setTimeout(() => { void runDocumentSync(); }, 1400);
    const interval = window.setInterval(() => { void runDocumentSync(); }, 60000);
    return () => {
      disposed = true;
      window.clearTimeout(first);
      window.clearInterval(interval);
      if (documentSyncRunRef.current === runDocumentSync) documentSyncRunRef.current = null;
    };
  }, [company?.id, syncHost, syncToken, documents.length]);

  useEffect(() => {
    const collections: Record<string, unknown[]> = {
      Property: properties,
      Contact: contacts,
      Task: tasks,
      Financial: financials,
      Risk: riskRecords,
      Approval: approvalRequests
    };
    const snapshot: Record<string, Array<{ id: string; fingerprint: string; label: string }>> = {};
    for (const [entity, rawRecords] of Object.entries(collections)) {
      const records = rawRecords as Array<{ id: string; [key: string]: unknown }>;
      snapshot[entity] = records.map(record => ({
        id: String(record.id),
        fingerprint: JSON.stringify(record),
        label: String(record.title || record.name || record.type || record.module || record.id).slice(0, 160)
      }));
    }
    const previous = auditSnapshot.current;
    auditSnapshot.current = snapshot;
    if (!previous) return;

    const changes: AuditEvent[] = [];
    const now = new Date().toISOString();
    for (const [entity, records] of Object.entries(snapshot)) {
      const before = new Map((previous[entity] || []).map(record => [record.id, record]));
      const after = new Map(records.map(record => [record.id, record]));
      for (const record of records) {
        const prior = before.get(record.id);
        if (!prior) changes.push({ id: uid(), at: now, action: "created", entity, recordId: record.id, label: record.label });
        else if (prior.fingerprint !== record.fingerprint) changes.push({ id: uid(), at: now, action: "updated", entity, recordId: record.id, label: record.label });
      }
      for (const record of previous[entity] || []) {
        if (!after.has(record.id)) changes.push({ id: uid(), at: now, action: "deleted", entity, recordId: record.id, label: record.label });
      }
    }
    if (changes.length) setAuditEvents(current => [...changes.reverse(), ...current].slice(0, 1000));
  }, [properties, contacts, tasks, financials, riskRecords, approvalRequests]);

  const syncWithPc = async () => {
    const run = deviceSyncRunRef.current;
    if (run) await run(true);
    else if (documentSyncRunRef.current) {
      setSyncBusy(true);
      try { await documentSyncRunRef.current(); setSyncStatus("Shared records and documents refreshed."); }
      finally { setSyncBusy(false); }
    } else setSyncStatus("Link this phone to the Windows PC first.");
  };

  const unlinkPc = async () => {
    const host = normalizeTrustedPcHost(syncHost);
    const token = syncToken.trim();
    if (host && token) {
      try { await requestPcUnpair(host, token); }
      catch { setSyncStatus("Could not reach the PC to revoke this phone link. Keep the PC and phone on the same Wi-Fi, then try Unlink again."); return; }
    }
    localStorage.removeItem("axivestra.syncHost");
    localStorage.removeItem("axivestra.syncToken");
    localStorage.removeItem("estateflow.whatsapp.host");
    localStorage.removeItem("estateflow.whatsapp.token");
    localStorage.removeItem("axivestra.deviceSyncBaseline");
    setSyncHost("");
    setSyncToken("");
    setSyncStatus("Phone unlinked.");
    setDeviceSyncQr("");
  };

  const pairWhatsAppPhoneWithPc = async () => {
    const paired = await scanAndPairWithPc();
    if (!paired) return;
    const host = localStorage.getItem("estateflow.whatsapp.host") || "";
    const token = localStorage.getItem("estateflow.whatsapp.token") || "";
    if (host && token) {
      setWaCompanionRevision(value => value + 1);
      setNotice("This phone is securely linked to the Windows AXIVESTRA companion. Device sync, the local document vault and paired-PC AI review can now use this connection.");
    }
  };

  const saveHostedWhatsAppHub = () => {
    try {
      const parsed = new URL(hostedWhatsAppHubUrl.trim());
      if (parsed.protocol !== "https:") throw new Error("Use an HTTPS address for the hosted WhatsApp Hub.");
      if (parsed.username || parsed.password || parsed.search || parsed.hash) throw new Error("Enter only the HTTPS Hub address, without credentials, query parameters or fragments.");
      if (hostedWhatsAppHubToken.trim().length < 32) throw new Error("The Hub bridge token must contain at least 32 characters.");
      const host = parsed.toString().replace(/\/+$/, "");
      localStorage.setItem("estateflow.whatsapp.hubHost", host);
      localStorage.setItem("estateflow.whatsapp.hubToken", hostedWhatsAppHubToken.trim());
      setHostedWhatsAppHubUrl(host);
      setHostedWhatsAppHubToken(hostedWhatsAppHubToken.trim());
      setHostedWhatsAppHubNotice("Hub details saved on this phone. Open WhatsApp Automation and select Hosted Hub · phone only to connect and pair your WhatsApp account.");
      setWaCompanionRevision(value => value + 1);
    } catch (error) {
      setHostedWhatsAppHubNotice(error instanceof Error ? error.message : String(error));
    }
  };

  const removeHostedWhatsAppHub = () => {
    localStorage.removeItem("estateflow.whatsapp.hubHost");
    localStorage.removeItem("estateflow.whatsapp.hubToken");
    setHostedWhatsAppHubUrl("");
    setHostedWhatsAppHubToken("");
    setHostedWhatsAppHubNotice("Hosted Hub details removed from this phone. Your AXIVESTRA account data and optional Windows link are unchanged.");
    setWaCompanionRevision(value => value + 1);
  };

  const scanAndPairWithPc = async (): Promise<boolean> => {
    if (Capacitor.getPlatform() !== "android") {
      setSyncStatus("Open AXIVESTRA on the Android phone to scan the PC code.");
      return false;
    }
    setSyncBusy(true);
    setSyncStatus("Opening scanner…");
    try {
      const scannerModule = await BarcodeScanner.isGoogleBarcodeScannerModuleAvailable();
      if (!scannerModule.available) {
        setSyncStatus("Preparing the QR scanner…");
        await BarcodeScanner.installGoogleBarcodeScannerModule();
      }
      const scanned = await BarcodeScanner.scan({ formats: [BarcodeFormat.QrCode] });
      const raw = scanned.barcodes.find(barcode => barcode.rawValue)?.rawValue || "";
      if (!raw) throw new Error("No AXIVESTRA code was scanned.");
      let payload: { app?: string; type?: string; version?: number; urls?: string[]; pairCode?: string; expiresAt?: number };
      try { payload = JSON.parse(raw) as typeof payload; }
      catch { throw new Error("This is not an AXIVESTRA device-link code."); }
      if (payload.app !== "AXIVESTRA" || payload.type !== "device-sync" || payload.version !== 1
        || !Array.isArray(payload.urls) || !payload.pairCode || payload.pairCode.length < 32
        || !Number.isFinite(payload.expiresAt) || Number(payload.expiresAt) <= Date.now()) {
        throw new Error("This AXIVESTRA link code has expired. Refresh the code on Windows and scan again.");
      }
      let connectedHost = "";
      let connectedToken = "";
      let lastFailure: unknown;
      for (const candidate of payload.urls) {
        const host = normalizeTrustedPcHost(String(candidate || ""));
        if (!host) continue;
        try {
          const paired = await requestPcPair(host, payload.pairCode);
          if (paired.ok && paired.token && paired.token.length >= 32) {
            connectedHost = host;
            connectedToken = paired.token;
            break;
          }
        } catch (error) { lastFailure = error; }
      }
      if (!connectedHost || !connectedToken) {
        throw new Error(lastFailure instanceof Error
          ? lastFailure.message
          : "The PC could not be reached. Keep both devices on the same Wi-Fi and AXIVESTRA running in the Windows tray.");
      }
      // A one-time QR exchanges for a device-only token; the Windows master token is never in the QR.
      localStorage.setItem("axivestra.syncHost", connectedHost);
      localStorage.setItem("axivestra.syncToken", connectedToken);
      localStorage.setItem("estateflow.whatsapp.host", connectedHost);
      localStorage.setItem("estateflow.whatsapp.token", connectedToken);
      localStorage.removeItem("axivestra.deviceSyncBaseline");
      setSyncHost(connectedHost);
      setSyncToken(connectedToken);
      setSyncStatus("Phone linked. Syncing your shared records…");
      return true;
    } catch (error) {
      setSyncStatus(error instanceof Error ? error.message : String(error));
      return false;
    } finally {
      setSyncBusy(false);
    }
  };

  const normalizedSearch = normalizeSearchText(search);
  const rangeSearches = useMemo(() => parsePropertyRangeQueries(search), [search]);
  const rangeSearch = rangeSearches[0] ?? null;
  const filteredModules = rangeSearches.length ? modules : modules.filter(m => normalizeSearchText([m.name,m.group,m.description].join(" ")).includes(normalizedSearch));
  const moduleCategories = Array.from(new Set(modules.map(module => module.group || "Other")));
  const normalizedModuleDirectoryQuery = normalizeSearchText(moduleDirectoryQuery);
  const directoryModules = filteredModules.filter(module =>
    (moduleCategory === "All" || (module.group || "Other") === moduleCategory) &&
    (!normalizedModuleDirectoryQuery || normalizeSearchText([module.name,module.group,module.description].join(" ")).includes(normalizedModuleDirectoryQuery))
  );
  const moduleDirectoryIsFiltered = moduleCategory !== "All" || Boolean(normalizedModuleDirectoryQuery) || Boolean(normalizedSearch);
  const visibleDirectoryModules = showAllModuleCards || moduleDirectoryIsFiltered ? directoryModules : directoryModules.slice(0,6);
  const moduleDirectoryMoreCount = Math.max(0,directoryModules.length-visibleDirectoryModules.length);
  const workspaceExplorerFilteredModules = modules.filter(module =>
    (workspaceExplorerCategory === "All" || (module.group || "Other") === workspaceExplorerCategory) &&
    (!normalizeSearchText(workspaceExplorerQuery) || normalizeSearchText([module.name,module.group,module.description].join(" ")).includes(normalizeSearchText(workspaceExplorerQuery)))
  );
  const totalModuleRecords = modules.reduce((total,module) => total + moduleRecordCount(module.name),0);
  const filteredProperties = useMemo(() => properties.filter(property => {
    if (rangeSearches.length) return rangeSearches.every(range => propertyMatchesRange(property, range));
    const searchableText = [
      property.title, property.module, property.location, property.contact, property.status,
      property.surveyNumber, property.areaValue, property.areaUnit, property.dimensions,
      property.ownershipDetails, property.notes, ...Object.values(property.moduleData ?? {})
    ].join(" ");
    return normalizeSearchText(searchableText).includes(normalizedSearch);
  }), [properties, normalizedSearch, rangeSearches]);
  const rangeSortedProperties = useMemo(() => {
    if (!rangeSearches.length || rangeSort === "best") return filteredProperties;
    const getSortValue = (property: PropertyRecord) => rangeSort.startsWith("price")
      ? getPropertyPriceForRangeSearch(property)
      : getPropertyAreaInSquareFeet(property);
    const direction = rangeSort.endsWith("high") ? -1 : 1;
    return [...filteredProperties].sort((left, right) => {
      const a = getSortValue(left);
      const b = getSortValue(right);
      if (a === null && b === null) return 0;
      if (a === null) return 1;
      if (b === null) return -1;
      return (a - b) * direction;
    });
  }, [filteredProperties, rangeSearches, rangeSort]);
  const formatRangePrice = (property: PropertyRecord) => {
    const value = getPropertyPriceForRangeSearch(property);
    return value === null ? "Value not entered" : formatIndianCompactAmount(value);
  };
  const upcomingTasks = tasks.filter(t => !t.done).sort((a,b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  const nowForLocalDate = new Date();
  const today = [nowForLocalDate.getFullYear(), String(nowForLocalDate.getMonth()+1).padStart(2,"0"), String(nowForLocalDate.getDate()).padStart(2,"0")].join("-");
  const registryDashboardItems = [
    ...properties.flatMap(record => {
      const entries = parseFollowUps(record.moduleData);
      const structured = entries.map(entry => ({ entry, record, module: record.module, recordTitle: record.title, amount: entry.amount || record.value }));
      const legacy = legacyRecordFollowUp(record);
      return legacy && !entries.some(entry => entry.date === legacy.date)
        ? [...structured, { entry: legacy, record, module: record.module, recordTitle: record.title, amount: legacy.amount || record.value }]
        : structured;
    }),
    ...tasks.filter(task => String(task.type || "").toLowerCase().includes("follow")).map(task => {
      const record = properties.find(item => item.id === task.propertyId);
      const entry: FollowUpEntry = {
        id: "task:" + task.id,
        contactIds: Array.from(new Set([...(task.followUpContactIds || []), task.contactId || ""].filter(Boolean))),
        description: task.title, amount: record?.value || "", date: task.date, time: task.time,
        priority: task.priority || "Normal", status: task.done ? "Completed" : "Open",
        notes: task.notes || "", nextAction: task.nextAction || "", assignedAt: task.createdAt || ""
      };
      return { entry, record: record || null, module: record?.module || task.type, recordTitle: task.property || record?.title || "No linked record", amount: record?.value || "" };
    })
  ];
  useEffect(() => {
    const nativeItems = registryDashboardItems
      .filter(item => !isFollowUpClosed(item.entry.status) && Boolean(item.entry.date))
      .map(item => ({
        id: item.record ? "record:" + item.record.id + ":" + item.entry.id : item.entry.id,
        title: item.entry.description || "Follow-up",
        recordTitle: item.recordTitle || "AXIVESTRA",
        module: item.module || "Follow-up",
        date: item.entry.date,
        time: item.entry.time || "10:00",
        priority: item.entry.priority || "Normal",
        status: item.entry.status
      }));
    void syncNativeFollowUps(nativeItems).catch(() => {
      // Native reminders are a convenience layer; the existing local registry remains authoritative.
    });
  }, [properties, tasks]);

  const activeRegistryItems = registryDashboardItems.filter(item => !isFollowUpClosed(item.entry.status));
  const recordsNeedingFollowUp = properties.filter(record => {
    const status = String(record.status || "").trim().toLocaleLowerCase();
    if (["completed","closed","settled","rejected","cancelled","inactive","archived"].includes(status)) return false;
    const hasOpenEntry = registryDashboardItems.some(item => item.record?.id === record.id && !isFollowUpClosed(item.entry.status));
    return !hasOpenEntry;
  });
  const followUpsDueToday = activeRegistryItems.filter(item => item.entry.date === today).length;
  const overdueFollowUps = activeRegistryItems.filter(item => item.entry.date && item.entry.date < today).length;
  const upcomingFollowUps = activeRegistryItems.filter(item => item.entry.date && item.entry.date > today).length;
  const followUpsWithMultiplePeople = registryDashboardItems.filter(item => item.entry.contactIds.length > 1).length;
  const followUpNavCount = overdueFollowUps + followUpsDueToday;
  const contactRolesOf = (contact: ContactRecord) => [...new Set([...(contact.roles?.length ? contact.roles : [contact.role || "Contact"]), ...(contact.customRoles || "").split(",").map(role => role.trim()).filter(Boolean)])];
  const contactRoleOptions = [...new Set(contacts.flatMap(contactRolesOf).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  const contactProfessionOptions = [...new Set(contacts.flatMap(contact => [contact.profession, contact.designation]).filter((value): value is string => Boolean(value?.trim())).map(value=>value.trim()))].sort((a,b)=>a.localeCompare(b));
  const contactCompanyOptions = [...new Set(contacts.flatMap(contact => [contact.associatedCompany, contact.employer]).filter((value): value is string => Boolean(value?.trim())).map(value=>value.trim()))].sort((a,b)=>a.localeCompare(b));
  const filteredContacts = contacts.filter(contact => {
    const text = [contact.name, contact.phone, contact.email, contact.role, ...contactRolesOf(contact), contact.customRoles, contact.profession, contact.designation, contact.employer, contact.associatedCompany, contact.relationshipNotes, contact.notes].filter(Boolean).join(" ");
    const matchesSearch = normalizeSearchText(text).includes(normalizedSearch);
    const roles = contactRolesOf(contact).map(role=>role.toLowerCase());
    const matchesRole = contactRoleFilters.length === 0 || contactRoleFilters.some(role=>roles.includes(role.toLowerCase()));
    const matchesProfession = !contactProfessionFilter || [contact.profession,contact.designation].some(value=>value?.trim()===contactProfessionFilter);
    const matchesCompany = !contactCompanyFilter || [contact.associatedCompany,contact.employer].some(value=>value?.trim()===contactCompanyFilter);
    return matchesSearch && matchesRole && matchesProfession && matchesCompany;
  });
  const activeContactFilterCount = contactRoleFilters.length + Number(Boolean(contactProfessionFilter)) + Number(Boolean(contactCompanyFilter));
  const moduleFieldDisplayValue = (record: PropertyRecord, field: ModuleField): string => {
    const raw = String(record.moduleData?.[field.key] || "").trim();
    if (field.type === "contact") return contacts.find(contact => contact.id === raw)?.name || "";
    if (field.type === "contacts") return raw.split(",").map(id => contacts.find(contact => contact.id === id.trim())?.name).filter(Boolean).join(", ");
    return raw;
  };
  const universalEntities: UniversalEntity[] = [
    ...properties.slice(0,300).map(record => ({ id: record.id, kind: record.module, title: record.title, section: "All Properties", subtitle: [record.location, record.status].filter(Boolean).join(" · "), details: [{label:"Module",value:record.module},{label:"Location",value:record.location},{label:"Value / exposure",value:record.value ? formatIndianCompactAmount(record.value) : ""},{label:"Status",value:record.status},{label:"Primary contact",value:record.contact},{label:"Next action",value:record.nextAction || ""},...moduleFieldsFor(record.module).map(field=>({label:field.label,value:moduleFieldDisplayValue(record,field)})),{label:"Notes",value:record.notes}] })),
    ...contacts.slice(0,300).map(record => ({ id: record.id, kind: "Contact", title: record.name, section: "Contacts", subtitle: [record.role,record.phone].filter(Boolean).join(" · "), details: [{label:"Role",value:record.role},{label:"Phone",value:record.phone},{label:"Email",value:record.email || ""},{label:"Organisation",value:record.associatedCompany || ""},{label:"Notes",value:record.notes}] })),
    ...tasks.slice(0,250).map(record => ({ id: record.id, kind: "Task", title: record.title, section: "Schedule & Tasks", subtitle: [record.date,record.time,record.done?"Completed":"Open"].filter(Boolean).join(" · "), details: [{label:"Assigned to",value:record.assignedTo || ""},{label:"Module",value:record.moduleName || ""},{label:"Assigned date",value:record.assignedAt || record.createdAt || ""},{label:"Assignment history",value:(record.assignmentHistory || []).map(item=>item.assignedTo+" · "+item.assignedAt).join(" → ")},{label:"Date",value:record.date},{label:"Time",value:record.time},{label:"Related property",value:record.property},{label:"Contact",value:record.contactName || ""},{label:"Next action",value:record.nextAction || ""},{label:"Notes",value:record.notes}] })),
    ...documents.slice(0,250).map(record => ({ id: record.id, kind: "Document", title: record.name, section: "Documents", subtitle: [record.category,record.property].filter(Boolean).join(" · "), details: [{label:"Category",value:record.category},{label:"Property",value:record.property},{label:"Expiry",value:record.expiresOn},{label:"Notes",value:record.notes}] })),
    ...financials.slice(0,250).map(record => ({ id: record.id, kind: "Financial", title: record.reference || record.type, section: "Financials", subtitle: [record.type,record.party,formatIndianCompactAmount(record.amount||0)].filter(Boolean).join(" · "), details: [{label:"Type",value:record.type},{label:"Amount",value:formatIndianCompactAmount(record.amount||0)},{label:"Date",value:record.date},{label:"Party",value:record.party},{label:"Reference",value:record.reference},{label:"Notes",value:record.notes}] })),
    ...riskRecords.slice(0,150).map(record => ({ id: record.id, kind: "Risk", title: record.title, section: "Risk & Compliance", subtitle: [record.category,record.severity,record.status].filter(Boolean).join(" · "), details: [{label:"Category",value:record.category},{label:"Severity",value:record.severity},{label:"Status",value:record.status},{label:"Owner",value:record.owner},{label:"Due date",value:record.dueDate},{label:"Mitigation",value:record.mitigation}] })),
    ...approvalRequests.slice(0,150).map(record => ({ id: record.id, kind: "Approval", title: record.title, section: "Approvals", subtitle: [record.area,record.priority,record.status].filter(Boolean).join(" · "), details: [{label:"Area",value:record.area},{label:"Priority",value:record.priority},{label:"Status",value:record.status},{label:"Approver",value:record.approver},{label:"Rationale",value:record.rationale}] }))
  ];
  const universalNotifications = [
    { id:"followups", title:"Follow-ups due or overdue", description:"Review today's and overdue commitments", count:followUpNavCount, section:"Follow-up Registry" },
    { id:"tasks", title:"Open scheduled tasks", description:"Review your outstanding work items", count:upcomingTasks.length, section:"Schedule & Tasks" },
    { id:"missing-followups", title:"Open records without a next follow-up", description:"Close the gaps by adding the next action to active records", count:recordsNeedingFollowUp.length, section:"Follow-up Registry" }
  ];
  const inflowTypes = ["Sale", "Advance", "Loan Disbursal", "Receipt"];
  const outflowTypes = ["Purchase", "Loan Repayment", "Interest", "Instalment", "Brokerage", "Expense", "Settlement"];
  const totalInflow = financials.filter(item => inflowTypes.includes(item.type)).reduce((sum, item) => sum + (parseIndianAmount(item.amount) || 0), 0);
  const totalOutflow = financials.filter(item => outflowTypes.includes(item.type)).reduce((sum, item) => sum + (parseIndianAmount(item.amount) || 0), 0);
  const portfolioValue = properties.reduce((sum, item) => sum + (parseIndianAmount(item.value) || 0), 0);
  const activeRecordCount = properties.filter(item => !["Completed", "Closed"].includes(item.status)).length;
  const openLitigationCount = moduleRecordsFor("Litigation").filter(item => !["Completed", "Closed"].includes(item.status)).length;
  const startupCount = moduleRecordsFor("Startup").filter(item => !["Completed", "Closed"].includes(item.status)).length;
  const equityCount = moduleRecordCount("Equity");
  const pendingApprovalCount = approvalRequests.filter(item => item.status === "pending").length;
  const highRiskCount = riskRecords.filter(item => ["High", "Critical"].includes(item.severity) && item.status !== "Closed").length;
  const overdueTaskCount = upcomingTasks.filter(item => item.date < today).length;
  const inThirtyDays = new Date();
  inThirtyDays.setDate(inThirtyDays.getDate() + 30);
  const expiryWindowDate = inThirtyDays.toISOString().slice(0, 10);
  const expiringDocumentCount = documents.filter(item => item.expiresOn && item.expiresOn >= today && item.expiresOn <= expiryWindowDate).length;

  // Local-only persistence is handled by the state effects above.
  const remoteUpsert = (_table: string, _payload: Record<string, unknown>) => {};
  const remoteUpdateTask = (_id: string, _payload: Record<string, unknown>) => {};
  const remoteDelete = (_table: string, _id: string) => {};

  const uploadDocuments = async (files: File[], importMeta?: { category?: string; notes?: string }) => {
    if (company?.role === "read_only") { setNotice("Read-only company access cannot add or replace documents."); return; }
    const chosen = files.filter(Boolean);
    if (!chosen.length) return;
    if (chosen.length > 100) { setNotice("Select up to 100 files in one batch."); return; }
    const maxBytes = 250 * 1024 * 1024, batchLimit = 500 * 1024 * 1024;
    const allowedMimeTypes = new Set([
      "application/pdf", "image/jpeg", "image/png", "image/webp", "image/bmp", "application/bmp", "application/msword",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "text/plain", "text/csv", "application/csv"
    ]);
    const allowedExtensions = /\.(pdf|jpe?g|png|webp|bmp|docx?|pptx|xls|xlsx|txt|csv|md)$/i;
    const totalBytes = chosen.reduce((sum, file) => sum + file.size, 0);
    if (totalBytes > batchLimit) { setNotice("This selection exceeds the 500 MB batch limit. Split it into smaller batches; each file may be up to 250 MB."); return; }
    const invalid = chosen.filter(file => file.size > maxBytes || (!allowedMimeTypes.has(file.type) && !allowedExtensions.test(file.name)));
    if (invalid.length) {
      setNotice(invalid.map(file => file.name + (file.size > maxBytes ? " exceeds 250 MB" : " has an unsupported format")).join("; ")
        + ". Supported: PDF, JPG/PNG/WebP/BMP, DOC/DOCX, PPTX, XLS/XLSX, TXT, CSV and Markdown. No files were saved.");
      return;
    }
    setUploadingDocument(true);
    const property = properties.find(item => item.id === documentProperty);
    const stored: Array<DocumentRecord & { companyId: string; file: File }> = chosen.map(file => {
      const id = uid();
      return { id, companyId: company?.id || "", propertyId: property?.id ?? "", property: property?.title ?? "",
        contactId: documentContact || "", name: file.name, category: importMeta?.category || documentCategory, storagePath: id,
        mimeType: file.type || "application/octet-stream", sizeBytes: file.size, expiresOn: documentExpiry,
        notes: importMeta?.notes ?? documentNotes, createdAt: new Date().toISOString(), file };
    });
    try {
      await localDb.documents.bulkPut(stored);
      const metadata = stored.map(({ file: _file, companyId: _companyId, ...record }) => record);
      setDocuments(previous => [...metadata, ...previous.filter(item => !metadata.some(next => next.id === item.id))]);
      setDocumentNotes(""); setDocumentExpiry(""); setDocumentContact("");
      setNotice(chosen.length + " document" + (chosen.length === 1 ? "" : "s") + " saved to this device's vault. Select files below for analysis or a combined synopsis.");
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      const quotaExceeded = (error instanceof DOMException && error.name === "QuotaExceededError")
        || /quota|storage full|disk full|not enough space/i.test(detail);
      setNotice(quotaExceeded
        ? "This device does not have enough local storage for the selected document batch. No existing vault files were replaced. Free device/app storage or select fewer/smaller files, then retry. The 250 MB per-file limit is a maximum intake size, not a guarantee that this device can store a file that large."
        : "Document batch could not be saved. Existing vault files were preserved: " + detail);
    } finally { setUploadingDocument(false); }
  };

  const downloadDocument = async (record: DocumentRecord) => {
    try {
      const saved = await localDb.documents.get(record.id);
      if (!saved || (saved.companyId || "") !== (company?.id || "")) {
        setNotice("This document is not available in the active company vault.");
        return;
      }
      if (!saved.file) {
        setNotice("The document file is missing from this device. Restore it from your own document backup.");
        return;
      }
      const url = URL.createObjectURL(saved.file);
      const link = document.createElement("a");
      link.href = url;
      link.download = saved.name;
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 30000);
      setNotice("Document download started.");
    } catch (error) {
      setNotice("Document download failed: " + (error instanceof Error ? error.message : String(error)));
    }
  };

  const deleteDocument = async (record: DocumentRecord) => {
    if (company && !["owner", "admin", "manager"].includes(company.role)) {
      setNotice("Your company role cannot delete documents. Ask a manager or owner.");
      return;
    }
    if (!window.confirm("Permanently delete the local file '" + record.name + "'?")) return;
    try {
      const saved = await localDb.documents.get(record.id);
      if (!saved || (saved.companyId || "") !== (company?.id || "")) {
        setNotice("This document is not available in the active company vault.");
        return;
      }
      const tombstoneKey = "axivestra.documentTombstones";
      let tombstones: Record<string, { companyId: string; deletedAt: string }> = {};
      try {
        const parsed = JSON.parse(localStorage.getItem(tombstoneKey) || "{}");
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) tombstones = parsed;
      } catch {}
      tombstones[record.id] = { companyId: company?.id || "", deletedAt: new Date().toISOString() };
      localStorage.setItem(tombstoneKey, JSON.stringify(tombstones));
      await localDb.documents.delete(record.id);
      setDocuments(previous => previous.filter(item => item.id !== record.id));
      setNotice("Document deleted. The deletion will sync to your linked device.");
    } catch (error) {
      setNotice("Document delete failed: " + (error instanceof Error ? error.message : String(error)));
    }
  };

  const exportDocumentVault = async () => {
    setDocumentVaultBusy(true);
    try {
      const activeCompanyId = company?.id || "";
      const allDocuments = await localDb.documents.toArray();
      const saved = allDocuments.filter(record => (record.companyId || "") === activeCompanyId);
      const totalBytes = saved.reduce((sum, record) => sum + (record.file?.size || 0), 0);
      if (totalBytes > 100 * 1024 * 1024) {
        setNotice("The document vault exceeds the 100 MB single-file backup limit. Download documents individually or export smaller batches.");
        return;
      }
      const documents = [];
      for (const record of saved) {
        if (!record.file) throw new Error("Missing file data for " + record.name);
        const bytes = new Uint8Array(await record.file.arrayBuffer());
        let binary = "";
        for (let offset = 0; offset < bytes.length; offset += 0x8000) {
          binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)));
        }
        documents.push({
          id: record.id, propertyId: record.propertyId, property: record.property, contactId: record.contactId || "",
          name: record.name, category: record.category, storagePath: record.storagePath, mimeType: record.mimeType,
          sizeBytes: record.sizeBytes, expiresOn: record.expiresOn, notes: record.notes, createdAt: record.createdAt,
          fileBase64: btoa(binary)
        });
      }
      const backup = { format: "AXIVESTRA_DOCUMENT_VAULT", schemaVersion: 2, companyId: activeCompanyId, exportedAt: new Date().toISOString(), documents };
      const blob = new Blob([JSON.stringify(backup)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url; link.download = "axivestra-document-vault-" + new Date().toISOString().slice(0, 10) + ".json";
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      setNotice("Document-vault backup started for " + documents.length + " files. Store the backup securely; it contains the original documents.");
    } catch (error) {
      setNotice("Document-vault export failed: " + (error instanceof Error ? error.message : String(error)));
    } finally { setDocumentVaultBusy(false); }
  };

  const importDocumentVault = async (file: File) => {
    if (file.size > 150 * 1024 * 1024) {
      setNotice("This backup exceeds the 150 MB import limit. Export smaller document batches."); return;
    }
    if (!window.confirm("Import this document-vault backup? Matching document IDs will be replaced by the backup version; other existing documents will be retained. Export a backup of the current vault first.")) return;
    setDocumentVaultBusy(true);
    try {
      const data = JSON.parse(await file.text()) as { format?: string; schemaVersion?: number; companyId?: string; documents?: Array<Record<string, unknown>> };
      if (data.format !== "AXIVESTRA_DOCUMENT_VAULT" || ![1, 2].includes(data.schemaVersion || 0) || !Array.isArray(data.documents) || data.documents.length > 10000) {
        throw new Error("This is not a supported AXIVESTRA document-vault backup.");
      }
      const activeCompanyId = company?.id || "";
      const sourceCompanyId = String(data.companyId || "");
      if (data.schemaVersion === 2 && sourceCompanyId && sourceCompanyId !== activeCompanyId) {
        throw new Error("This backup belongs to a different company. Switch to the source company before restoring it.");
      }
      const restored = [];
      let totalBytes = 0;
      for (const item of data.documents) {
        const id = String(item.id || "");
        const name = String(item.name || "");
        const encoded = String(item.fileBase64 || "");
        if (!id || !name || !encoded || encoded.length > 36 * 1024 * 1024) throw new Error("Invalid or oversized document entry.");
        const binary = atob(encoded);
        totalBytes += binary.length;
        if (totalBytes > 100 * 1024 * 1024) throw new Error("Decoded document total exceeds the 100 MB restore limit.");
        const bytes = new Uint8Array(binary.length);
        for (let offset = 0; offset < binary.length; offset += 0x8000) {
          const end = Math.min(offset + 0x8000, binary.length);
          for (let i = offset; i < end; i++) bytes[i] = binary.charCodeAt(i);
        }
        restored.push({
          id, companyId: activeCompanyId, propertyId: String(item.propertyId || ""), property: String(item.property || ""),
          contactId: String(item.contactId || ""), name: name.slice(0, 255),
          category: String(item.category || "Other"), storagePath: String(item.storagePath || id),
          mimeType: String(item.mimeType || "application/octet-stream"), sizeBytes: bytes.byteLength,
          expiresOn: String(item.expiresOn || ""), notes: String(item.notes || ""), createdAt: String(item.createdAt || new Date().toISOString()),
          file: new Blob([bytes], { type: String(item.mimeType || "application/octet-stream") })
        });
      }
      await localDb.documents.bulkPut(restored);
      const saved = await localDb.documents.orderBy("createdAt").reverse().toArray();
      setDocuments(saved.filter(record => (record.companyId || "") === activeCompanyId).map(({ file: _file, ...record }) => record));
      setNotice("Restored " + restored.length + " document files. Existing documents with different IDs were retained.");
    } catch (error) {
      setNotice("Document-vault import failed: " + (error instanceof Error ? error.message : String(error)));
    } finally { setDocumentVaultBusy(false); }
  };

  const selectDocumentVaultBackup = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.setAttribute("aria-label", "Choose AXIVESTRA document-vault backup");
    input.style.position = "fixed";
    input.style.left = "-10000px";
    input.style.top = "0";
    document.body.appendChild(input);
    input.onchange = () => {
      const file = input.files?.[0] || null;
      input.remove();
      if (file) void importDocumentVault(file);
    };
    input.click();
    window.setTimeout(() => { if (input.isConnected) input.remove(); }, 120000);
  };

  const exportWorkspaceBackup = () => {
    try {
      const backup = createWorkspaceBackup({
        properties, contacts, whatsappGroups: savedWhatsAppGroups, tasks,
        financials, riskRecords, approvalRequests, auditEvents, customModules,
        capitalIntelligence: capitalIntelligenceRecords, documents,
        preferences: experienceSettings
      });
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "axivestra-workspace-backup-" + today + ".json";
      link.rel = "noopener";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 60000);
      setNotice("Full workspace JSON export started. Record data includes all module workspaces and capital intelligence. Original document files are backed up separately from Documents.");
    } catch (error) {
      setNotice("Workspace backup export failed: " + (error instanceof Error ? error.message : String(error)));
    }
  };

  const exportWorkspaceExcel = () => {
    try {
      const coreColumns = [
        { key: "id", label: "Record ID" }, { key: "title", label: "Record title" },
        { key: "module", label: "Module" }, { key: "location", label: "Location" },
        { key: "value", label: "Value / exposure (INR)" }, { key: "status", label: "Status" },
        { key: "contact", label: "Contact" }, { key: "primaryContactId", label: "Primary contact ID" },
        { key: "targetDeadline", label: "Target deadline" }, { key: "nextFollowUpDate", label: "Next follow-up" },
        { key: "nextAction", label: "Next action" }, { key: "notes", label: "Notes" },
        { key: "surveyNumber", label: "Survey / reference number" }, { key: "ownershipDetails", label: "Ownership details" },
        { key: "areaValue", label: "Area" }, { key: "areaUnit", label: "Area unit" },
        { key: "dimensions", label: "Dimensions" }, { key: "ratePerUnit", label: "Rate per unit" },
        { key: "createdAt", label: "Created at" }
      ];
      const sheets = modules.map(module => {
        const fields = moduleFieldsFor(module.name);
        const moduleRecords = moduleRecordsFor(module.name);
        const rows = moduleRecords.map(record => {
          const { moduleData = {}, ...core } = record;
          const values = Object.fromEntries(fields.map(field => [field.label, moduleData[field.key] ?? ""]));
          const extra = Object.fromEntries(Object.entries(moduleData)
            .filter(([key]) => !key.startsWith("__") && !fields.some(field => field.key === key))
            .map(([key, value]) => ["Additional: " + key, value]));
          return { ...core, ...values, ...extra };
        });
        const additionalKeys = Array.from(new Set(rows.flatMap(row => Object.keys(row).filter(key => key.startsWith("Additional: ")))));
        return {
          name: module.name,
          columns: [...coreColumns, ...fields.map(field => ({ key: field.label, label: field.label })),
            ...additionalKeys.map(key => ({ key, label: key.replace(/^Additional: /, "") }))],
          rows
        };
      });
      const configuredModuleNames = new Set(modules.map(module => module.name));
      const unassignedRecords = properties.filter(record => !configuredModuleNames.has(record.module));
      if (unassignedRecords.length) {
        const orphanRows = unassignedRecords.map(record => {
          const { moduleData = {}, ...core } = record;
          const extra = Object.fromEntries(Object.entries(moduleData)
            .filter(([key]) => !key.startsWith("__"))
            .map(([key, value]) => ["Additional: " + key, value]));
          return { ...core, ...extra };
        });
        const extraColumns = Array.from(new Set(orphanRows.flatMap(row =>
          Object.keys(row).filter(key => key.startsWith("Additional: "))
        )));
        sheets.push({
          name: "Unassigned Records",
          columns: [...coreColumns, ...extraColumns.map(key => ({ key, label: key.replace(/^Additional: /, "") }))],
          rows: orphanRows
        });
      }
      const sharedSheets = [
        { name: "Contacts", rows: contacts },
        { name: "WhatsApp Groups", rows: savedWhatsAppGroups },
        { name: "Tasks", rows: tasks },
        { name: "Financials", rows: financials },
        { name: "Risks", rows: riskRecords },
        { name: "Approvals", rows: approvalRequests },
        { name: "Audit Events", rows: auditEvents },
        { name: "Capital Intelligence", rows: capitalIntelligenceRecords },
        { name: "Custom Workspaces", rows: customModules },
        { name: "Document Index", rows: documents.map(({ ...record }) => record) }
      ];
      downloadExcelWorkbook("complete-workspace", [...sheets, ...sharedSheets]);
      setNotice("Excel workbook export started: " + modules.length + " module sheets plus " + sharedSheets.length + " shared-data sheets.");
    } catch (error) {
      setNotice("Excel export failed: " + (error instanceof Error ? error.message : String(error)));
    }
  };

  const importWorkspaceBackup = () => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.setAttribute("aria-label", "Choose AXIVESTRA workspace JSON file");
    input.style.position = "fixed";
    input.style.left = "-10000px";
    input.style.top = "0";
    document.body.appendChild(input);
    input.onchange = () => {
      const file = input.files?.[0] || null;
      input.remove();
      if (!file) return;
      void (async () => {
        try {
          if (file.size > 150 * 1024 * 1024) throw new Error("This JSON file exceeds the 150 MB import limit.");
          const parsed = JSON.parse(await readBrowserFileText(file)) as unknown;
          const collections = parseWorkspaceBackup(parsed);
          const definitions = [
            ["Module records", collections.properties], ["Contacts", collections.contacts],
            ["WhatsApp groups", collections.whatsappGroups], ["Tasks", collections.tasks],
            ["Financials", collections.financials], ["Risks", collections.riskRecords],
            ["Approvals", collections.approvalRequests], ["Audit events", collections.auditEvents],
            ["Capital intelligence", collections.capitalIntelligence], ["Custom workspaces", collections.customModules],
            ["Document index", collections.documents]
          ] as const;
          const present = definitions.filter(([, rows]) => Array.isArray(rows));
          const incomingTotal = present.reduce((sum, [, rows]) => sum + (rows?.length || 0), 0);
          const hasPreferences = Boolean(collections.preferences);
          if (!incomingTotal && !hasPreferences) throw new Error("The selected JSON contains no workspace records or preferences to import.");
          const summary = present.map(([label, rows]) => label + ": " + (rows?.length || 0)).join("\n");
          const moduleCounts = new Map<string, number>();
          for (const record of collections.properties || []) {
            const moduleName = String((record as Record<string, unknown>).module || "Unassigned").trim() || "Unassigned";
            moduleCounts.set(moduleName, (moduleCounts.get(moduleName) || 0) + 1);
          }
          const moduleSummary = Array.from(moduleCounts.entries())
            .sort(([left], [right]) => left.localeCompare(right))
            .map(([name, count]) => name + ": " + count)
            .join("\n");
          const knownModuleNames = new Set([
            ...standardModules.map(module => module.name),
            ...(collections.customModules || []).map(module => String((module as Record<string, unknown>).name || "")).filter(Boolean)
          ]);
          const unconfiguredModules = Array.from(moduleCounts.keys()).filter(name => name !== "Unassigned" && !knownModuleNames.has(name));
          const details = [
            summary,
            moduleSummary ? "Module-by-module record preview:\n" + moduleSummary : "",
            unconfiguredModules.length ? "Module names without an imported workspace definition (records will remain in All Properties): " + unconfiguredModules.join(", ") : "",
            hasPreferences ? "UI / theme preferences: included" : ""
          ].filter(Boolean).join("\n\n");
          if (!window.confirm(
            "AXIVESTRA found " + incomingTotal + " records across " + present.length + " data groups" +
            (hasPreferences ? " plus UI preferences" : "") + ".\n\n" +
            details + "\n\nImport will merge by record ID: matching IDs will be updated and other existing records will be kept. Blank/default placeholder values do not erase existing details. Collections missing from the file remain unchanged. Document entries contain metadata only; restore original file bytes using the separate Document Vault backup. Export a backup first. Continue?"
          )) return;

          // Persist imported collections synchronously before exposing the success state.
          // A rapid tab close/reload must not beat the normal post-render save effects.
          const mergeAndPersist = <T extends { id: string },>(key: string, current: T[], incoming: T[]): T[] => {
            const latestStored = load<T[]>(key, current);
            const merged = mergeWorkspaceRecords(latestStored, incoming);
            saveLocal(key, merged);
            return merged;
          };
          if (collections.properties) setProperties(mergeAndPersist("estateflow.properties", properties, normalizeWorkspaceModuleRecords(collections.properties as unknown as PropertyRecord[]) as PropertyRecord[]));
          if (collections.contacts) setContacts(mergeAndPersist("estateflow.contacts", contacts, collections.contacts as unknown as ContactRecord[]));
          if (collections.whatsappGroups) setSavedWhatsAppGroups(mergeAndPersist("estateflow.whatsappGroups", savedWhatsAppGroups, collections.whatsappGroups as unknown as SavedWhatsAppGroup[]));
          if (collections.tasks) setTasks(mergeAndPersist("estateflow.tasks", tasks, collections.tasks as unknown as TaskRecord[]));
          if (collections.financials) setFinancials(mergeAndPersist("estateflow.financials", financials, collections.financials as unknown as FinancialRecord[]));
          if (collections.riskRecords) setRiskRecords(mergeAndPersist("estateflow.risks", riskRecords, collections.riskRecords as unknown as RiskRecord[]));
          if (collections.approvalRequests) setApprovalRequests(mergeAndPersist("estateflow.approvals", approvalRequests, collections.approvalRequests as unknown as ApprovalRequest[]));
          if (collections.auditEvents) setAuditEvents(mergeAndPersist("estateflow.auditEvents", auditEvents, collections.auditEvents as unknown as AuditEvent[]));
          if (collections.capitalIntelligence) setCapitalIntelligenceRecords(mergeAndPersist("estateflow.capitalIntelligence", capitalIntelligenceRecords, collections.capitalIntelligence as unknown as CapitalIntelligenceCollectionRecord[]));
          if (collections.customModules) setCustomModules(normalizeCustomModules(mergeAndPersist("estateflow.customModules", customModules, collections.customModules as unknown as CustomModuleDefinition[])));
          let documentMetadataMatched = 0;
          if (collections.documents) {
            const metadata = collections.documents as unknown as DocumentRecord[];
            // Keep each existing Blob intact. A workspace JSON file contains document metadata,
            // while original binary files are restored by the separately verified Document Vault backup.
            const activeCompanyId = company?.id || "";
            const stored = await localDb.documents.toArray();
            const storedById = new Map(stored
              .filter(record => (record.companyId || "") === activeCompanyId)
              .map(record => [record.id, record]));
            const matched = metadata.flatMap(record => {
              const existing = storedById.get(record.id);
              return existing ? [{ ...existing, ...record, companyId: activeCompanyId, file: existing.file }] : [];
            });
            documentMetadataMatched = matched.length;
            if (matched.length) await localDb.documents.bulkPut(matched);
            const savedDocuments = await localDb.documents.orderBy("createdAt").reverse().toArray();
            setDocuments(savedDocuments.filter(record => (record.companyId || "") === activeCompanyId).map(({ file: _file, ...record }) => record));
          }
          if (collections.preferences) setExperienceSettings(normalizeUIExperienceSettings(collections.preferences as Partial<UIExperienceSettings>));
          const preferenceLabel = hasPreferences ? " UI/theme preferences were restored." : "";
          const documentLabel = collections.documents ? " Document metadata matched to existing local files: " + documentMetadataMatched + "/" + collections.documents.length + ". Restore unmatched original files from the separate Document Vault backup." : "";
          setNotice("Imported " + incomingTotal + " records across " + present.length + " groups. Existing records were preserved; matching IDs were updated." + preferenceLabel + documentLabel + " Check each module and run Sync now when using cloud mode.");
        } catch (error) {
          setNotice("Workspace JSON import failed: " + (error instanceof Error ? error.message : String(error)));
        }
      })();
    };
    input.click();
    window.setTimeout(() => { if (input.isConnected) input.remove(); }, 120000);
  };

  const go = (section: Section) => {
    const applyNavigation = () => {
      if (section !== "Overview" && section !== "Settings" && section !== "UI Experience Studio") {
        setRecentSections(current => current[0] === section ? current : [String(section), ...current.filter(item => item !== section)].slice(0, 8));
      }
      setActive(section);
      setMobileMenu(false);
      setNotice("");
      if (section !== "WhatsApp Automation") setWhatsAppPrefill(null);
    };
    if (section === active) { applyNavigation(); return; }
    const prefersReducedMotion = experienceSettings.reducedMotion ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const compactViewport = window.matchMedia("(max-width: 720px)").matches;
    const transitionDocument = document as Document & {
      startViewTransition?: (callback: () => void) => { finished?: Promise<unknown> };
    };
    if (prefersReducedMotion || !transitionDocument.startViewTransition) {
      applyNavigation();
      return;
    }
    // Mobile browser chrome and the soft keyboard can resize the viewport while a
    // document transition is running. Use direct navigation on compact screens.
    if (compactViewport) {
      applyNavigation();
      return;
    }
    try {
      const transition = transitionDocument.startViewTransition(applyNavigation);
      // A desktop resize/rotation may still abort a transition after it starts.
      // The route update is idempotent, so retain a safe fallback without an
      // unhandled promise rejection.
      void transition.finished?.catch(() => applyNavigation());
    } catch {
      applyNavigation();
    }
  };
  const addCustomModule = () => {
    if (company?.role === "read_only") { setNotice("This account has read-only company access."); return; }
    setEditingCustomModule(null);
    setCustomModuleBuilderOpen(true);
  };
  const editCustomModule = (item: CustomModuleDefinition) => {
    if (company?.role === "read_only") { setNotice("This account has read-only company access."); return; }
    setEditingCustomModule(item);
    setCustomModuleBuilderOpen(true);
  };
  const saveCustomModuleDefinition = (item: CustomModuleDefinition) => {
    if (company?.role === "read_only") { setNotice("This account has read-only company access."); return; }
    const previous = customModules.find(existing => existing.id === item.id);
    const duplicate = modules.some(existing => existing.name.toLocaleLowerCase() === item.name.toLocaleLowerCase() && existing.name !== previous?.name);
    if (duplicate) { setNotice("A workspace with that name already exists."); return; }
    setCustomModules(current => previous ? current.map(existing => existing.id === item.id ? item : existing) : [...current, item]);
    if (previous && previous.name !== item.name) {
      setProperties(current => current.map(record => record.module === previous.name ? { ...record, module: item.name } : record));
      if (active === previous.name) setActive(item.name);
    }
    setCustomModuleBuilderOpen(false);
    setEditingCustomModule(null);
    setActive(item.name);
    setNotice(previous ? "Custom workspace updated. Existing records and their links were preserved." : "Custom workspace created. Add a record to begin; linked activity remains available.");
    setAuditEvents(current => [{ id: uid(), at: new Date().toISOString(), action: (previous ? "updated" : "created") as AuditEvent["action"], entity: "Custom module", recordId: item.id, label: item.name }, ...current].slice(0, 500));
  };
  const deleteCustomModule = (item: CustomModuleDefinition) => {
    const linkedRecords = moduleRecordsFor(item.name);
    if (linkedRecords.length) { setNotice("This workspace has " + linkedRecords.length + " record(s). Move or delete those records first; the workspace cannot be removed while records are linked to it."); return; }
    if (company?.role === "read_only") { setNotice("This account has read-only company access."); return; }
    if (!window.confirm("Delete the empty custom workspace '" + item.name + "'? This cannot be undone.")) return;
    setCustomModules(current => current.filter(existing => existing.id !== item.id));
    if (active === item.name) setActive("Overview");
    setNotice("Empty custom workspace deleted.");
    setAuditEvents(current => [{ id: uid(), at: new Date().toISOString(), action: "deleted" as AuditEvent["action"], entity: "Custom module", recordId: item.id, label: item.name }, ...current].slice(0, 500));
  };
  const openPropertyForm = (record: PropertyRecord | null = null) => { setEditingProperty(record); setShowPropertyForm(true); };
  const closePropertyForm = () => { setShowPropertyForm(false); setEditingProperty(null); };
  const openContactForm = (record: ContactRecord | null = null) => { setEditingContact(record); setShowContactForm(true); };
  const closeContactForm = () => { setShowContactForm(false); setEditingContact(null); };
  const openTaskForm = (record: TaskRecord | null = null, prefill: Partial<TaskRecord> | null = null) => { setEditingTask(record); setTaskPrefill(prefill); setShowTaskForm(true); };
  const closeTaskForm = () => { setShowTaskForm(false); setEditingTask(null); setTaskPrefill(null); };
  const openWhatsAppFor = (contactId?: string, propertyId?: string, taskId?: string, taskTitle?: string) => { setWhatsAppPrefill({ contactId, propertyId, taskId, taskTitle }); setActive("WhatsApp Automation"); setMobileMenu(false); setNotice(""); };
  const openFinancialForm = (record: FinancialRecord | null = null) => { setEditingFinancial(record); setShowFinancialForm(true); };
  const closeFinancialForm = () => { setShowFinancialForm(false); setEditingFinancial(null); };
  const closeFollowUpForm = () => { setShowFollowUpForm(false); setEditingFollowUp(null); setFollowUpDefault(null); setFollowUpPrefillDescription(""); setFollowUpPrefillNotes(""); setFollowUpPrefillDate(""); };
  const openFollowUpRegistry = (view: "All"|"Today"|"Overdue"|"Upcoming"|"Completed" = "All") => {
    setFollowUpRegistryView(view);
    go("Follow-up Registry");
  };
  const openFollowUpForm = (record: PropertyRecord | null = null, contact?: ContactRecord, description = "", notes = "", date = "") => {
    if (company?.role === "read_only") {
      setNotice("Read-only company access cannot add or change follow-ups.");
      return;
    }
    setEditingFollowUp(null);
    setFollowUpDefault({ propertyId: record?.id, contactId: contact?.id });
    setFollowUpPrefillDescription(description);
    setFollowUpPrefillNotes(notes);
    setFollowUpPrefillDate(date);
    setShowFollowUpForm(true);
  };
  const startNextFollowUp = (days: number | null) => {
    const prompt = nextFollowUpPrompt;
    if (!prompt) return;
    setNextFollowUpPrompt(null);
    let date = "";
    if (days !== null) {
      const next = new Date();
      next.setHours(12, 0, 0, 0);
      next.setDate(next.getDate() + days);
      date = [next.getFullYear(), String(next.getMonth()+1).padStart(2,"0"), String(next.getDate()).padStart(2,"0")].join("-");
    }
    const contact = contacts.find(person => person.id === prompt.contactId);
    openFollowUpForm(prompt.record, contact, prompt.description, prompt.notes, date);
  };
  const openFollowUpEditor = (record: PropertyRecord, entry: FollowUpEntry) => {
    if (company?.role === "read_only") {
      setNotice("Read-only company access cannot add or change follow-ups.");
      return;
    }
    setEditingFollowUp({ record, entry });
    setFollowUpDefault({ propertyId: record.id });
    setShowFollowUpForm(true);
  };

  const saveProperty = (data: Omit<PropertyRecord, "id" | "createdAt">) => {
    const record: PropertyRecord = editingProperty
      ? { ...editingProperty, ...data }
      : { ...data, id: uid(), createdAt: new Date().toISOString() };
    setProperties(prev => editingProperty
      ? prev.map(item => item.id === record.id ? record : item)
      : [record, ...prev]);
    remoteUpsert("property_records", {
      id: record.id, title: record.title, module: record.module, location: record.location,
      value: record.value.trim() ? (parseIndianAmount(record.value) ?? null) : null, status: record.status,
      contact: record.contact, primary_contact_id: record.primaryContactId || null,
      target_deadline: record.targetDeadline || null, next_follow_up_date: record.nextFollowUpDate || null,
      next_action: record.nextAction || "", notes: record.notes, created_at: record.createdAt,
      survey_number: record.surveyNumber, ownership_details: record.ownershipDetails,
      area_value: record.areaValue.trim() ? Number(record.areaValue) : null,
      area_unit: record.areaUnit, dimensions: record.dimensions,
      rate_per_unit: record.ratePerUnit.trim() ? Number(record.ratePerUnit) : null,
      module_data: record.moduleData ?? {}
    });
    closePropertyForm();
    setNotice("Property record saved on this device.");
  };
  const saveFollowUp = ({ propertyId, entry }: FollowUpDraft) => {
    if (company?.role === "read_only") {
      setNotice("Read-only company access cannot add or change follow-ups.");
      return;
    }
    const target = properties.find(item => item.id === propertyId);
    if (!target) {
      setNotice("Choose a valid source record before saving this follow-up.");
      return;
    }
    const source = editingFollowUp?.record;
    const suggestNextAfterSave = Boolean(editingFollowUp && editingFollowUp.entry.status !== "Completed" && entry.status === "Completed");
    const targetEntries = parseFollowUps(target.moduleData);
    const assignedPeopleKey = [...entry.contactIds].sort().join(",");
    const duplicate = targetEntries.find(item => item.id !== entry.id
      && item.description.trim().toLocaleLowerCase() === entry.description.trim().toLocaleLowerCase()
      && item.date === entry.date && item.time === entry.time
      && [...item.contactIds].sort().join(",") === assignedPeopleKey
      && !isFollowUpClosed(item.status));
    if (duplicate) {
      setNotice("A matching follow-up already exists for this record, date, time and assigned people. Edit the existing item instead of creating a duplicate.");
      return;
    }
    setProperties(previous => previous.map(record => {
      if (source && source.id !== target.id && record.id === source.id) {
        const remaining = parseFollowUps(record.moduleData).filter(item => item.id !== editingFollowUp.entry.id);
        return { ...record, moduleData: { ...record.moduleData, __followUps: serializeFollowUps(remaining) } };
      }
      if (record.id !== target.id) return record;
      const current = parseFollowUps(record.moduleData);
      const exists = current.some(item => item.id === entry.id);
      const next = exists ? current.map(item => item.id === entry.id ? entry : item) : [entry, ...current];
      const keepTopLevelFollowUpInSync = Boolean(
        editingFollowUp &&
        record.id === target.id &&
        record.nextFollowUpDate &&
        record.nextFollowUpDate === editingFollowUp.entry.date
      );
      return {
        ...record,
        ...(keepTopLevelFollowUpInSync ? { nextFollowUpDate: entry.date } : {}),
        moduleData: { ...record.moduleData, __followUps: serializeFollowUps(next) }
      };
    }));
    setAuditEvents(previous => [{
      id: uid(), at: new Date().toISOString(), action: editingFollowUp ? "updated" as const : "created" as const,
      entity: "Follow-up", recordId: target.id,
      label: (editingFollowUp ? "Follow-up updated · " : "Follow-up created · ") + entry.description + " · " + target.title
    }, ...previous].slice(0, 500));
    closeFollowUpForm();
    if (suggestNextAfterSave) setNextFollowUpPrompt({ record: target, contactId: entry.contactIds[0], description: "Follow up · " + target.title, notes: entry.nextAction ? "Next action: " + entry.nextAction : "" });
    if (!editingFollowUp && Capacitor.getPlatform() === "android") {
      void requestNativeReminderPermission().then(granted => {
        if (!granted) setNotice("Follow-up saved. Enable AXIVESTRA notifications in Android Settings to receive reminders; the home-screen widget and registry remain available.");
      }).catch(() => {
        setNotice("Follow-up saved locally. Android notification permission could not be checked; you can still use the Follow-up Registry and widget.");
      });
    }
    setNotice(editingFollowUp ? "Follow-up updated on the linked module record." : "Follow-up saved and linked to the source module record.");
  };

  const updateFollowUpEntry = (record: PropertyRecord, entry: FollowUpEntry) => {
    if (company?.role === "read_only") {
      setNotice("Read-only company access cannot change follow-ups.");
      return;
    }
    const previousEntry = parseFollowUps(record.moduleData).find(item => item.id === entry.id);
    const next = parseFollowUps(record.moduleData).map(item => item.id === entry.id ? entry : item);
    if (entry.status === "Completed" && previousEntry && previousEntry.status !== "Completed") setNextFollowUpPrompt({ record, contactId: entry.contactIds[0], description: "Follow up · " + record.title, notes: entry.nextAction ? "Next action: " + entry.nextAction : "" });
    setProperties(previous => previous.map(item => item.id === record.id
      ? { ...item, moduleData: { ...item.moduleData, __followUps: serializeFollowUps(next) } }
      : item));
    setAuditEvents(previous => [{
      id: uid(), at: new Date().toISOString(), action: "updated" as const, entity: "Follow-up",
      recordId: record.id, label: "Follow-up status updated · " + entry.description
    }, ...previous].slice(0, 500));
  };

  const deleteFollowUpEntry = (record: PropertyRecord, entryId: string) => {
    if (company?.role === "read_only") {
      setNotice("Read-only company access cannot delete follow-ups.");
      return;
    }
    const entry = parseFollowUps(record.moduleData).find(item => item.id === entryId);
    if (!entry || !window.confirm("Delete this follow-up from " + record.title + "?")) return;
    const next = parseFollowUps(record.moduleData).filter(item => item.id !== entryId);
    setProperties(previous => previous.map(item => item.id === record.id
      ? { ...item, moduleData: { ...item.moduleData, __followUps: serializeFollowUps(next) } }
      : item));
    setAuditEvents(previous => [{
      id: uid(), at: new Date().toISOString(), action: "deleted" as const, entity: "Follow-up",
      recordId: record.id, label: "Follow-up deleted · " + entry.description
    }, ...previous].slice(0, 500));
  };

  const updateRecordFollowUpContacts = (record: PropertyRecord, contactIds: string[]) => {
    if (company?.role === "read_only") {
      setNotice("Read-only access cannot change follow-up contacts.");
      return;
    }
    const ids = Array.from(new Set(contactIds.filter(id => contacts.some(contact => contact.id === id))));
    const updated: PropertyRecord = {
      ...record,
      moduleData: { ...record.moduleData, __followUpContactIds: ids.join(",") }
    };
    setProperties(previous => previous.map(item => item.id === record.id ? updated : item));
    setAuditEvents(previous => [{
      id: uid(), at: new Date().toISOString(), action: "updated" as const, entity: "Property",
      recordId: record.id, label: "Follow-up contacts updated · " + record.title
    }, ...previous].slice(0, 500));
  };

  const importPortableContacts = async (file: File) => {
    setContactImportBusy(true);
    try {
      if (file.size > 15 * 1024 * 1024) throw new Error("Contact file is larger than 15 MB. Split it into smaller files.");
      const imported = parseContactImport(await file.text(), file.name);
      if (!imported.length) throw new Error("No usable contacts were found in this file.");
      const current = contactsRef.current;
      const next = [...current];
      let added = 0, enriched = 0, skipped = 0;
      for (const source of imported) {
        const name = String(source.name || "").trim();
        const phone = String(source.phone || "").trim();
        const email = String(source.email || "").trim();
        const phoneKey = canonicalContactPhone(phone);
        const emailKey = email.toLowerCase();
        const match = next.find(item => {
          const samePhoneAndName = phoneKey && canonicalContactPhone(item.phone) === phoneKey
            && String(item.name || "").trim().toLowerCase() === name.toLowerCase();
          const sameEmailAndName = emailKey && String(item.email || "").trim().toLowerCase() === emailKey
            && String(item.name || "").trim().toLowerCase() === name.toLowerCase();
          return Boolean(samePhoneAndName || sameEmailAndName);
        });
        if (match) {
          const merged = { ...match,
            phone: match.phone || phone, email: match.email || email, address: match.address || source.address || "",
            name: match.name || name
          };
          if (JSON.stringify(merged) !== JSON.stringify(match)) {
            const index = next.findIndex(item => item.id === match.id);
            next[index] = merged; enriched++;
          } else skipped++;
        } else {
          next.unshift({ id: uid(), name: name || phone || email, phone, email,
            address: source.address || "", role: "Contact", notes: "" });
          added++;
        }
      }
      if (added || enriched) {
        setContacts(next);
        setAuditEvents(previous => [{ id: uid(), at: new Date().toISOString(), action: "created" as const,
          entity: "Contact", recordId: "bulk-import", label: `Imported contacts · ${added} new, ${enriched} updated` }, ...previous].slice(0,500));
      }
      setNotice(`Contact import complete: ${added} added, ${enriched} enriched, ${skipped} already up to date. ${company ? "Cloud sync will send the changes to your other signed-in devices." : "Connect this device to your AXIVESTRA PC companion to sync across devices."}`);
    } catch (error) {
      setNotice("Contact import failed: " + (error instanceof Error ? error.message : String(error)));
    } finally {
      setContactImportBusy(false);
      if (contactImportInputRef.current) contactImportInputRef.current.value = "";
    }
  };
  const exportPortableContacts = () => {
    const content = contactsToVCard(contacts);
    const blob = new Blob([content], { type: "text/vcard;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url; link.download = "axivestra-contacts-" + new Date().toISOString().slice(0,10) + ".vcf";
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
    setNotice(`Exported ${contacts.length} AXIVESTRA contacts as a vCard file. Import it on your phone or PC; app-to-app changes sync separately through your connected cloud or paired device.`);
  };

  const saveContact = (data: Omit<ContactRecord, "id">) => {
    const record: ContactRecord = editingContact ? { ...editingContact, ...data } : { ...data, id: uid() };
    const possibleDuplicate = !editingContact && Boolean(record.phone) && contacts.find(item => sameContactPhone(item.phone, record.phone));
    if (possibleDuplicate && !window.confirm(`A contact with a matching phone already exists: ${possibleDuplicate.name}. Save a separate contact anyway?`)) return;
    setContacts(prev => editingContact
      ? prev.map(item => item.id === record.id ? record : item)
      : [record, ...prev]);
    remoteUpsert("contacts", { id: record.id, name: record.name, phone: record.phone, role: record.role, roles: record.roles ?? [record.role], custom_roles: record.customRoles || "", email: record.email || "", address: record.address || "", profession: record.profession || "", employer: record.employer || "", designation: record.designation || "", business_type: record.businessType || "", income_sources: record.incomeSources || "", associated_company: record.associatedCompany || "", relationship_notes: record.relationshipNotes || "", notes: record.notes, whatsapp_name: record.whatsappName || "", whatsapp_jid: record.whatsappJid || "" });
    closeContactForm();
    setNotice("Contact saved on this device.");
  };
  const normalizedContactPhone = (value: string) => canonicalContactPhone(value);
  const sameContactPhone = (left: string, right: string) => {
    const a = normalizedContactPhone(left);
    const b = normalizedContactPhone(right);
    if (!a || !b) return false;
    if (a === b) return true;
    // Treat an Indian 10-digit national number and its +91 form as the same identity.
    return (a.length === 10 && b.length === 12 && b.startsWith("91") && b.endsWith(a))
      || (b.length === 10 && a.length === 12 && a.startsWith("91") && a.endsWith(b));
  };

  const importWhatsAppContacts = (incoming: SyncedWhatsAppContact[]) => {
    const next = [...contactsRef.current];
    const changedById = new Map<string, ContactRecord>();
    const seenIncoming = new Set<string>();
    let added = 0;
    let refreshed = 0;
    for (const item of incoming) {
      const phone = String(item.phone || "").trim();
      const digits = normalizedContactPhone(phone);
      if (digits.length < 8 || digits.length > 15) continue;
      const jid = String(item.jid || item.id || "").trim();
      const waName = String(item.whatsappName || item.name || item.notify || "").trim();
      if (!waName) continue;

      // Collapse duplicates inside the same WhatsApp response before touching master records.
      const incomingKey = digits || jid;
      if (seenIncoming.has(incomingKey)) continue;
      seenIncoming.add(incomingKey);

      // Prefer the stable WhatsApp JID; fall back to canonical phone matching for legacy records.
      let currentIndex = jid
        ? next.findIndex(contact => String(contact.whatsappJid || "").trim() === jid)
        : -1;
      if (currentIndex < 0) currentIndex = next.findIndex(contact => sameContactPhone(contact.phone, phone));
      if (currentIndex >= 0) {
        const previous = next[currentIndex];
        // Preserve master identity, user-entered details and all existing relationship links.
        const merged: ContactRecord = {
          ...previous,
          name: previous.name,
          phone: previous.phone || phone,
          whatsappName: waName,
          whatsappJid: jid || previous.whatsappJid || ""
        };
        if (merged.whatsappName !== previous.whatsappName || merged.whatsappJid !== previous.whatsappJid || merged.phone !== previous.phone) {
          next[currentIndex] = merged;
          changedById.set(merged.id, merged);
          refreshed++;
        }
      } else {
        const record: ContactRecord = {
          id: uid(),
          name: waName,
          phone,
          role: "Other",
          notes: "Imported from the linked WhatsApp address book.",
          whatsappName: waName,
          whatsappJid: jid
        };
        next.unshift(record);
        changedById.set(record.id, record);
        added++;
      }
    }
    if (changedById.size) {
      contactsRef.current = next;
      setContacts(next);
      changedById.forEach(record => remoteUpsert("contacts", {
        id: record.id, name: record.name, phone: record.phone, role: record.role, notes: record.notes,
        whatsapp_name: record.whatsappName || "", whatsapp_jid: record.whatsappJid || ""
      }));
    }
    if (added || refreshed) setNotice(`WhatsApp directory sync: ${added} new, ${refreshed} updated. Existing master records and links were preserved.`);
  };

  const importWhatsAppGroups = (incoming: SavedWhatsAppGroup[]) => {
    const byJid = new Map<string, SavedWhatsAppGroup>();
    for (const saved of savedWhatsAppGroupsRef.current) {
      const jid = String(saved.jid || saved.id || "").trim().toLowerCase();
      if (!jid.endsWith("@g.us")) continue;
      const previous = byJid.get(jid);
      byJid.set(jid, previous ? {
        ...previous,
        ...saved,
        id: previous.id || saved.id,
        jid,
        name: saved.name && saved.name !== "WhatsApp group" ? saved.name : previous.name,
        description: saved.description || previous.description || "",
        size: Number(saved.size) > 0 ? saved.size : previous.size,
        lastSyncedAt: saved.lastSyncedAt || previous.lastSyncedAt
      } : { ...saved, jid });
    }
    const next = [...byJid.values()];
    const duplicatesRemoved = savedWhatsAppGroupsRef.current.length - next.length;
    const changed: SavedWhatsAppGroup[] = [];
    for (const group of incoming) {
      const jid = String(group.jid || group.id || "").trim().toLowerCase();
      if (!jid.endsWith("@g.us")) continue;
      const existingIndex = next.findIndex(item => String(item.jid || "").trim().toLowerCase() === jid);
      const previous = existingIndex >= 0 ? next[existingIndex] : undefined;
      const sourceId = String(group.id || "");
      const record: SavedWhatsAppGroup = {
        id: previous?.id || (sourceId && !sourceId.toLowerCase().endsWith("@g.us") ? sourceId : uid()),
        jid,
        name: String(group.name || group.subject || previous?.name || "WhatsApp group"),
        description: String(group.description || previous?.description || ""),
        size: Number(group.size ?? previous?.size ?? 0),
        lastSyncedAt: String(group.lastSyncedAt || previous?.lastSyncedAt || new Date().toISOString())
      };
      if (previous) {
        if (previous.name !== record.name || previous.description !== record.description || previous.size !== record.size || previous.lastSyncedAt !== record.lastSyncedAt) {
          next[existingIndex] = record;
          changed.push(record);
        }
      } else {
        next.push(record);
        changed.push(record);
      }
    }
    if (duplicatesRemoved || changed.length) {
      savedWhatsAppGroupsRef.current = next;
      setSavedWhatsAppGroups(next);
      changed.forEach(group => remoteUpsert("whatsapp_groups", {
        id: group.id, jid: group.jid, name: group.name, description: group.description,
        member_count: group.size || 0, last_synced_at: group.lastSyncedAt || null
      }));
      setNotice("WhatsApp groups: removed " + duplicatesRemoved + " duplicate saved group record(s); " + changed.length + " new or updated. Different groups with the same name were preserved.");
    }
  };

  // Consolidate pre-existing duplicate WhatsApp contacts in the AXIVESTRA master register.
  // IDs referenced by properties, role links, tasks, finance, risks, approvals and documents
  // are re-pointed to the surviving contact before duplicate cloud rows are soft-deleted.
  useEffect(() => {
    if (company?.role === "read_only") return;
    const result = deduplicateMasterContacts(contactsRef.current);
    if (!result.duplicatesRemoved) return;

    const remap = result.remap;
    contactIdRemapRef.current = { ...contactIdRemapRef.current, ...remap };
    const mapped = remapWorkspaceContactReferences({
      properties, tasks, financials, riskRecords, approvalRequests
    }, remap);

    contactsRef.current = result.contacts as ContactRecord[];
    setContacts(result.contacts as ContactRecord[]);
    setProperties(mapped.properties as PropertyRecord[]);
    setTasks(mapped.tasks as TaskRecord[]);
    setFinancials(mapped.financials as FinancialRecord[]);
    setRiskRecords(mapped.riskRecords as RiskRecord[]);
    setApprovalRequests(mapped.approvalRequests as ApprovalRequest[]);
    setDocuments(current => current.map(document => ({
      ...document,
      contactId: document.contactId ? (remap[document.contactId] || document.contactId) : document.contactId
    })));
    setEditingProperty(current => current ? ({
      ...current,
      primaryContactId: current.primaryContactId ? (remap[current.primaryContactId] || current.primaryContactId) : current.primaryContactId,
      moduleData: remapWorkspaceContactReferences({ properties: [current] }, remap).properties[0].moduleData as Record<string, string>
    }) : current);
    setEditingContact(current => current && remap[current.id]
      ? (result.contacts.find(contact => contact.id === remap[current.id]) as ContactRecord || current)
      : current);
    setEditingTask(current => current?.contactId ? ({ ...current, contactId: remap[current.contactId] || current.contactId }) : current);
    setEditingFinancial(current => current?.contactId ? ({ ...current, contactId: remap[current.contactId] || current.contactId }) : current);
    setDocumentContact(current => remap[current] || current);
    setTaskPrefill(current => current?.contactId ? ({ ...current, contactId: remap[current.contactId] || current.contactId }) : current);
    setWhatsAppPrefill(current => current?.contactId ? ({ ...current, contactId: remap[current.contactId] || current.contactId }) : current);

    void localDb.documents.toArray().then(async stored => {
      const updates = stored.filter(document => document.contactId && remap[document.contactId]).map(document => ({
        ...document, contactId: remap[document.contactId!]
      }));
      if (updates.length) await localDb.documents.bulkPut(updates);
    }).catch(error => setNotice("Contact links were merged, but one or more document links need a local-vault retry: " + (error instanceof Error ? error.message : String(error))));

    if (company && userId) {
      const deleted = result.removedIds.map(recordKey => ({ recordType: "contact", recordKey }));
      void softDeleteCompanyRecords(company, userId, deleted).catch(error => {
        setNotice("Local duplicate contacts were merged. Cloud duplicate cleanup needs attention: " + (error instanceof Error ? error.message : String(error)));
      });
    }
    setNotice("Merged " + result.duplicatesRemoved + " duplicate WhatsApp contact record(s). Contact details were combined and every saved AXIVESTRA contact link was retained.");
  }, [contacts, properties, tasks, financials, riskRecords, approvalRequests, company?.id, company?.role, userId]);

  // Rehydrate the master contact/group lists from the saved Windows WhatsApp cache on app open,
  // when the app returns to the foreground, and periodically while open. This is additive: existing
  // user-edited contact names and records are preserved by the import merge functions above.
  useEffect(() => {
    if (company?.role === "read_only") return;
    let cancelled = false;
    let inFlight = false;
    const restoreSavedWhatsAppDirectory = async () => {
      if (cancelled || inFlight) return;
      inFlight = true;
      try {
        type CachedDirectory = {
          contacts?: SyncedWhatsAppContact[];
          groups?: SavedWhatsAppGroup[];
          addressBook?: { contacts?: SyncedWhatsAppContact[]; groups?: SavedWhatsAppGroup[] };
          ok?: boolean;
        };
        let data: CachedDirectory | null = null;
        const nativeApi = (window as Window & {
          estateflowWhatsApp?: { getAddressBook: () => Promise<{ contacts?: SyncedWhatsAppContact[]; groups?: SavedWhatsAppGroup[] }> };
        }).estateflowWhatsApp;
        if (nativeApi?.getAddressBook) {
          data = await nativeApi.getAddressBook();
        } else {
          let host = "";
          let token = "";
          try {
            host = localStorage.getItem("estateflow.whatsapp.host") || "";
            token = localStorage.getItem("estateflow.whatsapp.token") || "";
          } catch {}
          if (!host.trim() || !token.trim()) return;
          const base = host.trim().replace(/\/+$/, "");
          let parsed: URL;
          try { parsed = new URL(base); } catch { return; }
          if (!["http:", "https:"].includes(parsed.protocol)) return;
          const hostname = parsed.hostname.toLowerCase();
          const privateHost = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(hostname)
            || hostname.endsWith(".local") || /^10\./.test(hostname)
            || /^192\.168\./.test(hostname) || /^172\.(1[6-9]|2\d|3[01])\./.test(hostname);
          if (parsed.protocol === "http:" && !privateHost) return;
          const response = await fetch(base + "/api/address-book", {
            headers: { "X-EstateFlow-Token": token, "Cache-Control": "no-store" }
          });
          if (!response.ok) return;
          data = await response.json() as CachedDirectory;
          if (data?.ok === false) return;
        }
        if (cancelled || !data) return;
        const book = data.addressBook || data;
        const contacts = Array.isArray(book.contacts) ? book.contacts : [];
        const groups = Array.isArray(book.groups) ? book.groups : [];
        if (contacts.length) importWhatsAppContacts(contacts);
        if (groups.length) importWhatsAppGroups(groups);
      } catch {
        // A disconnected PC, expired token, or offline phone must not clear local records.
      } finally {
        inFlight = false;
      }
    };
    const onFocus = () => { void restoreSavedWhatsAppDirectory(); };
    void restoreSavedWhatsAppDirectory();
    window.addEventListener("focus", onFocus);
    const refresh = window.setInterval(() => { void restoreSavedWhatsAppDirectory(); }, 60000);
    return () => {
      cancelled = true;
      window.removeEventListener("focus", onFocus);
      window.clearInterval(refresh);
    };
  }, [company?.id, company?.role]);

  const saveTask = (data: Omit<TaskRecord, "id" | "done">) => {
    const now = new Date().toISOString();
    const priorAssignee = editingTask?.assignedTo?.trim() || "";
    const nextAssignee = data.assignedTo?.trim() || "";
    const assignmentChanged = Boolean(editingTask && priorAssignee !== nextAssignee);
    const assignmentHistory = [...(editingTask?.assignmentHistory || [])];
    if (editingTask && priorAssignee && assignmentHistory.length === 0) {
      assignmentHistory.push({ assignedTo: priorAssignee, assignedAt: editingTask.assignedAt || editingTask.createdAt || now });
    }
    if (!editingTask && nextAssignee) assignmentHistory.push({ assignedTo: nextAssignee, assignedAt: now });
    if (editingTask && assignmentChanged && nextAssignee) assignmentHistory.push({ assignedTo: nextAssignee, assignedAt: now });
    const latestAssignmentAt = assignmentHistory[assignmentHistory.length - 1]?.assignedAt || editingTask?.assignedAt || editingTask?.createdAt || now;
    const record: TaskRecord = editingTask
      ? { ...editingTask, ...data, assignedTo: nextAssignee, createdAt: editingTask.createdAt || now,
          assignedAt: latestAssignmentAt, assignmentHistory }
      : { ...data, assignedTo: nextAssignee, id: uid(), done: false, createdAt: now, assignedAt: latestAssignmentAt, assignmentHistory };
    setTasks(prev => (editingTask
      ? prev.map(item => item.id === record.id ? record : item)
      : [...prev, record]).sort((a,b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`)));
    remoteUpsert("tasks", {
      id: record.id, title: record.title, due_date: record.date, due_time: record.time,
      task_type: record.type, property_id: record.propertyId || null, contact_id: record.contactId || null,
      property_label: record.property, notes: record.notes, is_done: record.done
    });
    closeTaskForm();
    setNotice("Task saved on this device. Background notifications still require a scheduler.");
  };
  const captureScopeId = company?.id || (personalUserId ? "personal:" + personalUserId : "local-device");
  const captureDocumentSynopsis = async (capture: { text: string; sourceLabel: string; sourceRefs: string[]; extractionMethod: "document-synopsis" | "document-ai-review" }) => {
    try {
      const sourceRefs = [...capture.sourceRefs].sort();
      await persistCaptureSource({
        source: "document",
        sourceLabel: capture.sourceLabel,
        text: capture.text,
        scopeId: captureScopeId,
        companyId: company?.id || undefined,
        sourceKey: "document-review:" + capture.extractionMethod + ":" + sourceRefs.join("|") + ":" + capture.text.length + ":" + capture.text.slice(0, 80),
        sourceRef: sourceRefs.join(","),
        linkedDocumentIds: sourceRefs,
        extractionMethod: capture.extractionMethod
      });
      setNotice("Document synopsis saved to Capture Inbox with links to the selected source files.");
    } catch {
      setNotice("Document analysis completed, but its Capture Inbox entry could not be saved. The original vault files remain available.");
    }
  };

  const handleWhatsAppExportImport = async (payload: WhatsAppExportImportPayload) => {
    if (company?.role === "read_only") throw new Error("Read-only company access cannot import WhatsApp exports.");
    if (!payload.archiveFile || !payload.transcriptFile) throw new Error("The original ZIP and transcript are required.");
    const now = new Date().toISOString();
    const recordId = uid();
    const title = (payload.chatKind === "group" ? "WhatsApp group · " : "WhatsApp chat · ") + payload.chatTitle.trim();
    const attachmentAnalysis = payload.attachmentAnalysis;
    const selectedChatAssets = payload.analysis.assets.filter(item => payload.selectedAssetIds.includes(item.id));
    const selectedAttachmentAssets = (attachmentAnalysis?.assets || []).filter(item => payload.selectedAttachmentAssetIds.includes(item.id));
    const selectedAssets = [...selectedChatAssets, ...selectedAttachmentAssets];
    const selectedChatFinancialMentions = payload.analysis.financialMentions.filter(item => payload.selectedFinancialMentionIds.includes(item.id));
    const selectedAttachmentFinancialMentions = (attachmentAnalysis?.financialMentions || []).filter(item => payload.selectedAttachmentFinancialMentionIds.includes(item.id));
    const selectedFinancialMentions = [...selectedChatFinancialMentions, ...selectedAttachmentFinancialMentions];
    const selectedChatActions = payload.analysis.actionMentions.filter(item => payload.selectedActionMentionIds.includes(item.id));
    const selectedAttachmentActions = (attachmentAnalysis?.actionMentions || []).filter(item => payload.selectedAttachmentActionMentionIds.includes(item.id));
    const selectedActionMentions = [...selectedChatActions, ...selectedAttachmentActions];
    const allLocations = [...payload.analysis.locations, ...(attachmentAnalysis?.locations || [])];
    const allAddressMentions = [...payload.analysis.addressMentions, ...(attachmentAnalysis?.addressMentions || [])]
      .filter((item,index,all)=>all.findIndex(other=>other.messageId===item.messageId&&other.address.trim().toLocaleLowerCase()===item.address.trim().toLocaleLowerCase())===index);
    const allContactMentions = [...payload.analysis.contactMentions, ...(attachmentAnalysis?.contactMentions || [])];
    const allLinks = [...payload.analysis.links, ...(attachmentAnalysis?.links || [])];
    const extractedFiles = payload.attachmentExtractions || [];
    const extractedFilesWithText = extractedFiles.filter(item => item.content.trim());
    const extractedOcrPages = extractedFiles.reduce((sum,item)=>sum+Number(item.ocrPages||0),0);
    const extractionFailures = extractedFiles.filter(item => item.error).length;
    const selectedUnits = selectedAssets.map(item => {
      const sourceMessageIds = item.sourceMessageIds || [item.messageId];
      const matchedAddresses = [...new Set(allAddressMentions
        .filter(address => sourceMessageIds.includes(address.messageId))
        .map(address => address.address.trim()).filter(Boolean))];
      const unitAddress = matchedAddresses.length === 1 ? matchedAddresses[0] : "";
      const areaUnitText = String(item.areaUnit || "").toLowerCase();
      const areaUnit = /yd/.test(areaUnitText) ? "sq yd" : /sq\.?\s*m/.test(areaUnitText) ? "sq m"
        : /acre/.test(areaUnitText) ? "acre" : /gunta/.test(areaUnitText) ? "gunta"
        : /cent/.test(areaUnitText) ? "cent" : "sq ft";
      const configuration = ["Studio","1 BHK","2 BHK","3 BHK","4 BHK","5+ BHK","Duplex","Triplex","Penthouse","Villa","Independent house","Plot only","Other"]
        .find(value => value.toLowerCase() === String(item.configuration || "").toLowerCase()) || "";
      return createAssetUnit({
        name: item.configuration ? item.category + " · " + item.configuration : item.category,
        category: item.category,
        address: unitAddress,
        configuration,
        areaValue: item.areaValue,
        areaUnit,
        srRate: item.srRate || "",
        srValue: item.srValue || "",
        marketRate: item.marketRate || "",
        marketValue: item.marketValue || "",
        settlementRate: item.settlementRate || "",
        settlementValue: item.settlementValue || "",
        notes: "Suggested from WhatsApp message by " + item.sourceSender + " on " + item.date + ". Confirm the property identity, size, rate and value against source evidence.",
        sourceMessageIds: item.sourceMessageIds || [item.messageId]
      });
    });
    const participants = [...new Set(payload.analysis.participants.map(name => String(name).trim()).filter(Boolean))];
    let nextContacts = [...contactsRef.current];
    const participantIds = new Map<string,string>();
    const createdContacts: ContactRecord[] = [];
    for (const name of participants) {
      const existing = nextContacts.find(contact => contact.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase()
        || String(contact.whatsappName || "").trim().toLocaleLowerCase() === name.toLocaleLowerCase());
      if (existing) { participantIds.set(name, existing.id); continue; }
      if (!payload.includeParticipants) continue;
      const contact: ContactRecord = {
        id: uid(), name, phone: "", role: "Other",
        notes: "Name observed as a sender in the WhatsApp export '" + payload.chatTitle + "'. Identity and phone number are not verified; link this person to an existing master contact before outreach.",
        whatsappName: name
      };
      nextContacts.unshift(contact);
      createdContacts.push(contact);
      participantIds.set(name, contact.id);
    }

    const record: PropertyRecord = {
      id: recordId,
      title,
      module: "WhatsApp Import Register",
      location: "",
      value: "",
      status: "Imported · Review required",
      contact: participants[0] || "",
      primaryContactId: "",
      targetDeadline: "",
      nextFollowUpDate: "",
      nextAction: "Review extracted property, amount and action mentions; verify against source chat and media.",
      notes: "Imported from a WhatsApp " + payload.chatKind + " ZIP export. Original ZIP, transcript, structured message index and all extracted attachments are stored in the local Document Vault. Money amounts in chat messages are mentions only and have not been recorded as verified transactions. Property and action candidates require review.",
      createdAt: now,
      surveyNumber: "",
      ownershipDetails: "",
      areaValue: "",
      areaUnit: "sq ft",
      dimensions: "",
      ratePerUnit: "",
      moduleData: {
        __whatsappChatTitle: payload.chatTitle,
        __whatsappChatKind: payload.chatKind,
        __whatsappMessageCount: String(payload.analysis.messageCount),
        __whatsappFirstDate: payload.analysis.firstDate,
        __whatsappLastDate: payload.analysis.lastDate,
        __whatsappSourceZipName: payload.archiveFile.name,
        __whatsappParticipants: participants.join(", "),
        __whatsappAssetSummary: selectedAssets.length + " property / unit candidates selected for review; each is saved separately below.",
        __whatsappFinancialSummary: selectedFinancialMentions.length + " unverified amount / rate mentions; not financial transactions.",
        __whatsappActionSummary: selectedActionMentions.length + " unscheduled, unassigned work suggestions.",
        __whatsappLocationSummary: allLocations.length + " shared map coordinate mention(s).",
        __whatsappAddressSummary: allAddressMentions.length + " textual address mention(s) preserved; linked to a property only when exactly one source-matched address exists.",
        __whatsappAddressMentions: JSON.stringify(allAddressMentions),
        __whatsappContactSummary: allContactMentions.length + " phone / email mentions; verify the owner before updating contact details.",
        __whatsappDocumentExtractionSummary: extractedFilesWithText.length + " files with extracted text · " + extractedOcrPages + " OCR pages · " + extractionFailures + " files need manual review.",
        __whatsappStructuredIndexName: "WhatsApp structured message index.json",
        __whatsappTranscriptPath: payload.transcriptPath,
        __whatsappFinancialMentions: JSON.stringify(selectedFinancialMentions),
        __whatsappActionMentions: JSON.stringify(selectedActionMentions),
        __whatsappLocations: JSON.stringify(allLocations),
        __whatsappLinks: JSON.stringify(allLinks),
        __whatsappContactMentions: JSON.stringify(allContactMentions),
        __whatsappParticipantNames: JSON.stringify(participants),
        __assetUnits: serializeAssetUnits(selectedUnits)
      }
    };
    const safeFileStem = payload.chatTitle.trim().replace(/[^a-z0-9-_]+/gi,"-").replace(/^-+|-+$/g,"").slice(0,60) || "whatsapp-chat";
    const structuredIndex = new File([JSON.stringify({
      format: "AXIVESTRA_WHATSAPP_IMPORT",
      schemaVersion: 1,
      importedAt: now,
      conversation: { title: payload.chatTitle, kind: payload.chatKind, transcriptPath: payload.transcriptPath },
      messageCount: payload.analysis.messageCount,
      participants: payload.analysis.participants,
      messages: payload.analysis.messages,
      assets: selectedAssets,
      financialMentions: selectedFinancialMentions,
      actionMentions: selectedActionMentions,
      locations: allLocations,
      addressMentions: allAddressMentions,
      links: allLinks,
      contactMentions: allContactMentions,
      attachmentPaths: payload.attachmentPaths,
      attachmentExtractions: extractedFiles.map(item=>({name:item.name,kind:item.kind,pages:item.pages,ocrPages:item.ocrPages,error:item.error||""})),
      attachmentCandidates: {
        assets: selectedAttachmentAssets,
        financialMentions: selectedAttachmentFinancialMentions,
        actionMentions: selectedAttachmentActions
      }
    }, null, 2)], safeFileStem + "-structured-index.json", { type: "application/json", lastModified: Date.now() });
    const attachmentExtractionIndex = new File([JSON.stringify({
      format: "AXIVESTRA_WHATSAPP_ATTACHMENT_EXTRACTION",
      schemaVersion: 1,
      importedAt: now,
      chatTitle: payload.chatTitle,
      files: extractedFiles.map(item=>({name:item.name,kind:item.kind,pages:item.pages,ocrPages:item.ocrPages,error:item.error||""})),
      candidateCounts: {
        assets:selectedAttachmentAssets.length,
        financialMentions:selectedAttachmentFinancialMentions.length,
        actionMentions:selectedAttachmentActions.length,
        locations:attachmentAnalysis?.locations.length||0,
        contactMentions:attachmentAnalysis?.contactMentions.length||0
      }
    },null,2)], safeFileStem + "-attachment-extraction-index.json",{type:"application/json",lastModified:Date.now()});
    const extractedTextFiles = extractedFilesWithText.map((item,index)=>({
      file: new File([item.content],safeFileStem+"-attachment-"+String(index+1).padStart(3,"0")+".txt",{type:"text/plain",lastModified:Date.now()}),
      category: "WhatsApp extracted attachment text",
      note: "Extracted text/OCR from ZIP attachment: " + item.name + " · " + item.kind + " · " + item.ocrPages + " OCR page(s). Original source file is preserved separately."
    }));
    const sourceFiles: Array<{ file: File; category: string; note: string }> = [
      { file: payload.archiveFile, category: "WhatsApp original ZIP", note: "Original export ZIP. Preserved without modification." },
      { file: payload.transcriptFile, category: "WhatsApp chat transcript", note: "Selected transcript path inside ZIP: " + payload.transcriptPath },
      { file: structuredIndex, category: "WhatsApp structured message index", note: "Chronological message index and reviewable extraction candidates. Amounts and tasks remain unverified suggestions." },
      { file: attachmentExtractionIndex, category: "WhatsApp attachment extraction index", note: "Extraction coverage and detected candidates for each attachment; original evidence remains preserved." },
      ...extractedTextFiles,
      ...payload.attachments.map((file,index) => {
        const relativePath = payload.attachmentPaths[index] || file.name;
        const mime = String(file.type || "").toLowerCase();
        const category = mime.startsWith("image/") ? "WhatsApp image"
          : mime.startsWith("video/") ? "WhatsApp video"
          : mime.startsWith("audio/") ? "WhatsApp audio"
          : /\.(pdf|docx?|xlsx?|pptx?|csv|txt|vcf)$/i.test(relativePath) ? "WhatsApp document"
          : "WhatsApp attachment";
        return { file, category, note: "Extracted from original ZIP path: " + relativePath };
      })
    ];
    const vaultDocs = sourceFiles.map(source => {
      const id = uid();
      return {
        id,
        companyId: company?.id || "",
        propertyId: recordId,
        property: title,
        contactId: payload.chatKind === "individual" ? (participantIds.get(participants[0] || "") || "") : "",
        name: source.file.name,
        category: source.category,
        storagePath: "local-vault:" + id,
        mimeType: source.file.type || "application/octet-stream",
        sizeBytes: source.file.size,
        expiresOn: "",
        notes: "WhatsApp source: " + payload.chatTitle + ". " + source.note,
        createdAt: now,
        file: source.file
      };
    });
    try {
      await localDb.documents.bulkPut(vaultDocs);
    } catch (error) {
      throw new Error("AXIVESTRA could not save the ZIP and extracted files into this device's local vault. Check available storage and try a smaller export. " + (error instanceof Error ? error.message : String(error)));
    }

    let inboxCapturesSaved = 0;
    let inboxCaptureWarning = false;
    try {
      const transcriptDocument = vaultDocs.find(item => item.category === "WhatsApp chat transcript");
      const transcriptText = await payload.transcriptFile.text();
      const chatText = title + "\nConversation type: " + payload.chatKind
        + "\nMessages: " + payload.analysis.messageCount
        + "\nParticipants: " + participants.join(", ")
        + "\nOriginal transcript: " + (transcriptDocument?.name || payload.transcriptPath)
        + "\n\n" + transcriptText;
      const chatResult = await persistCaptureSource({
        source: "whatsapp",
        sourceLabel: "WhatsApp · " + payload.chatTitle,
        text: chatText,
        scopeId: captureScopeId,
        companyId: company?.id || undefined,
        sourceKey: "whatsapp-chat:" + payload.archiveFile.name + ":" + payload.archiveFile.size + ":" + payload.archiveFile.lastModified + ":" + payload.transcriptPath + ":" + payload.analysis.messageCount,
        sourceRef: transcriptDocument?.storagePath,
        linkedRecordId: recordId,
        linkedDocumentIds: vaultDocs.map(item => item.id),
        extractionMethod: "whatsapp-transcript"
      });
      if (!chatResult.duplicate) inboxCapturesSaved += 1;

      for (let index = 0; index < extractedFilesWithText.length; index += 1) {
        const extraction = extractedFilesWithText[index];
        const extractedFile = extractedTextFiles[index]?.file;
        const extractedDocument = extractedFile
          ? vaultDocs.find(item => item.name === extractedFile.name && item.category === "WhatsApp extracted attachment text")
          : undefined;
        const originalAttachment = payload.attachments.find((file, attachmentIndex) =>
          (payload.attachmentPaths[attachmentIndex] || file.name).split("/").pop() === extraction.name
        );
        const attachmentResult = await persistCaptureSource({
          source: "whatsapp",
          sourceLabel: "WhatsApp attachment OCR · " + extraction.name,
          text: extraction.content,
          scopeId: captureScopeId,
          companyId: company?.id || undefined,
          sourceKey: "whatsapp-attachment:" + payload.archiveFile.name + ":" + payload.archiveFile.size + ":" + payload.archiveFile.lastModified + ":" + extraction.name + ":" + extraction.content.length,
          sourceRef: extractedDocument?.storagePath || undefined,
          linkedRecordId: recordId,
          linkedDocumentIds: [extractedDocument?.id, ...(originalAttachment ? vaultDocs.filter(item => item.name === originalAttachment.name).map(item => item.id) : [])].filter(Boolean) as string[],
          extractionMethod: "document-ocr"
        });
        if (!attachmentResult.duplicate) inboxCapturesSaved += 1;
      }
    } catch {
      inboxCaptureWarning = true;
    }

    setProperties(previous => [record, ...previous]);
    remoteUpsert("property_records", {
      id: record.id, title: record.title, module: record.module, location: record.location, value: null,
      status: record.status, contact: record.contact, primary_contact_id: null,
      target_deadline: null, next_follow_up_date: null, next_action: record.nextAction, notes: record.notes,
      created_at: record.createdAt, survey_number: "", ownership_details: "", area_value: null,
      area_unit: record.areaUnit, dimensions: "", rate_per_unit: null, module_data: record.moduleData
    });
    if (createdContacts.length) {
      contactsRef.current = nextContacts;
      setContacts(nextContacts);
      createdContacts.forEach(contact => remoteUpsert("contacts", {
        id: contact.id, name: contact.name, phone: "", role: contact.role, notes: contact.notes,
        whatsapp_name: contact.whatsappName || "", whatsapp_jid: ""
      }));
    }
    setDocuments(previous => [
      ...vaultDocs.map(({ id, propertyId, property, contactId, name, category, storagePath, mimeType, sizeBytes, expiresOn, notes, createdAt }) =>
        ({ id, propertyId, property, contactId, name, category, storagePath, mimeType, sizeBytes, expiresOn, notes, createdAt })),
      ...previous
    ]);

    const suggestions: TaskRecord[] = selectedActionMentions.map(item => {
      const contactId = participantIds.get(item.sender) || "";
      return {
        id: uid(),
        title: item.title.slice(0,180),
        date: "",
        time: "",
        type: "WhatsApp action suggestion",
        property: title,
        propertyId: recordId,
        contactId: contactId || undefined,
        contactName: item.sender || "",
        notes: "Unscheduled suggestion extracted from " + payload.chatTitle + " on " + (item.date || "an undated message") + ". Source message: " + item.excerpt + ". Verify the context, person responsible and due date before scheduling or acting.",
        done: false,
        createdAt: now,
        assignedAt: now,
        assignedTo: "",
        moduleName: "WhatsApp Import Register",
        priority: "Normal",
        nextAction: "Review source and set an owner / due date."
      };
    });
    if (suggestions.length) {
      setTasks(previous => [...suggestions, ...previous]);
      suggestions.forEach(task => remoteUpsert("tasks", {
        id: task.id, title: task.title, due_date: "", due_time: "", task_type: task.type,
        property_id: recordId, contact_id: task.contactId || null, property_label: title,
        notes: task.notes, is_done: false
      }));
    }
    setAuditEvents(previous => [{
      id: uid(), at: now, action: "created" as const, entity: "WhatsApp Import",
      recordId, label: "Imported WhatsApp " + payload.chatKind + " export · " + payload.analysis.messageCount + " messages · " + extractedTextFiles.length + " attachment text extractions"
    }, ...previous].slice(0,500));
    go("WhatsApp Import Register");
    setNotice("WhatsApp export organised. Saved the original ZIP, transcript, all " + payload.attachments.length + " source attachments, structured indexes and " + extractedTextFiles.length + " searchable extracted-text files (" + extractedOcrPages + " OCR pages). " + createdContacts.length + " participant contacts added; " + suggestions.length + " action suggestions remain unassigned until reviewed. " + inboxCapturesSaved + " source-linked Capture Inbox item(s) added. " + (inboxCaptureWarning ? "Capture Inbox indexing needs review; the original files remain in the vault. " : "") + (extractionFailures ? extractionFailures + " file(s) need manual review." : ""));
  };

  const deleteProperty = (id: string) => { const record = properties.find(item => item.id === id); if (!window.confirm(`Delete ${record?.title || "this record"}? This removes it from your AXIVESTRA workspace.`)) return; setProperties(prev => prev.filter(p => p.id !== id)); remoteDelete("property_records", id); };
  const deleteContact = (id: string) => { setContacts(prev => prev.filter(c => c.id !== id)); remoteDelete("contacts", id); };
  const deleteTask = (id: string) => { setTasks(prev => prev.filter(t => t.id !== id)); remoteDelete("tasks", id); };
  const saveFinancial = (data: Omit<FinancialRecord, "id">) => {
    const record: FinancialRecord = editingFinancial ? { ...editingFinancial, ...data } : { ...data, id: uid() };
    setFinancials(prev => editingFinancial
      ? prev.map(item => item.id === record.id ? record : item)
      : [record, ...prev]);
    remoteUpsert("financial_transactions", {
      id: record.id,
      property_id: record.propertyId || null,
      property_label: record.property,
      contact_id: record.contactId || null,
      transaction_type: record.type,
      amount: parseIndianAmount(record.amount) ?? 0,
      transaction_date: record.date,
      party: record.party,
      reference_number: record.reference,
      notes: record.notes
    });
    closeFinancialForm();
    setNotice("Financial transaction saved on this device.");
  };
  const deleteFinancial = (id: string) => {
    setFinancials(prev => prev.filter(item => item.id !== id));
    remoteDelete("financial_transactions", id);
  };

  const saveRisk = (data: Omit<RiskRecord, "id" | "createdAt">) => {
    const record: RiskRecord = { ...data, id: uid(), createdAt: new Date().toISOString() };
    setRiskRecords(prev => [record, ...prev]);
    remoteUpsert("risk_register", {
      id: record.id, title: record.title, category: record.category, severity: record.severity,
      status: record.status, owner: record.owner, due_date: record.dueDate || null,
      entity_label: record.entity, property_id: record.propertyId || null, contact_id: record.contactId || null,
      mitigation: record.mitigation, created_at: record.createdAt
    });
    setShowRiskForm(false);
    setNotice("Risk saved on this device.");
  };
  const closeRisk = (record: RiskRecord) => {
    const updated = { ...record, status: record.status === "Closed" ? "Open" : "Closed" };
    setRiskRecords(prev => prev.map(item => item.id === record.id ? updated : item));
    remoteUpsert("risk_register", {
      id: updated.id, title: updated.title, category: updated.category, severity: updated.severity,
      status: updated.status, owner: updated.owner, due_date: updated.dueDate || null,
      entity_label: updated.entity, property_id: updated.propertyId || null, contact_id: updated.contactId || null,
      mitigation: updated.mitigation, created_at: updated.createdAt
    });
  };
  const deleteRisk = (id: string) => {
    setRiskRecords(prev => prev.filter(item => item.id !== id));
    remoteDelete("risk_register", id);
  };
  const saveApproval = (data: Omit<ApprovalRequest, "id" | "requestedAt" | "decidedAt" | "decisionNotes" | "status">) => {
    const record: ApprovalRequest = { ...data, id: uid(), requestedAt: new Date().toISOString(), decidedAt: "", decisionNotes: "", status: "pending" };
    setApprovalRequests(prev => [record, ...prev]);
    remoteUpsert("approval_requests", {
      id: record.id, title: record.title, approval_type: record.area, entity_label: record.entity,
      property_id: record.propertyId || null, contact_id: record.contactId || null,
      requested_by: record.requestedBy, approver: record.approver, priority: record.priority,
      status: record.status, rationale: record.rationale, decision_notes: "", requested_at: record.requestedAt, decided_at: null
    });
    setShowApprovalForm(false);
    setNotice("Approval request saved on this device.");
  };
  const decideApproval = (record: ApprovalRequest, status: "approved" | "rejected") => {
    const updated: ApprovalRequest = { ...record, status, decisionNotes: status === "approved" ? "Approved in AXIVESTRA." : "Rejected in AXIVESTRA.", decidedAt: new Date().toISOString() };
    setApprovalRequests(prev => prev.map(item => item.id === record.id ? updated : item));
    remoteUpsert("approval_requests", {
      id: updated.id, title: updated.title, approval_type: updated.area, entity_label: updated.entity,
      property_id: updated.propertyId || null, contact_id: updated.contactId || null,
      requested_by: updated.requestedBy, approver: updated.approver, priority: updated.priority,
      status: updated.status, rationale: updated.rationale, decision_notes: updated.decisionNotes,
      requested_at: updated.requestedAt, decided_at: updated.decidedAt
    });
  };
  const deleteApproval = (id: string) => {
    setApprovalRequests(prev => prev.filter(item => item.id !== id));
    remoteDelete("approval_requests", id);
  };
  const toggleTask = (id: string) => {
    const task = tasks.find(item => item.id === id);
    if (!task) return;
    const isDone = !task.done;
    if (isDone && String(task.type || "").toLocaleLowerCase().includes("follow")) {
      const record = properties.find(item => item.id === task.propertyId);
      if (record) setNextFollowUpPrompt({ record, contactId: task.contactId || task.followUpContactIds?.[0], description: "Follow up · " + record.title, notes: task.nextAction ? "Next action: " + task.nextAction : "" });
    }
    setTasks(prev => prev.map(item => item.id === id ? { ...item, done: isDone } : item));
    remoteUpdateTask(id, { is_done: isDone });
  };

  return (
    <main
      className={company?.role === "read_only" ? "app-shell ax-modern-shell workspace-readonly" : "app-shell ax-modern-shell"}
      onPointerDownCapture={event => {
        if (experienceSettings.reducedMotion || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const target = event.target instanceof Element
          ? event.target.closest(".nav-item,.primary-button,.secondary-button,.ax-action-primary,.ax-action-ghost,.icon-button")
          : null;
        if (!(target instanceof HTMLElement)) return;
        const rect = target.getBoundingClientRect();
        target.style.setProperty("--ax-origin-x", Math.max(0, Math.min(rect.width, event.clientX - rect.left)) + "px");
        target.style.setProperty("--ax-origin-y", Math.max(0, Math.min(rect.height, event.clientY - rect.top)) + "px");
      }}
      onClickCapture={event => {
        if (!company) return;
        const target = event.target instanceof Element ? event.target : null;
        const button = target?.closest("button");
        if (!button) return;
        if (company.role === "read_only" && (
          button.classList.contains("primary-button") ||
          button.classList.contains("edit-button") ||
          button.classList.contains("delete-button") ||
          button.classList.contains("decision-button") ||
          button.classList.contains("task-check") ||
          button.type === "submit"
        )) {
          event.preventDefault();
          event.stopPropagation();
          setNotice("This account has read-only company access. Ask an owner to change your role if you need to edit records.");
          return;
        }
        if (company.role === "staff" && button.classList.contains("decision-button")) {
          event.preventDefault();
          event.stopPropagation();
          setNotice("Staff can submit approval requests but cannot approve or reject them. Ask a manager, admin or owner to decide.");
          return;
        }
        if (company.role === "staff" && button.classList.contains("delete-button")) {
          event.preventDefault();
          event.stopPropagation();
          setNotice("Staff cannot delete shared company records. Ask a manager or owner.");
        }
      }}
      onSubmitCapture={event => {
        if (company?.role === "read_only") {
          event.preventDefault();
          event.stopPropagation();
          setNotice("This account has read-only company access.");
        }
      }}
    >
      <aside id="axivestra-primary-sidebar" className={`sidebar ${mobileMenu ? "sidebar-open" : ""}`} role="complementary" aria-label="Primary navigation" aria-hidden={!mobileMenu && window.matchMedia("(max-width: 720px)").matches}>
        <div className="brand"><div className="brand-mark ax-brand-mark"><img src="./axivestra-mark.svg" alt="" /></div><div><strong>AXIVESTRA</strong><span>ASSET INTELLIGENCE</span></div>
          <button type="button" className="mobile-close" onClick={() => setMobileMenu(false)} aria-label="Close menu"><X size={19} /></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list" aria-label="Primary workspace navigation">{navigation.map(({ name, label, icon: Icon }) => <button key={name} className={`nav-item ${active === name ? "active" : ""}`} aria-current={active === name ? "page" : undefined} onClick={() => { if (name === "Capture Inbox") { setMobileMenu(false); window.dispatchEvent(new Event("axivestra:open-capture-inbox")); } else go(name); }}><Icon size={18} strokeWidth={1.8} /><span>{label || name}</span>{name === "Schedule & Tasks" && upcomingTasks.length > 0 && <span className="nav-count">{upcomingTasks.length}</span>}{name === "Follow-up Registry" && followUpNavCount > 0 && <span className="nav-count">{followUpNavCount}</span>}</button>)}</nav>
        <details className="ax-sidebar-modules" open={modules.some(item=>item.name===active)}><summary><span>MODULE DIRECTORY</span><ChevronDown size={13}/></summary><nav className="ax-sidebar-module-list" aria-label="Asset workspaces">{modules.map(({name,icon:Icon},index)=><button key={name} data-testid={"module-directory-"+name} data-module-order={index+1} className={`ax-sidebar-module ${active===name?"active":""}`} aria-posinset={index+1} aria-setsize={modules.length} aria-current={active===name?"page":undefined} onClick={()=>go(name)}><Icon size={14}/><span>{name}</span></button>)}</nav><button type="button" className="ax-sidebar-add-custom-module" onClick={addCustomModule} disabled={company?.role === "read_only"}><FolderPlus size={14}/><span>Add custom workspace</span></button></details>
        <div className="sidebar-bottom">
          <button type="button" className={`nav-item ${active === "Settings" ? "active" : ""}`} aria-current={active === "Settings" ? "page" : undefined} onClick={() => go("Settings")}><Settings size={18} /> Settings</button>
          <div className="profile"><div className="avatar ax-avatar">AX</div><div className="profile-text"><strong>AXIVESTRA</strong><span>Command workspace</span></div></div></div>
      </aside>
      {mobileMenu && <button type="button" className="scrim" onClick={() => setMobileMenu(false)} aria-label="Close menu" />}
      <nav className="ax-mobile-dock" aria-label="Mobile quick navigation">
        <button type="button" className="ax-mobile-dock__button" aria-current={active === "Overview" ? "page" : undefined} onClick={() => go("Overview")}><LayoutDashboard size={18}/><span>Home</span></button>
        <button type="button" className="ax-mobile-dock__button" aria-label="Open global search" onClick={() => { setMobileMenu(false); globalSearchRef.current?.focus(); }}><Search size={18}/><span>Search</span></button>
        <button type="button" className={"ax-mobile-dock__button" + (mobileMenu ? " active" : "")} aria-controls="axivestra-primary-sidebar" aria-expanded={mobileMenu} onClick={() => setMobileMenu(open => !open)}><Orbit size={18}/><span>Modules</span></button>
        <button type="button" className="ax-mobile-dock__button" aria-label="Open Work Assignment Directory" aria-current={active === "Work Assignment Directory" ? "page" : undefined} onClick={() => go("Work Assignment Directory")}><ListTodo size={18}/><span>Work Directory</span></button>
        <button type="button" className="ax-mobile-dock__button" aria-current={active === "Schedule & Tasks" ? "page" : undefined} onClick={() => go("Schedule & Tasks")}><CalendarClock size={18}/><span>Tasks</span></button>
      </nav>
      <section className="main-panel">
        <header className={"topbar" + (topbarCompact ? " is-compact" : "")}><button ref={mobileMenuToggleRef} type="button" className="menu-toggle" onClick={() => setMobileMenu(true)} aria-label="Open menu" aria-controls="axivestra-primary-sidebar" aria-expanded={mobileMenu}><Menu size={21} /></button>
          <div className="breadcrumb">Workspace <span>/</span> <strong>{active === "Overview" ? "Asset Intelligence" : active === "Workspace Explorer" ? "Workspaces" : active === "Intelligence Hub" ? "Insights" : active === "Sharing Property" ? "Property Sharing" : active}</strong></div>
          <div className="top-actions"><label className="search-box"><Search size={17} /><input ref={globalSearchRef} type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search workspaces and records..." aria-label="Search workspaces and records" /><kbd>Ctrl K</kbd></label>{company && <div className="company-session"><span className="company-session-name">{company.name}</span><span className="company-session-role">{company.role.replace("_"," ")}</span><button type="button" title="Switch workspace" onClick={onSwitchCompany}>Switch</button><button type="button" title="Sign out" onClick={onSignOut}>Sign out</button></div>}{personalUserId && <div className="company-session personal-session"><span className="company-session-name">Personal workspace</span><span className="company-session-role">Private cloud</span><button type="button" title="Switch workspace" onClick={onSwitchCompany}>Switch</button><button type="button" title="Sign out" onClick={onSignOut}>Sign out</button></div>}<UniversalInterface onCreateFollowUp={(description,notes)=>openFollowUpForm(null,undefined,description,notes)} activeSection={active === "Overview" ? "Asset Intelligence" : active === "Workspace Explorer" ? "Workspaces" : active === "Intelligence Hub" ? "Insights" : String(active)} sections={Array.from(new Set([...navigation.map(item=>item.label || item.name),"Workspaces","Insights",...modules.map(item=>item.name)]))} entities={universalEntities} notifications={universalNotifications} captureScopeId={captureScopeId} companyId={company?.id || undefined} onSharedDocumentsSaved={sharedDocuments => setDocuments(previous => [...sharedDocuments, ...previous.filter(document => !sharedDocuments.some(shared => shared.id === document.id))])} onNavigate={(section,query)=>{setSearch(query || "");go(section === "Asset Intelligence" ? "Overview" : section === "Workspaces" ? "Workspace Explorer" : section === "Insights" ? "Intelligence Hub" : section === "Property Sharing" ? "Sharing Property" : section);}} onQuickAdd={(action: QuickAddAction)=>{switch(action){case "property":openPropertyForm();break;case "contact":openContactForm();break;case "followup":openFollowUpForm();break;case "task":openTaskForm();break;case "transaction":openFinancialForm();break;case "risk":setShowRiskForm(true);break;case "approval":setShowApprovalForm(true);break;}}}/></div>
        </header>
        <div className="content">
          <div className="welcome-row"><div><h1>{active === "Overview" ? "Understand assets, capital and exposure." : active === "Workspace Explorer" ? "Your workspaces, one clear view." : active === "Intelligence Hub" ? "Find answers across your records." : active === "Sharing Property" ? "Property Sharing" : active}</h1><p className="subtitle">{active === "Overview" ? "A focused starting point for every asset, deal, loan, investor and legal matter." : active === "Workspace Explorer" ? "Search, filter and open a workspace. No orbit controls or hidden interactions." : active === "Intelligence Hub" ? "Search saved records first. Open advanced filters only when you need them." : `Manage your ${active.toLowerCase()} in one connected workspace.`}</p></div>
            
            <button className="primary-button" onClick={() => active === "UI Experience Studio" ? go("Settings") : active === "Capital Intelligence" ? go("Investor Relations") : active === "Workspace Explorer" ? openPropertyForm() : active === "Contacts" ? openContactForm() : active === "Follow-up Registry" || active === "Intelligence Hub" ? openFollowUpForm() : active === "Schedule & Tasks" || active === "AXIVESTRA Shift" || active === "Work Assignment Directory" ? openTaskForm() : active === "Financials" ? openFinancialForm() : active === "Risk & Compliance" ? setShowRiskForm(true) : active === "Approvals" ? setShowApprovalForm(true) : openPropertyForm()}><Plus size={17} /> {active === "UI Experience Studio" ? "Open settings" : active === "Capital Intelligence" ? "Open investor workspace" : active === "Workspace Explorer" ? "New record" : active === "Contacts" ? "New contact" : active === "Follow-up Registry" || active === "Intelligence Hub" ? "Add follow-up" : active === "Schedule & Tasks" ? "New task" : active === "AXIVESTRA Shift" ? "New shift action" : active === "Work Assignment Directory" ? "New assignment" : active === "Financials" ? "New transaction" : active === "Risk & Compliance" ? "Log risk" : active === "Approvals" ? "Request approval" : active === "Client & Deal Hub" ? "New deal / property" : "New record"}</button>
            </div>
          {["Overview","Workspace Explorer","Intelligence Hub"].includes(String(active)) && <nav className="ax-asset-intelligence-tabs" aria-label="Asset Intelligence views" role="tablist">
            <button type="button" role="tab" aria-selected={active==="Overview"} className={active==="Overview"?"active":""} onClick={()=>go("Overview")}><LayoutDashboard size={15}/> Overview</button>
            <button type="button" role="tab" aria-selected={active==="Workspace Explorer"} className={active==="Workspace Explorer"?"active":""} onClick={()=>go("Workspace Explorer")}><Orbit size={15}/> Workspaces</button>
            <button type="button" role="tab" aria-selected={active==="Intelligence Hub"} className={active==="Intelligence Hub"?"active":""} onClick={()=>go("Intelligence Hub")}><BrainCircuit size={15}/> Insights</button>
          </nav>}
          {notice && <div className="notice" role="status" aria-live="polite"><CheckCircle2 size={17}/>{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={15}/></button></div>}
          {rangeSearches.length > 0 && <section className="ax-property-range-results" aria-live="polite">
            <div className="ax-property-range-results__head">
              <div>
                <span className="section-kicker">{rangeSearches.length > 1 ? "COMBINED FILTERS" : rangeSearch?.kind === "price" ? "PRICE RANGE" : "LAND / AREA RANGE"} · SMART PROPERTY SEARCH</span>
                <h2>{rangeSearches.length > 1 ? "Properties matching every range" : rangeSearch?.kind === "price" ? "Properties by value" : "Properties by area"}</h2>
                <p>Query: <strong>{search}</strong> · {filteredProperties.length} matching record{filteredProperties.length === 1 ? "" : "s"}</p>
                <div className="ax-property-range-chips">{rangeSearches.map((range,index)=><span className="ax-property-range-chip" key={range.kind + "-" + index}>{range.kind === "price" ? "Price" : "Area"}: {range.kind === "price" ? formatIndianCompactAmount(range.min) + " – " + formatIndianCompactAmount(range.max) : Math.round(range.min).toLocaleString("en-IN") + " – " + Math.round(range.max).toLocaleString("en-IN") + " sq ft equivalent"}</span>)}</div>
              </div>
              <div className="ax-property-range-results__controls">
                <label>Sort results<select value={rangeSort} onChange={event => setRangeSort(event.target.value as typeof rangeSort)}>
                  <option value="best">Best match / saved order</option>
                  <option value="price-low">Lowest price first</option>
                  <option value="price-high">Highest price first</option>
                  <option value="area-low">Smallest area first</option>
                  <option value="area-high">Largest area first</option>
                </select></label>
                <button type="button" className="secondary-button" onClick={() => { setSearch(""); setRangeSort("best"); }}>Clear search</button>
              </div>
            </div>
            {rangeSortedProperties.length > 0
              ? <div className="ax-property-range-results__list">
                  {rangeSortedProperties.map(property => <button type="button" className="ax-property-range-result" key={property.id} onClick={() => go(property.module)}>
                    <span className="ax-property-range-result__main">
                      <strong>{property.title || "Untitled property record"}</strong>
                      <small>{property.module}{property.location ? " · " + property.location : " · Location not entered"}</small>
                      <small>{property.status || "Status not specified"}{property.surveyNumber ? " · Survey / ID: " + property.surveyNumber : ""}</small>
                    </span>
                    <span className="ax-property-range-result__metrics">
                      <strong>{formatRangePrice(property)}</strong>
                      <small>{property.areaValue && Number(property.areaValue) > 0 ? property.areaValue + " " + (property.areaUnit || "") : "Area not entered"}</small>
                    </span>
                    
                  </button>)}
                </div>
              : <div className="ax-property-range-results__empty">
                  <Search size={21}/>
                  <div><strong>No saved records match these ranges.</strong><small>Every entered range must match the same record. Check the price and area fields; missing data is not guessed into results.</small></div>
                </div>}
          </section>}
          {active === "Workspace Explorer" && <section className="ax-workspace-browser" aria-labelledby="ax-workspace-browser-title">
            <div className="ax-workspace-browser__head">
              <div><span className="section-kicker">WORKSPACE DIRECTORY · {modules.length} DESTINATIONS</span><h2 id="ax-workspace-browser-title">Choose where to work.</h2><p>Search by name or filter by domain. Every card opens the existing module and its records.</p></div>
              <span className="ax-workspace-browser__count">{workspaceExplorerFilteredModules.length} shown</span>
            </div>
            <label className="ax-workspace-browser__search"><Search size={17}/><input type="search" value={workspaceExplorerQuery} onChange={event=>setWorkspaceExplorerQuery(event.target.value)} placeholder="Search property, loan, litigation…" aria-label="Search all workspaces"/>{workspaceExplorerQuery&&<button type="button" onClick={()=>setWorkspaceExplorerQuery("")} aria-label="Clear workspace search"><X size={14}/></button>}</label>
            <div className="ax-workspace-browser__categories" role="group" aria-label="Filter workspace domain">
              <button type="button" className={workspaceExplorerCategory==="All"?"active":""} aria-pressed={workspaceExplorerCategory==="All"} onClick={()=>setWorkspaceExplorerCategory("All")}>All <span>{modules.length}</span></button>
              {moduleCategories.map(category=><button type="button" key={category} className={workspaceExplorerCategory===category?"active":""} aria-pressed={workspaceExplorerCategory===category} onClick={()=>setWorkspaceExplorerCategory(category)}>{category}<span>{modules.filter(item=>(item.group||"Other")===category).length}</span></button>)}
            </div>
            <div className="ax-workspace-browser__grid">
              {workspaceExplorerFilteredModules.map((module,index)=>{
                const Icon=module.icon;
                const count=moduleRecordCount(module.name);
                return <button type="button" key={module.name} className="ax-workspace-browser__card" aria-label={module.name + ", " + count + " records. Open workspace"} data-accent={String(module.color||"mint").toLowerCase()} data-testid={"workspace-browser-"+module.name} aria-posinset={index+1} aria-setsize={workspaceExplorerFilteredModules.length} onClick={()=>go(module.name)}>
                  <span className="ax-workspace-browser__card-top"><span className="ax-workspace-browser__icon"><Icon size={21}/></span></span>
                  <span className="ax-workspace-browser__group">{module.group||"Workspace"}</span>
                  <strong>{module.name}</strong>
                  <span className="ax-workspace-browser__description">{module.description}</span>
                  <span className="ax-workspace-browser__card-foot"><b>{count} {count===1?"record":"records"}</b><span>Open workspace</span></span>
                </button>;
              })}
            </div>
            {workspaceExplorerFilteredModules.length===0 && <div className="ax-workspace-browser__empty"><Search size={23}/><strong>No matching workspaces</strong><button type="button" className="secondary-button" onClick={()=>{setWorkspaceExplorerQuery("");setWorkspaceExplorerCategory("All");}}>Clear search and filters</button></div>}
          </section>}
          {active === "UI Experience Studio" && <UIExperienceStudio settings={experienceSettings} onChange={setExperienceSettings} />}
          
          {active === "Work Assignment Directory" && <WorkAssignmentDirectory
            tasks={tasks.map(task=>({...task,moduleName:task.moduleName || properties.find(property=>property.id===task.propertyId)?.module || ""}))}
            properties={properties.map(({id,title,module})=>({id,title,module}))}
            modules={modules.map(item=>item.name)} today={today}
            onQuickAdd={data=>saveTask(data)} onAdd={()=>openTaskForm()}
            onEdit={task=>openTaskForm(task as TaskRecord)} onToggle={toggleTask}
            onDelete={deleteTask} readOnly={company?.role === "read_only"}
          />}
          {active === "Work Assignment Directory" && <section className="data-panel ax-work-followup-register">
            <div className="section-heading"><div><h2>Linked follow-ups</h2><p>Follow-up commitments from every module, shown here without creating duplicate work records.</p></div><button className="secondary-button" onClick={()=>openFollowUpRegistry("All")}>Open Follow-up Registry <ArrowUpRight size={14}/></button></div>
            {activeRegistryItems.length ? <div className="ax-work-followup-register__list">
              {activeRegistryItems.map(item => {
                const taskId = item.entry.id.startsWith("task:") ? item.entry.id.slice(5) : "";
                const linkedTask = taskId ? tasks.find(task => task.id === taskId) : undefined;
                const linkedRecord = item.record as PropertyRecord | null;
                const assignedPeople = contacts.filter(person => item.entry.contactIds.includes(person.id)).map(person => person.name);
                return <article key={item.entry.id}>
                  <div className="ax-work-followup-register__main"><strong>{item.entry.description || "Follow-up"}</strong><span>{item.module} · {item.recordTitle}{assignedPeople.length ? " · "+assignedPeople.join(", ") : ""}</span></div>
                  <div className="ax-work-followup-register__due"><strong>{item.entry.date || "No date"}</strong><small>{item.entry.time || "Time not set"} · {item.entry.priority}</small></div>
                  <div className="ax-work-followup-register__actions">
                    <button type="button" onClick={()=>linkedTask ? openTaskForm(linkedTask) : linkedRecord ? openFollowUpEditor(linkedRecord,item.entry) : openFollowUpRegistry("All")}>Open</button>
                    <button type="button" onClick={()=>linkedTask ? toggleTask(linkedTask.id) : linkedRecord ? updateFollowUpEntry(linkedRecord,{...item.entry,status:"Completed"}) : openFollowUpRegistry("All")} disabled={company?.role === "read_only"}>Done</button>
                  </div>
                </article>;
              })}
            </div> : <p className="ax-work-followup-register__empty">No open follow-ups across your modules.</p>}
          </section>}
          {active === "Synopsis Creator" && <section className="data-panel">
            <div className="section-heading"><div><span className="section-kicker">DOCUMENT INTELLIGENCE</span><h2>Synopsis Creator</h2><p>Select source documents, generate an evidence-linked synopsis, then download or print the result.</p></div><button className="secondary-button" onClick={()=>go("Documents")}>Open Document Vault</button></div>
            <DocumentSynopsisStudio documents={documents} companyId={company?.id || ""} companionHost={syncHost} companionToken={syncToken} pairingBusy={syncBusy} onPairWithWindows={Capacitor.getPlatform() === "android" ? pairWhatsAppPhoneWithPc : undefined} onCapture={captureDocumentSynopsis} onNotice={setNotice}/>
          </section>}


          {active === "Overview" && !rangeSearch && <>
            
              <section className="ax-dashboard-summary" aria-label="Portfolio summary">
                <div className="ax-dashboard-summary__main">
                  <span className="ax-summary-label">Portfolio value</span>
                  <strong>{formatIndianCompactAmount(portfolioValue)}</strong>
                  <small>Sum of entered record values; not a net asset valuation.</small>
                </div>
                <div className="ax-dashboard-summary__meta">
                  <span><b>Workspace</b>{company ? "Company cloud" : personalUserId ? "Personal cloud" : "Local-only"}</span>
                  <span><b>As of</b>{new Date().toLocaleDateString("en-IN",{day:"2-digit",month:"short",year:"numeric"})}</span>
                </div>
              </section>
            
            {recentWorkspaceNames.length > 0 && <section className="ax-recent-workspaces" aria-labelledby="ax-recent-workspaces-title">
              <div className="ax-recent-workspaces__heading"><div><span className="section-kicker">CONTINUE WORKING</span><h2 id="ax-recent-workspaces-title">Recently viewed</h2></div><small>Recent workspaces on this device</small></div>
              <nav className="ax-recent-workspaces__list" aria-label="Recently viewed workspaces">
                {recentWorkspaceNames.map(name => <button type="button" key={name} data-testid={"recent-workspace-" + name} onClick={() => go(name)}><Clock3 size={14} aria-hidden="true"/><span>{name}</span></button>)}
              </nav>
            </section>}
            <div className="stats-grid institutional-stats">
              <Stat label="Active records" value={activeRecordCount} icon={<LandPlot size={18}/>} />
              <Stat label="Startup pipeline" value={startupCount} icon={<Rocket size={18}/>} />
              <Stat label="Equity positions" value={equityCount} icon={<PieChart size={18}/>} />
              <Stat label="Open litigation" value={openLitigationCount} icon={<Scale size={18}/>} />
            </div>
            <section className="ax-dashboard-module-directory ax-module-command-center" id="ax-dashboard-module-directory" role="region" aria-labelledby="ax-dashboard-module-directory-title">
              <div className="ax-module-command-center__head">
                <div className="ax-module-command-center__intro">
                  
                  <h2 id="ax-dashboard-module-directory-title">Workspaces</h2>
                  <p>Choose a workspace to review its records, activity and next actions.</p>
                </div>
                <div className="ax-module-command-center__summary" aria-label="Workspace directory summary">
                  <span><strong>{modules.length}</strong><small>workspaces</small></span>
                  <span><strong>{moduleCategories.length}</strong><small>domains</small></span>
                  <span><strong>{totalModuleRecords}</strong><small>saved records</small></span>
                </div>
              </div>

              <div className="ax-module-directory-toolbar">
                <label className="ax-module-directory-search">
                  <Search size={16} aria-hidden="true"/>
                  <input type="search" value={moduleDirectoryQuery} onChange={event=>{setModuleDirectoryQuery(event.target.value);setShowAllModuleCards(false);}} placeholder="Find a workspace…" aria-label="Search asset workspaces"/>
                  {moduleDirectoryQuery && <button type="button" onClick={()=>setModuleDirectoryQuery("")} aria-label="Clear workspace search"><X size={14}/></button>}
                </label>
                <span className="ax-module-directory-result-count" aria-live="polite">{directoryModules.length} of {modules.length} shown</span>
              </div>

              <div className="ax-module-category-rail" role="group" aria-label="Filter workspaces by domain">
                <button type="button" data-testid="module-category-All" className={moduleCategory==="All"?"active":""} aria-pressed={moduleCategory==="All"} onClick={()=>{setModuleCategory("All");setShowAllModuleCards(false);}}>
                  All <span>{modules.length}</span>
                </button>
                {moduleCategories.map(category=>{
                  const categoryCount=modules.filter(module=>(module.group||"Other")===category).length;
                  return <button type="button" key={category} data-testid={"module-category-"+category} className={moduleCategory===category?"active":""} aria-pressed={moduleCategory===category} onClick={()=>{setModuleCategory(category);setShowAllModuleCards(false);}}>
                    {category}<span>{categoryCount}</span>
                  </button>;
                })}
              </div>

              {directoryModules.length > 0 ? <>
                <div className="ax-module-card-grid" aria-label="Asset workspaces">
                  {visibleDirectoryModules.map(module=>{
                    const Icon=module.icon;
                    const count=moduleRecordCount(module.name);
                    const index=modules.findIndex(item=>item.name===module.name)+1;
                    return <button type="button" data-testid={"dashboard-module-"+module.name} aria-label={module.name + ", " + count + " records. Open workspace"} className="ax-module-directory-card" data-accent={String(module.color||"mint").toLowerCase()} aria-posinset={index} aria-setsize={modules.length} key={module.name} onClick={()=>go(module.name)}>
                      
                      <span className="ax-module-directory-card__icon" aria-hidden="true"><Icon size={21} strokeWidth={1.7}/></span>
                      <span className="ax-module-directory-card__body">
                        <span className="ax-module-directory-card__domain">{module.group || "Other"}</span>
                        <strong className="ax-module-directory-card__title">{module.name}</strong>
                        <span className="ax-module-directory-card__description">{module.description}</span>
                      </span>
                      <span className="ax-module-directory-card__footer">
                        <span className={count>0?"has-records":""}>{count>0 ? count+" saved "+(count===1?"record":"records") : "Ready for your first record"}</span>
                        <span className="ax-module-directory-card__open">Open workspace</span>
                      </span>
                    </button>;
                  })}
                </div>
                {moduleDirectoryMoreCount>0 && <div className="ax-module-directory-more">
                  <span>{directoryModules.length-visibleDirectoryModules.length} more workspaces are available.</span>
                  <button type="button" className="secondary-button" data-testid="module-directory-more" onClick={()=>setShowAllModuleCards(true)}>Show {moduleDirectoryMoreCount} more <Plus size={14}/></button>
                </div>}
              </> : <div className="ax-module-directory-empty-state">
                <Search size={24}/>
                <strong>No matching workspace</strong>
                <p>Try another name or choose a different domain.</p>
                <button type="button" className="secondary-button" onClick={()=>{setModuleDirectoryQuery("");setModuleCategory("All");setSearch("");}}>Clear filters</button>
              </div>}
            </section>
            <section className="ax-dashboard-portfolio" aria-labelledby="ax-dashboard-portfolio-title">
              <div className="ax-dashboard-portfolio__heading">
                <div><span className="section-kicker">PORTFOLIO INTELLIGENCE</span><h2 id="ax-dashboard-portfolio-title">Portfolio analytics</h2><p>Value, activity and movement across all workspaces. Charts use saved records only.</p></div>
                <button type="button" className="text-button" onClick={()=>go("Intelligence Hub")}>Open Insights</button>
              </div>
              <details className="ax-overview-advanced">
              <summary><span><strong>More portfolio insights & controls</strong><small>Analytics, risks, approvals, schedules and reporting</small></span><ChevronDown size={16}/></summary>
              <div className="ax-overview-advanced__body">
                <PortfolioAnalytics
                properties={properties.map(item => ({ id: item.id, title: item.title, module: item.module, value: item.value, status: item.status }))}
                financials={financials.map(item => ({ id: item.id, type: item.type, amount: item.amount, date: item.date }))}
                tasks={tasks.map(item => ({ id: item.id, date: item.date, done: item.done, type: item.type }))}
                modules={modules.map(item => ({ name: item.name, value: 0, count: moduleRecordCount(item.name) }))}
                onOpenModule={name => go(name)}
              />
              </div>
              </details>
            </section>
            
            <OverviewCommandDeck
              properties={properties.map(item => ({ id: item.id, module: item.module, value: item.value }))}
              financials={financials.map(item => ({ id: item.id, type: item.type, amount: item.amount, date: item.date }))}
              tasks={tasks.map(item => ({ id: item.id, date: item.date, done: item.done }))}
              today={today}
              onOpenWorkspace={name => go(name)}
            />
            <section className="ax-dashboard-quick-access" aria-label="Dashboard quick access">
              <div className="ax-dashboard-quick-access__heading">
                <div><span className="section-kicker">WORKSPACE SHORTCUTS</span><h2 id="ax-dashboard-quick-access-title">Quick access</h2></div>
                <p>Jump straight to records and day-to-day work.</p>
              </div>
              <nav className="ax-dashboard-shortcuts" aria-label="Quick access">
                <button type="button" onClick={()=>go("All Properties")}><span className="ax-dashboard-shortcut-icon"><LandPlot size={16} aria-hidden="true"/></span><span>All records</span></button>
                <button type="button" onClick={()=>go("Contacts")}><span className="ax-dashboard-shortcut-icon"><Users size={16} aria-hidden="true"/></span><span>Contacts</span></button>
                <button type="button" onClick={()=>go("Schedule & Tasks")}><span className="ax-dashboard-shortcut-icon"><CalendarClock size={16} aria-hidden="true"/></span><span>Tasks & schedule</span></button>
                <button type="button" onClick={()=>go("Financials")}><span className="ax-dashboard-shortcut-icon"><Calculator size={16} aria-hidden="true"/></span><span>Financials</span></button>
                <button type="button" onClick={()=>go("Documents")}><span className="ax-dashboard-shortcut-icon"><FileText size={16} aria-hidden="true"/></span><span>Documents</span></button>
                <button type="button" onClick={()=>go("Sharing & Access")}><span className="ax-dashboard-shortcut-icon"><Share2 size={16} aria-hidden="true"/></span><span>Sharing & access</span></button>
              </nav>
            </section>


            <details className="ax-overview-advanced ax-overview-advanced--operations">
              <summary><span><strong>More work management & controls</strong><small>Upcoming schedule, approvals and operational dashboards</small></span><ChevronDown size={16}/></summary>
              <div className="ax-overview-advanced__body">
            <div className="control-strip">
              <div className="control-strip-heading"><div><span className="section-kicker">CONTROL & OVERSIGHT</span><h2>Items requiring attention</h2></div><button className="text-button" onClick={()=>go("Risk & Compliance")}>Open risk console <ArrowUpRight size={15}/></button></div>
              <div className="control-metrics">
                <button className="control-metric" onClick={()=>go("Risk & Compliance")}><span className="control-metric-icon warning"><ShieldCheck size={17}/></span><span><strong>{highRiskCount}</strong><small>High / critical risks</small></span><ArrowUpRight size={15}/></button>
                <button className="control-metric" onClick={()=>go("Approvals")}><span className="control-metric-icon blue"><ClipboardCheck size={17}/></span><span><strong>{pendingApprovalCount}</strong><small>Pending approvals</small></span><ArrowUpRight size={15}/></button>
                <button className="control-metric" onClick={()=>go("Schedule & Tasks")}><span className="control-metric-icon amber"><CalendarClock size={17}/></span><span><strong>{overdueTaskCount}</strong><small>Overdue tasks</small></span><ArrowUpRight size={15}/></button>
                <button className="control-metric" onClick={()=>go("Documents")}><span className="control-metric-icon violet"><FileText size={17}/></span><span><strong>{expiringDocumentCount}</strong><small>Documents expiring in 30 days</small></span><ArrowUpRight size={15}/></button>
              </div>
            </div>
            <div className="bottom-grid enterprise-bottom-grid">
              <section className="panel-card"><div className="panel-heading"><div><span className="section-kicker">NEXT ACTIONS</span><h2>Upcoming schedule</h2><p>Deadlines and follow-ups requiring attention.</p></div><CalendarClock size={20}/></div>{upcomingTasks.length ? <TaskList tasks={upcomingTasks.slice(0,4)} toggle={toggleTask} remove={deleteTask} edit={openTaskForm}/> : <Empty icon={<CalendarClock size={22}/>} title="No upcoming actions" text="Create a dated task for a payment, meeting, registration or follow-up." action="Create task" onClick={()=>openTaskForm()}/>}</section>
              <section className="panel-card"><div className="panel-heading"><div><span className="section-kicker">GOVERNANCE</span><h2>Approval queue</h2><p>Track requests requiring a documented decision.</p></div><ClipboardCheck size={20}/></div>{approvalRequests.filter(item=>item.status==="pending").length ? <div className="governance-list">{approvalRequests.filter(item=>item.status==="pending").slice(0,4).map(item=><div className="governance-row" key={item.id}><span className={`priority-dot priority-${item.priority.toLowerCase()}`}/><div><strong>{item.title}</strong><small>{item.area}{item.entity ? ` · ${item.entity}` : ""}</small></div><button className="text-button" onClick={()=>go("Approvals")}>Review</button></div>)}</div> : <Empty icon={<ClipboardCheck size={22}/>} title="No pending approvals" text="Create a review request when a deal, loan, expense or legal action needs a second set of eyes." action="Request approval" onClick={()=>setShowApprovalForm(true)}/>}</section>
            </div>
              </div>
            </details>
          </>}
          
          {active === "Intelligence Hub" && <section className="ax-intelligence-hub-page">
            <IntelligenceHubExplorer
              properties={properties}
              contacts={contacts}
              modules={modules.map(item=>({name:item.name,group:item.group}))}
              moduleFields={moduleFields}
              groups={savedWhatsAppGroups}
              onOpenModule={name=>go(name)}
              onEditRecord={record=>openPropertyForm(record as PropertyRecord)}
              onEditFollowUp={(record,entry)=>openFollowUpEditor(record as PropertyRecord,entry)}
            />
            <details className="ax-intelligence-advanced-tools">
              <summary><span><strong>Advanced intelligence tools</strong><small>Relationship networks, portfolio analytics, follow-ups and operating signals</small></span><ChevronDown size={16}/></summary>
              <div className="ax-intelligence-advanced-tools__body">
                <IntentCanvas
              properties={properties}
              contacts={contacts}
              tasks={tasks}
              financials={financials}
              documents={documents}
              risks={riskRecords}
              approvals={approvalRequests}
              modules={modules.map(item=>({name:item.name,count:moduleRecordCount(item.name)}))}
              followUps={registryDashboardItems}
              today={today}
              onOpenModule={name=>go(name)}
              onOpenFollowUps={view=>openFollowUpRegistry(view)}
              onOpenApprovals={()=>go("Approvals")}
              onOpenRisks={()=>go("Risk & Compliance")}
              onOpenContacts={query=>{if(query)setSearch(query);go("Contacts");}}
              onOpenFinancials={()=>go("Financials")}
              onOpenSchedule={()=>go("Schedule & Tasks")}
              onOpenDocuments={()=>go("Documents")}
            />
                <RelationshipIntelligencePanel
              contacts={contacts}
              properties={properties}
              tasks={tasks}
              financials={financials}
              risks={riskRecords}
              approvals={approvalRequests}
              documents={documents}
              onOpenWorkspace={name => go(name)}
            />
            <CrossWorkspaceNetworkPanel
              contacts={contacts}
              properties={properties}
              tasks={tasks}
              financials={financials}
              risks={riskRecords}
              approvals={approvalRequests}
              documents={documents}
              onOpenWorkspace={name => go(name)}
            />
            <div className="ax-intelligence-kpis">
              <article><span>RECORDED VALUE / EXPOSURE</span><strong>{formatIndianCompactAmount(portfolioValue)}</strong><small>Sum of entered record values across all workspaces; not a net asset valuation</small></article>
              <article><span>OPEN ACTIONS</span><strong>{tasks.filter(item=>!item.done).length}</strong><small>Tasks not yet completed</small></article>
              <article><span>PENDING APPROVALS</span><strong>{approvalRequests.filter(item=>item.status==="pending").length}</strong><small>Awaiting a recorded decision</small></article>
              <article><span>OPEN HIGH RISKS</span><strong>{riskRecords.filter(item=>!["closed","resolved"].includes(String(item.status).toLowerCase()) && ["high","critical"].includes(String(item.severity).toLowerCase())).length}</strong><small>High / critical open risk records</small></article>
            </div>
            <section className="data-panel ax-intelligence-followups">
              <div className="section-heading">
                <div><h2>Follow-up intelligence</h2><p>Live assignments across all modules, grouped and linked to their source records.</p></div>
                <div className="ax-intelligence-followup-actions"><button className="secondary-button" onClick={()=>go("Follow-up Registry")}>Open full registry <ArrowUpRight size={14}/></button><button className="primary-button" onClick={()=>openFollowUpForm()}><Plus size={15}/> Add follow-up</button></div>
              </div>
              <div className="ax-intelligence-followup-metrics">
                <button onClick={()=>{go("Follow-up Registry");}}><span>OVERDUE</span><strong>{overdueFollowUps}</strong><small>Need attention now</small></button>
                <button onClick={()=>{go("Follow-up Registry");}}><span>DUE TODAY</span><strong>{followUpsDueToday}</strong><small>Scheduled today</small></button>
                <button onClick={()=>{go("Follow-up Registry");}}><span>UPCOMING</span><strong>{upcomingFollowUps}</strong><small>Future commitments</small></button>
                <button onClick={()=>{go("Follow-up Registry");}}><span>MULTI-PERSON</span><strong>{followUpsWithMultiplePeople}</strong><small>Shared assignments</small></button>
              </div>
              <div className="ax-intelligence-followup-list">
                {registryDashboardItems.filter(item=>!isFollowUpClosed(item.entry.status)).sort((a,b)=>(a.entry.date||"9999-12-31").localeCompare(b.entry.date||"9999-12-31")).slice(0,5).map(item=>{
                  const people=item.entry.contactIds.map(id=>contacts.find(contact=>contact.id===id)?.name).filter(Boolean);
                  return <article key={item.record?.id+":"+item.entry.id}>
                    <div><span className={"ax-followup-priority priority-"+item.entry.priority.toLowerCase()}>{item.entry.priority}</span><strong>{item.entry.description}</strong><small>{item.module} · {item.recordTitle} · {item.entry.date || "No date"}{item.entry.time ? " · "+item.entry.time : ""}</small><p>{people.length ? people.join(" · ") : "No follow-up person assigned"}{item.amount ? " · "+formatIndianCompactAmount(item.amount) : ""}</p></div>
                    <div className="ax-shift-actions"><button className="secondary-button" onClick={()=>go("Follow-up Registry")}>Open</button>{item.record && <button className="secondary-button" onClick={()=>openFollowUpForm(item.record as PropertyRecord)}>Add linked</button>}</div>
                  </article>;
                })}
                {registryDashboardItems.filter(item=>!isFollowUpClosed(item.entry.status)).length===0 && <p className="ax-followup-empty">No active follow-ups are currently recorded. Add the first assignment from any module.</p>}
              </div>
            </section>
            <PortfolioAnalytics
              properties={properties.map(item => ({ id:item.id,title:item.title,module:item.module,value:item.value,status:item.status }))}
              financials={financials.map(item => ({ id:item.id,type:item.type,amount:item.amount,date:item.date }))}
              tasks={tasks.map(item => ({ id:item.id,date:item.date,done:item.done,type:item.type }))}
              modules={modules.map(item => ({ name:item.name,value:0,count:moduleRecordCount(item.name) }))}
              onOpenModule={name=>go(name)}
            />
            <div className="ax-intelligence-lower">
              <section className="data-panel">
                <div className="section-heading"><div><h2>Decisions waiting</h2><p>Approval requests still marked pending.</p></div><button className="text-button" onClick={()=>go("Approvals")}>Open approvals <ArrowUpRight size={14}/></button></div>
                {approvalRequests.filter(item=>item.status==="pending").length
                  ? <div className="governance-list">{approvalRequests.filter(item=>item.status==="pending").slice(0,6).map(item=><div className="governance-row" key={item.id}><span className={`priority-dot priority-${item.priority.toLowerCase()}`}/><div><strong>{item.title}</strong><small>{item.area}{item.entity ? " · "+item.entity : ""}</small></div><button className="text-button" onClick={()=>go("Approvals")}>Review</button></div>)}</div>
                  : <Empty icon={<ClipboardCheck size={20}/>} title="No pending decisions" text="New approvals will appear here when a review is requested." action="Create approval" onClick={()=>setShowApprovalForm(true)}/>}
              </section>
              <section className="data-panel">
                <div className="section-heading"><div><h2>Upcoming obligations</h2><p>Next dated tasks from your saved schedule.</p></div><button className="text-button" onClick={()=>go("Schedule & Tasks")}>Open schedule <ArrowUpRight size={14}/></button></div>
                {tasks.filter(item=>!item.done).length
                  ? <TaskList tasks={tasks.filter(item=>!item.done).sort((a,b)=>(a.date+"T"+a.time).localeCompare(b.date+"T"+b.time)).slice(0,6)} toggle={toggleTask} remove={deleteTask} edit={openTaskForm} onWhatsApp={openWhatsAppFor}/>
                  : <Empty icon={<CalendarClock size={20}/>} title="No open actions" text="Schedule a dated next step to keep work moving." action="Add a task" onClick={()=>openTaskForm()}/>}
              </section>
            </div>
              </div>
            </details>
          </section>}
          
{active === "Capital Intelligence" && <CapitalIntelligence records={capitalIntelligenceRecords} onChange={setCapitalIntelligenceRecords} companyId={company?.id || ""} companyRole={company?.role} moduleOptions={modules.map(item=>item.name)} />}
          {active === "Agent Skills Studio" && <AgentSkillsStudio />}

          {active === "Sharing Property" && <WorkspaceProspectDiscovery
            moduleName="Sharing Property"
            description="Property co-ownership, transfer counterparties and shared-asset prospects."
            records={capitalIntelligenceRecords}
            onChange={setCapitalIntelligenceRecords}
            companyId={company?.id || ""}
            companyRole={company?.role}
            onOpenSourceCatalogue={()=>go("Capital Intelligence")}
          />}
          {active === "Sharing Property" && <SharingPropertyWorkspace
            records={filteredProperties.filter(record=>record.module==="Sharing Property")}
            contacts={contacts}
            documents={documents}
            tasks={tasks}
            financials={financials}
            risks={riskRecords}
            approvals={approvalRequests}
            onOpenSection={section=>go(section as Section)}
            onAdd={()=>openPropertyForm()}
            onEdit={record=>openPropertyForm(record)}
            onDelete={deleteProperty}
            onAddFollowUp={(record,contact)=>openFollowUpForm(record as PropertyRecord,contact as ContactRecord)}
            onSchedule={(record,contact)=>openTaskForm(null,{title:"Follow up · "+record.title,date:record.nextFollowUpDate||record.targetDeadline||today,time:"10:00",type:"Follow-up",property:record.title,propertyId:record.id,contactId:contact?.id||record.primaryContactId,contactName:contact?.name})}
            onWhatsApp={(contactId,propertyId)=>openWhatsAppFor(contactId,propertyId)}
          />}

          {(active === "All Properties" || (modules.some(m=>m.name===active) && active !== "Sharing Property")) ? <ModuleWorkbench
            moduleName={active === "All Properties" ? "All Properties" : active}
            description={active === "All Properties" ? "Search, inspect, compare and action every property, deal, loan, investment and legal workstream from one live register." : modules.find(item=>item.name===active)?.description || "Manage every detail, stakeholder, date, value and next action for this workstream."}
            records={filteredProperties.filter(record=>active==="All Properties"||record.module===active)}
            fields={active==="All Properties" ? [] : moduleFieldsFor(active)}
            contacts={contacts}
            groups={savedWhatsAppGroups}
            documents={documents}
            tasks={tasks}
            financials={financials}
            risks={riskRecords}
            approvals={approvalRequests}
            allProperties={properties}
            discoveryRecords={capitalIntelligenceRecords}
            onDiscoveryRecordsChange={setCapitalIntelligenceRecords}
            companyId={company?.id || ""}
            companyRole={company?.role}
            onOpenSection={section=>go(section as Section)}
            onEditModule={customModules.find(item=>item.name===active) ? ()=>editCustomModule(customModules.find(item=>item.name===active)!) : undefined}
            onDeleteModule={customModules.find(item=>item.name===active) ? ()=>deleteCustomModule(customModules.find(item=>item.name===active)!) : undefined}
            onAdd={()=>openPropertyForm()}
            onEdit={record=>openPropertyForm(record)}
            onDelete={deleteProperty}
            onUpdateFollowUpContacts={updateRecordFollowUpContacts}
            onAddFollowUp={(record,contact)=>openFollowUpForm(record as PropertyRecord,contact as ContactRecord)}
            onSchedule={(record,contact)=>openTaskForm(null,{title:`Follow up · ${record.title}`,date:record.nextFollowUpDate||record.targetDeadline||today,time:"10:00",type:"Follow-up",property:record.title,propertyId:record.id,contactId:contact?.id||record.primaryContactId,contactName:contact?.name})}
            onWhatsApp={(contactId,propertyId)=>openWhatsAppFor(contactId,propertyId)}
          /> : null}
          {active === "Contacts" && <section className="data-panel"><div className="section-heading ax-contact-heading"><div><h2>Contacts</h2><p>{contacts.length} saved contacts · import, export and sync across devices</p></div><div className="ax-contact-actions"><input ref={contactImportInputRef} type="file" accept=".vcf,.csv,text/vcard,text/csv" className="ax-contact-file-input" onChange={event=>{const file=event.target.files?.[0];if(file)void importPortableContacts(file);}}/><button className="secondary-button" type="button" disabled={contactImportBusy} onClick={()=>contactImportInputRef.current?.click()}>{contactImportBusy?"Importing…":"Import contacts"}</button><button className="secondary-button" type="button" disabled={!contacts.length} onClick={exportPortableContacts}>Export .vcf</button><button className="primary-button" onClick={()=>openContactForm()}><Plus size={16}/> Add contact</button></div></div>
            <div className="ax-contact-transfer-note"><strong>Use on phone or PC</strong><span>Import a .vcf address-book export from your phone, or a .csv contacts file from your PC. Export .vcf to move AXIVESTRA contacts to either device. With the same AXIVESTRA account, company cloud sync carries app changes both ways; personal device pairing syncs when a PC companion is connected.</span></div>
            <ContactsRelationshipSnapshot
              contacts={contacts.map(item => ({ id: item.id, name: item.name, role: item.role, roles: item.roles, customRoles: item.customRoles }))}
              properties={properties.map(item => ({ id: item.id, module: item.module, value: item.value, primaryContactId: item.primaryContactId, moduleData: item.moduleData }))}
              tasks={tasks.map(item => ({ id: item.id, date: item.date, done: item.done, contactId: item.contactId, followUpContactIds: item.followUpContactIds }))}
              financials={financials.map(item => ({ id: item.id, type: item.type, amount: item.amount, date: item.date, contactId: item.contactId }))}
              onFilterRole={role => setContactRoleFilters(current => current.includes(role) ? current.filter(value => value !== role) : [...current, role])}
            />
            {contacts.length ? <>
              <div className="ax-contact-filter-panel">
                <div className="ax-contact-filter-topline"><div><strong>Find contacts by role and profile</strong><small>{filteredContacts.length} of {contacts.length} contacts shown{activeContactFilterCount ? ` · ${activeContactFilterCount} filters active` : ""}</small></div>
                  {activeContactFilterCount > 0 && <button type="button" className="ax-contact-clear" onClick={()=>{setContactRoleFilters([]);setContactProfessionFilter("");setContactCompanyFilter("");}}>Clear filters</button>}
                </div>
                <div className="ax-contact-filter-selects">
                  <label>Profession / designation<select value={contactProfessionFilter} onChange={event=>setContactProfessionFilter(event.target.value)}><option value="">All professions</option>{contactProfessionOptions.map(value=><option key={value} value={value}>{value}</option>)}</select></label>
                  <label>Company / employer<select value={contactCompanyFilter} onChange={event=>setContactCompanyFilter(event.target.value)}><option value="">All companies</option>{contactCompanyOptions.map(value=><option key={value} value={value}>{value}</option>)}</select></label>
                </div>
                <div className="ax-contact-role-filter"><span>Filter by role <small>· select multiple roles</small></span><div className="ax-contact-role-chips">
                  {contactRoleOptions.map(role=><button type="button" key={role} aria-pressed={contactRoleFilters.includes(role)} className={contactRoleFilters.includes(role)?"active":""} onClick={()=>setContactRoleFilters(current=>current.includes(role)?current.filter(value=>value!==role):[...current,role])}>{role}</button>)}
                </div></div>
              </div>
              {filteredContacts.length ? <div className="record-list">{filteredContacts.map(c=><article className="record-card" key={c.id}><div className="record-symbol contact-symbol"><Users size={20}/></div><div className="record-main"><h3>{c.name}</h3><p><Phone size={14}/>{c.phone || "No phone entered"} <span>•</span> {contactRolesOf(c).join(" · ")}</p>{(c.profession || c.employer || c.designation || c.associatedCompany) && <small>{[c.profession,c.designation,c.employer,c.associatedCompany].filter(Boolean).join(" · ")}</small>}{c.email && <small>Email: {c.email}</small>}{c.relationshipNotes && <small>Relationship: {c.relationshipNotes}</small>}{c.notes&&<small>{c.notes}</small>}{c.whatsappName && c.whatsappName !== c.name && <small>WhatsApp saved name: {c.whatsappName}</small>}<small>Linked records: {properties.filter(property=>property.primaryContactId===c.id || (property.moduleData?.__linkedContactIds ?? "").split(",").includes(c.id) || Object.entries(property.moduleData ?? {}).some(([key,value])=>key.startsWith("__contact_") && value===c.id) || (!property.primaryContactId && (property.contact || "").trim().toLowerCase()===c.name.trim().toLowerCase())).length} · Open tasks: {tasks.filter(task=>task.contactId===c.id && !task.done).length}</small>{c.phone&&<div className="linked-actions"><a className="secondary-button" href={`tel:${c.phone}`}>Call now</a><button className="secondary-button" onClick={()=>openTaskForm(null,{title:`Call ${c.name}`,date:today,time:"10:00",type:"Call",contactId:c.id,contactName:c.name})}>Schedule call</button><button className="secondary-button" onClick={()=>openWhatsAppFor(c.id,properties.find(property=>property.primaryContactId===c.id || (property.moduleData?.__linkedContactIds ?? "").split(",").includes(c.id) || Object.entries(property.moduleData ?? {}).some(([key,value])=>key.startsWith("__contact_") && value===c.id))?.id)}>Schedule WhatsApp</button></div>}</div><div className="record-side"><button className="edit-button" onClick={()=>openContactForm(c)} aria-label={`Edit ${c.name}`}><Pencil size={15}/></button><button className="delete-button" onClick={()=>deleteContact(c.id)} aria-label={`Delete ${c.name}`}><Trash2 size={15}/></button></div></article>)}</div> : <Empty icon={<Users size={22}/>} title="No contacts match these filters" text="Try another role, profession, company or search term." action="Clear filters" onClick={()=>{setContactRoleFilters([]);setContactProfessionFilter("");setContactCompanyFilter("");setSearch("");}}/>}
            </> : <Empty icon={<Users size={22}/>} title="Your contact book is ready" text="Keep buyers, sellers, lawyers, brokers, lenders and other stakeholders together." action="Add contact" onClick={()=>openContactForm()}/>}</section>}
          {active === "Client & Deal Hub" && <RelationshipHub
            properties={properties} contacts={contacts} tasks={tasks} financials={financials} today={today}
            onEditProperty={openPropertyForm}
            onAddProperty={()=>openPropertyForm()}
            onAddContact={()=>openContactForm()}
            onOpenContacts={()=>go("Contacts")}
            onOpenTasks={()=>go("Schedule & Tasks")}
            onSchedule={(property,contact)=>openTaskForm(null,{title:`Call ${contact?.name ?? "stakeholder"} · ${property.title}`,date:property.nextFollowUpDate || getPropertyDeadline(property)?.date || today,time:"10:00",type:"Call",property:property.title,propertyId:property.id,contactId:contact?.id,contactName:contact?.name})}
            onWhatsApp={openWhatsAppFor}
            onEditTask={openTaskForm}
            onToggleTask={toggleTask}
            onDeleteTask={deleteTask}
          />}
          {active === "Follow-up Registry" && <FollowUpRegistry
            missingRecords={recordsNeedingFollowUp}
            onAddForRecord={record=>{const source=properties.find(item=>item.id===record.id);if(source)openFollowUpForm(source);}}
            initialTab={followUpRegistryView}
            properties={properties}
            contacts={contacts}
            tasks={tasks}
            groups={savedWhatsAppGroups}
            moduleFields={moduleFields}
            today={today}
            onAdd={()=>openFollowUpForm()}
            onEditEntry={(record,entry)=>{const source=properties.find(item=>item.id===record.id);if(source)openFollowUpEditor(source,entry);}}
            onUpdateEntry={(record,entry)=>{const source=properties.find(item=>item.id===record.id);if(source)updateFollowUpEntry(source,entry);}}
            onDeleteEntry={(record,entryId)=>{const source=properties.find(item=>item.id===record.id);if(source)deleteFollowUpEntry(source,entryId);}}
            onEditRecord={record=>{const source=properties.find(item=>item.id===record.id);if(source)openPropertyForm(source);}}
            onEditTask={task=>openTaskForm(task as TaskRecord)}
            onToggleTask={toggleTask}
            onDeleteTask={deleteTask}
            onOpenModule={name=>go(name)}
            onWhatsApp={openWhatsAppFor}
          />}
          {active === "Schedule & Tasks" && <section className="data-panel"><div className="section-heading"><div><h2>One-time schedule</h2><p>Tasks and reminders saved on this device.</p></div><button className="primary-button" onClick={()=>openTaskForm()}><Plus size={16}/> Schedule task</button></div>
            <div className="notice notice-warn"><Clock3 size={17}/> On Android, saved follow-ups can notify you while AXIVESTRA is closed when notification permission is enabled. Your registry remains available offline.</div>
            {tasks.length ? <TaskList tasks={[...tasks].sort((a,b)=>`${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))} toggle={toggleTask} remove={deleteTask} edit={openTaskForm}/> : <Empty icon={<CalendarClock size={22}/>} title="Nothing scheduled yet" text="Add a dated task for a payment, meeting, registration or follow-up." action="Create schedule" onClick={()=>openTaskForm()}/>}</section>}

          {active === "AXIVESTRA Shift" && <section className="ax-shift-page">
            <div className="institutional-banner ax-shift-banner">
              <div className="institutional-copy">
                <span className="institutional-label">AXIVESTRA SHIFT · DAILY OPERATIONS</span>
                <h2>Start with what needs attention today.</h2>
                <p>A live handover view of overdue work, today’s tasks, pending contacts and next actions. All items are linked to your existing records.</p>
                <div className="banner-actions"><button className="hero-button" onClick={()=>openTaskForm()}><Plus size={15}/> Add shift action</button><button className="banner-ghost" onClick={()=>go("Schedule & Tasks")}>Open full schedule <ArrowUpRight size={14}/></button></div>
              </div>
              <div className="banner-aside">
                <span>SHIFT DATE</span>
                <strong>{new Date(today+"T00:00:00").toLocaleDateString("en-IN",{day:"2-digit",month:"short"})}</strong>
                <small>{new Date(today+"T00:00:00").toLocaleDateString("en-IN",{weekday:"long",year:"numeric"})}</small>
              </div>
            </div>
            <div className="ax-shift-kpis">
              <article><span>OVERDUE</span><strong>{tasks.filter(item=>!item.done && item.date<today).length}</strong><small>Open tasks past their date</small></article>
              <article><span>DUE TODAY</span><strong>{tasks.filter(item=>!item.done && item.date===today).length}</strong><small>Actions scheduled for today</small></article>
              <article><span>OPEN ACTIONS</span><strong>{tasks.filter(item=>!item.done).length}</strong><small>Outstanding tasks overall</small></article>
              <article><span>PENDING DECISIONS</span><strong>{approvalRequests.filter(item=>item.status==="pending").length}</strong><small>Awaiting approval</small></article>
            </div>
            <div className="ax-shift-columns">
              <section className="data-panel">
                <div className="section-heading"><div><h2>Today’s shift actions</h2><p>Overdue items first, followed by today’s scheduled work.</p></div><button className="text-button" onClick={()=>go("Schedule & Tasks")}>Full schedule <ArrowUpRight size={14}/></button></div>
                {tasks.filter(item=>!item.done && item.date<=today).length
                  ? <TaskList tasks={tasks.filter(item=>!item.done && item.date<=today).sort((a,b)=>(a.date+"T"+a.time).localeCompare(b.date+"T"+b.time))} toggle={toggleTask} remove={deleteTask} edit={openTaskForm} onWhatsApp={openWhatsAppFor}/>
                  : <Empty icon={<CircleCheck size={20}/>} title="No overdue or due-today actions" text="Your daily action queue is clear. Add a follow-up or meeting when work comes in." action="Add action" onClick={()=>openTaskForm()}/>}
              </section>
              <section className="data-panel">
                <div className="section-heading"><div><h2>Follow-up handover</h2><p>Records with a follow-up date on or before today.</p></div><span className="ax-shift-count">{properties.filter(item=>item.nextFollowUpDate && item.nextFollowUpDate<=today && !["completed","closed","settled"].includes(String(item.status).toLowerCase())).length}</span></div>
                <div className="ax-shift-followup-list">
                  {properties.filter(item=>item.nextFollowUpDate && item.nextFollowUpDate<=today && !["completed","closed","settled"].includes(String(item.status).toLowerCase())).sort((a,b)=>a.nextFollowUpDate!.localeCompare(b.nextFollowUpDate!)).slice(0,12).map(record=>{
                    const ids=(record.moduleData?.__followUpContactIds ?? "").split(",").filter(Boolean);
                    const people=contacts.filter(contact=>ids.includes(contact.id));
                    return <article key={record.id}>
                      <div><strong>{record.title}</strong><small>{record.module} · {record.nextFollowUpDate}</small><p>{people.length ? people.map(person=>person.name).join(" · ") : "No follow-up contact linked yet"}</p></div>
                      <div className="ax-shift-actions"><button className="secondary-button" onClick={()=>openTaskForm(null,{title:"Follow up · "+record.title,date:record.nextFollowUpDate || today,time:"10:00",type:"Follow-up",property:record.title,propertyId:record.id,contactId:people[0]?.id || record.primaryContactId,contactName:people[0]?.name || record.contact})}>Schedule</button><button className="secondary-button" onClick={()=>go(record.module)}>Open record</button></div>
                    </article>;
                  })}
                  {properties.filter(item=>item.nextFollowUpDate && item.nextFollowUpDate<=today && !["completed","closed","settled"].includes(String(item.status).toLowerCase())).length===0 && <div className="ax-shift-empty">No dated record follow-ups are due today or overdue.</div>}
                </div>
              </section>
            </div>
          </section>}

          {active === "Financials" && <section className="data-panel">
            <div className="section-heading"><div><h2>Financial intelligence</h2><p>{financials.length} recorded transactions · amounts in INR</p></div><div className="finance-actions"><button className="secondary-button" onClick={()=>{const rows=[["Date","Type","Property","Amount INR","Party","Reference","Notes"],...financials.map(item=>[item.date,item.type,item.property,item.amount,item.party,item.reference,item.notes])];const csv=rows.map(row=>row.map(value=>`"${String(value).replace(/"/g,'""')}"`).join(",")).join("\n");const link=document.createElement("a");link.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));link.download=`estateflow-financials-${today}.csv`;link.click();URL.revokeObjectURL(link.href);}}>Export CSV</button><button className="primary-button" onClick={()=>openFinancialForm()}><Plus size={16}/> Add transaction</button></div></div>
            <FinancialsFlowPanel financials={financials.map(item => ({ id: item.id, type: item.type, amount: item.amount, date: item.date, contactId: item.contactId }))} today={today} />
            <div className="finance-summary"><div><span>Tracked inflows</span><strong>{formatIndianCompactAmount(totalInflow)}</strong></div><div><span>Tracked outflows</span><strong>{formatIndianCompactAmount(totalOutflow)}</strong></div><div><span>Net recorded movement</span><strong>{formatIndianCompactAmount(totalInflow-totalOutflow)}</strong></div></div>
            <p className="finance-footnote">Totals are category-based summaries of records entered here, not verified bank balances or accounting advice. Review transaction types and source documents before relying on settlement figures.</p>
            {financials.length ? <div className="record-list">{[...financials].sort((a,b)=>b.date.localeCompare(a.date)).map(item=><article className="record-card" key={item.id}><div className="record-symbol"><Calculator size={20}/></div><div className="record-main"><h3>{item.type} · {formatIndianCompactAmount(item.amount||0)}</h3><p>{item.date}{item.property ? <><span>•</span>{item.property}</> : null}</p>{item.party&&<small>Party: {item.party}</small>}{item.reference&&<small>Reference: {item.reference}</small>}{item.notes&&<small>{item.notes}</small>}</div><div className="record-side"><button className="edit-button" onClick={()=>openFinancialForm(item)} aria-label={`Edit ${item.type} transaction`}><Pencil size={15}/></button><button className="delete-button" onClick={()=>deleteFinancial(item.id)} aria-label="Delete financial transaction"><Trash2 size={15}/></button></div></article>)}</div> : <Empty icon={<Calculator size={22}/>} title="No financial transactions yet" text="Record advances, purchase/sale values, loans, repayments, interest, receipts, brokerage, expenses and settlements." action="Add transaction" onClick={()=>openFinancialForm()}/>}
          </section>}
          {active === "Client & Deal Hub" && <RelationshipHub
            properties={properties} contacts={contacts} tasks={tasks} financials={financials} today={today}
            onEditProperty={openPropertyForm}
            onAddProperty={()=>openPropertyForm()}
            onAddContact={()=>openContactForm()}
            onOpenContacts={()=>go("Contacts")}
            onOpenTasks={()=>go("Schedule & Tasks")}
            onSchedule={(property,contact)=>openTaskForm(null,{title:`Call ${contact?.name ?? "stakeholder"} · ${property.title}`,date:property.nextFollowUpDate || getPropertyDeadline(property)?.date || today,time:"10:00",type:"Call",property:property.title,propertyId:property.id,contactId:contact?.id,contactName:contact?.name})}
            onWhatsApp={openWhatsAppFor}
            onEditTask={openTaskForm}
            onToggleTask={toggleTask}
            onDeleteTask={deleteTask}
          />}
          {active === "Documents" && <section className="data-panel">
            <div className="section-heading"><div><h2>Document vault</h2><p>{documents.length} saved documents · documents sync with your linked PC</p></div><div className="finance-actions"><button className="secondary-button" disabled={documentVaultBusy} onClick={()=>void exportDocumentVault()}>{documentVaultBusy?"Working…":"Export vault backup"}</button><label className={"secondary-button "+(documentVaultBusy?"disabled":"")}>Import vault backup<input type="file" accept=".json,application/json" disabled={documentVaultBusy} hidden onChange={event=>{const file=event.target.files?.[0];if(file)void importDocumentVault(file);event.currentTarget.value="";}}/></label></div></div>
            <div className="notice notice-warn">Documents are saved in this browser/app's local database. They do not sync to your PC or other phone automatically. Download important files separately before changing devices or clearing app data.</div>
            <div className="document-upload-card">
              <div className="form-two">
                <label>Document category<select value={documentCategory} onChange={event=>setDocumentCategory(event.target.value)}>{["Sale deed","Encumbrance Certificate","RTC / Pahani","Khata","Tax receipt","Loan document","JV / JDA agreement","Legal opinion","Identity / KYC","Other"].map(value=><option key={value}>{value}</option>)}</select></label>
                <label>Related property<select value={documentProperty} onChange={event=>setDocumentProperty(event.target.value)}><option value="">No property selected</option>{properties.map(property=><option key={property.id} value={property.id}>{property.title}</option>)}</select></label>
              </div>
              <div className="form-two">
                <SearchableContactPicker label="Related contact" contacts={contacts} value={documentContact} placeholder="No contact selected" onChange={value=>setDocumentContact(String(value))}/>
                <label>Expiry / renewal date<input type="date" value={documentExpiry} onChange={event=>setDocumentExpiry(event.target.value)}/></label>
                <label>Notes<input value={documentNotes} onChange={event=>setDocumentNotes(event.target.value)} placeholder="Document number, authority, comments"/></label>
              </div>
              <label className="upload-picker">Select multiple documents (PDF, JPG/PNG/WebP/BMP, DOC/DOCX, PPTX, XLS/XLSX, TXT, CSV · max 250 MB each · 500 MB per batch)<input type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.bmp,.doc,.docx,.pptx,.xls,.xlsx,.txt,.csv,.md" disabled={uploadingDocument} onChange={event=>{const files=Array.from(event.currentTarget.files || []);if(files.length)void uploadDocuments(files);event.currentTarget.value="";}}/><span>{uploadingDocument ? "Saving selected files…" : "Choose multiple files · save all to this device"}</span></label>
            </div>
            <DocumentSynopsisStudio documents={documents} companyId={company?.id || ""} companionHost={syncHost} companionToken={syncToken} pairingBusy={syncBusy} onPairWithWindows={Capacitor.getPlatform() === "android" ? pairWhatsAppPhoneWithPc : undefined} onCapture={captureDocumentSynopsis} onNotice={setNotice}/>
             {documents.length ? <div className="record-list document-list">{documents.map(record=><article className="record-card" key={record.id}><div className="record-symbol"><FileText size={20}/></div><div className="record-main"><h3>{record.name}</h3><p>{record.category}{record.property ? <><span>•</span>{record.property}</> : null}</p>{record.expiresOn&&<small>Expiry / renewal: {record.expiresOn}</small>}{record.notes&&<small>{record.notes}</small>}<small>{(record.sizeBytes/1024/1024).toFixed(2)} MB · Saved locally</small></div><div className="record-side"><button className="edit-button" onClick={()=>void downloadDocument(record)} aria-label={"Download " + record.name}><Download size={15}/></button><button className="delete-button" onClick={()=>void deleteDocument(record)} aria-label={"Delete " + record.name}><Trash2 size={15}/></button></div></article>)}</div> : <Empty icon={<FileText size={22}/>} title="No documents uploaded yet" text="Select one or more files above to store them in the local vault." action="Back to overview" onClick={()=>go("Overview")}/>}
          </section>}
          {active === "WhatsApp Automation" && <WhatsAppScheduler key={waCompanionRevision} companyId={company?.id || ""} pcCompanionConnected={Boolean(syncHost && syncToken)} canPairWithWindows={Capacitor.getPlatform()==="android"} onPairWithWindows={pairWhatsAppPhoneWithPc} onOpenHostedHubSettings={()=>go("Settings")} contacts={contacts.map(contact => ({ id: contact.id, name: contact.name, phone: contact.phone, role: contact.role, whatsappName: contact.whatsappName, whatsappJid: contact.whatsappJid }))} properties={properties.map(property => ({ id: property.id, title: property.title }))} savedGroups={savedWhatsAppGroups} onImportContacts={importWhatsAppContacts} onImportGroups={importWhatsAppGroups} onImportWhatsAppDocuments={(files,sourceChat)=>{go("Documents");void uploadDocuments(files,{category:"Other",notes:"Imported from "+sourceChat});}} onImportWhatsAppExport={handleWhatsAppExportImport} onImportWhatsAppLocation={(location)=>{setWhatsAppLocationPrefill(location);setEditingProperty(null);setShowPropertyForm(true);setNotice("WhatsApp-shared location added to a new module record. Choose the module and save the record.");}} initialContactId={whatsAppPrefill?.contactId} initialPropertyId={whatsAppPrefill?.propertyId} initialTaskId={whatsAppPrefill?.taskId} initialTaskTitle={whatsAppPrefill?.taskTitle} onNotice={setNotice} />}
          {active === "Risk & Compliance" && <section className="data-panel">
            <div className="section-heading"><div><span className="section-kicker">CONTROL FRAMEWORK</span><h2>Risk & compliance register</h2><p>Track risks, owners, mitigation and time-bound actions.</p></div><button className="primary-button" onClick={()=>setShowRiskForm(true)}><Plus size={16}/> Log risk</button></div>
            <div className="risk-overview-grid"><div className="risk-overview-card"><span>High / critical open risks</span><strong>{highRiskCount}</strong></div><div className="risk-overview-card"><span>Open litigation matters</span><strong>{openLitigationCount}</strong></div><div className="risk-overview-card"><span>Overdue tasks</span><strong>{overdueTaskCount}</strong></div><div className="risk-overview-card"><span>Documents expiring in 30 days</span><strong>{expiringDocumentCount}</strong></div></div>
            <div className="governance-callout"><ShieldCheck size={19}/><div><strong>Evidence-first governance</strong><p>Capture risk, owner, mitigation and due date against a source record. This working register is not a substitute for legal, credit, compliance or regulated-investment review.</p></div></div>
            {riskRecords.length ? <div className="record-list">{riskRecords.map(record=><article className="record-card" key={record.id}><div className={`risk-severity-mark severity-${record.severity.toLowerCase()}`}/><div className="record-main"><h3>{record.title}</h3><p>{record.category} <span>•</span> {record.entity || "No linked entity"}</p><small>Owner: {record.owner || "Unassigned"}{record.dueDate ? ` · Due ${record.dueDate}` : ""}</small>{record.mitigation&&<small>Mitigation: {record.mitigation}</small>}</div><div className="record-side"><span className={`status-pill risk-${record.severity.toLowerCase()}`}>{record.severity}</span><span className="status-pill">{record.status}</span><button className="edit-button" onClick={()=>closeRisk(record)} aria-label={record.status==="Closed"?"Reopen risk":"Close risk"}>{record.status==="Closed" ? <ArrowUpRight size={15}/> : <CheckCircle2 size={15}/>}</button><button className="delete-button" onClick={()=>deleteRisk(record.id)} aria-label="Delete risk"><Trash2 size={15}/></button></div></article>)}</div> : <Empty icon={<ShieldCheck size={22}/>} title="No manual risks recorded" text="Register credit, legal, operational, market or compliance risks with an owner and mitigation plan." action="Log first risk" onClick={()=>setShowRiskForm(true)}/>}
            <div className="section-heading"><div><h2>Automated attention signals</h2><p>Calculated from your current AXIVESTRA records.</p></div></div>
            <div className="signal-list">
              {openLitigationCount>0&&<div className="signal-row signal-high"><Scale size={18}/><div><strong>{openLitigationCount} open litigation matter{openLitigationCount===1?"":"s"}</strong><small>Review next hearing, limitation and exposure fields.</small></div><button className="text-button" onClick={()=>go("Litigation")}>Review</button></div>}
              {overdueTaskCount>0&&<div className="signal-row signal-medium"><CalendarClock size={18}/><div><strong>{overdueTaskCount} overdue task{overdueTaskCount===1?"":"s"}</strong><small>Past-due actions remain incomplete.</small></div><button className="text-button" onClick={()=>go("Schedule & Tasks")}>Review</button></div>}
              {expiringDocumentCount>0&&<div className="signal-row signal-medium"><FileText size={18}/><div><strong>{expiringDocumentCount} document expiry date{expiringDocumentCount===1?"":"s"} within 30 days</strong><small>Review renewal and action owners.</small></div><button className="text-button" onClick={()=>go("Documents")}>Review</button></div>}
              {highRiskCount===0&&openLitigationCount===0&&overdueTaskCount===0&&expiringDocumentCount===0&&<div className="signal-row signal-clear"><CheckCircle2 size={18}/><div><strong>No current automated attention signals</strong><small>This means none of the tracked conditions was detected; it is not a certification that the portfolio is risk-free.</small></div></div>}
            </div>
          </section>}
          {active === "Approvals" && <section className="data-panel">
            <div className="section-heading"><div><span className="section-kicker">FOUR-EYES CONTROL</span><h2>Approvals & decision log</h2><p>Record requests and decisions before executing material actions.</p></div><button className="primary-button" onClick={()=>setShowApprovalForm(true)}><Plus size={16}/> Request approval</button></div>
            <div className="approval-summary-grid"><div><span>Pending</span><strong>{approvalRequests.filter(item=>item.status==="pending").length}</strong></div><div><span>Approved</span><strong>{approvalRequests.filter(item=>item.status==="approved").length}</strong></div><div><span>Rejected</span><strong>{approvalRequests.filter(item=>item.status==="rejected").length}</strong></div></div>
            <div className="governance-callout"><ClipboardCheck size={19}/><div><strong>Decision governance</strong><p>Use for investment decisions, loan disbursals, payments, settlements, legal filings and high-impact changes. This personal-workspace version tracks decisions; production multi-user segregation of duties requires organization roles and server-enforced reviewer separation.</p></div></div>
            {approvalRequests.length ? <div className="record-list">{[...approvalRequests].sort((a,b)=>b.requestedAt.localeCompare(a.requestedAt)).map(record=><article className="record-card" key={record.id}><div className="record-symbol approval-symbol"><ClipboardCheck size={20}/></div><div className="record-main"><h3>{record.title}</h3><p>{record.area}{record.entity ? <><span>•</span>{record.entity}</> : null}</p><small>Requested by {record.requestedBy || "Unspecified"}{record.approver ? ` · Reviewer: ${record.approver}` : ""} · {new Date(record.requestedAt).toLocaleDateString("en-IN")}</small><small>Priority: {record.priority}</small>{record.rationale&&<small>Rationale: {record.rationale}</small>}{record.decisionNotes&&<small>Decision: {record.decisionNotes}</small>}</div><div className="record-side"><span className={`status-pill approval-${record.status}`}>{record.status}</span>{record.status==="pending"&&<><button className="decision-button approve" onClick={()=>decideApproval(record,"approved")}>Approve</button><button className="decision-button reject" onClick={()=>decideApproval(record,"rejected")}>Reject</button></>}<button className="delete-button" onClick={()=>deleteApproval(record.id)} aria-label="Delete approval request"><Trash2 size={15}/></button></div></article>)}</div> : <Empty icon={<ClipboardCheck size={22}/>} title="No approval requests yet" text="Create a request to document review for a capital, credit, property, settlement or legal action." action="Request approval" onClick={()=>setShowApprovalForm(true)}/>}
          </section>}
          {active === "Sharing & Access" && <SharingCenter company={company} userId={userId || personalUserId} onSwitchWorkspace={onSwitchCompany}/>}
          {active === "Settings" && <section className="data-panel"><div className="section-heading"><div><h2>Settings</h2><p>Manage backups, account access, cloud sync, linked devices and activity history.</p></div></div><nav className="ax-settings-jumps" aria-label="Settings sections"><a href="#settings-data" onClick={jumpToSettingsSection}>Records &amp; backups</a>{((!company && !personalUserId && onSwitchCompany) || (company && ["owner", "admin"].includes(company.role))) && <a href="#settings-access" onClick={jumpToSettingsSection}>Account &amp; access</a>}{(company || personalUserId) && <a href="#settings-cloud" onClick={jumpToSettingsSection}>Cloud sync</a>}<a href="#settings-device" onClick={jumpToSettingsSection}>Device &amp; WhatsApp</a><a href="#settings-audit" onClick={jumpToSettingsSection}>Audit history</a></nav><div className="settings-grid"><div className="settings-card" id="settings-data"><h3>Records &amp; backups</h3><p>{company ? "Business records sync through your AXIVESTRA account. Document files sync with your linked Windows PC while both devices are connected." : personalUserId ? "Personal records sync privately through your AXIVESTRA account across any signed-in phone or PC. Document file bytes remain in the local vault and are not included in personal cloud record sync." : "Your workspace records are saved locally on this device. Document file bytes are stored separately in the local vault and can be backed up from Documents."}</p><div className="ax-settings-metrics" aria-label="Workspace data summary">
<div className="ax-settings-metric"><span>Module records</span><strong>{properties.length.toLocaleString("en-IN")}</strong></div>
<div className="ax-settings-metric"><span>Contacts</span><strong>{contacts.length.toLocaleString("en-IN")}</strong></div>
<div className="ax-settings-metric"><span>WhatsApp groups</span><strong>{savedWhatsAppGroups.length.toLocaleString("en-IN")}</strong></div>
<div className="ax-settings-metric"><span>Tasks</span><strong>{tasks.length.toLocaleString("en-IN")}</strong></div>
<div className="ax-settings-metric"><span>Transactions</span><strong>{financials.length.toLocaleString("en-IN")}</strong></div>
<div className="ax-settings-metric"><span>Risks</span><strong>{riskRecords.length.toLocaleString("en-IN")}</strong></div>
<div className="ax-settings-metric"><span>Approvals</span><strong>{approvalRequests.length.toLocaleString("en-IN")}</strong></div>
<div className="ax-settings-metric"><span>Audit events</span><strong>{auditEvents.length.toLocaleString("en-IN")}</strong></div>
<div className="ax-settings-metric"><span>Capital records</span><strong>{capitalIntelligenceRecords.length.toLocaleString("en-IN")}</strong></div>
<div className="ax-settings-metric"><span>Custom workspaces</span><strong>{customModules.length.toLocaleString("en-IN")}</strong></div>
<div className="ax-settings-metric"><span>Document entries</span><strong>{documents.length.toLocaleString("en-IN")}</strong></div>
</div>
<div className="ax-settings-action-groups">
<section className="ax-settings-action-group" aria-labelledby="ax-settings-export-heading">
<h4 id="ax-settings-export-heading">Excel reporting &amp; workspace backup</h4>
<p>Use Excel for analysis and reporting. A full-workspace JSON file preserves AXIVESTRA records and preferences for migration or restore.</p>
<div className="settings-actions"><button type="button" className="primary-button" onClick={exportWorkspaceExcel}><Download size={15}/> Export all modules to Excel</button><button type="button" className="secondary-button" onClick={exportWorkspaceBackup}>Export full workspace JSON</button></div>
</section>
<section className="ax-settings-action-group" aria-labelledby="ax-settings-import-heading">
<h4 id="ax-settings-import-heading">Import &amp; merge workspace</h4>
<p>Import a supported AXIVESTRA or legacy JSON backup. Matching records are merged; existing saved details are protected from blank defaults.</p>
<div className="settings-actions"><button type="button" className="secondary-button" onClick={importWorkspaceBackup}>Import / merge JSON</button></div>
</section>
<section className="ax-settings-action-group" aria-labelledby="ax-settings-vault-heading">
<h4 id="ax-settings-vault-heading">Document file vault</h4>
<p>Original document files are backed up separately from the workspace record index. Use these actions to transfer the file bytes.</p>
<div className="settings-actions"><button type="button" className="secondary-button" disabled={documentVaultBusy} onClick={()=>void exportDocumentVault()}>{documentVaultBusy ? "Preparing document vault…" : "Export document vault"}</button><button type="button" className="secondary-button" disabled={documentVaultBusy} onClick={selectDocumentVaultBackup}>Import document vault</button></div>
</section>
</div><p className="ax-form-note">Full workspace JSON schema v4 includes all record collections, document-index metadata and UI/theme/motion preferences. Imports support AXIVESTRA v1–v4 backups, legacy flat exports, wrapped JSON collections and module-grouped record arrays. Matching IDs merge safely; blank/default placeholders do not erase saved details. The separate Document Vault backup includes the original document file bytes.</p></div>{!company && !personalUserId && onSwitchCompany && <div className="settings-card" id="settings-access"><h3>Account and cloud sync</h3><p>Local mode saves your records on this device without a login. Sign in only when you want private account sync or shared company workspaces. Your local records remain on this device.</p><div className="settings-actions"><button type="button" className="secondary-button" onClick={onSwitchCompany}>Sign in / switch to cloud mode</button></div></div>}{company && ["owner", "admin"].includes(company.role) && <div className="settings-card" id="settings-access"><h3>Team sharing & access</h3><p>Manage company invitations, team roles and member access in the dedicated Sharing & Access workspace.</p><div className="settings-actions"><button type="button" className="primary-button" onClick={()=>go("Sharing & Access")}>Open Sharing Centre <ArrowUpRight size={15}/></button></div></div>}{personalUserId && <div className="settings-card" id="settings-cloud"><h3>Personal cloud sync · phone and PC</h3><p>This is your private workspace. Sign in with the same account on any phone or PC to access the same properties, contacts, tasks, financial records, risks, approvals and follow-ups. No company or paired Windows PC is required. Sync runs automatically while online.</p><div className="settings-actions"><button type="button" className="primary-button" disabled={cloudSyncBusy || !cloudSyncRunRef.current} onClick={()=>void cloudSyncRunRef.current?.(true)}>{cloudSyncBusy ? "Syncing…" : "Sync now"}</button><span className="sync-status" role="status" aria-live="polite">{cloudSyncStatus || "Automatic personal cloud sync is active."}</span></div>{cloudLastSyncedAt && <small className="ax-cloud-sync-last">Last successful sync: {new Date(cloudLastSyncedAt).toLocaleString("en-IN")}</small>}<p className="sync-status">Your records are isolated by your signed-in account. Original document files and the linked Windows WhatsApp session remain device-local / PC-linked features.</p><div className="settings-actions"><button type="button" className="secondary-button" onClick={onSwitchCompany}>Explore Company Mode</button></div></div>}{company && <div className="settings-card" id="settings-cloud"><h3>Company cloud sync · phone and PC</h3><p>Signed in to <strong>{company.name}</strong>. This phone or PC can be your starting device. Business records sync both ways through this company account; you do not need a Windows PC to use or synchronize from the phone. When adding another device, sign in with the same account and open the same company.</p><div className="settings-actions"><button type="button" className="primary-button" disabled={cloudSyncBusy || !cloudSyncRunRef.current} onClick={()=>void cloudSyncRunRef.current?.(true)}>{cloudSyncBusy ? "Syncing…" : "Sync now"}</button><span className="sync-status" role="status" aria-live="polite">{cloudSyncStatus || "Automatic sync is active · tap Sync now to refresh this device."}</span></div>{cloudLastSyncedAt && <small className="ax-cloud-sync-last">Last successful sync: {new Date(cloudLastSyncedAt).toLocaleString("en-IN")}</small>}<p className="sync-status">Cloud records are protected by company membership policies. Document files and the linked Windows WhatsApp session remain device-local / PC-linked features.</p></div>}<div className="settings-card" id="settings-device"><h3>Sync WhatsApp + data</h3>{Capacitor.getPlatform() === "android" && <div className="device-sync-pairing ax-whatsapp-hub-setup"><h4>WhatsApp Hub · phone only · no PC required</h4><p>Connect this phone directly to a self-hosted AXIVESTRA WhatsApp Hub. The Hub stores the linked-device session, contacts/groups and scheduled queue on its persistent server. It needs a reachable HTTPS address and bridge token, but no Windows PC pairing. This is separate from your AXIVESTRA company-data sync and optional PC link.</p><label>Secure WhatsApp Hub URL<input type="url" value={hostedWhatsAppHubUrl} onChange={event=>setHostedWhatsAppHubUrl(event.target.value)} placeholder="https://your-whatsapp-hub.example.com" autoComplete="url"/></label><label>Hub bridge token<input type="password" value={hostedWhatsAppHubToken} onChange={event=>setHostedWhatsAppHubToken(event.target.value)} placeholder="Paste the 32+ character bridge token" autoComplete="off"/></label><div className="settings-actions"><button type="button" className="primary-button" disabled={!hostedWhatsAppHubUrl.trim() || hostedWhatsAppHubToken.trim().length < 32} onClick={saveHostedWhatsAppHub}>Save phone-only Hub</button>{Boolean(hostedWhatsAppHubUrl || hostedWhatsAppHubToken) && <button type="button" className="secondary-button" onClick={removeHostedWhatsAppHub}>Remove Hub</button>}</div>{hostedWhatsAppHubNotice && <p className="sync-status" role="status">{hostedWhatsAppHubNotice}</p>}<p className="sync-status">Hosted mode uses the unofficial open-source Baileys transport; WhatsApp may log out or restrict your account. Use a dedicated test number first and only send expected, consent-based messages. It syncs contacts/groups and runs scheduled messages, but this Hub does not currently expose live personal chat history or attachment download. Use WhatsApp ZIP import or the optional Windows route for chat files.</p></div>}{Boolean(window.estateflowWhatsApp?.getBridgeInfo) ? <div className="device-sync-pairing"><p>{company ? "Optional PC link: scan from Android only to share this Windows WhatsApp session and local document vault. Company records already sync through your account." : "Open AXIVESTRA on your Android phone and scan this code once to pair local records with this Windows PC."}</p>{deviceSyncQr ? <img src={deviceSyncQr} alt="AXIVESTRA phone sync QR code" style={{ width: "100%", maxWidth: 260, display: "block", margin: "12px auto" }}/> : <p className="sync-status">Preparing your link code…</p>}<p className="sync-status">{syncStatus || "Ready to link on the same Wi-Fi."}</p>{!company && <div className="settings-actions"><button type="button" className="primary-button" disabled={syncBusy} onClick={()=>void syncWithPc()}>{syncBusy ? "Syncing…" : "Sync now"}</button></div>}</div> : Capacitor.getPlatform() === "android" ? <div><p>{company ? "Company records sync directly from this phone through your AXIVESTRA account. Pair a Windows PC only if you also need its linked WhatsApp session or local document vault." : syncHost ? "This phone is linked to your Windows AXIVESTRA." : "Scan the PC code once to sync local records and share its documents and linked WhatsApp number."}</p><div className="settings-actions"><button className="primary-button" disabled={syncBusy} onClick={() => void scanAndPairWithPc()}>{syncBusy ? "Connecting…" : syncHost ? "Change linked PC" : "Scan PC code"}</button>{syncHost && <button className="secondary-button" disabled={syncBusy} onClick={() => void syncWithPc()}>{syncBusy ? "Syncing…" : "Sync now"}</button>}{syncHost && <button className="secondary-button" onClick={unlinkPc}>Unlink</button>}</div>{syncStatus && <p className="sync-status">{syncStatus}</p>}</div> : <p>Open AXIVESTRA on Windows to display the link code.</p>}</div><div className="settings-card" id="settings-audit"><h3>Local audit history</h3><p>Tracks creation, edits and deletions for properties, contacts, tasks, financial transactions, risks and approvals on this device. The log records record labels and IDs, not the private field contents. This is a local activity history, not a tamper-proof or multi-user compliance audit.</p><div className="settings-actions"><button className="secondary-button" onClick={()=>{const blob=new Blob([JSON.stringify(auditEvents,null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`axivestra-audit-${today}.json`;a.click();URL.revokeObjectURL(url);}}>Export audit log</button></div>{auditEvents.length ? <div className="audit-event-list">{auditEvents.slice(0,50).map(event=><article className="audit-event-row" key={event.id}><span className={`audit-event-action audit-${event.action}`}>{event.action}</span><div><strong>{event.entity}: {event.label}</strong><small>{event.recordId} · {new Date(event.at).toLocaleString("en-IN")}</small></div></article>)}</div> : <p>No changes have been recorded yet. New record changes will appear here.</p>}</div></div></section>}
          <footer className="footer"><span>AXIVESTRA © 2026</span><span>{company ? `Company cloud mode · ${company.role.replace("_"," ")} access` : personalUserId ? "Personal cloud mode · private account" : "Local-first mode · optional trusted-network sync"}</span></footer>
        </div>
      </section>
      {showPropertyForm && <Modal className="module-record-modal" title={editingProperty ? "Edit property record" : "Add property record"} onClose={()=>closePropertyForm()}><PropertyForm defaultModule={modules.some(m=>m.name===active)?active:modules[0].name} availableModules={modules} customModules={customModules} properties={properties} contacts={contacts} groups={savedWhatsAppGroups} initial={editingProperty} locationPrefill={whatsAppLocationPrefill} onSave={value=>{saveProperty(value);setWhatsAppLocationPrefill(null);}} onCancel={()=>{setWhatsAppLocationPrefill(null);closePropertyForm();}}/></Modal>}
      {showContactForm && <Modal title={editingContact ? "Edit contact" : "Add contact"} onClose={()=>closeContactForm()}><ContactForm initial={editingContact} onSave={saveContact} onCancel={()=>closeContactForm()}/></Modal>}
      {showTaskForm && <Modal title={editingTask ? "Edit scheduled task" : "Schedule a one-time task"} onClose={()=>closeTaskForm()}><TaskForm properties={properties} contacts={contacts} modules={modules.map(item=>item.name)} requireAssignee={active === "Work Assignment Directory"} initial={editingTask} defaultValues={taskPrefill} onSave={saveTask} onCancel={()=>closeTaskForm()}/></Modal>}

      {nextFollowUpPrompt && <Modal title="Schedule the next follow-up?" onClose={()=>setNextFollowUpPrompt(null)} className="ax-next-followup-modal">
        <div className="ax-next-followup-prompt"><p>Completed for <strong>{nextFollowUpPrompt.record.title}</strong>. Add the next step now?</p>
          <div><button type="button" onClick={()=>startNextFollowUp(1)}>Tomorrow</button><button type="button" onClick={()=>startNextFollowUp(3)}>3 days</button><button type="button" onClick={()=>startNextFollowUp(7)}>1 week</button><button type="button" onClick={()=>startNextFollowUp(null)}>Choose date</button></div>
          <button type="button" className="secondary-button" onClick={()=>setNextFollowUpPrompt(null)}>Not now</button>
        </div>
      </Modal>}
      {showFollowUpForm && <Modal title={editingFollowUp ? "Edit follow-up" : "Add follow-up"} onClose={closeFollowUpForm} className="ax-followup-modal"><FollowUpForm properties={properties} contacts={contacts} defaultPropertyId={editingFollowUp?.record.id || followUpDefault?.propertyId} defaultContactId={followUpDefault?.contactId} initial={editingFollowUp?.entry} initialDescription={followUpPrefillDescription} initialNotes={followUpPrefillNotes} initialDate={followUpPrefillDate} onSave={saveFollowUp} onCancel={closeFollowUpForm}/></Modal>}
      {showFinancialForm && <Modal title={editingFinancial ? "Edit financial transaction" : "Add financial transaction"} onClose={()=>closeFinancialForm()}><FinancialForm properties={properties} contacts={contacts} initial={editingFinancial} onSave={saveFinancial} onCancel={()=>closeFinancialForm()}/></Modal>}
      {showRiskForm && <Modal title="Log a risk" onClose={()=>setShowRiskForm(false)}><RiskForm properties={properties} contacts={contacts} onSave={saveRisk} onCancel={()=>setShowRiskForm(false)}/></Modal>}
      {showApprovalForm && <Modal title="Request approval" onClose={()=>setShowApprovalForm(false)}><ApprovalForm properties={properties} contacts={contacts} onSave={saveApproval} onCancel={()=>setShowApprovalForm(false)}/></Modal>}
      {customModuleBuilderOpen && <Modal title={editingCustomModule ? "Configure workspace" : "Add custom workspace"} onClose={()=>{setCustomModuleBuilderOpen(false);setEditingCustomModule(null);}} className="ax-custom-module-modal"><CustomModuleBuilder initial={editingCustomModule} reservedNames={[...standardModules.map(item=>item.name),...customModules.filter(item=>item.id!==editingCustomModule?.id).map(item=>item.name)]} onSave={saveCustomModuleDefinition} onCancel={()=>{setCustomModuleBuilderOpen(false);setEditingCustomModule(null);}}/></Modal>}
    </main>
  );
}

function getLinkedContactsForRecord(property: PropertyRecord, contacts: ContactRecord[]): ContactRecord[] {
  const roleIds = Object.entries(property.moduleData ?? {})
    .filter(([key,value]) => key.startsWith("__contact_") && Boolean(value))
    .flatMap(([,value]) => String(value).split(","));
  const ids = [property.primaryContactId ?? "", ...(property.moduleData?.__linkedContactIds ?? "").split(","), ...roleIds].filter(Boolean);
  const linked = ids.map(id => contacts.find(contact => contact.id === id)).filter((contact): contact is ContactRecord => Boolean(contact));
  const unique = linked.filter((contact,index) => linked.findIndex(other => other.id === contact.id) === index);
  return unique;
}
function getLinkedContactRoleLabels(property: PropertyRecord, contacts: ContactRecord[]): string[] {
  return (moduleContactFields[property.module] ?? [])
    .map(field => ({ label: field.label, contact: contacts.find(contact => contact.id === property.moduleData?.[field.key]) }))
    .filter((item): item is { label: string; contact: ContactRecord } => Boolean(item.contact))
    .map(item => `${item.label}: ${item.contact.name}`);
}

function getPropertyDeadline(property: PropertyRecord): { date: string; label: string } | null {
  if (property.targetDeadline) return { date: property.targetDeadline, label: "Target completion / loan deadline" };
  const candidates: Record<string, Array<[string,string]>> = {
    "Property Sale": [["targetClosingDate","Target closing / registration date"]],
    "Property Loans": [["targetSanctionDate","Target sanction date"],["targetDisbursementDate","Target disbursement date"]],
    "JV / JDA / JD": [["targetSigningDate","Target agreement signing"],["targetHandoverDate","Target handover / possession"]],
    "SR Rate Settlement": [["targetSettlementDate","Target settlement date"]],
    "Agricultural Land": [["targetDueDiligenceDate","Target due-diligence completion"],["targetClosingDate","Target acquisition / registration"]],
    "Commercial Land": [["targetClosingDate","Target closing / registration date"]],
    "Startup": [["targetCloseDate","Target close date"]],
    "Equity": [["targetExitDate","Target exit / review date"]],
    "Unsecured Company Loan": [["targetDisbursementDate","Target disbursement date"],["maturityDate","Maturity date"]],
    "Personal Loan": [["targetSanctionDate","Target sanction date"],["targetDisbursementDate","Target disbursement date"],["firstEmiDate","First EMI date"]],
    "Housing Loan": [["targetSanctionDate","Target sanction date"],["targetDisbursementDate","Target disbursement date"],["firstEmiDate","First EMI date"],["maturityDate","Maturity date"]],
    "House Purchase": [["targetRegistrationDate","Target registration date"],["possessionDate","Possession date"]],
    "Litigation": [["limitationDate","Limitation / legal deadline"],["nextHearingDate","Next hearing date"]],
    "Fund & Portfolio Management": [["nextReportingDate","Next reporting deadline"]],
    "Investor Relations": [["nextContactDate","Next investor follow-up date"]],
    "Compliance & KYC": [["reviewDueDate","Next KYC review date"]]
  };
  for (const [key,label] of candidates[property.module] ?? []) {
    const date = property.moduleData?.[key];
    if (date) return { date, label };
  }
  return null;
}

type RelationshipHubProps = {
  properties: PropertyRecord[];
  contacts: ContactRecord[];
  tasks: TaskRecord[];
  financials: FinancialRecord[];
  today: string;
  onEditProperty: (property: PropertyRecord) => void;
  onAddProperty: () => void;
  onAddContact: () => void;
  onOpenContacts: () => void;
  onOpenTasks: () => void;
  onSchedule: (property: PropertyRecord, contact?: ContactRecord) => void;
  onWhatsApp: (contactId?: string, propertyId?: string, taskId?: string, taskTitle?: string) => void;
  onEditTask: (task: TaskRecord) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
};
function RelationshipHub({properties,contacts,tasks,financials,today,onEditProperty,onAddProperty,onAddContact,onOpenContacts,onOpenTasks,onSchedule,onWhatsApp,onEditTask,onToggleTask,onDeleteTask}:RelationshipHubProps) {
  const resolveContact=(property:PropertyRecord)=>contacts.find(contact=>contact.id===property.primaryContactId)
    || contacts.find(contact=>contact.name.trim().toLowerCase()===(property.contact || "").trim().toLowerCase());
  const activeProperties=properties.filter(property=>!["Completed","Closed","Settled"].includes(property.status));
  const overdueDeadlines=activeProperties.filter(property=>{const deadline=getPropertyDeadline(property);return Boolean(deadline && deadline.date<today);});
  const overdueFollowups=activeProperties.filter(property=>Boolean(property.nextFollowUpDate && property.nextFollowUpDate<today));
  const openTasks=tasks.filter(task=>!task.done).sort((a,b)=>`${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`));
  const orderedProperties=[...properties].sort((a,b)=>(getPropertyDeadline(a)?.date || a.nextFollowUpDate || "9999-12-31").localeCompare(getPropertyDeadline(b)?.date || b.nextFollowUpDate || "9999-12-31"));
  return <section className="data-panel relationship-hub">
    <div className="section-heading"><div><span className="section-kicker">CONNECTED CLIENT WORKFLOW</span><h2>Client, deal and loan control</h2><p>One linked view across all 16 business modules: clients, properties/deals, money movement, calls, follow-ups and deadlines.</p></div><div className="finance-actions"><button className="secondary-button" onClick={onAddContact}><Plus size={15}/> Add contact</button><button className="primary-button" onClick={onAddProperty}><Plus size={15}/> Add deal / property</button></div></div>
    <div className="finance-summary relationship-summary"><div><span>Contacts</span><strong>{contacts.length}</strong></div><div><span>Deal / module records</span><strong>{properties.length}</strong></div><div><span>Target deadlines overdue</span><strong>{overdueDeadlines.length}</strong></div><div><span>Follow-ups overdue</span><strong>{overdueFollowups.length}</strong></div></div>
    <div className="notice"><Handshake size={17}/>Select one saved contact on each deal record. The same contact then appears across call reminders, financial transactions, risk/approval items and WhatsApp follow-ups.</div>
    {properties.length===0 && <Empty icon={<LandPlot size={22}/>} title="Add your first deal or property record" text="Every module record can be linked to a client, deadline and next action here." action="Create deal record" onClick={onAddProperty}/>}
    {properties.length>0 && <div className="record-list">{orderedProperties.map(property=>{
      const stakeholders=getLinkedContactsForRecord(property,contacts);
      const contact=stakeholders[0] ?? resolveContact(property);
      const relatedTasks=tasks.filter(task=>(task.propertyId===property.id || (!task.propertyId && task.property===property.title)) && !task.done);
      const relatedFinancials=financials.filter(item=>item.propertyId===property.id || (!item.propertyId && item.property===property.title));
      const deadline=getPropertyDeadline(property);
      const deadlineOverdue=Boolean(deadline && deadline.date<today && !["Completed","Closed","Settled","Disbursed"].includes(property.status));
      const followupOverdue=Boolean(property.nextFollowUpDate && property.nextFollowUpDate<today);
      const recordedAmount=relatedFinancials.reduce((sum,item)=>sum+(parseIndianAmount(item.amount) || 0),0);
      return <article className="record-card relationship-record" key={property.id}>
        <div className="record-symbol"><Building2 size={20}/></div>
        <div className="record-main">
          <h3>{property.title}</h3>
          <p>{property.module} <span>•</span> {property.location || "Location not entered"}</p>
          <small>Contact: {contact ? <button className="inline-link" onClick={onOpenContacts}>{contact.name} · {contact.role}</button> : <button className="inline-link" onClick={onEditProperty.bind(null,property)}>Link a contact</button>}</small>
          {contact?.phone && <small>Phone: {contact.phone}</small>}{getLinkedContactRoleLabels(property,contacts).length>0 && <small><strong>Linked roles:</strong> {getLinkedContactRoleLabels(property,contacts).join(" · ")}</small>}{stakeholders.length>1 && <small>Linked stakeholders: {stakeholders.map(item=>`${item.name} (${item.role})`).join(" · ")}</small>}
          {deadline && <small><strong>{deadline.label}:</strong> <span className={deadlineOverdue?"deadline-overdue":""}>{deadline.date}{deadlineOverdue?" · OVERDUE":""}</span></small>}
          {property.nextFollowUpDate && <small><strong>Next follow-up:</strong> <span className={followupOverdue?"deadline-overdue":""}>{property.nextFollowUpDate}{followupOverdue?" · OVERDUE":""}</span></small>}
          {property.nextAction && <small><strong>Next action:</strong> {property.nextAction}</small>}
          <small>Linked open tasks: {relatedTasks.length} · Financial records: {relatedFinancials.length} · Recorded transaction total: {formatIndianCompactAmount(recordedAmount)}</small>
          {relatedTasks.slice(0,2).map(task=><small key={task.id}>Next task: {task.title} · {task.date} {task.time}{task.contactName ? ` · ${task.contactName}` : ""}</small>)}
          <div className="linked-actions">
            <button className="secondary-button" onClick={()=>onEditProperty(property)}><Pencil size={14}/> Edit links / deadlines</button>
            {stakeholders.map(stakeholder=><span className="linked-stakeholder" key={stakeholder.id}><strong>{stakeholder.name}</strong><small>{getLinkedContactRoleLabels(property,contacts).filter(label=>label.endsWith(": "+stakeholder.name)).join(" · ") || stakeholder.role}</small>{stakeholder.phone && <a className="secondary-button" href={`tel:${stakeholder.phone}`}><Phone size={14}/> Call</a>}<button className="secondary-button" onClick={()=>onSchedule(property,stakeholder)}><CalendarClock size={14}/> Schedule call</button><button className="secondary-button" onClick={()=>onWhatsApp(stakeholder.id,property.id)}><MessageCircle size={14}/> WhatsApp</button></span>)}
          </div>
        </div>
        <div className="record-side"><strong>{property.value ? formatIndianCompactAmount(property.value) : "Value not set"}</strong><span className={`status-pill ${deadlineOverdue?"deadline-status":""}`}>{deadlineOverdue?"Deadline overdue":property.status}</span></div>
      </article>;
    })}</div>}
    <div className="section-heading"><div><span className="section-kicker">CALLS & FOLLOW-UP QUEUE</span><h2>Next actions across your contacts</h2><p>Each reminder can be linked to a person and a deal.</p></div><button className="secondary-button" onClick={onOpenTasks}>Open full schedule <ArrowUpRight size={15}/></button></div>
    {openTasks.length ? <TaskList tasks={openTasks.slice(0,8)} toggle={onToggleTask} remove={onDeleteTask} edit={onEditTask} onWhatsApp={onWhatsApp}/> : <Empty icon={<CalendarClock size={22}/>} title="No open reminders" text="Create a call, document collection, loan deadline or meeting reminder." action="Open schedule" onClick={onOpenTasks}/>}
    <div className="relationship-footer-actions"><button className="secondary-button" onClick={onOpenContacts}><Users size={15}/> Manage contacts</button><button className="secondary-button" onClick={onOpenTasks}><CalendarClock size={15}/> Manage reminders</button></div>
  </section>;
}

function Stat({label,value,icon}:{label:string;value:number|string;icon:ReactNode}) {
  const valueRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const element = valueRef.current;
    if (!element) return;
    if (typeof value !== "number" || !Number.isFinite(value)) {
      element.textContent = String(value);
      delete element.dataset.current;
      return;
    }
    const target = value;
    const current = Number(element.dataset.current ?? 0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const format = (number: number) => new Intl.NumberFormat("en-IN").format(number);
    if (reduced || !Number.isFinite(current) || current === target) {
      element.textContent = format(target);
      element.dataset.current = String(target);
      return;
    }
    const started = performance.now();
    const duration = 360;
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(current + (target - current) * eased);
      element.textContent = format(next);
      element.dataset.current = String(next);
      if (progress < 1) frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);
  return <div className="stat-card"><span>{icon}</span><div><strong><span ref={valueRef}>{typeof value === "number" ? "0" : value}</span></strong><small>{label}</small></div></div>;
}
function Empty({icon,title,text,action,onClick}:{icon:ReactNode;title:string;text:string;action:string;onClick:()=>void}) { return <div className="empty-state"><div className="empty-icon">{icon}</div><strong>{title}</strong><p>{text}</p><button className="secondary-button" onClick={onClick}><Plus size={15}/>{action}</button></div>; }
function TaskList({tasks,toggle,remove,edit,onWhatsApp}:{tasks:TaskRecord[];toggle:(id:string)=>void;remove:(id:string)=>void;edit?:(task:TaskRecord)=>void;onWhatsApp?:(contactId?:string,propertyId?:string,taskId?:string,taskTitle?:string)=>void}) {
  return <div className="task-list">{tasks.map(t=><article className={`task-row ${t.done?"task-done":""}`} key={t.id}><button className="task-check" onClick={()=>toggle(t.id)} aria-label={t.done?"Mark incomplete":"Mark complete"}><CircleCheck size={20}/></button><div className="task-details"><strong>{t.title}</strong><p><CalendarDays size={14}/>{t.date} <span>•</span> {t.time} <span>•</span> {t.type}</p>{t.property&&<small>Deal: {t.property}</small>}{t.contactName&&<small>Contact: {t.contactName}</small>}{t.notes&&<small>{t.notes}</small>}</div>{edit && <button className="edit-button" onClick={()=>edit(t)} aria-label={`Edit ${t.title}`}><Pencil size={15}/></button>}{onWhatsApp && t.contactId && <button className="edit-button" onClick={()=>onWhatsApp(t.contactId,t.propertyId,t.id,t.title)} aria-label={`Schedule WhatsApp for ${t.title}`} title="Schedule WhatsApp"><MessageCircle size={15}/></button>}<button className="delete-button" onClick={()=>remove(t.id)} aria-label="Delete task"><Trash2 size={15}/></button></article>)}</div>;
}
function Modal({title,children,onClose,className=""}:{title:string;children:ReactNode;onClose:()=>void;className?:string}) {
  return <div className={"modal-backdrop"+(className ? " "+className+"-backdrop" : "")} role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section className={"modal"+(className ? " "+className : "")} role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-heading"><h2>{title}</h2><button type="button" onClick={onClose} aria-label="Close"><X size={19}/></button></div>
      {children}
    </section>
  </div>;
}
type IndianAmountUnit = "rupees" | "thousand" | "lakh" | "crore";
const AMOUNT_UNIT_SUFFIX: Record<IndianAmountUnit,string> = {
  rupees: "", thousand: "thousand", lakh: "lakh", crore: "crore"
};
const amountUnitFromSuffix = (suffix:string): IndianAmountUnit => {
  const unit=suffix.toLowerCase();
  if(unit==="cr" || unit.startsWith("crore"))return "crore";
  if(unit==="k" || unit.startsWith("thousand"))return "thousand";
  if(unit.startsWith("lac") || unit.startsWith("lakh"))return "lakh";
  return "rupees";
};
function IndianAmountInput({value,onChange,placeholder,required=false}:{value:string;onChange:(value:string)=>void;placeholder?:string;required?:boolean}) {
  const raw=String(value ?? "");
  const simpleAmount=/^\s*₹?\s*(\d[\d,]*(?:\.\d{1,4})?)\s*(crores?|cr|lakhs?|lacs?|thousands?|k)?\s*$/i.exec(raw);
  const hasCombinedShorthand=!simpleAmount && /\b(?:crores?|cr|lakhs?|lacs?|thousands?|k)\b/i.test(raw);
  const storedPlainAmount=!simpleAmount?.[2] && !hasCombinedShorthand && /^\s*₹?\s*\d[\d,]*(?:\.\d{1,4})?\s*$/.test(raw);
  const inferStoredUnit=():IndianAmountUnit=>{
    const parsedStored=parseIndianAmount(raw);
    if(parsedStored!==null && storedPlainAmount){
      if(parsedStored>=10000000)return "crore";
      if(parsedStored>=100000)return "lakh";
      if(parsedStored>=1000)return "thousand";
    }
    return "rupees";
  };
  const [unit,setUnit]=useState<IndianAmountUnit>(()=>simpleAmount?.[2]?amountUnitFromSuffix(simpleAmount[2]):inferStoredUnit());
  // Keep a user's selected unit when the field is empty; infer the unit again if another saved record is loaded.
  useEffect(()=>{
    if(simpleAmount?.[2])setUnit(amountUnitFromSuffix(simpleAmount[2]));
    else if(storedPlainAmount)setUnit(inferStoredUnit());
  },[simpleAmount?.[2],storedPlainAmount,raw]);
  const activeUnit=simpleAmount?.[2]?amountUnitFromSuffix(simpleAmount[2]):unit;
  const unitDivisor=activeUnit==="crore"?10000000:activeUnit==="lakh"?100000:activeUnit==="thousand"?1000:1;
  const displayValue=simpleAmount ? (storedPlainAmount && unitDivisor>1 ? String(Number((parseIndianAmount(raw)||0)/unitDivisor).toFixed(4)).replace(/\.?0+$/,"") : simpleAmount[1]) : raw;
  const hasValue=raw.trim().length>0;
  const parsed=hasValue?parseIndianAmount(raw):null;
  const writeAmount=(amount:string,nextUnit:IndianAmountUnit)=>{
    const trimmed=amount.trim();
    onChange(trimmed ? (nextUnit==="rupees" ? trimmed : trimmed+" "+AMOUNT_UNIT_SUFFIX[nextUnit]) : "");
  };
  return <div className="ax-inr-amount-control">
    <div className="ax-inr-amount-entry">
      <input
        type="text"
        inputMode="decimal"
        value={displayValue}
        required={required}
        onChange={event=>writeAmount(event.target.value,activeUnit)}
        placeholder={placeholder || "Enter amount"}
        aria-label="Amount in Indian rupees"
        aria-invalid={hasValue && parsed===null}
      />
      <select
        aria-label="Amount unit"
        value={activeUnit}
        disabled={hasCombinedShorthand}
        onChange={event=>{
          const nextUnit=event.target.value as IndianAmountUnit;
          setUnit(nextUnit);
          writeAmount(displayValue,nextUnit);
        }}
      >
        <option value="rupees">Rupees</option>
        <option value="thousand">Thousands (×1,000)</option>
        <option value="lakh">Lakhs (×1,00,000)</option>
        <option value="crore">Crores (×1,00,00,000)</option>
      </select>
    </div>
    <small className="ax-inr-amount-help">Type the amount, then choose Rupees, Thousands, Lakhs or Crores. Example: 25 + Lakhs = ₹25,00,000.</small>
    {hasValue && parsed!==null && <small className="ax-inr-amount-preview">Calculated INR: {formatIndianCompactAmount(parsed)}</small>}
    {hasValue && parsed===null && <small className="ax-inr-amount-error">Enter a valid amount. Example: 25000 or 25 with Lakh selected.</small>}
  </div>;
}
type ShareAllocationDraft = { id: string; contactId: string; sharePercent: string };
function parseShareAllocations(raw?: string): ShareAllocationDraft[] {
  try {
    const parsed: unknown = JSON.parse(raw || "[]");
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(item => item && typeof item === "object").map(item => {
      const row = item as Partial<ShareAllocationDraft>;
      return { id: String(row.id || uid()), contactId: String(row.contactId || ""), sharePercent: String(row.sharePercent ?? "") };
    });
  } catch { return []; }
}
function PropertyForm({defaultModule,availableModules,customModules=[],properties=[],contacts,groups,initial,locationPrefill,onSave,onCancel}:{defaultModule:string;availableModules:Array<{name:string;description?:string}>;customModules?:CustomModuleDefinition[];properties?:PropertyRecord[];contacts:ContactRecord[];groups:SavedWhatsAppGroup[];initial?:PropertyRecord|null;locationPrefill?:SelectedRecordLocation|null;onSave:(v:Omit<PropertyRecord,"id"|"createdAt">)=>void;onCancel:()=>void}) {
  const [form,setForm]=useState({
    title:initial?.title ?? "",module:initial?.module ?? defaultModule,location:initial?.location ?? locationPrefill?.address ?? "",
    value:initial?.value ?? "",status:initial?.status ?? "Active",contact:initial?.contact ?? "",
    primaryContactId:initial?.primaryContactId ?? contacts.find(item=>item.name.trim().toLowerCase()===(initial?.contact ?? "").trim().toLowerCase())?.id ?? "",
    targetDeadline:initial?.targetDeadline ?? "",nextFollowUpDate:initial?.nextFollowUpDate ?? "",
    nextAction:initial?.nextAction ?? "",notes:initial?.notes ?? "",
    surveyNumber:initial?.surveyNumber ?? "",ownershipDetails:initial?.ownershipDetails ?? "",areaValue:initial?.areaValue ?? "",
    areaUnit:initial?.areaUnit ?? "sq ft",dimensions:initial?.dimensions ?? "",ratePerUnit:initial?.ratePerUnit || initial?.moduleData?.srRate || initial?.moduleData?.guidanceRate || initial?.moduleData?.settlementRate || initial?.moduleData?.srGuidanceRate || initial?.moduleData?.srRatePerUnit || "",
    moduleData:(initial?.moduleData ? {
      ...initial.moduleData,
      marketRatePerUnit:initial?.module==="Sharing Property" ? (initial.moduleData.marketRatePerUnit || initial.moduleData.marketRate || "") : (initial.moduleData.marketRatePerUnit || initial.moduleData.marketRate || initial.moduleData.marketValue || initial.moduleData.marketAmount || ""),
      settlementAmount:initial.moduleData.settlementAmount || initial.moduleData.settlementValue || initial.moduleData.agreedSettlementAmount || "",
      ...(initial?.module==="Sharing Property" ? {
        sharingArrangement:initial.moduleData.sharingArrangement || initial.moduleData.ownershipArrangement || initial.moduleData.transferType || "",
        considerationAmount:initial.moduleData.considerationAmount || initial.moduleData.shareConsideration || "",
        loanAmount:initial.moduleData.loanAmount || initial.moduleData.mortgageAmount || "",
        lender:initial.moduleData.lender || initial.moduleData.lenderName || "",
        deedNumber:initial.moduleData.deedNumber || initial.moduleData.registrationNumber || ""
      } : {})
    } : locationPrefill ? { __gpsLatitude: locationPrefill.latitude, __gpsLongitude: locationPrefill.longitude, __gpsSource: locationPrefill.source, __gpsCapturedAt: new Date().toISOString() } : {}) as Record<string,string>
  });
  const [shareAllocations,setShareAllocations]=useState<ShareAllocationDraft[]>(()=>{
    const saved=parseShareAllocations(initial?.moduleData?.__shareAllocations);
    if(saved.length || initial?.module!=="Sharing Property")return saved;
    const owners=String(initial?.moduleData?.__primaryContactIds || initial?.primaryContactId || "").split(",").map(id=>id.trim()).filter(Boolean);
    return [
      {id:uid(),contactId:owners[0]||"",sharePercent:String(initial?.moduleData?.ownerOneShare||"")},
      {id:uid(),contactId:owners[1]||"",sharePercent:String(initial?.moduleData?.ownerTwoShare||"")}
    ].filter(row=>row.contactId||row.sharePercent.trim());
  });
  const [amountError,setAmountError]=useState("");
  const [gpsStatus,setGpsStatus]=useState("");
  const [gpsBusy,setGpsBusy]=useState(false);
  const [mapPickerOpen,setMapPickerOpen]=useState(false);
  const gpsLatitude=form.moduleData.__gpsLatitude || "";
  const gpsLongitude=form.moduleData.__gpsLongitude || "";
  const gpsAccuracy=form.moduleData.__gpsAccuracyMeters || "";
  const gpsCapturedAt=form.moduleData.__gpsCapturedAt || "";
  const gpsResolvedAddress=form.moduleData.__gpsResolvedAddress || "";
  const gpsQuality=form.moduleData.__gpsQuality || "";
  const applyGpsPosition=async(position:RecordGpsFix)=>{
    const resolvedAddress=await reverseGeocodeRecordLocation(position.latitude,position.longitude).catch(()=> "");
    setForm(previous=>({
      ...previous,
      // Manual address is a separate field and is never populated or overwritten by GPS.
      moduleData:{
        ...previous.moduleData,
        __gpsLatitude:position.latitude,
        __gpsLongitude:position.longitude,
        __gpsAccuracyMeters:String(position.accuracyMeters),
        __gpsQuality:position.quality,
        __gpsSource:"device",
        __gpsCapturedAt:position.capturedAt,
        __gpsResolvedAddress:resolvedAddress
      }
    }));
    setGpsStatus(resolvedAddress
      ? position.quality+" GPS fix saved (±"+position.accuracyMeters+" m). Detected address is shown separately; your typed address was not changed."
      : position.quality+" GPS fix saved (±"+position.accuracyMeters+" m). Address lookup is unavailable; your typed address was not changed.");
  };
  const captureGps=async()=>{
    if(gpsBusy)return;
    setGpsBusy(true);
    setGpsStatus("Requesting a fresh, precise device location…");
    try{
      const position=await captureReliableDeviceLocation(setGpsStatus,100);
      await applyGpsPosition(position);
    }catch(error){
      setGpsStatus(error instanceof Error ? error.message : "Could not capture an accurate GPS fix. Check Precise location permission and retry.");
    }finally{setGpsBusy(false);}
  };
  const applyMapLocation=(location:SelectedRecordLocation)=>{
    const capturedAt=location.capturedAt || new Date().toISOString();
    setForm(previous=>({
      ...previous,
      // The map/GPS result is metadata only. User-entered address text remains untouched.
      moduleData:{
        ...previous.moduleData,
        __gpsLatitude:location.latitude,
        __gpsLongitude:location.longitude,
        ...(location.accuracyMeters ? {__gpsAccuracyMeters:String(location.accuracyMeters)} : {}),
        ...(location.accuracyMeters ? {__gpsQuality:location.accuracyMeters<=25?"Precise":location.accuracyMeters<=50?"Good":"Approximate"} : {}),
        __gpsSource:location.source,
        __gpsCapturedAt:capturedAt,
        __gpsResolvedAddress:location.address || ""
      }
    }));
    setMapPickerOpen(false);
    setGpsStatus(location.accuracyMeters
      ? "Map/GPS point saved (±"+location.accuracyMeters+" m). The manual address was not changed."
      : "Map point saved separately. The manual address was not changed.");
  };
  const applyIndianJurisdiction=(jurisdiction:SelectedIndianJurisdiction)=>{
    setForm(previous=>({
      ...previous,
      moduleData:{
        ...previous.moduleData,
        __lgdSource:jurisdiction.source,
        __lgdApiVersion:jurisdiction.apiVersion,
        __lgdJurisdiction:jurisdiction.label,
        __lgdCodes:jurisdiction.codes,
        __lgdStateCode:String(jurisdiction.state.code),
        __lgdStateName:jurisdiction.state.name,
        __lgdDistrictCode:jurisdiction.district?String(jurisdiction.district.code):"",
        __lgdDistrictName:jurisdiction.district?.name||"",
        __lgdSubdistrictCode:jurisdiction.subdistrict?String(jurisdiction.subdistrict.code):"",
        __lgdSubdistrictName:jurisdiction.subdistrict?.name||"",
        __lgdSubdistrictType:jurisdiction.subdistrict?.type||"",
        __lgdVillageCode:jurisdiction.village?String(jurisdiction.village.code):"",
        __lgdVillageName:jurisdiction.village?.name||"",
        __lgdVillageNativeName:jurisdiction.village?.nativeName||"",
        __lgdVillageCategory:jurisdiction.village?.category||"",
        __lgdPincode:jurisdiction.pincode||"",
        __lgdSourceUrl:jurisdiction.sourceUrl,
        __lgdDocumentationUrl:jurisdiction.documentationUrl,
        __lgdDataGeneratedAt:jurisdiction.dataGeneratedAt,
        __lgdAttribution:jurisdiction.attribution,
        __lgdLicence:jurisdiction.licenceName
      }
    }));
    setGpsStatus("Official administrative jurisdiction attached. Your manual street address and GPS coordinates were not changed. Confirm the village against the property documents.");
  };
  const useResolvedGpsAddress=()=>{
    if(!gpsResolvedAddress)return;
    update("location",gpsResolvedAddress);
    setGpsStatus("Detected address copied into the address field. You can still edit it before saving.");
  };
  const clearGps=()=>{
    setForm(previous=>{
      const moduleData={...previous.moduleData};
      ["__gpsLatitude","__gpsLongitude","__gpsAccuracyMeters","__gpsQuality","__gpsSource","__gpsCapturedAt","__gpsResolvedAddress"].forEach(key=>delete moduleData[key]);
      return {...previous,moduleData};
    });
    setGpsStatus("GPS coordinates removed. The typed address has been kept.");
  };

  const [formStep,setFormStep]=useState(0);
  const [showBlankFieldsOnly,setShowBlankFieldsOnly]=useState(false);
  const [focusModuleFieldKey,setFocusModuleFieldKey]=useState("");
  const [linkedPropertyQuery,setLinkedPropertyQuery]=useState("");
  const [locationSuggestionsOpen,setLocationSuggestionsOpen]=useState(false);
  const normalizedLocationQuery = normalizeSearchText(form.location);
  const savedLocationSuggestions = useMemo(() => {
    if (normalizedLocationQuery.length < 2) return [];
    const frequency = new Map<string, number>();
    for (const record of properties) {
      const location = String(record.location || "").trim();
      if (!location || record.id === initial?.id) continue;
      frequency.set(location, (frequency.get(location) || 0) + 1);
    }
    return Array.from(frequency.entries())
      .filter(([location]) => normalizeSearchText(location).includes(normalizedLocationQuery) && normalizeSearchText(location) !== normalizedLocationQuery)
      .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
      .slice(0, 6)
      .map(([location, count]) => ({ location, count }));
  }, [properties, initial?.id, normalizedLocationQuery]);
  const propertyFormScrollRef=useRef<HTMLFormElement|null>(null);
  const propertyFormSteps=[
    {id:"overview",nav:"Overview",title:"Record overview",description:"Name the matter and choose its workspace. Location and value can be added now or later."},
    {id:"people",nav:"People",title:"People & relationships",description:"Connect the primary contact, stakeholders, role-specific parties and WhatsApp groups."},
    {id:"property",nav:"Property",title:"Property & collateral",description:"Capture title/asset identifiers and link existing property records without duplicating them."},
    {id:"terms",nav:"Terms",title:"Valuation & module terms",description:"Capture commercial terms, financial figures, module-specific terms, milestones and supporting references."},
    {id:"review",nav:"Review",title:"Next steps & save",description:"Set deadlines, allocate ownership where applicable, add notes and save the record."}
  ];

  const renderModuleField=(field:ModuleField)=><div className="ax-module-dynamic-field" key={field.key} data-field-key={field.key} data-field-complete={String(Boolean(String(form.moduleData[field.key] ?? "").trim()))} data-field-required={String(Boolean(isCustomModule && field.required))}>{field.type==="contact" ? <SearchableContactPicker label={field.label} contacts={contacts} value={form.moduleData[field.key] ?? ""} placeholder={field.placeholder || "Link a saved contact"} onChange={value=>setForm(previous=>({...previous,moduleData:{...previous.moduleData,[field.key]:String(value)}}))}/> : field.type==="contacts" ? <SearchableContactPicker label={field.label} contacts={contacts} multiple value={(form.moduleData[field.key] ?? "").split(",").filter(Boolean)} placeholder={field.placeholder || "Link one or more saved contacts"} onChange={value=>setForm(previous=>({...previous,moduleData:{...previous.moduleData,[field.key]:(Array.isArray(value)?value:[String(value)]).filter(Boolean).join(",")}}))}/> : <label>{field.label}{field.options ? <select  value={form.moduleData[field.key] ?? ""} onChange={event=>field.key==="sharingRatioPreset"?applyShareRatio(event.target.value):setForm(previous=>({...previous,moduleData:{...previous.moduleData,[field.key]:event.target.value}}))}><option value="">Select…</option>{field.options.map(option=><option key={option}>{option}</option>)}</select> : field.type==="number" && field.label.includes("₹") ? <IndianAmountInput value={form.moduleData[field.key] ?? ""} onChange={value=>{setAmountError("");setForm(previous=>({...previous,moduleData:{...previous.moduleData,[field.key]:value}}));}} placeholder={field.placeholder}/> : field.type==="textarea" ? <textarea required={Boolean(isCustomModule && field.required)} rows={3} value={form.moduleData[field.key] ?? ""} onChange={event=>setForm(previous=>({...previous,moduleData:{...previous.moduleData,[field.key]:event.target.value}}))} placeholder={field.placeholder}/> : <input required={Boolean(isCustomModule && field.required)} type={field.type==="number" || field.type==="date" ? field.type : "text"} min={field.type==="number" ? "0" : undefined} step={field.type==="number" ? "any" : undefined} value={form.moduleData[field.key] ?? ""} onChange={event=>setForm(previous=>({...previous,moduleData:{...previous.moduleData,[field.key]:event.target.value}}))} placeholder={field.placeholder}/>}</label>}</div>;
  const sharingFieldGroups=[
    {title:"Ownership & transfer",description:"Property type, share structure, consideration and transfer instrument.",keys:["propertyType","sharingArrangement","sharingRatioPreset","giftAmount","considerationAmount","transferInstrument","transferStatus"]},
    {title:"Mortgage & loan",description:"Mortgage structure, lender exposure, repayment and existing charges.",keys:["mortgageType","loanArrangement","lender","loanAmount","outstandingLoanAmount","interestRate","emi","loanTenureMonths","encumbranceStatus"]},
    {title:"Registration & settlement",description:"Deed identifiers, registration costs, recorded values and settlement evidence.",keys:["deedNumber","registrationDate","stampDutyAndFees","registeredDeedValue","marketValue","settlementType","settlementStatus","settlementDate","settlementReference"]}
  ];
  const groupedSharingKeys=new Set(sharingFieldGroups.flatMap(group=>group.keys));

  const goToFormStep=(next:number)=>{
    // Keep form navigation synchronous and independent of field completion.
    // Browser view transitions can briefly intercept taps while React replaces
    // a long form step on mobile, so this control uses a direct state change.
    setAmountError("");
    setFormStep(Math.max(0,Math.min(propertyFormSteps.length-1,next)));
  };
  useEffect(()=>{
    const form=propertyFormScrollRef.current;
    if(!form)return;
    form.scrollTop=0;
    const modal=form.closest<HTMLElement>(".modal.module-record-modal");
    if(modal)modal.scrollTop=0;
  },[formStep]);
  const availableLinkedProperties=properties.filter(property=>property.id!==initial?.id);
  const visibleLinkedProperties=availableLinkedProperties.filter(property=>{const query=linkedPropertyQuery.trim().toLocaleLowerCase();return !query || [property.title,property.module,property.location,property.surveyNumber].join(" ").toLocaleLowerCase().includes(query);});
  const update=(key:string,value:string)=>{setForm(previous=>({...previous,[key]:value}));if(key==="value" || key==="ratePerUnit")setAmountError("");};
  const selectedFields=moduleFields[form.module] ?? customModules.find(item=>item.name===form.module)?.fields ?? [];
  const isCustomModule=customModules.some(item=>item.name===form.module);
  const PROPERTY_LINK_MODULES=["Property Loans","Housing Loan","Unsecured Company Loan","JV / JDA / JD","Sharing Property","Commercial Land"];
  const linkedPropertyIds=(form.moduleData.__associatedPropertyIds || "").split(",").map(id=>id.trim()).filter(Boolean);
  const universalAmountKeys = new Set(["srRate","marketRatePerUnit","settlementAmount"]);
  const availableModuleFields = selectedFields.filter(field=>!universalAmountKeys.has(field.key));
  const visibleSelectedFields = availableModuleFields;
  const visibleSelectedFieldKeys = new Set(visibleSelectedFields.map(field=>field.key));
  const moduleFieldIsComplete=(field:ModuleField)=>Boolean(String(form.moduleData[field.key] ?? "").trim());
  const completedModuleFieldCount=visibleSelectedFields.filter(moduleFieldIsComplete).length;
  const blankModuleFieldCount=visibleSelectedFields.length-completedModuleFieldCount;
  const requiredModuleFieldsRemaining=isCustomModule?visibleSelectedFields.filter(field=>field.required && !moduleFieldIsComplete(field)):[];
  const displayModuleFields=(fields:ModuleField[])=>showBlankFieldsOnly?fields.filter(field=>!moduleFieldIsComplete(field)):fields;
  const ungroupedSharingFields=visibleSelectedFields.filter(field=>!groupedSharingKeys.has(field.key));
  const moduleFieldGroupDefinitions=[
    {title:"Parties & identification",description:"People, organisations, asset identifiers, account and case references.",matches:/(contact|borrower|lender|owner|buyer|seller|landowner|developer|party|person|company|entity|address|location|survey|title|name|applicant|counterparty|founder|promoter|investor|beneficial|fund|portfolio|sector|stage|instrument|ticker|security|isin|case|court|counsel|kyc|classification|legalstructure)/i},
    {title:"Financial & commercial terms",description:"Amounts, pricing, valuation, credit, repayment and commercial terms.",matches:/(amount|value|rate|price|cost|fee|loan|emi|interest|payment|consideration|rent|deposit|share|percent|capital|investment|revenue|income|expense|balance|valuation|premium)/i},
    {title:"Dates, status & documentation",description:"Milestones, workflow status, registrations, agreements and references.",matches:/(date|deadline|status|stage|deed|document|registration|reference|court|case|agreement|expiry|tenure|period|approval|filing|due)/i}
  ];
  // Assign each configured field to the first matching group only. This prevents
  // overlapping terms (for example, lender or owner-share fields) from rendering twice.
  const assignedModuleFieldKeys=new Set<string>();
  const moduleFieldGroups=moduleFieldGroupDefinitions.map(group=>({...group,fields:visibleSelectedFields.filter(field=>{
    if(assignedModuleFieldKeys.has(field.key) || !group.matches.test(field.label+" "+field.key))return false;
    assignedModuleFieldKeys.add(field.key);
    return true;
  })}));
  const moduleGroupedKeys=new Set(moduleFieldGroups.flatMap(group=>group.fields.map(field=>field.key)));
  const additionalModuleFields=visibleSelectedFields.filter(field=>!moduleGroupedKeys.has(field.key));
  const moduleReferenceFields=moduleFieldGroups[0]?.fields ?? [];
  const moduleTermGroups=moduleFieldGroups.slice(1);
  const firstRelevantModuleGroupIndex=moduleTermGroups.findIndex(group=>group.fields.length>0);
  const firstRelevantSharingGroupIndex=sharingFieldGroups.findIndex(group=>visibleSelectedFields.some(field=>group.keys.includes(field.key)));
  const firstIncompleteModuleGroupIndex=moduleTermGroups.findIndex(group=>group.fields.some(field=>!moduleFieldIsComplete(field)));
  const firstIncompleteSharingGroupIndex=sharingFieldGroups.findIndex(group=>group.keys.some(key=>visibleSelectedFields.some(field=>field.key===key&&!moduleFieldIsComplete(field))));
  const focusFirstRequiredModuleField=()=>{
    const first=requiredModuleFieldsRemaining[0];
    if(!first)return;
    setShowBlankFieldsOnly(true);setFocusModuleFieldKey(first.key);goToFormStep(3);
  };
  useEffect(()=>{
    if(formStep!==3 || !focusModuleFieldKey)return;
    const frame=window.requestAnimationFrame(()=>{
      const root=propertyFormScrollRef.current;
      const wrappers=root?Array.from(root.querySelectorAll<HTMLElement>("[data-field-key]")):[];
      const wrapper=wrappers.find(item=>item.dataset.fieldKey===focusModuleFieldKey);
      if(wrapper){
        wrapper.closest("details")?.setAttribute("open","");
        const control=wrapper.querySelector<HTMLElement>("input:not([type=hidden]),select,textarea,button,[tabindex='0']");
        control?.focus();
        control?.scrollIntoView({behavior:window.matchMedia?.("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center"});
      }
      setFocusModuleFieldKey("");
    });
    return ()=>window.cancelAnimationFrame(frame);
  },[formStep,focusModuleFieldKey,showBlankFieldsOnly]);
  const applyShareRatio=(value:string)=>{
    setForm(previous=>({...previous,moduleData:{...previous.moduleData,sharingRatioPreset:value}}));
    const ratio=value.match(/^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/);
    if(!ratio)return;
    setShareAllocations(previous=>{
      const rows=[...previous];
      while(rows.length<2)rows.push({id:uid(),contactId:"",sharePercent:""});
      rows[0]={...rows[0],sharePercent:ratio[1]};
      rows[1]={...rows[1],sharePercent:ratio[2]};
      return rows;
    });
  };
  const saveRecord=(event:FormEvent<HTMLFormElement>)=>{
    event.preventDefault();
    if(formStep<propertyFormSteps.length-1){goToFormStep(formStep+1);return;}
    if(!form.title.trim()){setFormStep(0);setAmountError("Enter a record / deal name before saving.");return;}
    const normalizedValue=normalizeIndianAmount(form.value);
    const normalizedRate=normalizeIndianAmount(form.ratePerUnit);
    const normalizedMarketRate=normalizeIndianAmount(form.moduleData.marketRatePerUnit ?? "");
    const normalizedSettlementValue=normalizeIndianAmount(form.moduleData.settlementAmount ?? "");
    const normalizedModuleData={...form.moduleData};
    const assetUnits=parseAssetUnits(form.moduleData.__assetUnits || "[]");
    normalizedModuleData.__assetUnits=serializeAssetUnits(assetUnits);
    const invalidLabels:string[]=[];
    if(form.value.trim() && normalizedValue===null)invalidLabels.push("Headline value / exposure");
    if(form.ratePerUnit.trim() && normalizedRate===null)invalidLabels.push("SR / guidance rate");
    if(String(form.moduleData.marketRatePerUnit ?? "").trim() && normalizedMarketRate===null)invalidLabels.push("Market rate per unit");
    if(String(form.moduleData.settlementAmount ?? "").trim() && normalizedSettlementValue===null)invalidLabels.push("Settlement value");
    normalizedModuleData.srRate=normalizedRate ?? "";
    normalizedModuleData.marketRatePerUnit=normalizedMarketRate ?? "";
    normalizedModuleData.settlementAmount=normalizedSettlementValue ?? "";
    if(form.module==="Sharing Property"){
      normalizedModuleData.sharingArrangement ||= normalizedModuleData.ownershipArrangement || normalizedModuleData.transferType || "";
      normalizedModuleData.considerationAmount ||= normalizedModuleData.shareConsideration || "";
      normalizedModuleData.loanAmount ||= normalizedModuleData.mortgageAmount || "";
      normalizedModuleData.lender ||= normalizedModuleData.lenderName || "";
      normalizedModuleData.deedNumber ||= normalizedModuleData.registrationNumber || "";
      normalizedModuleData.srRatePerUnit=normalizedRate ?? "";
      const enteredAllocations=shareAllocations.filter(row=>row.contactId || row.sharePercent.trim());
      if(enteredAllocations.length){
        const percentages=enteredAllocations.map(row=>row.sharePercent.trim()?Number(row.sharePercent):NaN);
        if(enteredAllocations.some(row=>!row.contactId || !contacts.some(contact=>contact.id===row.contactId) || !row.sharePercent.trim()) ||
          percentages.some(value=>!Number.isFinite(value)||value<0||value>100) ||
          Math.abs(percentages.reduce((sum,value)=>sum+value,0)-100)>0.0001){
          invalidLabels.push("Owner allocations must have a linked contact, valid percentage and total exactly 100%");
        }
      }
      normalizedModuleData.__shareAllocations=JSON.stringify(enteredAllocations);
    }
    normalizedModuleData.__associatedPropertyIds=Array.from(new Set(linkedPropertyIds.filter(id=>properties.some(property=>property.id===id && property.id!==initial?.id)))).join(",");
    normalizedModuleData.__primaryContactIds=Array.from(new Set([form.primaryContactId || "", ...String(normalizedModuleData.__primaryContactIds || "").split(",")].map(id=>id.trim()).filter(id=>contacts.some(contact=>contact.id===id)))).join(",");
    normalizedModuleData.__followUpContactIds=Array.from(new Set(String(normalizedModuleData.__followUpContactIds || "").split(",").map(id=>id.trim()).filter(id=>contacts.some(contact=>contact.id===id)))).join(",");
    const primaryGroupIds=Array.from(new Set([...String(normalizedModuleData.__primaryWhatsAppGroupIds || "").split(","),...String(normalizedModuleData.__primaryGroupIds || "").split(",")].map(id=>id.trim()).filter(id=>groups.some(group=>group.id===id)))).join(",");
    const followUpGroupIds=Array.from(new Set([...String(normalizedModuleData.__followUpWhatsAppGroupIds || "").split(","),...String(normalizedModuleData.__followUpGroupIds || "").split(",")].map(id=>id.trim()).filter(id=>groups.some(group=>group.id===id)))).join(",");
    normalizedModuleData.__primaryWhatsAppGroupIds=primaryGroupIds;
    normalizedModuleData.__primaryGroupIds=primaryGroupIds;
    normalizedModuleData.__followUpWhatsAppGroupIds=followUpGroupIds;
    normalizedModuleData.__followUpGroupIds=followUpGroupIds;
    for(const field of selectedFields){
      // Hidden fields stay in moduleData unchanged and do not block this save.
      if(!visibleSelectedFieldKeys.has(field.key))continue;
      if(isCustomModule && field.required && !String(normalizedModuleData[field.key] ?? "").trim()) invalidLabels.push(field.label + " (required)");
      if(field.type==="contact"){
        const linkedId=String(normalizedModuleData[field.key] || "");
        normalizedModuleData["__contact_custom_" + field.key]=contacts.some(contact=>contact.id===linkedId)?linkedId:"";
      }
      if(field.type==="contacts"){
        const linkedIds=String(normalizedModuleData[field.key] || "").split(",").map(id=>id.trim()).filter(id=>contacts.some(contact=>contact.id===id));
        const uniqueIds=Array.from(new Set(linkedIds));
        normalizedModuleData[field.key]=uniqueIds.join(",");
        normalizedModuleData["__contact_custom_" + field.key]=uniqueIds.join(",");
      }
      if(universalAmountKeys.has(field.key) || field.type!=="number" || !field.label.includes("₹"))continue;
      const raw=String(normalizedModuleData[field.key] ?? "");
      if(!raw.trim())continue;
      const normalized=normalizeIndianAmount(raw);
      if(normalized===null)invalidLabels.push(field.label);
      else normalizedModuleData[field.key]=normalized;
    }
    if(invalidLabels.length){
      setAmountError("Check these fields: "+invalidLabels.join(", ")+". INR values accept thousand, lakh or crore shorthand.");
      setFormStep(invalidLabels.some(label=>label.startsWith("Owner allocations"))?4:invalidLabels.includes("Headline value / exposure")?0:3);
      return;
    }
    setAmountError("");
    onSave({...form,value:normalizedValue ?? "",ratePerUnit:normalizedRate ?? "",moduleData:normalizedModuleData});
  };
  return <form ref={propertyFormScrollRef} className="form-card module-record-form ax-property-wizard" onSubmit={saveRecord}>
    <div className="ax-property-wizard-head">
      <div className="ax-property-wizard-head__copy">
        <span className="section-kicker">RECORD BUILDER · STEP {formStep+1} OF 5</span>
        <strong data-testid="property-form-step-title">{propertyFormSteps[formStep].title}</strong>
        <p>{propertyFormSteps[formStep].description}</p>
      </div>
      <div className="ax-property-wizard-progress" role="progressbar" aria-label="Record form progress" aria-valuemin={1} aria-valuemax={5} aria-valuenow={formStep+1}><span style={{width:((formStep+1)/propertyFormSteps.length*100)+"%"}}/></div>
      <nav className="ax-property-wizard-steps" aria-label="Record form steps">
        {propertyFormSteps.map((step,index)=><button type="button" key={step.id} className={formStep===index?"active":formStep>index?"complete":""} aria-current={formStep===index?"step":undefined} aria-label={"Step "+(index+1)+": "+step.nav} onClick={()=>goToFormStep(index)}><small>{String(index+1).padStart(2,"0")}</small><span>{step.nav}</span></button>)}
      </nav>
    </div>
    {amountError && <p className="ax-inr-amount-error" role="alert">{amountError}</p>}
{formStep===0 && <section className="ax-property-wizard-page" data-wizard-step="overview">
    <div className="form-section-title"><span className="section-kicker">RECORD IDENTITY</span><p>Start with the record name and module. Address and GPS are separate, optional details; you can save either one without the other.</p></div>
    <div className="form-two ax-record-identity-fields">
      <label>Record / deal name *<input required value={form.title} onChange={event=>update("title",event.target.value)} placeholder="e.g. Apartment purchase / Housing loan file"/></label>
      <label>Business module<select value={form.module} onChange={event=>{const module=event.target.value;setForm(previous=>({...previous,module,moduleData:Object.fromEntries(Object.entries(previous.moduleData).filter(([key])=>!key.startsWith("__contact_")))}));setFormStep(0);setLinkedPropertyQuery("");setShowBlankFieldsOnly(false);setFocusModuleFieldKey("");}}>{availableModules.map(module=><option key={module.name}>{module.name}</option>)}</select></label>
    </div>

    <section className="ax-record-location-panel" aria-label="Address and optional GPS location" data-testid="module-location-panel">
      <div className="ax-record-location-panel__head">
        <div><span className="section-kicker">LOCATION DETAILS · OPTIONAL</span><h3>Where is this record located?</h3><p>Type the exact address you want to save. GPS is separate and is never required.</p></div>
        <span className="ax-record-location-panel__badge">Address + GPS</span>
      </div>
      <div className="ax-record-location-grid">
        <div className="ax-record-address-box">
          <div className="ax-record-location-label"><MapPin size={16}/><strong>Address / jurisdiction</strong><span>Manual entry</span></div>
          <label className="ax-record-address-input" htmlFor="ax-property-location">
            <span>Exact address, landmark, village, PIN code or court</span>
            <input id="ax-property-location" role="combobox" aria-autocomplete="list" aria-expanded={locationSuggestionsOpen && savedLocationSuggestions.length > 0} aria-controls="ax-property-location-options" value={form.location} onFocus={()=>setLocationSuggestionsOpen(true)} onBlur={()=>setLocationSuggestionsOpen(false)} onChange={event=>{update("location",event.target.value);setLocationSuggestionsOpen(true);}} placeholder="Type the address exactly as you want it saved…"/>
          </label>
          {locationSuggestionsOpen && savedLocationSuggestions.length > 0 && <div id="ax-property-location-options" className="ax-location-field__options" role="listbox" aria-label="Locations already saved in this workspace">
            {savedLocationSuggestions.map(item=><button type="button" role="option" aria-selected={false} key={item.location} onMouseDown={event=>event.preventDefault()} onClick={()=>{update("location",item.location);setLocationSuggestionsOpen(false);}}><span>{item.location}</span><small>{item.count} saved record{item.count===1?"":"s"}</small></button>)}
          </div>}
          <small className="ax-location-field__help">This text is saved as entered. No GPS permission is requested when you type an address.</small>
          <label className="ax-record-value-input">Headline value / exposure (₹)<IndianAmountInput value={form.value} onChange={value=>update("value",value)} placeholder="Enter amount or 2 crore"/></label>
        </div>

        <div className="ax-record-gps-box" data-testid="module-gps-capture">
          <div className="ax-record-location-label"><LocateFixed size={16}/><strong>GPS coordinates</strong><span>Optional</span></div>
          <p>AXIVESTRA requests a fresh precise fix, checks its accuracy and rejects readings worse than 100 metres. Your manual address is always kept separately.</p>
          <div className="ax-record-gps-actions">
            <button type="button" className="secondary-button" disabled={gpsBusy} onClick={()=>void captureGps()}><LocateFixed size={14}/>{gpsBusy?"Capturing…":"Use current GPS"}</button>
            <button type="button" className="secondary-button" disabled={gpsBusy} onClick={()=>setMapPickerOpen(open=>!open)}><MapPin size={14}/>{mapPickerOpen?"Hide map":"Choose on map"}</button>
          </div>
          {gpsLatitude && gpsLongitude ? <div className="ax-gps-readout">
            <strong>{gpsLatitude}, {gpsLongitude}</strong>
            <small>{gpsQuality ? gpsQuality+" fix · " : ""}{gpsAccuracy ? "Accuracy ±"+gpsAccuracy+" m · " : ""}{gpsCapturedAt ? "Captured "+new Date(gpsCapturedAt).toLocaleString() : "Saved GPS point"}</small>
            <a href={"https://www.openstreetmap.org/?mlat="+encodeURIComponent(gpsLatitude)+"&mlon="+encodeURIComponent(gpsLongitude)+"#map=18/"+encodeURIComponent(gpsLatitude)+"/"+encodeURIComponent(gpsLongitude)} target="_blank" rel="noreferrer">View GPS point on map ↗</a>
            <button type="button" className="ax-gps-clear" onClick={clearGps}>Remove GPS coordinates</button>
          </div> : <div className="ax-record-gps-empty"><LocateFixed size={17}/><span>No GPS point added. This is optional.</span></div>}
          {gpsResolvedAddress && gpsResolvedAddress!==form.location.trim() && <div className="ax-record-gps-suggestion">
            <span><strong>Address found from GPS</strong><small>{gpsResolvedAddress}</small></span>
            <button type="button" className="secondary-button" onClick={useResolvedGpsAddress}>Use this address</button>
          </div>}
          {gpsStatus && <small className="ax-gps-status" role="status" aria-live="polite">{gpsStatus}</small>}
          {mapPickerOpen && <RecordLocationPicker initialLatitude={gpsLatitude} initialLongitude={gpsLongitude} initialAddress={form.location} onSelect={applyMapLocation} onSelectJurisdiction={applyIndianJurisdiction} onClose={()=>setMapPickerOpen(false)}/>}
        </div>
      </div>
    </section>

    <section className="ax-property-live-preview" aria-label="Live record preview" aria-live="polite">
      <div><span>LIVE RECORD PREVIEW</span><strong>{form.title.trim() || "Untitled record"}</strong><small>{form.module} · {form.location.trim() || "Address not entered"}{gpsLatitude&&gpsLongitude?" · GPS point saved":""}</small></div>
      <div><span>HEADLINE VALUE / EXPOSURE</span><strong>{form.value.trim() ? (parseIndianAmount(form.value) === null ? "Check amount format" : formatIndianCompactAmount(parseIndianAmount(form.value)!)) : "Not entered"}</strong><small>Preview only; the saved record remains the source of truth.</small></div>
    </section>
  </section>}
{formStep===1 && <section className="ax-property-wizard-page" data-wizard-step="people"><div className="form-two"><label>Record status<select value={form.status} onChange={event=>update("status",event.target.value)}>{["Active","Under review","Negotiation","On hold","Completed","Closed","Filed","Awaiting documents","Due diligence","Term sheet","Disbursed","Repayment","Default","Hearing scheduled","Settled"].map(status=><option key={status}>{status}</option>)}</select></label><SearchableContactPicker label="Primary contact" contacts={contacts} value={form.primaryContactId || ""} placeholder="No contact linked" onChange={value=>{const id=String(value);setForm(previous=>({...previous,primaryContactId:id,contact:contacts.find(item=>item.id===id)?.name ?? ""}));}}/></div>
    {form.contact && !form.primaryContactId && <p className="form-help">This older record has a contact name but no linked contact entry yet. Add/select the person in Contacts to create the connection.</p>}
    <SearchableContactPicker label="Other linked stakeholders (select multiple)" contacts={contacts} multiple value={(form.moduleData.__linkedContactIds ?? "").split(",").filter(Boolean)} placeholder="Search names to add stakeholders…" onChange={value=>setForm(previous=>({...previous,moduleData:{...previous.moduleData,__linkedContactIds:(Array.isArray(value)?value:[String(value)]).filter(Boolean).join(",")}}))} help="Use contact roles to capture borrowers, lenders, owners, brokers, lawyers, loan officers and other stakeholders on the same deal."/>
    <SearchableContactPicker label="Follow-up contacts (multiple people)" contacts={contacts} multiple value={(form.moduleData.__followUpContactIds ?? "").split(",").filter(Boolean)} placeholder="Search people responsible for the next follow-up…" onChange={value=>setForm(previous=>({...previous,moduleData:{...previous.moduleData,__followUpContactIds:(Array.isArray(value)?value:[String(value)]).filter(Boolean).join(",")}}))} help="Add every person who must be contacted for this record. This is saved separately from the primary contact and other stakeholders."/>{(moduleContactFields[form.module] ?? []).length > 0 && <div className="module-data-section"><div className="form-section-title"><span className="section-kicker">ROLE-SPECIFIC CONTACT LINKS</span><p>Choose the actual saved contact for each role. This makes the lender, borrower, owner and person-to-call traceable across the workspace.</p></div><div className="module-data-grid">{(moduleContactFields[form.module] ?? []).map(field=><SearchableContactPicker key={field.key} label={field.label} contacts={contacts} value={form.moduleData[field.key] ?? ""} placeholder="Not linked" onChange={value=>setForm(previous=>({...previous,moduleData:{...previous.moduleData,[field.key]:String(value)}}))}/>)}</div></div>}{groups.length>0 && <div className="ax-record-group-links"><div className="form-section-title"><span className="section-kicker">WHATSAPP GROUP LINKS</span><p>Choose the primary and follow-up groups connected to this record.</p></div>
      {([{key:"__primaryWhatsAppGroupIds",legacyKey:"__primaryGroupIds",label:"Primary groups"},{key:"__followUpWhatsAppGroupIds",legacyKey:"__followUpGroupIds",label:"Follow-up groups"}] as const).map(config=>{const selected=Array.from(new Set([...String(form.moduleData[config.key]||"").split(","),...String(form.moduleData[config.legacyKey]||"").split(",")].map(id=>id.trim()).filter(Boolean)));const setSelected=(ids:string[])=>setForm(previous=>({...previous,moduleData:{...previous.moduleData,[config.key]:ids.join(","),[config.legacyKey]:ids.join(",")}}));return <div className="ax-record-group-links__set" key={config.key}><div><strong>{config.label}</strong><span>{selected.length} selected</span><button type="button" onClick={()=>setSelected(groups.map(group=>group.id))}>Select all</button><button type="button" onClick={()=>setSelected([])}>Clear</button></div><div className="ax-record-group-links__options">{groups.map(group=><label key={group.id}><input type="checkbox" checked={selected.includes(group.id)} onChange={event=>setSelected(event.target.checked?Array.from(new Set([...selected,group.id])):selected.filter(id=>id!==group.id))}/><span>{group.name}</span></label>)}</div></div>;})}
    </div>}</section>}
{formStep===2 && <section className="ax-property-wizard-page" data-wizard-step="property">{["Property Sale","Property Loans","JV / JDA / JD","SR Rate Settlement","Agricultural Land","Commercial Land","House Purchase","Housing Loan","Litigation","Sharing Property"].includes(form.module) && <div className="property-detail-section"><div className="form-section-title"><span className="section-kicker">ASSET & LEGAL DETAILS</span></div>
      <div className="form-two"><label>Survey number / property ID<input value={form.surveyNumber} onChange={event=>update("surveyNumber",event.target.value)} placeholder="Survey / PID / khata no."/></label><label>Ownership / parties<input value={form.ownershipDetails} onChange={event=>update("ownershipDetails",event.target.value)} placeholder="Owner / co-owners / parties"/></label></div>
      <div className="form-two"><label>Land / built-up area<input type="number" min="0" step="0.0001" value={form.areaValue} onChange={event=>update("areaValue",event.target.value)} placeholder="Area"/></label><label>Area unit<select value={form.areaUnit} onChange={event=>update("areaUnit",event.target.value)}>{["sq ft","sq yd","sq m","acre","gunta","hectare","cent"].map(unit=><option key={unit}>{unit}</option>)}</select></label></div>
      <label>Dimensions / boundary notes<input value={form.dimensions} onChange={event=>update("dimensions",event.target.value)} placeholder="e.g. 30 × 40 ft; east road"/></label>
    </div>}
    <AssetPortfolioEditor value={form.moduleData.__assetUnits || "[]"} onChange={value=>setForm(previous=>({...previous,moduleData:{...previous.moduleData,__assetUnits:value}}))}/>
    {(PROPERTY_LINK_MODULES.includes(form.module) || isCustomModule) && <div className="module-data-section ax-associated-property-links">
  <div className="form-section-title"><span className="section-kicker">LINKED PROPERTY / COLLATERAL</span><p>Connect existing assets to this workspace record without duplicating or moving their source records.</p></div>
  {availableLinkedProperties.length===0 ? <p className="ax-associated-property-empty">No saved property records are available to link yet. Add an asset record first; you can return here to associate it later.</p> : <div className="ax-associated-property-picker">
    <label>Search saved properties<input type="search" value={linkedPropertyQuery} onChange={event=>setLinkedPropertyQuery(event.target.value)} placeholder="Search by property, module or location…"/></label>
    <div className="ax-associated-property-picker__options" role="group" aria-label="Available properties and collateral">
      {visibleLinkedProperties.length ? visibleLinkedProperties.map(property=><label className="ax-associated-property-option" key={property.id}>
        <input type="checkbox" checked={linkedPropertyIds.includes(property.id)} onChange={event=>setForm(previous=>({...previous,moduleData:{...previous.moduleData,__associatedPropertyIds:event.target.checked?Array.from(new Set([...linkedPropertyIds,property.id])).join(","):linkedPropertyIds.filter(id=>id!==property.id).join(",")}}))}/>
        <span><strong>{property.title}</strong><small>{property.module}{property.location ? " · "+property.location : ""}</small></span>
      </label>) : <p className="ax-associated-property-empty">No properties match this search.</p>}
    </div>
    <small className="ax-associated-property-count">{linkedPropertyIds.length} linked collateral record{linkedPropertyIds.length===1?"":"s"}</small>
  </div>}
</div>}
<div className="module-data-section ax-module-reference-section">
  <div className="form-section-title">
    <span className="section-kicker">{form.module.toUpperCase()} · REFERENCE & IDENTIFICATION</span>
    <p>Capture an external identifier, account, case or asset reference so this record can be found and linked across the workspace.</p>
  </div>
  <label>Reference / external ID<input value={form.moduleData.__referenceId ?? ""} onChange={event=>setForm(previous=>({...previous,moduleData:{...previous.moduleData,__referenceId:event.target.value}}))} placeholder={form.module==="Litigation" ? "CNR / case number / filing reference" : form.module==="Equity" ? "ISIN / ticker / security identifier" : form.module==="Startup" ? "Company / CIN / deal reference" : form.module==="Investor Relations" ? "Investor / LP / commitment reference" : "Survey / asset / application / account reference"}/></label>
  {form.module!=="Sharing Property" && moduleReferenceFields.length>0 && <details className="ax-sharing-field-group ax-module-reference-group" open>
    <summary><span><strong>Module identity & parties</strong><small>{form.module} identifiers and named counterparties</small></span><b>{moduleReferenceFields.filter(moduleFieldIsComplete).length}/{moduleReferenceFields.length} complete</b></summary>
    <div className="module-data-grid">{moduleReferenceFields.map(renderModuleField)}</div>
  </details>}
  {form.module!=="Sharing Property" && moduleReferenceFields.length===0 && <p className="ax-module-fields-empty">The record title and linked people are already captured in Overview and People. This module has no additional identity fields configured.</p>}
</div>
</section>}
{formStep===3 && <section className="ax-property-wizard-page" data-wizard-step="terms"><div className="property-detail-section ax-valuation-fields"><div className="form-section-title"><span className="section-kicker">VALUATION & SETTLEMENT</span><p>These three INR fields are available in every module and feed the same table, Intelligence Hub and report columns.</p></div>
      <div className="form-two"><label>SR / guidance rate per unit (₹)<IndianAmountInput value={form.ratePerUnit} onChange={value=>{update("ratePerUnit",value);setAmountError("");}} placeholder="e.g. 2.5 Cr"/></label><label>Market rate per unit (₹)<IndianAmountInput value={form.moduleData.marketRatePerUnit ?? ""} onChange={value=>{setAmountError("");setForm(previous=>({...previous,moduleData:{...previous.moduleData,marketRatePerUnit:value}}));}} placeholder="e.g. 5 Cr"/></label></div>
      <label>Settlement value / agreed amount (₹)<IndianAmountInput value={form.moduleData.settlementAmount ?? ""} onChange={value=>{setAmountError("");setForm(previous=>({...previous,moduleData:{...previous.moduleData,settlementAmount:value}}));}} placeholder="e.g. 3 Cr"/></label>
    </div>{availableModuleFields.length>0 && <div className="module-data-section">
  <div className="form-section-title"><span className="section-kicker">{form.module.toUpperCase()} TERMS</span><p>Enter the commercial terms, financial figures, milestones and module-specific details. Optional standard fields can remain blank; custom fields are required only when marked *.</p></div>

  <div className="ax-module-field-tools" data-testid="module-field-tools" aria-live="polite">
    <div className="ax-module-field-tools__status">
      <strong>{completedModuleFieldCount} / {visibleSelectedFields.length} fields complete</strong>
      <small>{isCustomModule ? requiredModuleFieldsRemaining.length ? requiredModuleFieldsRemaining.length+" required custom field"+(requiredModuleFieldsRemaining.length===1?"":"s")+" still need attention" : "Custom fields are complete or none are mandatory." : "All module-specific details are optional. Add what you have now and complete the rest later."}</small>
      <div className="ax-module-field-tools__progress" role="progressbar" aria-label="Module field completion" aria-valuemin={0} aria-valuemax={visibleSelectedFields.length||1} aria-valuenow={completedModuleFieldCount}><span style={{width:(visibleSelectedFields.length?completedModuleFieldCount/visibleSelectedFields.length*100:100)+"%"}}/></div>
    </div>
    <div className="ax-module-field-tools__actions">
      <button type="button" className="secondary-button" aria-pressed={showBlankFieldsOnly} onClick={()=>setShowBlankFieldsOnly(value=>!value)}>{showBlankFieldsOnly ? "Show all fields" : "Show blank fields only"}{!showBlankFieldsOnly && blankModuleFieldCount ? " · "+blankModuleFieldCount : ""}</button>
      {isCustomModule && requiredModuleFieldsRemaining.length>0 && <button type="button" className="secondary-button" onClick={focusFirstRequiredModuleField}>Jump to next required field</button>}
    </div>
    <p>Showing a shorter view never removes or clears values. Switch back to all fields at any time.</p>
  </div>
  {form.module==="Sharing Property" ? <div className="ax-sharing-field-groups">
    {sharingFieldGroups.map((group,index)=>{
      const fields=visibleSelectedFields.filter(field=>group.keys.includes(field.key));
      const displayed=displayModuleFields(fields);
      if(!fields.length || (showBlankFieldsOnly && !displayed.length))return null;
      const complete=fields.filter(moduleFieldIsComplete).length;
      return <details className="ax-sharing-field-group" key={group.title} open={showBlankFieldsOnly ? index===firstIncompleteSharingGroupIndex : index===firstRelevantSharingGroupIndex}>
        <summary><span><strong>{group.title}</strong><small>{group.description}</small></span><b>{complete}/{fields.length} complete</b></summary>
        <div className="module-data-grid">{displayed.map(renderModuleField)}</div>
      </details>;
    })}
    {ungroupedSharingFields.length>0 && (!showBlankFieldsOnly || displayModuleFields(ungroupedSharingFields).length>0) && <details className="ax-sharing-field-group" open={showBlankFieldsOnly && ungroupedSharingFields.some(field=>!moduleFieldIsComplete(field))}>
      <summary><span><strong>Additional terms</strong><small>Other fields saved with this workspace record.</small></span><b>{ungroupedSharingFields.filter(moduleFieldIsComplete).length}/{ungroupedSharingFields.length} complete</b></summary>
      <div className="module-data-grid">{displayModuleFields(ungroupedSharingFields).map(renderModuleField)}</div>
    </details>}
  </div> : <div className="ax-sharing-field-groups ax-module-field-groups">
    {moduleTermGroups.map((group,index)=>{
      const displayed=displayModuleFields(group.fields);
      if(!group.fields.length || (showBlankFieldsOnly && !displayed.length))return null;
      const complete=group.fields.filter(moduleFieldIsComplete).length;
      return <details className="ax-sharing-field-group" key={group.title} open={showBlankFieldsOnly ? index===firstIncompleteModuleGroupIndex : index===firstRelevantModuleGroupIndex}>
        <summary><span><strong>{group.title}</strong><small>{group.description}</small></span><b>{complete}/{group.fields.length} complete</b></summary>
        <div className="module-data-grid">{displayed.map(renderModuleField)}</div>
      </details>;
    })}
    {additionalModuleFields.length>0 && (!showBlankFieldsOnly || displayModuleFields(additionalModuleFields).length>0) && <details className="ax-sharing-field-group" open={showBlankFieldsOnly && additionalModuleFields.some(field=>!moduleFieldIsComplete(field))}>
      <summary><span><strong>Additional module details</strong><small>Other fields configured for this workflow.</small></span><b>{additionalModuleFields.filter(moduleFieldIsComplete).length}/{additionalModuleFields.length} complete</b></summary>
      <div className="module-data-grid">{displayModuleFields(additionalModuleFields).map(renderModuleField)}</div>
    </details>}
    {showBlankFieldsOnly && blankModuleFieldCount===0 && <p className="ax-module-fields-empty">All module fields have values. Switch back to all fields to review or edit them.</p>}
  </div>}
</div>}</section>}
{formStep===4 && <section className="ax-property-wizard-page" data-wizard-step="review"><div className="property-detail-section"><div className="form-section-title"><span className="section-kicker">DEAL DEADLINES & NEXT ACTION</span><p>Use this for loan approval/disbursement deadlines, property registration, document collection or any other module milestone.</p></div>
      <div className="form-two"><label>Target completion / loan deadline<input type="date" value={form.targetDeadline} onChange={event=>update("targetDeadline",event.target.value)}/></label><label>Next contact / follow-up date<input type="date" value={form.nextFollowUpDate} onChange={event=>update("nextFollowUpDate",event.target.value)}/></label></div>
      <label>Next action / person to call<input value={form.nextAction} onChange={event=>update("nextAction",event.target.value)} placeholder="e.g. Call loan officer for sanction update; ask client for bank statement"/></label>
    </div>{form.module==="Sharing Property" && <div className="module-data-section ax-share-allocation-section">
      <div className="form-section-title"><span className="section-kicker">OWNERSHIP SHARE ALLOCATION</span><p>Link each owner or recipient to a saved contact and record their registered or proposed percentage. Once allocations are entered, the percentages must total exactly 100%.</p></div>
      {shareAllocations.map((row,index)=><div className="form-two ax-share-allocation-row" key={row.id}>
        <SearchableContactPicker label={"Owner / recipient "+(index+1)} contacts={contacts} value={row.contactId} placeholder="Select owner from contacts" onChange={value=>setShareAllocations(previous=>previous.map(item=>item.id===row.id?{...item,contactId:String(value)}:item))}/>
        <label>Ownership share (%)<input type="number" min="0" max="100" step="0.01" value={row.sharePercent} onChange={event=>setShareAllocations(previous=>previous.map(item=>item.id===row.id?{...item,sharePercent:event.target.value}:item))} placeholder="e.g. 50"/></label>
        <button type="button" className="delete-button" onClick={()=>setShareAllocations(previous=>previous.filter(item=>item.id!==row.id))} aria-label={"Remove owner "+(index+1)}>Remove</button>
      </div>)}
      <div className="ax-share-allocation-footer"><button type="button" className="secondary-button" onClick={()=>setShareAllocations(previous=>[...previous,{id:uid(),contactId:"",sharePercent:""}])}><Plus size={14}/> Add owner / recipient</button><strong>Total allocated: {shareAllocations.reduce((sum,row)=>sum+(Number(row.sharePercent)||0),0).toFixed(2)}%</strong></div>
      <p className="ax-form-note">For a gift, capture the declared gift value separately. Confirm deed form, stamp duty, registration and enforceability with a conveyancing lawyer.</p>
    </div>}<label>Notes / investment thesis / legal context<textarea rows={3} value={form.notes} onChange={event=>update("notes",event.target.value)} placeholder="Key risks, rationale, next steps, terms or notes"/></label></section>}
    <div className="form-actions ax-property-wizard-actions">
      <button type="button" className="secondary-button" onClick={onCancel}>Cancel</button>
      <div className="ax-property-wizard-actions__right">
        {formStep>0 && <button type="button" className="secondary-button" onClick={()=>goToFormStep(formStep-1)}>Back to {propertyFormSteps[formStep-1].nav}</button>}
        <button
          type="button"
          className="primary-button ax-property-wizard-next"
          onClick={()=>{
            if(formStep<propertyFormSteps.length-1){goToFormStep(formStep+1);return;}
            propertyFormScrollRef.current?.requestSubmit();
          }}
        >
          {formStep<propertyFormSteps.length-1 ? <>Continue to {propertyFormSteps[formStep+1].nav} <ArrowUpRight size={15}/></> : <>{initial ? "Save changes" : "Save record"} <CheckCircle2 size={15}/></>}
        </button>
      </div>
    </div>
  </form>;
}
function ContactForm({initial,onSave,onCancel}:{initial?:ContactRecord|null;onSave:(v:Omit<ContactRecord,"id">)=>void;onCancel:()=>void}) {
  const roleOptions=["Client","Mediator","Funder","Landowner","Property buyer","Property seller","Builder / developer","Borrower","Lender","Investor","Company owner / director","Broker / agent","Professional adviser","Guarantor","JV / JDA partner","Advocate","Contractor","Employee / salaried","Supplier / vendor","Introducer / referral partner","Tenant","Loan officer","Bank relationship manager","Auditor","Valuer / surveyor","Document agent","KYC / compliance provider","Other"];
  const initialRoles=initial?.roles?.length ? initial.roles : initial?.role ? [initial.role] : ["Client"];
  const [form,setForm]=useState({name:initial?.name ?? "",phone:initial?.phone ?? "",role:initial?.role ?? initialRoles[0] ?? "Client",roles:initialRoles,customRoles:initial?.customRoles ?? "",email:initial?.email ?? "",address:initial?.address ?? "",profession:initial?.profession ?? "",employer:initial?.employer ?? "",designation:initial?.designation ?? "",businessType:initial?.businessType ?? "",incomeSources:initial?.incomeSources ?? "",associatedCompany:initial?.associatedCompany ?? "",relationshipNotes:initial?.relationshipNotes ?? "",notes:initial?.notes ?? ""});
  const update=(k:string,v:string)=>setForm(p=>({...p,[k]:v}));
  const toggleRole=(role:string,checked:boolean)=>setForm(p=>({...p,roles:checked?[...p.roles,role]:p.roles.filter(item=>item!==role),role:checked&&p.roles.length===0?role:p.role}));
  return <form className="form-card ax-contact-intelligence-form" onSubmit={e=>{e.preventDefault();if(form.name.trim())onSave({...form,role:form.roles[0]||form.role,roles:form.roles});}}>
    <h3>Identity & contact</h3>
    <label>Full / legal name *<input required value={form.name} onChange={e=>update("name",e.target.value)} placeholder="Contact or company name"/></label>
    <div className="form-two"><label>Phone / WhatsApp<input value={form.phone} onChange={e=>update("phone",e.target.value)} placeholder="+91..."/></label><label>Email<input type="email" value={form.email} onChange={e=>update("email",e.target.value)} placeholder="name@company.com"/></label></div>
    <label>Address<input value={form.address} onChange={e=>update("address",e.target.value)} placeholder="Optional address"/></label>
    <details className="ax-sharing-field-group ax-contact-role-disclosure">
      <summary><span><strong>Roles & relationships</strong><small>Select every role that applies to this contact.</small></span><b>{form.roles.length} selected</b></summary>
      <div className="ax-role-picker">{roleOptions.map(role=><label key={role} className={form.roles.includes(role)?"selected":""}><input type="checkbox" checked={form.roles.includes(role)} onChange={e=>toggleRole(role,e.target.checked)}/><span>{role}</span></label>)}</div>
      <label>Custom roles (comma-separated)<input value={form.customRoles} onChange={e=>update("customRoles",e.target.value)} placeholder="Add roles not listed above"/></label>
    </details>
    <details className="ax-sharing-field-group">
      <summary><span><strong>Professional & business details</strong><small>Occupation, employer, designation and income context.</small></span><b>Optional</b></summary>
      <div className="ax-contact-extra-fields">
    <div className="form-two"><label>Profession / occupation<input value={form.profession} onChange={e=>update("profession",e.target.value)} placeholder="e.g. manufacturer, consultant"/></label><label>Employer / business<input value={form.employer} onChange={e=>update("employer",e.target.value)} placeholder="Company or employer"/></label></div>
    <div className="form-two"><label>Designation<input value={form.designation} onChange={e=>update("designation",e.target.value)} placeholder="Director, manager, employee…"/></label><label>Business / employment type<input value={form.businessType} onChange={e=>update("businessType",e.target.value)} placeholder="Salaried, proprietor, partner, director…"/></label></div>
    <div className="form-two"><label>Associated company / entities<input value={form.associatedCompany} onChange={e=>update("associatedCompany",e.target.value)} placeholder="Companies or businesses"/></label><label>Income sources (optional)<input value={form.incomeSources} onChange={e=>update("incomeSources",e.target.value)} placeholder="Salary, rent, agriculture, business…"/></label></div>
      </div>
    </details>
    <details className="ax-sharing-field-group">
      <summary><span><strong>Relationship & verification notes</strong><small>Referral context and optional verification notes.</small></span><b>Optional</b></summary>
      <label>Relationship / referral context<textarea rows={2} value={form.relationshipNotes} onChange={e=>update("relationshipNotes",e.target.value)} placeholder="Who introduced this person? Relevant business connections…"/></label>
      <label>Notes / verification context<textarea rows={3} value={form.notes} onChange={e=>update("notes",e.target.value)} placeholder="Keep sensitive details minimal and record source/verification where relevant."/></label>
    </details>
    <p className="ax-form-note">Optional fields may be left blank. A contact can hold several roles at once; the role used in a particular deal should be recorded separately on that deal.</p>
    <div className="form-actions"><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button><button type="submit" className="primary-button">{initial ? "Save changes" : "Save master contact"}</button></div>
  </form>;
}
function TaskForm({properties,contacts,modules,requireAssignee=false,initial,defaultValues,onSave,onCancel}:{properties:PropertyRecord[];contacts:ContactRecord[];modules:string[];requireAssignee?:boolean;initial?:TaskRecord|null;defaultValues?:Partial<TaskRecord>|null;onSave:(v:Omit<TaskRecord,"id"|"done">)=>void;onCancel:()=>void}) {
  const [form,setForm]=useState(()=>{
    const selectedPropertyId=initial?.propertyId || defaultValues?.propertyId || properties.find(item=>item.title===initial?.property)?.id || "";
    const selectedContactId=initial?.contactId || defaultValues?.contactId || contacts.find(item=>item.name.trim().toLowerCase()===(initial?.contactName ?? "").trim().toLowerCase())?.id || "";
    return {title:initial?.title ?? defaultValues?.title ?? "",date:initial?.date ?? defaultValues?.date ?? localDateInputValue(),
      time:initial?.time ?? defaultValues?.time ?? "10:00",type:initial?.type ?? defaultValues?.type ?? "Follow-up",
      propertyId:selectedPropertyId,property:initial?.property ?? defaultValues?.property ?? properties.find(item=>item.id===selectedPropertyId)?.title ?? "",
      contactId:selectedContactId,contactName:initial?.contactName ?? defaultValues?.contactName ?? contacts.find(item=>item.id===selectedContactId)?.name ?? "",
      notes:initial?.notes ?? defaultValues?.notes ?? "",
      assignedTo:initial?.assignedTo ?? defaultValues?.assignedTo ?? "",
      moduleName:initial?.moduleName ?? defaultValues?.moduleName ?? properties.find(item=>item.id===selectedPropertyId)?.module ?? ""};
  });
  const update=(k:string,v:string)=>setForm(p=>({...p,[k]:v}));
  return <form className="form-card" onSubmit={e=>{e.preventDefault();if(form.title.trim() && (!requireAssignee || form.assignedTo.trim()))onSave({...form,property:properties.find(item=>item.id===form.propertyId)?.title ?? form.property,contactName:contacts.find(item=>item.id===form.contactId)?.name ?? form.contactName});}}>
    <label>Task / reminder *<input required value={form.title} onChange={e=>update("title",e.target.value)} placeholder="e.g. Call loan officer about sanction status"/></label>
    <div className="form-two"><label>Date *<input required type="date" value={form.date} onChange={e=>update("date",e.target.value)}/></label><label>Time *<input required type="time" value={form.time} onChange={e=>update("time",e.target.value)}/></label></div>
    <div className="form-two"><label>Task type<select value={form.type} onChange={e=>update("type",e.target.value)}>{["Call","WhatsApp follow-up","Loan processing","Loan deadline","Document collection","Follow-up","Meeting","Payment","Registration","Document deadline","Site visit","Other"].map(value=><option key={value}>{value}</option>)}</select></label><label>Related deal / property<select value={form.propertyId} onChange={e=>{const id=e.target.value;const property=properties.find(item=>item.id===id);setForm(p=>({...p,propertyId:id,property:property?.title ?? "",moduleName:p.moduleName || property?.module || ""}));}}><option value="">None selected</option>{properties.map(p=><option key={p.id} value={p.id}>{p.title} · {p.module}</option>)}</select></label></div>
    <div className="form-two"><label>Assigned to (person's name){requireAssignee ? " *" : ""}<input required={requireAssignee} value={form.assignedTo} onChange={e=>update("assignedTo",e.target.value)} placeholder="Type the person's name"/></label><label>AXIVESTRA module<select value={form.moduleName} onChange={e=>update("moduleName",e.target.value)}><option value="">General / not linked</option>{modules.map(name=><option key={name}>{name}</option>)}</select></label></div>
    <SearchableContactPicker label="Related contact" contacts={contacts} value={form.contactId} placeholder="Link an existing contact if available" onChange={value=>{const id=String(value);setForm(p=>({...p,contactId:id,contactName:contacts.find(item=>item.id===id)?.name ?? ""}));}}/>
    <label>Notes<textarea rows={3} value={form.notes} onChange={e=>update("notes",e.target.value)} placeholder="What to ask, what is pending, and next step"/></label>
    {requireAssignee && !form.assignedTo.trim() && <small className="ax-gps-status" role="status">An assignee is required for a Work Assignment.</small>}
    <div className="form-actions"><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button><button type="submit" className="primary-button">{initial ? "Save changes" : "Save task"}</button></div>
  </form>;
}
function FinancialForm({properties,contacts,initial,onSave,onCancel}:{properties:PropertyRecord[];contacts:ContactRecord[];initial?:FinancialRecord|null;onSave:(value:Omit<FinancialRecord,"id">)=>void;onCancel:()=>void}) {
  const [form,setForm]=useState(()=>{
    const contactId=initial?.contactId || contacts.find(item=>item.name.trim().toLowerCase()===(initial?.party ?? "").trim().toLowerCase())?.id || "";
    return {propertyId:initial?.propertyId ?? "",property:initial?.property ?? "",contactId,type:initial?.type ?? "Receipt",
      amount:initial?.amount ?? "",date:initial?.date ?? localDateInputValue(),party:initial?.party ?? "",
      reference:initial?.reference ?? "",notes:initial?.notes ?? ""};
  });
  const [amountError,setAmountError]=useState("");
  const update=(key:string,value:string)=>{setForm(previous=>({...previous,[key]:value}));if(key==="amount")setAmountError("");};
  const types=["Purchase","Sale","Advance","Loan Disbursal","Loan Repayment","Interest","Instalment","Brokerage","Expense","Receipt","Settlement","Other"];
  return <form className="form-card" onSubmit={event=>{
    event.preventDefault();
    const normalizedAmount=normalizeIndianAmount(form.amount);
    if(!form.amount.trim() || normalizedAmount===null){
      setAmountError("Enter a valid INR amount, such as 25 thousand, 5 lakh or 2 crore.");
      return;
    }
    setAmountError("");
    const property=properties.find(item=>item.id===form.propertyId);
    const contact=contacts.find(item=>item.id===form.contactId);
    onSave({...form,amount:normalizedAmount,property:property?.title ?? form.property,party:contact?.name ?? form.party});
  }}>
    <div className="form-two"><label>Transaction type<select value={form.type} onChange={event=>update("type",event.target.value)}>{types.map(type=><option key={type}>{type}</option>)}</select></label><label>Amount (₹) *<IndianAmountInput required value={form.amount} onChange={value=>update("amount",value)} placeholder="e.g. 25 thousand, 5 lakh or 2 crore"/></label></div>
    {amountError && <p className="ax-inr-amount-error" role="alert">{amountError}</p>}
    <div className="form-two"><label>Date *<input required type="date" value={form.date} onChange={event=>update("date",event.target.value)}/></label><label>Related deal / property<select value={form.propertyId} onChange={event=>{const value=event.target.value;update("propertyId",value);update("property",properties.find(item=>item.id===value)?.title ?? "");}}><option value="">No property selected</option>{properties.map(property=><option key={property.id} value={property.id}>{property.title} · {property.module}</option>)}</select></label></div>
    <SearchableContactPicker label="Related contact" contacts={contacts} value={form.contactId} placeholder="Select borrower / lender / counterparty" onChange={value=>{const id=String(value);setForm(previous=>({...previous,contactId:id,party:contacts.find(item=>item.id===id)?.name ?? previous.party}));}}/>
    <div className="form-two"><label>Party / counterparty name<input value={form.party} onChange={event=>update("party",event.target.value)} placeholder="Borrower, lender, buyer or seller"/></label><label>Reference number<input value={form.reference} onChange={event=>update("reference",event.target.value)} placeholder="Receipt / bank reference"/></label></div>
    <label>Notes<textarea rows={3} value={form.notes} onChange={event=>update("notes",event.target.value)} placeholder="Payment method, interest period, settlement details"/></label>
    <div className="form-actions"><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button><button type="submit" className="primary-button">{initial ? "Save changes" : "Save transaction"}</button></div>
  </form>;
}
function RiskForm({properties,contacts,onSave,onCancel}:{properties:PropertyRecord[];contacts:ContactRecord[];onSave:(value:Omit<RiskRecord,"id"|"createdAt">)=>void;onCancel:()=>void}) {
  const [form,setForm]=useState({title:"",category:"Legal",severity:"High",status:"Open",owner:"",dueDate:"",entity:"",propertyId:"",contactId:"",mitigation:""});
  const update=(key:string,value:string)=>setForm(previous=>({...previous,[key]:value}));
  return <form className="form-card" onSubmit={event=>{event.preventDefault();if(form.title.trim())onSave(form);}}>
    <label>Risk title *<input required value={form.title} onChange={event=>update("title",event.target.value)} placeholder="Describe the risk or control gap"/></label>
    <div className="form-two"><label>Risk category<select value={form.category} onChange={event=>update("category",event.target.value)}>{["Credit","Financial","Legal","Operational","Market","Compliance","Fraud","Cybersecurity","Data","Reputational","Other"].map(value=><option key={value}>{value}</option>)}</select></label><label>Severity<select value={form.severity} onChange={event=>update("severity",event.target.value)}>{["Low","Medium","High","Critical"].map(value=><option key={value}>{value}</option>)}</select></label></div>
    <div className="form-two"><label>Status<select value={form.status} onChange={event=>update("status",event.target.value)}>{["Open","Mitigating","Monitoring","Closed"].map(value=><option key={value}>{value}</option>)}</select></label><label>Owner<input value={form.owner} onChange={event=>update("owner",event.target.value)} placeholder="Responsible person / team"/></label></div>
    <div className="form-two"><label>Linked deal / matter<select value={form.propertyId} onChange={event=>{const id=event.target.value;setForm(p=>({...p,propertyId:id,entity:properties.find(item=>item.id===id)?.title ?? ""}));}}><option value="">Not linked</option>{properties.map(property=><option key={property.id} value={property.id}>{property.title} · {property.module}</option>)}</select></label><label>Action due date<input type="date" value={form.dueDate} onChange={event=>update("dueDate",event.target.value)}/></label></div>
    <SearchableContactPicker label="Related contact" contacts={contacts} value={form.contactId} placeholder="No contact selected" onChange={value=>update("contactId",String(value))}/>
    <label>Mitigation / next control action<textarea rows={3} value={form.mitigation} onChange={event=>update("mitigation",event.target.value)} placeholder="Control owner, evidence, action and target"/></label>
    <div className="form-actions"><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button><button type="submit" className="primary-button">Save risk</button></div>
  </form>;
}
function ApprovalForm({properties,contacts,onSave,onCancel}:{properties:PropertyRecord[];contacts:ContactRecord[];onSave:(value:Omit<ApprovalRequest,"id"|"requestedAt"|"decidedAt"|"decisionNotes"|"status">)=>void;onCancel:()=>void}) {
  const [form,setForm]=useState({title:"",area:"Investment",entity:"",propertyId:"",contactId:"",requestedBy:"",approver:"",priority:"Normal",rationale:""});
  const update=(key:string,value:string)=>setForm(previous=>({...previous,[key]:value}));
  return <form className="form-card" onSubmit={event=>{event.preventDefault();if(form.title.trim())onSave(form);}}>
    <label>Decision / approval requested *<input required value={form.title} onChange={event=>update("title",event.target.value)} placeholder="e.g. Approve loan disbursal / settlement"/></label>
    <div className="form-two"><label>Approval area<select value={form.area} onChange={event=>update("area",event.target.value)}>{["Investment","Equity","Credit","Property purchase","Property sale","Payment","Settlement","Legal filing","Expense","Document release","Other"].map(value=><option key={value}>{value}</option>)}</select></label><label>Priority<select value={form.priority} onChange={event=>update("priority",event.target.value)}>{["Low","Normal","High","Urgent"].map(value=><option key={value}>{value}</option>)}</select></label></div>
    <label>Linked deal / record<select value={form.propertyId} onChange={event=>{const id=event.target.value;setForm(p=>({...p,propertyId:id,entity:properties.find(item=>item.id===id)?.title ?? ""}));}}><option value="">Not linked</option>{properties.map(property=><option key={property.id} value={property.id}>{property.title} · {property.module}</option>)}</select></label>
    <SearchableContactPicker label="Related contact" contacts={contacts} value={form.contactId} placeholder="No contact selected" onChange={value=>update("contactId",String(value))}/>
    <div className="form-two"><label>Requested by<input value={form.requestedBy} onChange={event=>update("requestedBy",event.target.value)} placeholder="Requestor name"/></label><label>Approver / reviewer<input value={form.approver} onChange={event=>update("approver",event.target.value)} placeholder="Reviewer name"/></label></div>
    <label>Rationale and supporting evidence<textarea rows={3} value={form.rationale} onChange={event=>update("rationale",event.target.value)} placeholder="Why approval is required; evidence to review"/></label>
    <div className="form-actions"><button type="button" className="secondary-button" onClick={onCancel}>Cancel</button><button type="submit" className="primary-button">Submit request</button></div>
  </form>;
}
