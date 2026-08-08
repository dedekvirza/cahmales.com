// Template renderer — masukkan data ke template HTML, support {{placeholder}} + helper {{ai_body}} + lists

export type TemplateInput = Record<string, unknown> & {
  tanggal_surat?: string;
  ai_body?: string;
  lampiran_list?: string;
};

function escape(s: unknown): string {
  if (s == null) return '';
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function render(templateHtml: string, data: TemplateInput): string {
  return templateHtml.replace(/\{\{([a-zA-Z0-9_]+)\}\}/g, (_, key: string) => {
    const v = data[key];
    return v == null ? '' : escape(v);
  });
}

export function listToHtml(items: string[] | undefined): string {
  if (!items || !items.length) return '';
  return items.map((it) => `<li>${escape(it)}</li>`).join('');
}

export const BASE_DOCUMENT_HTML = (body: string, signature: string) => `<div style="font-family: 'Times New Roman', serif; font-size: 12pt; line-height: 1.5; color: #000;">
${body}
${signature}
</div>`;
