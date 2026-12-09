export const WORKSPACE_BACKUP_FORMAT = "AXIVESTRA_WORKSPACE_BACKUP";
export const WORKSPACE_BACKUP_VERSION = 3;

const WORKSPACE_BACKUP_V1_KEYS = [
  "properties", "contacts", "whatsappGroups", "tasks",
  "financials", "riskRecords", "approvalRequests", "auditEvents"
];
const WORKSPACE_BACKUP_V2_KEYS = [...WORKSPACE_BACKUP_V1_KEYS, "customModules"];

export const WORKSPACE_BACKUP_KEYS = [
  ...WORKSPACE_BACKUP_V2_KEYS,
  "capitalIntelligence"
];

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
  customModules: ["customModules", "custom_modules", "moduleDefinitions", "workspaceDefinitions"]
};

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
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

function normalizeGenericCollection(key, value) {
  if (!Array.isArray(value)) {
    throw new Error("Imported collection '" + key + "' must be an array.");
  }
  return value.map((raw, index) => {
    if (!isRecord(raw)) {
      throw new Error("Imported collection '" + key + "' contains an invalid record at row " + (index + 1) + ".");
    }
    const idValue = raw.id ?? raw.uuid ?? raw.recordId ?? raw.record_id ?? raw._id;
    const id = idValue === undefined || idValue === null || String(idValue).trim() === ""
      ? "import-" + key + "-" + Date.now().toString(36) + "-" + (index + 1)
      : String(idValue);
    if (key === "properties") {
      const module = raw.module ?? raw.moduleName ?? raw.module_name ?? raw.workspace ?? raw.workspaceName ?? raw.workspace_name;
      return { ...raw, id, module: String(module || "Unassigned"), moduleData: isRecord(raw.moduleData) ? raw.moduleData : isRecord(raw.module_data) ? raw.module_data : {} };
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
    ? modules.map((item, index) => [String(item?.name || item?.module || "Workspace " + (index + 1)), item])
    : isRecord(modules) ? Object.entries(modules) : [];
  for (const [name, value] of entries) {
    const moduleRows = Array.isArray(value) ? value
      : isRecord(value) && Array.isArray(value.records) ? value.records
      : isRecord(value) && Array.isArray(value.items) ? value.items
      : [];
    for (const row of moduleRows) {
      if (isRecord(row)) rows.push({ ...row, module: row.module ?? row.moduleName ?? name });
    }
  }
  return rows;
}

export function createWorkspaceBackup(collections, exportedAt = new Date().toISOString()) {
  if (!isRecord(collections)) throw new Error("Workspace records are required.");
  const normalized = {};
  for (const key of WORKSPACE_BACKUP_KEYS) {
    normalized[key] = validateCollection(key, collections[key]);
  }
  return {
    format: WORKSPACE_BACKUP_FORMAT,
    schemaVersion: WORKSPACE_BACKUP_VERSION,
    exportedAt,
    collections: normalized
  };
}

/**
 * Read native v1-v3 backups, earlier flat AXIVESTRA/EstateFlow exports,
 * common wrapped JSON exports, and module-grouped record JSON.
 * Missing collections are omitted so an import can merge without erasing data.
 */
export function parseWorkspaceBackup(value) {
  if (!isRecord(value)) throw new Error("The selected file is not a JSON object.");

  if (value.format !== undefined) {
    const versionKeys = value.schemaVersion === 1 ? WORKSPACE_BACKUP_V1_KEYS
      : value.schemaVersion === 2 ? WORKSPACE_BACKUP_V2_KEYS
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
    for (const key of versionKeys) parsed[key] = validateCollection(key, value.collections[key]);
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

  if (!Object.keys(parsed).length) {
    throw new Error("No supported workspace data arrays were found. Expected properties, contacts, tasks, financials, risks, approvals or module records.");
  }
  return parsed;
}
