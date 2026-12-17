export type BackupRecord = Record<string, unknown> & { id: string };
export type WorkspaceBackupCollections = {
  properties: BackupRecord[];
  contacts: BackupRecord[];
  whatsappGroups: BackupRecord[];
  tasks: BackupRecord[];
  financials: BackupRecord[];
  riskRecords: BackupRecord[];
  approvalRequests: BackupRecord[];
  auditEvents: BackupRecord[];
  customModules: BackupRecord[];
  capitalIntelligence: BackupRecord[];
  documents: BackupRecord[];
};
export type ParsedWorkspaceBackup = Partial<WorkspaceBackupCollections> & {
  preferences?: Record<string, unknown>;
};
export const WORKSPACE_BACKUP_FORMAT: "AXIVESTRA_WORKSPACE_BACKUP";
export const WORKSPACE_BACKUP_VERSION: 4;
export const WORKSPACE_BACKUP_KEYS: readonly string[];
export function createWorkspaceBackup(
  collections: Record<string, unknown>,
  exportedAt?: string
): {
  format: "AXIVESTRA_WORKSPACE_BACKUP";
  schemaVersion: 4;
  exportedAt: string;
  collections: WorkspaceBackupCollections;
  preferences: Record<string, unknown>;
};
export function parseWorkspaceBackup(value: unknown): ParsedWorkspaceBackup;

export function mergeWorkspaceRecords<T extends { id: string }>(existing: T[], incoming: T[]): T[];

export function normalizeWorkspaceModuleName(value: unknown): string;
export function normalizeWorkspaceModuleRecords<T extends object>(records: T[]): T[];
export function groupWorkspaceRecordsByModule<T extends object>(records: T[]): Map<string, T[]>;
