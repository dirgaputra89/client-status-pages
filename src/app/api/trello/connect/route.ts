import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { getSession } from "@/lib/session";
import { saveOAuthPending } from "@/lib/trello-pending";
import {
  buildTrelloAuthorizeUrl,
  getTrelloRequestToken,
} from "@/lib/trello-oauth";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.redirect(new URL("/login", getServerEnv().APP_URL));
  }

  try {
    const { APP_URL } = getServerEnv();
    const callbackUrl = `${APP_URL}/api/trello/callback`;
    const { token, tokenSecret } = await getTrelloRequestToken(callbackUrl);
    await saveOAuthPending(session.sub, token, tokenSecret);
    const authorizeUrl = buildTrelloAuthorizeUrl(token);
    return NextResponse.redirect(authorizeUrl);
  } catch (err) {
    console.error(err);
    return NextResponse.redirect(
      new URL("/dashboard?trello_error=connect", getServerEnv().APP_URL),
    );
  }
}