/** 联系人通讯录的本地持久化。所有数据留在本机 chrome.storage.local。 */
import type { ContactSpec } from './contact-parser';

export interface ContactEntry extends ContactSpec {
  id: string;
  selected: boolean;
  note: string;
  addedAt: number;
}

export interface ListState {
  contacts: ContactEntry[];
  updatedAt: number;
}

const KEY = 'contacts-list';
const EMPTY: ListState = { contacts: [], updatedAt: 0 };

export async function getList(): Promise<ListState> {
  const got = await chrome.storage.local.get(KEY);
  const raw = got[KEY] as ListState | undefined;
  if (!raw || !Array.isArray(raw.contacts)) return { ...EMPTY, contacts: [] };
  return raw;
}

export async function saveList(state: ListState): Promise<void> {
  await chrome.storage.local.set({ [KEY]: { ...state, updatedAt: Date.now() } });
}

function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function identity(c: ContactSpec): string {
  if (c.email) return `email:${c.email.toLowerCase()}`;
  if (c.phone) return `phone:${c.phone.replace(/[^\d+]/g, '')}`;
  return `name:${c.name.toLowerCase()}|${c.org.toLowerCase()}`;
}

/** 并入一张联系人卡；按邮箱/电话/姓名+组织去重。已存在则保留，不覆盖用户编辑。 */
export async function addContacts(specs: ContactSpec[]): Promise<{ state: ListState; added: number }> {
  const cur = await getList();
  const keys = new Set(cur.contacts.map(identity));
  const next = [...cur.contacts];
  let added = 0;
  for (const s of specs) {
    const k = identity(s);
    if (keys.has(k)) continue;
    keys.add(k);
    next.push({ ...s, id: makeId(), selected: true, note: '', addedAt: Date.now() });
    added++;
  }
  const state: ListState = { contacts: next, updatedAt: Date.now() };
  if (added) await saveList(state);
  return { state, added };
}

export async function setSelected(id: string, selected: boolean): Promise<ListState> {
  const cur = await getList();
  const next = { ...cur, contacts: cur.contacts.map((x) => (x.id === id ? { ...x, selected } : x)) };
  await saveList(next);
  return next;
}

export async function setAllSelected(selected: boolean): Promise<ListState> {
  const cur = await getList();
  const next = { ...cur, contacts: cur.contacts.map((x) => ({ ...x, selected })) };
  await saveList(next);
  return next;
}

export async function updateContact(id: string, patch: Partial<ContactSpec> & { note?: string }): Promise<ListState> {
  const cur = await getList();
  const next = { ...cur, contacts: cur.contacts.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
  await saveList(next);
  return next;
}

export async function removeContact(id: string): Promise<ListState> {
  const cur = await getList();
  const next = { ...cur, contacts: cur.contacts.filter((x) => x.id !== id) };
  await saveList(next);
  return next;
}

export async function clearList(): Promise<void> {
  await saveList({ contacts: [], updatedAt: 0 });
}
