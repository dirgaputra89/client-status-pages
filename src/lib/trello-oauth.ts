import crypto from "node:crypto";
import OAuth from "oauth-1.0a";
import { getServerEnv } from "./env";

function createOAuthClient(): OAuth {
  const { TRELLO_API_KEY, TRELLO_API_SECRET } = getServerEnv();
  return new OAuth({
    consumer: { key: TRELLO_API_KEY, secret: TRELLO_API_SECRET },
    signature_method: "HMAC-SHA1",
    hash_function(baseString, key) {
      return crypto.createHmac("sha1", key).update(baseString).digest("base64");
    },
  });
}

function parseFormBody(body: string): Record<string, string> {
  return Object.fromEntries(
    body.split("&").map((pair) => {
      const [k, v] = pair.split("=");
      return [decodeURIComponent(k), decodeURIComponent(v ?? "")];
    }),
  );
}

export async function getTrelloRequestToken(
  callbackUrl: string,
): Promise<{ token: string; tokenSecret: string }> {
  const oauth = createOAuthClient();
  const url = "https://trello.com/1/OAuthGetRequestToken";
  const requestData = {
    url,
    method: "POST" as const,
    data: { oauth_callback: callbackUrl },
  };
  const authHeader = oauth.toHeader(oauth.authorize(requestData));
  const res = await fetch(url, {
    method: "POST",
    headers: {
      ...authHeader,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: `oauth_callback=${encodeURIComponent(callbackUrl)}`,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Trello request token failed: ${res.status} ${text}`);
  }
  const parsed = parseFormBody(await res.text());
  if (!parsed.oauth_token || !parsed.oauth_token_secret) {
    throw new Error("Trello request token response missing tokens");
  }
  return {
    token: parsed.oauth_token,
    tokenSecret: parsed.oauth_token_secret,
  };
}

export function buildTrelloAuthorizeUrl(requestToken: string): string {
  const { TRELLO_API_KEY } = getServerEnv();
  const params = new URLSearchParams({
    oauth_token: requestToken,
    key: TRELLO_API_KEY,
    name: "Client Status Pages",
    scope: "read",
    expiration: "never",
  });
  return `https://trello.com/1/OAuthAuthorizeToken?${params.toString()}`;
}

export async function exchangeTrelloAccessToken(
  requestToken: string,
  requestTokenSecret: string,
  verifier: string,
): Promise<{ accessToken: string; accessTokenSecret: string }> {
  const oauth = createOAuthClient();
  const url = "https://trello.com/1/OAuthGetAccessToken";
  const requestData = {
    url,
    method: "POST" as const,
    data: { oauth_token: requestToken, oauth_verifier: verifier },
  };
  const authHeader = oauth.toHeader(
    oauth.authorize(requestData, {
      key: requestToken,
      secret: requestTokenSecret,
    }),
  );
  const res = await fetch(url, {
    method: "POST",
    headers: {
      ...authHeader,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: `oauth_token=${encodeURIComponent(requestToken)}&oauth_verifier=${encodeURIComponent(verifier)}`,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Trello access token failed: ${res.status} ${text}`);
  }
  const parsed = parseFormBody(await res.text());
  if (!parsed.oauth_token || !parsed.oauth_token_secret) {
    throw new Error("Trello access token response missing tokens");
  }
  return {
    accessToken: parsed.oauth_token,
    accessTokenSecret: parsed.oauth_token_secret,
  };
}