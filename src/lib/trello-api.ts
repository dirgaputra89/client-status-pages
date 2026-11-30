import crypto from "node:crypto";
import OAuth from "oauth-1.0a";
import { decryptSecret } from "./crypto";
import { getServerEnv } from "./env";
import type { TrelloConnection } from "@/db/schema";

function oauthClient(): OAuth {
  const { TRELLO_API_KEY, TRELLO_API_SECRET } = getServerEnv();
  return new OAuth({
    consumer: { key: TRELLO_API_KEY, secret: TRELLO_API_SECRET },
    signature_method: "HMAC-SHA1",
    hash_function(baseString, key) {
      return crypto.createHmac("sha1", key).update(baseString).digest("base64");
    },
  });
}

function connectionTokens(connection: TrelloConnection): {
  key: string;
  secret: string;
} {
  return {
    key: decryptSecret(connection.encryptedAccessToken),
    secret: decryptSecret(connection.encryptedTokenSecret),
  };
}

async function trelloGet<T>(
  connection: TrelloConnection,
  path: string,
  query?: Record<string, string>,
): Promise<T> {
  const oauth = oauthClient();
  const qs = query ? `?${new URLSearchParams(query).toString()}` : "";
  const url = `https://api.trello.com/1${path}${qs}`;
  const token = connectionTokens(connection);
  const headers = oauth.toHeader(oauth.authorize({ url, method: "GET" }, token));
  const res = await fetch(url, { headers: { ...headers } });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Trello API ${path}: ${res.status} ${text}`);
  }
  return res.json() as Promise<T>;
}

export type TrelloBoard = { id: string; name: string; url: string };
export type TrelloList = { id: string; name: string; pos: number; closed: boolean };
export type TrelloCard = {
  id: string;
  name: string;
  idList: string;
  dateLastActivity: string;
  closed: boolean;
};

export async function fetchMemberBoards(
  connection: TrelloConnection,
): Promise<TrelloBoard[]> {
  return trelloGet(connection, "/members/me/boards", {
    fields: "id,name,url",
    filter: "open",
  });
}

export async function fetchBoardLists(
  connection: TrelloConnection,
  boardId: string,
): Promise<TrelloList[]> {
  return trelloGet(connection, `/boards/${boardId}/lists`, {
    fields: "id,name,pos,closed",
    filter: "open",
  });
}

export async function fetchBoardCards(
  connection: TrelloConnection,
  boardId: string,
): Promise<TrelloCard[]> {
  return trelloGet(connection, `/boards/${boardId}/cards`, {
    fields: "id,name,idList,dateLastActivity,closed",
    filter: "visible",
  });
}

export async function fetchTrelloMemberId(
  connection: TrelloConnection,
): Promise<{ id: string; username: string }> {
  return trelloGet(connection, "/members/me", { fields: "id,username" });
}