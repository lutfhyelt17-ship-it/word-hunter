import "server-only";
import { randomUUID } from "node:crypto";
import type { OwnedRow } from "@/lib/types";
import { mutateLocal, readLocal, type GenericRow } from "@/server/local/store";
import { rowToCamel, rowToSnake, toSnake } from "./case";
import { TABLE_DEFS, type ListOptions, type NewRow, type RowPatch, type Table, type TableDef, type Tables } from "./tables";

function matches(row: GenericRow, where: Record<string, unknown>) {
  return Object.entries(where).every(([k, v]) => (row[toSnake(k)] ?? null) === (v ?? null));
}

class LocalTable<T extends OwnedRow> implements Table<T> {
  constructor(
    private readonly def: TableDef,
    private readonly ownerId: string,
  ) {}

  private conv = (r: GenericRow) => rowToCamel<T>(r, this.def.numeric);
  private mine = (r: GenericRow) => r.owner_id === this.ownerId;

  list(where: Partial<T> = {}, opts: ListOptions<T> = {}) {
    return readLocal((db) => {
      const rows = db[this.def.name].filter((r) => this.mine(r) && matches(r, where as Record<string, unknown>)).map(this.conv);
      if (opts.orderBy) {
        const key = opts.orderBy;
        const dir = opts.ascending === false ? -1 : 1;
        rows.sort((a, b) => (a[key] > b[key] ? dir : a[key] < b[key] ? -dir : 0));
      }
      return rows;
    });
  }

  listIn(column: keyof T & string, values: string[]) {
    const set = new Set(values);
    const col = toSnake(column);
    return readLocal((db) => db[this.def.name].filter((r) => this.mine(r) && set.has(r[col] as string)).map(this.conv));
  }

  get(id: string) {
    return readLocal((db) => {
      const r = db[this.def.name].find((x) => x.id === id && this.mine(x));
      return r ? this.conv(r) : null;
    });
  }

  insert(values: NewRow<T>) {
    return mutateLocal((db) => {
      const now = new Date().toISOString();
      const row = {
        ...rowToSnake(values as Record<string, unknown>),
        id: values.id ?? randomUUID(),
        owner_id: this.ownerId,
        created_at: now,
        ...(this.def.updatedAt ? { updated_at: now } : {}),
      } as GenericRow;
      db[this.def.name].push(row);
      return this.conv(row);
    });
  }

  update(id: string, patch: RowPatch<T>) {
    return mutateLocal((db) => {
      const row = db[this.def.name].find((x) => x.id === id && this.mine(x));
      if (!row) return null;
      Object.assign(row, rowToSnake(patch as Record<string, unknown>));
      if (this.def.updatedAt) row.updated_at = new Date().toISOString();
      return this.conv(row);
    });
  }

  remove(id: string) {
    return mutateLocal((db) => {
      const before = db[this.def.name].length;
      db[this.def.name] = db[this.def.name].filter((x) => !(x.id === id && this.mine(x)));
      return db[this.def.name].length < before;
    });
  }

  removeWhere(where: Partial<T>) {
    return mutateLocal((db) => {
      const before = db[this.def.name].length;
      db[this.def.name] = db[this.def.name].filter((x) => !(this.mine(x) && matches(x, where as Record<string, unknown>)));
      return before - db[this.def.name].length;
    });
  }
}

export function createLocalTables(ownerId: string): Tables {
  return {
    scenes: new LocalTable(TABLE_DEFS.scenes, ownerId),
    visuals: new LocalTable(TABLE_DEFS.visuals, ownerId),
    assets: new LocalTable(TABLE_DEFS.assets, ownerId),
    voiceovers: new LocalTable(TABLE_DEFS.voiceovers, ownerId),
    subtitles: new LocalTable(TABLE_DEFS.subtitles, ownerId),
    brandKits: new LocalTable(TABLE_DEFS.brandKits, ownerId),
    renderJobs: new LocalTable(TABLE_DEFS.renderJobs, ownerId),
  };
}

/** Hapus data turunan proyek (setara ON DELETE CASCADE di Postgres). */
export async function cascadeDeleteLocalProject(ownerId: string, projectId: string) {
  await mutateLocal((db) => {
    const sceneIds = new Set(db.scenes.filter((s) => s.owner_id === ownerId && s.project_id === projectId).map((s) => s.id));
    db.scenes = db.scenes.filter((s) => !sceneIds.has(s.id));
    db.scene_assets = db.scene_assets.filter((r) => !sceneIds.has(r.scene_id as string));
    db.voiceovers = db.voiceovers.filter((r) => !sceneIds.has(r.scene_id as string));
    db.subtitle_tracks = db.subtitle_tracks.filter((r) => !(r.owner_id === ownerId && r.project_id === projectId));
    db.render_jobs = db.render_jobs.filter((r) => !(r.owner_id === ownerId && r.project_id === projectId));
    db.generated_assets = db.generated_assets.filter((r) => !(r.owner_id === ownerId && r.project_id === projectId));
  });
}
