import { randomBytes } from "node:crypto";
import { count, eq } from "drizzle-orm";
import { db } from "@/db";
import { clientPages, type ClientPage } from "@/db/schema";
import type { User } from "@/db/schema";
import { randomId } from "./ids";
import {
  parseListMappings,
  serializeListMappings,
  type ListMappings,
} from "./client-page-config";

export function generatePublicToken(): string {
  return randomBytes(32).toString("base64url");
}

export async function countClientPagesForUser(userId: string): Promise<number> {
  const row = await db
    .select({ value: count() })
    .from(clientPages)
    .where(eq(clientPages.userId, userId))
    .get();
  return row?.value ?? 0;
}

export function canCreateClientPage(user: User, currentCount: number): boolean {
  if (user.plan === "paid") return true;
  return currentCount < user.maxClientPages;
}

export async function listClientPagesForUser(
  userId: string,
): Promise<ClientPage[]> {
  return db
    .select()
    .from(clientPages)
    .where(eq(clientPages.userId, userId))
    .all();
}

export async function getClientPageById(
  userId: string,
  pageId: string,
): Promise<ClientPage | null> {
  const row = await db
    .select()
    .from(clientPages)
    .where(eq(clientPages.id, pageId))
    .get();
  if (!row || row.userId !== userId) return null;
  return row;
}

export async function getClientPageByToken(
  token: string,
): Promise<ClientPage | null> {
  return (
    (await db
      .select()
      .from(clientPages)
      .where(eq(clientPages.publicToken, token))
      .get()) ?? null
  );
}

export type CreateClientPageInput = {
  projectName: string;
  boardId: string;
  boardName: string;
  ownerNote?: string;
};

export async function createClientPage(
  userId: string,
  input: CreateClientPageInput,
): Promise<ClientPage> {
  const now = new Date();
  const page: ClientPage = {
    id: randomId(),
    userId,
    publicToken: generatePublicToken(),
    projectName: input.projectName.trim(),
    boardId: input.boardId,
    boardName: input.boardName,
    ownerNote: input.ownerNote?.trim() ?? "",
    hiddenListIdsJson: "[]",
    stageLabelsJson: "{}",
    cachedStageLabel: null,
    cachedLastActivityAt: null,
    lastSyncedAt: null,
    createdAt: now,
    updatedAt: now,
  };
  await db.insert(clientPages).values(page);
  return page;
}

export type UpdateClientPageInput = {
  projectName?: string;
  ownerNote?: string;
  mappings?: ListMappings;
};

export async function updateClientPage(
  userId: string,
  pageId: string,
  input: UpdateClientPageInput,
): Promise<ClientPage | null> {
  const existing = await getClientPageById(userId, pageId);
  if (!existing) return null;

  const patch: Partial<ClientPage> = {
    updatedAt: new Date(),
  };
  if (input.projectName !== undefined) {
    patch.projectName = input.projectName.trim();
  }
  if (input.ownerNote !== undefined) {
    patch.ownerNote = input.ownerNote.trim();
  }
  if (input.mappings) {
    Object.assign(patch, serializeListMappings(input.mappings));
  }

  await db
    .update(clientPages)
    .set(patch)
    .where(eq(clientPages.id, pageId));

  return { ...existing, ...patch } as ClientPage;
}

export async function deleteClientPage(
  userId: string,
  pageId: string,
): Promise<boolean> {
  const existing = await getClientPageById(userId, pageId);
  if (!existing) return false;
  await db.delete(clientPages).where(eq(clientPages.id, pageId));
  return true;
}

export async function updateClientPageSyncCache(
  pageId: string,
  data: {
    cachedStageLabel: string | null;
    cachedLastActivityAt: Date | null;
    lastSyncedAt: Date;
  },
): Promise<void> {
  await db
    .update(clientPages)
    .set({
      cachedStageLabel: data.cachedStageLabel,
      cachedLastActivityAt: data.cachedLastActivityAt,
      lastSyncedAt: data.lastSyncedAt,
      updatedAt: new Date(),
    })
    .where(eq(clientPages.id, pageId));
}

export function getMappingsForPage(page: ClientPage): ListMappings {
  return parseListMappings(page);
}