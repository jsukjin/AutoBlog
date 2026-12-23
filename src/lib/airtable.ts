export type KeywordStatus = "idea" | "researching" | "draft" | "review" | "published";

export type KeywordRecord = {
  id: string;
  keyword: string;
  status: KeywordStatus | string;
  intent?: string;
  priority?: number;
  targetDate?: string;
  notes?: string;
  articleUrl?: string;
};

const endpoint = "https://api.airtable.com/v0";

function required(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function mapRecord(record: { id: string; fields: Record<string, unknown> }): KeywordRecord {
  const fields = record.fields;
  return {
    id: record.id,
    keyword: String(fields.keyword ?? fields.Keyword ?? ""),
    status: String(fields.status ?? fields.Status ?? "idea"),
    intent: String(fields.intent ?? fields.Intent ?? "") || undefined,
    priority: typeof fields.priority === "number" ? fields.priority : undefined,
    targetDate: String(fields.target_date ?? fields.targetDate ?? "") || undefined,
    notes: String(fields.notes ?? fields.Notes ?? "") || undefined,
    articleUrl: String(fields.article_url ?? fields.articleUrl ?? "") || undefined,
  };
}

export async function listKeywords(status?: string): Promise<KeywordRecord[]> {
  const baseId = required("AIRTABLE_BASE_ID");
  const table = encodeURIComponent(process.env.AIRTABLE_TABLE_NAME || "Keywords");
  const params = new URLSearchParams({ pageSize: "100" });
  if (status) params.set("filterByFormula", `{status}='${status.replaceAll("'", "\\'")}'`);
  const response = await fetch(`${endpoint}/${baseId}/${table}?${params}`, {
    headers: { Authorization: `Bearer ${required("AIRTABLE_TOKEN")}` },
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Airtable request failed: ${response.status}`);
  const body = (await response.json()) as { records: { id: string; fields: Record<string, unknown> }[] };
  return body.records.map(mapRecord);
}
