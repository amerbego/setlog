import type { PulledRow, Remote, RemoteRow } from './engine';

/** Server in het geheugen met dezelfde regels als supabase/schema.sql (voor tests). */
export class FakeRemote implements Remote {
  rows = new Map<string, PulledRow>();
  private clock = Date.parse('2030-01-01T00:00:00Z');

  async push(rows: RemoteRow[]): Promise<void> {
    for (const r of rows) {
      const key = `${r.kind}|${r.id}`;
      const cur = this.rows.get(key);
      if (cur && r.updated_at < cur.updated_at) continue; // oudere versie: negeren
      this.clock += 1;
      this.rows.set(key, { ...structuredClone(r), server_updated_at: new Date(this.clock).toISOString() });
    }
  }

  async pull(since: string | null, limit: number): Promise<PulledRow[]> {
    return [...this.rows.values()]
      .filter((r) => !since || r.server_updated_at > since)
      .sort((a, b) => a.server_updated_at.localeCompare(b.server_updated_at))
      .slice(0, limit)
      .map((r) => structuredClone(r));
  }
}
