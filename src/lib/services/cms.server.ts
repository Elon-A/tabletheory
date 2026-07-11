import type { RowDataPacket } from "mysql2";
import { CMS_FIELDS, cmsDefaults } from "../cms";
import { execute, queryRows } from "../db.server";

type CmsRow = RowDataPacket & { content_key: string; body: string };

export { CMS_FIELDS, CMS_GROUPS, cmsDefaults, type CmsField } from "../cms";

export async function getCmsMap(group?: string): Promise<Record<string, string>> {
  const map = cmsDefaults();
  try {
    const rows = group
      ? await queryRows<CmsRow>(
          `SELECT content_key, body FROM cms_content WHERE page_group = :group`,
          { group },
        )
      : await queryRows<CmsRow>(`SELECT content_key, body FROM cms_content`);
    for (const row of rows) {
      if (row.content_key) map[row.content_key] = row.body ?? map[row.content_key] ?? "";
    }
  } catch {
    // Table may not exist yet before migrate
  }
  return map;
}

export function cmsGet(map: Record<string, string>, key: string): string {
  return map[key] ?? cmsDefaults()[key] ?? "";
}

export async function upsertCmsContent(entries: Record<string, string>) {
  const byKey = new Map(CMS_FIELDS.map((f) => [f.key, f]));
  for (const [key, body] of Object.entries(entries)) {
    const meta = byKey.get(key);
    if (!meta) continue;
    await execute(
      `INSERT INTO cms_content (content_key, page_group, label, body)
       VALUES (:key, :group, :label, :body)
       ON DUPLICATE KEY UPDATE body = VALUES(body), label = VALUES(label), page_group = VALUES(page_group)`,
      { key, group: meta.group, label: meta.label, body: String(body ?? "") },
    );
  }
  return getCmsMap();
}
