import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { getSession } from "@/lib/session";
import { upsertTrelloConnection } from "@/lib/trello-connection";
import { consumeOAuthPending } from "@/lib/trello-pending";
import { exchangeTrelloAccessToken } from "@/lib/trello-oauth";

export async function GET(request: Request) {
  const session = await getSession();
  const base = getServerEnv().APP_URL;
  if (!session) {
    return NextResponse.redirect(new URL("/login", base));
  }

  const url = new URL(request.url);
  const oauthToken = url.searchParams.get("oauth_token");
  const verifier = url.searchParams.get("oauth_verifier");

  if (!oauthToken || !verifier) {
    return NextResponse.redirect(new URL("/dashboard?trello_error=callback", base));
  }

  const pending = await consumeOAuthPending(oauthToken);
  if (!pending || pending.userId !== session.sub) {
    return NextResponse.redirect(new URL("/dashboard?trello_error=state", base));
  }

  try {
    const { accessToken, accessTokenSecret } = await exchangeTrelloAccessToken(
      pending.requestToken,
      pending.requestTokenSecret,
      verifier,
    );
    await upsertTrelloConnection(session.sub, accessToken, accessTokenSecret);
    return NextResponse.redirect(new URL("/dashboard?connected=1", base));
  } catch (err) {
    console.error(err);
    return NextResponse.redirect(new URL("/dashboard?trello_error=token", base));
  }
}