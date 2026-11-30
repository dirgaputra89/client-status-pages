import { eq } from "drizzle-orm";
import { db } from "@/db";
import { trelloConnections, type TrelloConnection } from "@/db/schema";
import { encryptSecret } from "./crypto";
import { randomId } from "./ids";
import { fetchTrelloMemberId } from "./trello-api";

export async function getTrelloConnection(
  userId: string,
): Promise<TrelloConnection | null> {
  return (
    (await db
      .select()
      .from(trelloConnections)
      .where(eq(trelloConnections.userId, userId))
      .get()) ?? null
  );
}

export async function upsertTrelloConnection(
  userId: string,
  accessToken: string,
  accessTokenSecret: string,
): Promise<TrelloConnection> {
  const encryptedAccessToken = encryptSecret(accessToken);
  const encryptedTokenSecret = encryptSecret(accessTokenSecret);

  const provisional: TrelloConnection = {
    id: randomId(),
    userId,
    encryptedAccessToken,
    encryptedTokenSecret,
    trelloMemberId: null,
    trelloUsername: null,
    selectedBoardId: null,
    selectedBoardName: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const member = await fetchTrelloMemberId(provisional);
  provisional.trelloMemberId = member.id;
  provisional.trelloUsername = member.username;

  const existing = await getTrelloConnection(userId);
  if (existing) {
    await db
      .update(trelloConnections)
      .set({
        encryptedAccessToken,
        encryptedTokenSecret,
        trelloMemberId: member.id,
        trelloUsername: member.username,
        updatedAt: new Date(),
      })
      .where(eq(trelloConnections.userId, userId));
    return { ...existing, ...provisional, id: existing.id, createdAt: existing.createdAt };
  }

  await db.insert(trelloConnections).values(provisional);
  return provisional;
}

export async function setSelectedBoard(
  userId: string,
  boardId: string,
  boardName: string,
): Promise<void> {
  await db
    .update(trelloConnections)
    .set({
      selectedBoardId: boardId,
      selectedBoardName: boardName,
      updatedAt: new Date(),
    })
    .where(eq(trelloConnections.userId, userId));
}

export async function deleteTrelloConnection(userId: string): Promise<void> {
  await db
    .delete(trelloConnections)
    .where(eq(trelloConnections.userId, userId));
}