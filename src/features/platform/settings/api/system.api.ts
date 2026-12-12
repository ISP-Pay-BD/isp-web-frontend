import { apiClient, http, saveBlob } from '@/lib/api/client';
import { num, str } from '@/lib/api/case';

type Raw = Record<string, unknown>;
const list = (v: unknown): Raw[] => (Array.isArray(v) ? (v as Raw[]) : []);

export interface SystemLogLine {
  timestamp: string;
  level: string;
  message: string;
}

export interface SystemLogs {
  fileName: string;
  fileSize: string;
  lastModified: string;
  totalLines: number;
  matchedLines: number;
  lines: SystemLogLine[];
  files: { name: string; size: string; modified: string }[];
}

/** GET /v1/platform/system/logs — PHP RedisInspector log viewer (`system.rs::logs`). */
export function mapSystemLogs(raw: unknown): SystemLogs {
  const d = (raw ?? {}) as Raw;
  const avail = (d.available_files ?? {}) as Raw;
  return {
    fileName: str(d.file_name),
    fileSize: str(d.file_size),
    lastModified: str(d.last_modified),
    totalLines: num(d.total_lines),
    matchedLines: num(d.matched_lines),
    lines: list(d.lines).map((l) => ({
      timestamp: str(l.timestamp),
      level: str(l.level).toUpperCase(),
      message: str(l.message ?? l.raw),
    })),
    files: [...list(avail.system), ...list(avail.cron)].map((f) => ({
      name: str(f.name),
      size: str(f.size),
      modified: str(f.mtime),
    })),
  };
}

export interface DatabaseStatus {
  database: string;
  version: string;
  host: string;
  totalTables: number;
  totalRowsLabel: string;
  totalSize: string;
  tables: { name: string; engine: string; rowsLabel: string; totalSize: string }[];
  backups: { name: string; size: string; createdAt: string }[];
}

/** GET /v1/platform/system/database — tables + backups on disk (`system.rs::database`). */
export function mapDatabaseStatus(raw: unknown): DatabaseStatus {
  const d = (raw ?? {}) as Raw;
  const s = (d.stats ?? {}) as Raw;
  return {
    database: str(d.database),
    version: str(d.mysql_version),
    host: str(d.host),
    totalTables: num(s.total_tables),
    totalRowsLabel: str(s.total_rows_label ?? s.total_rows),
    totalSize: str(s.total_db_size),
    tables: list(d.tables).map((tb) => ({
      name: str(tb.name),
      engine: str(tb.engine),
      rowsLabel: str(tb.rows_label ?? tb.rows),
      totalSize: str(tb.total_size),
    })),
    backups: list(d.backups).map((b) => ({ name: str(b.name), size: str(b.size), createdAt: str(b.created_at) })),
  };
}

export interface LogQuery {
  file: string;
  level: string;
  search: string;
  limit?: number;
}

export const systemApi = {
  logs: async (q: LogQuery, signal?: AbortSignal): Promise<SystemLogs> =>
    mapSystemLogs(
      await http.get<unknown>(
        '/v1/platform/system/logs',
        {
          file: q.file || undefined,
          level: q.level && q.level !== 'ALL' ? q.level : undefined,
          search: q.search.trim() || undefined,
          limit: q.limit ?? 500,
        },
        signal,
      ),
    ),
  clearLog: (file: string) => http.post<unknown>('/v1/platform/system/logs/clear', { file }),
  /** Contract N5 — raw log file. */
  downloadLog: async (file: string) => {
    const { blob, filename } = await http.download('/v1/platform/system/logs/download', { file });
    saveBlob(blob, filename ?? file);
  },
  database: async (signal?: AbortSignal): Promise<DatabaseStatus> =>
    mapDatabaseStatus(await http.get<unknown>('/v1/platform/system/database', undefined, signal)),
  /** Starts the dump on the server; it answers at once with `status: 'running'`. */
  exportDatabase: async (opts?: { gzip?: boolean; drop_table?: boolean; structure_only?: boolean }) => {
    const res = await apiClient.post<{ data?: Raw }>('/v1/platform/system/database/export', opts ?? {});
    return (res.data?.data ?? {}) as Raw;
  },
  deleteBackup: (file: string) => http.post<unknown>('/v1/platform/system/database/delete', { file }),
  downloadBackup: async (file: string) => {
    const { blob, filename } = await http.download('/v1/platform/system/database/download', { file });
    saveBlob(blob, filename ?? file);
  },
};
