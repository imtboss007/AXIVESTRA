export const WORKSPACE_BACKUP_FORMAT = "AXIVESTRA_WORKSPACE_BACKUP";
export const WORKSPACE_BACKUP_VERSION = 4;

const WORKSPACE_BACKUP_V1_KEYS = [
  "properties", "contacts", "whatsappGroups", "tasks",
  "financials", "riskRecords", "approvalRequests", "auditEvents"
];
const WORKSPACE_BACKUP_V2_KEYS = [...WORKSPACE_BACKUP_V1_KEYS, "customModules"];
const WORKSPACE_BACKUP_V3_KEYS = [...WORKSPACE_BACKUP_V2_KEYS, "capitalIntelligence"];
export const WORKSPACE_BACKUP_KEYS = [...WORKSPACE_BACKUP_V3_KEYS, "documents"];

const COLLECTION_ALIASES = {
  properties: ["properties", "propertyRecords", "assets", "deals"],
  contacts: ["contacts", "people", "stakeholders"],
  whatsappGroups: ["whatsappGroups", "whatsapp_groups", "groups"],
  tasks: ["tasks", "activities"],
  financials: ["financials", "transactions", "payments"],
  riskRecords: ["riskRecords", "risks", "risk_register"],
  approvalRequests: ["approvalRequests", "approvals"],
  auditEvents: ["auditEvents", "audit"],
  capitalIntelligence: ["capitalIntelligence", "capitalRecords", "intelligenceRecords"],
  customModules: ["customModules", "custom_modules", "moduleDefinitions", "workspaceDefinitions"],
  documents: ["documents", "documentRecords", "document_records", "documentIndex", "document_index"]
};

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

const CANONICAL_MODULE_ALIASES = new Map();
const moduleKey = value => String(value || "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
function registerModuleAliases(canonical, aliases = []) {
  for (const alias of [canonical, ...aliases]) CANONICAL_MODULE_ALIASES.set(moduleKey(alias), canonical);
}
registerModuleAliases("Property Sale", ["Property Sales", "Real Estate Sale", "Real Estate Sales", "Sale Deed"]);
registerModuleAliases("Property Loans", ["Property Loan", "Loan Against Property", "Loans Against Property", "LAP", "Secured Property Loan"]);
registerModuleAliases("JV / JDA / JD", ["JV", "JDA", "JD", "Joint Venture", "Joint Development", "Joint Development Agreement", "Joint Venture / Joint Development"]);
registerModuleAliases("SR Rate Settlement", ["SR Rate", "SR Settlement", "Rate Settlement", "Settlement SR"]);
registerModuleAliases("Agricultural Land", ["Agri Land", "Agriculture Land", "Farm Land", "Farmland"]);
registerModuleAliases("Commercial Land", ["Commercial Property", "Commercial Real Estate", "Commercial Properties"]);
registerModuleAliases("Sharing Property", ["Shared Property", "Co-owned Property", "Co Ownership", "Coownership", "Ownership Sharing"]);
registerModuleAliases("Startup", ["Startups", "Startup Funding", "Startup Investment"]);
registerModuleAliases("Equity", ["Equities", "Equity Investment", "Shareholding", "Share Investments"]);
registerModuleAliases("Unsecured Company Loan", ["Unsecured Loan", "Company Loan", "Business Loan Unsecured", "Unsecured Business Loan"]);
registerModuleAliases("Personal Loan", ["Personal Loans"]);
registerModuleAliases("Housing Loan", ["Home Loan", "Home Loans", "Residential Loan", "Residential Mortgage"]);
registerModuleAliases("House Purchase", ["Home Purchase", "House Purchases", "Purchase House", "Property Purchase"]);
registerModuleAliases("Litigation", ["Legal Case", "Legal Cases", "Court Case", "Court Cases", "Legal Dispute", "Legal Disputes"]);
registerModuleAliases("Fund & Portfolio Management", ["Fund Management", "Portfolio Management", "Funds and Portfolio", "Funds Portfolio"]);
registerModuleAliases("Investor Relations", ["Investor Service", "Investor Services", "LP Relations", "Investor Management"]);
registerModuleAliases("Compliance & KYC", ["KYC", "Compliance", "AML KYC", "Compliance KYC"]);

function normalizeModuleName(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return "Unassigned";
  return CANONICAL_MODULE_ALIASES.get(moduleKey(raw)) || raw;
}

/** Canonicalise legacy workspace labels without changing unknown custom-module names. */
export function normalizeWorkspaceModuleName(value) {
  return normalizeModuleName(value);
}

/** Normalize existing local, imported or cloud records at the data boundary. */
export function normalizeWorkspaceModuleRecords(records) {
  if (!Array.isArray(records)) throw new Error("Workspace module records must be an array.");
  return records.map(row => {
    if (!isRecord(row)) return row;
    const sourceModule = row.module ?? row.moduleName ?? row.module_name ?? row.workspace ?? row.workspaceName ?? row.workspace_name;
    const module = normalizeModuleName(sourceModule);
    return row.module === module ? row : { ...row, module };
  });
}

/** Build a single indexed view for workspace counters, explorers and exports. */
export function groupWorkspaceRecordsByModule(records) {
  const grouped = new Map();
  if (!Array.isArray(records)) return grouped;
  for (const row of records) {
    if (!isRecord(row)) continue;
    const module = normalizeModuleName(row.module ?? row.moduleName ?? row.module_name ?? row.workspace ?? row.workspaceName ?? row.workspace_name);
    const bucket = grouped.get(module);
    if (bucket) bucket.push(row);
    else grouped.set(module, [row]);
  }
  return grouped;
}

function validateCollection(key, value) {
  if (!Array.isArray(value)) {
    throw new Error("Backup collection '" + key + "' must be an array.");
  }
  for (let index = 0; index < value.length; index += 1) {
    const row = value[index];
    if (!isRecord(row) || typeof row.id !== "string" || !row.id.trim()) {
      throw new Error("Backup collection '" + key + "' contains an invalid record at row " + (index + 1) + ".");
    }
  }
  return value;
}

function importValue(value, fallback = "") {
  if (value === null || value === undefined) return fallback;
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(item => isRecord(item) ? JSON.stringify(item) : String(item ?? "")).join(", ");
  try { return JSON.stringify(value); } catch { return fallback; }
}

function normalizeGenericCollection(key, value) {
  if (!Array.isArray(value)) {
    throw new Error("Imported collection '" + key + "' must be an array.");
  }
  return value.map((raw, index) => {
    if (!isRecord(raw)) {
      throw new Error("Imported collection '" + key + "' contains an invalid record at row " + (index + 1) + ".");
    }
    const idValue = raw.id ?? raw.uuid ?? raw.recordId ?? raw.record_id ?? raw._id ?? raw.key;
    const id = idValue === undefined || idValue === null || String(idValue).trim() === ""
      ? "import-" + key + "-" + Date.now().toString(36) + "-" + (index + 1)
      : String(idValue);
    if (key === "properties") {
      const module = raw.module ?? raw.moduleName ?? raw.module_name ?? raw.workspace ?? raw.workspaceName ?? raw.workspace_name ?? raw.moduleType ?? raw.module_type ?? raw.recordType ?? raw.record_type;
      const rawModuleData = raw.moduleData ?? raw.module_data ?? raw.customFields ?? raw.custom_fields ?? raw.fields;
      const moduleData = isRecord(rawModuleData)
        ? Object.fromEntries(Object.entries(rawModuleData).map(([field, fieldValue]) => [field, importValue(fieldValue)]))
        : {};
      const title = raw.title ?? raw.recordTitle ?? raw.record_title ?? raw.name ?? raw.propertyName ?? raw.property_name ?? raw.assetName ?? raw.asset_name ?? raw.caseTitle ?? raw.case_title ?? raw.companyName ?? raw.company_name ?? raw.projectName ?? raw.project_name;
      return {
        ...raw,
        id,
        title: importValue(title, "Imported record " + (index + 1)),
        module: normalizeModuleName(importValue(module, "Unassigned")),
        location: importValue(raw.location ?? raw.address ?? raw.siteAddress ?? raw.site_address),
        value: importValue(raw.value ?? raw.amount ?? raw.amountINR ?? raw.amount_inr ?? raw.price ?? raw.valuation),
        status: importValue(raw.status ?? raw.stage ?? raw.state),
        contact: importValue(raw.contact ?? raw.contactName ?? raw.contact_name ?? raw.counterparty),
        targetDeadline: importValue(raw.targetDeadline ?? raw.target_deadline ?? raw.dueDate ?? raw.due_date),
        nextFollowUpDate: importValue(raw.nextFollowUpDate ?? raw.next_follow_up_date ?? raw.followUpDate ?? raw.follow_up_date),
        nextAction: importValue(raw.nextAction ?? raw.next_action ?? raw.action),
        notes: importValue(raw.notes ?? raw.description ?? raw.details),
        createdAt: importValue(raw.createdAt ?? raw.created_at ?? raw.createdOn ?? raw.created_on, new Date().toISOString()),
        surveyNumber: importValue(raw.surveyNumber ?? raw.survey_number ?? raw.referenceNumber ?? raw.reference_number),
        ownershipDetails: importValue(raw.ownershipDetails ?? raw.ownership_details ?? raw.ownerDetails ?? raw.owner_details),
        areaValue: importValue(raw.areaValue ?? raw.area_value ?? raw.area ?? raw.extent),
        areaUnit: importValue(raw.areaUnit ?? raw.area_unit ?? raw.unit),
        dimensions: importValue(raw.dimensions ?? raw.dimension),
        ratePerUnit: importValue(raw.ratePerUnit ?? raw.rate_per_unit ?? raw.rate),
        moduleData
      };
    }
    if (key === "contacts") {
      const fullName = [raw.firstName ?? raw.first_name, raw.lastName ?? raw.last_name].filter(Boolean).join(" ");
      return {
        ...raw, id,
        name: importValue(raw.name ?? raw.fullName ?? raw.full_name ?? raw.contactName ?? raw.contact_name, fullName || "Imported contact " + (index + 1)),
        phone: importValue(raw.phone ?? raw.mobile ?? raw.mobileNumber ?? raw.mobile_number),
        role: importValue(raw.role ?? raw.type ?? raw.category),
        notes: importValue(raw.notes ?? raw.description)
      };
    }
    if (key === "tasks") {
      return {
        ...raw, id,
        title: importValue(raw.title ?? raw.name ?? raw.taskName ?? raw.task_name ?? raw.description, "Imported task " + (index + 1)),
        date: importValue(raw.date ?? raw.dueDate ?? raw.due_date),
        time: importValue(raw.time),
        type: importValue(raw.type ?? raw.category),
        property: importValue(raw.property ?? raw.propertyName ?? raw.property_name),
        notes: importValue(raw.notes),
        ...(raw.done !== undefined || raw.completed !== undefined
          ? { done: raw.done === true || raw.completed === true }
          : {})
      };
    }
    if (key === "financials") {
      return {
        ...raw, id,
        type: importValue(raw.type ?? raw.transactionType ?? raw.transaction_type ?? raw.category),
        amount: importValue(raw.amount ?? raw.value ?? raw.amountINR ?? raw.amount_inr),
        date: importValue(raw.date ?? raw.transactionDate ?? raw.transaction_date),
        party: importValue(raw.party ?? raw.counterparty ?? raw.contactName ?? raw.contact_name),
        reference: importValue(raw.reference ?? raw.referenceNumber ?? raw.reference_number),
        notes: importValue(raw.notes ?? raw.description)
      };
    }
    if (key === "documents") {
      return {
        ...raw, id,
        name: importValue(raw.name ?? raw.fileName ?? raw.file_name ?? raw.title, "Imported document " + (index + 1)),
        propertyId: importValue(raw.propertyId ?? raw.property_id),
        property: importValue(raw.property ?? raw.propertyName ?? raw.property_name),
        contactId: importValue(raw.contactId ?? raw.contact_id),
        category: importValue(raw.category ?? raw.type, "Other"),
        storagePath: importValue(raw.storagePath ?? raw.storage_path ?? raw.path),
        mimeType: importValue(raw.mimeType ?? raw.mime_type ?? raw.typeMime, "application/octet-stream"),
        sizeBytes: Number(raw.sizeBytes ?? raw.size_bytes ?? raw.size ?? 0) || 0,
        expiresOn: importValue(raw.expiresOn ?? raw.expires_on ?? raw.expiryDate ?? raw.expiry_date),
        notes: importValue(raw.notes ?? raw.description),
        createdAt: importValue(raw.createdAt ?? raw.created_at, new Date().toISOString())
      };
    }
    return { ...raw, id };
  });
}

function findImportContainer(value) {
  const queue = [value];
  const seen = new Set();
  while (queue.length) {
    const candidate = queue.shift();
    if (!isRecord(candidate) || seen.has(candidate)) continue;
    seen.add(candidate);
    if (isRecord(candidate.collections)) return candidate.collections;
    const hasKnownArray = Object.values(COLLECTION_ALIASES).some(aliases =>
      aliases.some(alias => Array.isArray(candidate[alias]))
    );
    if (hasKnownArray || Array.isArray(candidate.records) || isRecord(candidate.modules)) return candidate;
    for (const key of ["workspaceBackup", "backup", "workspace", "data", "payload", "export", "exportedData"]) {
      if (isRecord(candidate[key])) queue.push(candidate[key]);
    }
  }
  return null;
}

function rowsFromModuleMap(modules) {
  const rows = [];
  const entries = Array.isArray(modules)
    ? modules.map((item, index) => [String(item?.module ?? item?.moduleName ?? item?.module_name ?? item?.name ?? "Workspace " + (index + 1)), item])
    : isRecord(modules) ? Object.entries(modules) : [];
  for (const [name, value] of entries) {
    const moduleRows = Array.isArray(value) ? value
      : isRecord(value) && Array.isArray(value.records) ? value.records
      : isRecord(value) && Array.isArray(value.items) ? value.items
      : isRecord(value) && Array.isArray(value.data) ? value.data
      : isRecord(value) && (value.id || value.uuid || value.recordId || value.title || value.recordTitle) ? [value]
      : isRecord(value) ? Object.values(value).filter(isRecord)
      : [];
    for (const row of moduleRows) {
      if (isRecord(row)) rows.push({ ...row, module: row.module ?? row.moduleName ?? row.module_name ?? row.workspace ?? name });
    }
  }
  return rows;
}


function mergeImportedObject(previous, incoming) {
  const result = { ...previous };
  for (const [key, value] of Object.entries(incoming)) {
    const oldValue = previous[key];
    if (value === null || value === undefined || value === "") continue;
    if (key === "createdAt" && oldValue) continue;
    if (key === "module" && value === "Unassigned" && oldValue) continue;
    if (key === "sizeBytes" && value === 0 && typeof oldValue === "number" && oldValue > 0) continue;
    if (typeof value === "string" && /^Imported (record|contact|task|document) \\d+$/i.test(value) && oldValue) continue;
    if (Array.isArray(value)) {
      if (value.length === 0 && Array.isArray(oldValue) && oldValue.length > 0) continue;
      result[key] = value;
      continue;
    }
    if (isRecord(value)) {
      const oldObject = isRecord(oldValue) ? oldValue : {};
      if (!Object.keys(value).length && Object.keys(oldObject).length) continue;
      result[key] = mergeImportedObject(oldObject, value);
      continue;
    }
    result[key] = value;
  }
  return result;
}

/**
 * Merge imported rows by stable ID. Existing records are retained; populated
 * incoming fields update them, but empty/default placeholders do not clear
 * existing values or custom-field data.
 */
export function mergeWorkspaceRecords(existing, incoming) {
  if (!Array.isArray(existing) || !Array.isArray(incoming)) {
    throw new Error("Workspace records must be arrays.");
  }
  const merged = new Map(existing
    .filter(row => isRecord(row) && typeof row.id === "string" && row.id.trim())
    .map(row => [row.id, row]));
  for (const row of incoming) {
    if (!isRecord(row)) throw new Error("Imported workspace rows must be objects.");
    const id = typeof row.id === "string" ? row.id.trim() : "";
    if (!id) continue;
    const previous = merged.get(id);
    merged.set(id, previous ? mergeImportedObject(previous, row) : row);
  }
  return Array.from(merged.values());
}

export function createWorkspaceBackup(collections, exportedAt = new Date().toISOString()) {
  if (!isRecord(collections)) throw new Error("Workspace records are required.");
  const normalized = {};
  for (const key of WORKSPACE_BACKUP_KEYS) normalized[key] = validateCollection(key, collections[key]);
  const preferences = collections.preferences === undefined ? {} : collections.preferences;
  if (!isRecord(preferences)) throw new Error("Backup preferences must be an object.");
  return {
    format: WORKSPACE_BACKUP_FORMAT,
    schemaVersion: WORKSPACE_BACKUP_VERSION,
    exportedAt,
    collections: normalized,
    preferences
  };
}

/**
 * Read native v1-v4 backups, earlier flat AXIVESTRA/EstateFlow exports,
 * common wrapped JSON exports, and module-grouped record JSON.
 * Missing collections are omitted so an import can merge without erasing data.
 */
export function parseWorkspaceBackup(value) {
  if (!isRecord(value)) throw new Error("The selected file is not a JSON object.");

  if (value.format !== undefined) {
    const versionKeys = value.schemaVersion === 1 ? WORKSPACE_BACKUP_V1_KEYS
      : value.schemaVersion === 2 ? WORKSPACE_BACKUP_V2_KEYS
      : value.schemaVersion === 3 ? WORKSPACE_BACKUP_V3_KEYS
      : value.schemaVersion === WORKSPACE_BACKUP_VERSION ? WORKSPACE_BACKUP_KEYS
      : null;
    if (value.format !== WORKSPACE_BACKUP_FORMAT || !versionKeys) {
      throw new Error("This AXIVESTRA backup version is not supported.");
    }
    if (!isRecord(value.collections)) throw new Error("The backup collections are missing.");
    for (const key of versionKeys) {
      if (!Object.prototype.hasOwnProperty.call(value.collections, key)) {
        throw new Error("The backup is incomplete: missing '" + key + "'.");
      }
    }
    const parsed = {};
    for (const key of versionKeys) {
      const rows = validateCollection(key, value.collections[key]);
      // Native v1-v4 files can contain historical workspace labels too. Normalize
      // only rows that actually carry a module identity; preserve intentionally
      // unassigned records and keep native round-trips otherwise lossless.
      parsed[key] = key === "properties"
        ? rows.map(row => {
            const legacyModule = row.module ?? row.moduleName ?? row.module_name ?? row.workspace ?? row.workspaceName ?? row.workspace_name;
            return legacyModule === undefined || legacyModule === null || String(legacyModule).trim() === ""
              ? row
              : { ...row, module: normalizeModuleName(legacyModule) };
          })
        : rows;
    }
    if (value.schemaVersion === WORKSPACE_BACKUP_VERSION) {
      if (!isRecord(value.preferences)) throw new Error("Backup preferences must be an object.");
      parsed.preferences = value.preferences;
    }
    return parsed;
  }

  const source = findImportContainer(value);
  if (!source) {
    throw new Error("No AXIVESTRA workspace collections or module records were found in this JSON file.");
  }

  const parsed = {};
  for (const [target, aliases] of Object.entries(COLLECTION_ALIASES)) {
    const alias = aliases.find(key => Object.prototype.hasOwnProperty.call(source, key));
    if (alias && Array.isArray(source[alias])) {
      parsed[target] = normalizeGenericCollection(target, source[alias]);
    }
  }

  if (!parsed.properties) {
    const moduleRows = rowsFromModuleMap(source.modules);
    const genericRows = Array.isArray(source.records) ? source.records : [];
    const rows = moduleRows.length ? moduleRows : genericRows;
    if (rows.length) parsed.properties = normalizeGenericCollection("properties", rows);
  } else if (isRecord(source.modules) || Array.isArray(source.modules)) {
    const extraRows = rowsFromModuleMap(source.modules);
    if (extraRows.length) {
      const existing = new Map(parsed.properties.map(row => [row.id, row]));
      for (const row of normalizeGenericCollection("properties", extraRows)) {
        if (!existing.has(row.id)) parsed.properties.push(row);
      }
    }
  }

  const rawPreferences = source.preferences ?? source.uiPreferences ?? source.settings;
  if (rawPreferences !== undefined) {
    if (!isRecord(rawPreferences)) throw new Error("Imported UI preferences must be an object.");
    parsed.preferences = rawPreferences;
  }

  if (!Object.keys(parsed).length) {
    throw new Error("No supported workspace collections or module records were found in this JSON file.");
  }
  return parsed;
}
