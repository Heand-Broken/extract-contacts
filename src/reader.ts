/**
 * 注入到当前标签页的只读读取器。只读页面里已有的联系人结构化数据原文与元信息，
 * 不 fetch、不上传、不改动页面 DOM。真正的解析在侧边栏侧完成。
 */

export interface PageData {
  ok: boolean;
  error?: string;
  jsonLd: string[];
  microdataHtml: string;
  domCandidates: string[];
  host: string;
  title: string;
  url: string;
  at: number;
}

const CONTACT_ITEMTYPE = '[itemtype*="schema.org/Person"],[itemtype*="schema.org/Organization"],[itemtype*="schema.org/ContactPoint"]';

function collectDomCandidates(): string[] {
  const picked: string[] = [];
  const seen = new Set<Node>();
  const candidates = Array.from(document.querySelectorAll(
    'a[href^="mailto:"],a[href^="tel:"],[itemtype*="schema.org/Person"],[itemtype*="schema.org/Organization"],[itemtype*="schema.org/ContactPoint"]',
  ));
  for (const el of candidates) {
    let root: Element | null = el;
    while (root && root !== document.body && (root.textContent || '').trim().length < 20) root = root.parentElement;
    const node: Node = root || el;
    if (seen.has(node)) continue;
    seen.add(node);
    const html = (node as Element).outerHTML.slice(0, 40000);
    if (html) picked.push(html);
    if (picked.length >= 12) break;
  }
  // vCard 常见在 <pre>/<script type="text/vcard"> 里
  for (const el of Array.from(document.querySelectorAll('pre, script[type="text/vcard"], script[type="text/directory"]'))) {
    const text = (el.textContent || '').trim();
    if (/BEGIN:VCARD/i.test(text)) picked.push(`<pre>${text.slice(0, 40000)}</pre>`);
  }
  return picked;
}

function read(): PageData {
  const jsonLd: string[] = [];
  for (const s of Array.from(document.querySelectorAll<HTMLScriptElement>('script[type="application/ld+json"]'))) {
    const text = (s.textContent || '').trim();
    if (text) jsonLd.push(text.slice(0, 200000));
  }

  let microdataHtml = '';
  const nodes = Array.from(document.querySelectorAll(CONTACT_ITEMTYPE));
  if (nodes.length) microdataHtml = nodes.slice(0, 8).map((n) => n.outerHTML.slice(0, 40000)).join('\n');

  return {
    ok: true,
    jsonLd,
    microdataHtml,
    domCandidates: collectDomCandidates(),
    host: location.hostname,
    title: document.title,
    url: location.href,
    at: Date.now(),
  };
}

try {
  (window as unknown as { __EXTRACT_READER__: PageData }).__EXTRACT_READER__ = read();
} catch (err) {
  (window as unknown as { __EXTRACT_READER__: PageData }).__EXTRACT_READER__ = {
    ok: false,
    error: err instanceof Error ? err.message : String(err),
    jsonLd: [],
    microdataHtml: '',
    domCandidates: [],
    host: location.hostname,
    title: document.title,
    url: location.href,
    at: Date.now(),
  };
}
