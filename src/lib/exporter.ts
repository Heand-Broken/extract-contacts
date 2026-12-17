/** 联系人导出：vCard 3.0 / CSV / Markdown。零依赖、纯函数。 */
import type { ContactEntry } from './store';

function csvCell(v: string): string {
  if (/[",\n\r]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
  return v;
}

function vcardEscape(v: string): string {
  return v.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
}

export function toVcard(items: ContactEntry[]): string {
  const cards: string[] = [];
  for (const c of items) {
    const lines = ['BEGIN:VCARD', 'VERSION:3.0'];
    lines.push(`FN:${vcardEscape(c.name || c.email || c.phone || 'Unnamed')}`);
    if (c.org) lines.push(`ORG:${vcardEscape(c.org)}`);
    if (c.role) lines.push(`TITLE:${vcardEscape(c.role)}`);
    if (c.email) lines.push(`EMAIL;TYPE=INTERNET:${vcardEscape(c.email)}`);
    if (c.phone) lines.push(`TEL;TYPE=VOICE:${vcardEscape(c.phone)}`);
    if (c.url) lines.push(`URL:${vcardEscape(c.url)}`);
    if (c.address) lines.push(`ADR;TYPE=WORK:;;${vcardEscape(c.address)};;;;`);
    lines.push(`NOTE:Source ${vcardEscape(c.url || '')}`);
    lines.push('END:VCARD');
    cards.push(lines.join('\r\n'));
  }
  return cards.join('\r\n') + '\r\n';
}

export function toCsv(items: ContactEntry[]): string {
  const header = ['Name', 'Organization', 'Role', 'Email', 'Phone', 'URL', 'Address', 'Source'];
  const body = items.map((c) => [c.name, c.org, c.role, c.email, c.phone, c.url, c.address, c.source]);
  return [header, ...body].map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

export function toMarkdown(items: ContactEntry[], lang: 'zh' | 'en'): string {
  const out: string[] = [lang === 'zh' ? '# 拾联通讯录' : '# Extract Contacts', ''];
  for (const c of items) {
    out.push(`## ${c.name || c.email || c.phone || (lang === 'zh' ? '未命名联系人' : 'Unnamed contact')}`);
    const fields = [
      [lang === 'zh' ? '组织' : 'Organization', c.org],
      [lang === 'zh' ? '职位' : 'Role', c.role],
      ['Email', c.email],
      [lang === 'zh' ? '电话' : 'Phone', c.phone],
      ['URL', c.url],
      [lang === 'zh' ? '地址' : 'Address', c.address],
      [lang === 'zh' ? '来源' : 'Source', c.source],
    ].filter(([, v]) => v) as [string, string][];
    for (const [k, v] of fields) out.push(`- ${k}: ${v}`);
    out.push('');
  }
  return out.join('\n') + '\n';
}
