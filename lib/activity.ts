import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile, rename } from "node:fs/promises";
import path from "node:path";

export type MailStatus = "sent" | "delivered" | "bounced" | "delayed" | "complaint";
export type MailActivity = {
  id: string;
  recipient: string;
  subject: string;
  status: MailStatus;
  createdAt: string;
  updatedAt: string;
  providerReference?: string | null;
  detail?: string | null;
};

const directory = process.env.MAIL_ACTIVITY_DIR || "/data";
const filePath = path.join(directory, "mail-activity.json");
let writeQueue: Promise<unknown> = Promise.resolve();
function serialized<T>(operation: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(operation, operation);
  writeQueue = next.then(() => undefined, () => undefined);
  return next;
}

async function readAll(): Promise<MailActivity[]> {
  try {
    const raw = await readFile(filePath, "utf8");
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed as MailActivity[] : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

async function writeAll(items: MailActivity[]) {
  await mkdir(directory, { recursive: true });
  const temporary = filePath + "." + randomUUID() + ".tmp";
  await writeFile(temporary, JSON.stringify(items.slice(0, 500)), { encoding: "utf8", mode: 0o600 });
  await rename(temporary, filePath);
}

export async function listMailActivity() {
  return (await readAll()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 100);
}

export async function addMailActivity(item: Omit<MailActivity, "createdAt" | "updatedAt"> & { createdAt?: string }) {
  return serialized(async () => {
    const items = await readAll();
    const now = new Date().toISOString();
    const entry: MailActivity = { ...item, createdAt: item.createdAt || now, updatedAt: now };
    items.unshift(entry);
    await writeAll(items);
    return entry;
  });
}

export async function updateMailActivity(id: string, patch: Partial<Pick<MailActivity, "status" | "detail" | "providerReference">>) {
  return serialized(async () => {
    const items = await readAll();
    const index = items.findIndex((item) => item.id === id);
    if (index < 0) return false;
    items[index] = { ...items[index], ...patch, updatedAt: new Date().toISOString() };
    await writeAll(items);
    return true;
  });
}

export async function updateMailActivityByReference(reference: string, patch: Partial<Pick<MailActivity, "status" | "detail" | "providerReference">>) {
  if (!reference) return false;
  return serialized(async () => {
    const items = await readAll();
    const index = items.findIndex((item) => item.id === reference || item.providerReference === reference);
    if (index < 0) return false;
    items[index] = { ...items[index], ...patch, updatedAt: new Date().toISOString() };
    await writeAll(items);
    return true;
  });
}
