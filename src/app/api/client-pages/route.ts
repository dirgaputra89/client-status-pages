import { NextResponse } from "next/server";
import { z } from "zod";
import { getUserById } from "@/lib/auth";
import {
  canCreateClientPage,
  countClientPagesForUser,
  createClientPage,
  listClientPagesForUser,
} from "@/lib/client-pages";
import { publicClientPageUrl } from "@/lib/app-url";
import { getSession } from "@/lib/session";
import { getTrelloConnection } from "@/lib/trello-connection";

const createSchema = z.object({
  projectName: z.string().min(1).max(200),
  boardId: z.string().min(1),
  boardName: z.string().min(1),
  ownerNote: z.string().max(2000).optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const pages = await listClientPagesForUser(session.sub);
  return NextResponse.json({
    pages: pages.map((p) => ({
      id: p.id,
      projectName: p.projectName,
      boardId: p.boardId,
      boardName: p.boardName,
      ownerNote: p.ownerNote,
      publicUrl: publicClientPageUrl(p.publicToken),
      updatedAt: p.updatedAt,
      lastSyncedAt: p.lastSyncedAt,
    })),
  });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const user = await getUserById(session.sub);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const connection = await getTrelloConnection(session.sub);
  if (!connection) {
    return NextResponse.json(
      { error: "Connect Trello before creating a client page" },
      { status: 400 },
    );
  }

  const currentCount = await countClientPagesForUser(session.sub);
  if (!canCreateClientPage(user, currentCount)) {
    return NextResponse.json(
      {
        error: "FREE_LIMIT",
        message:
          "Free plan includes 1 client page. Upgrade to $2.99/mo for more (billing ships Week 4).",
      },
      { status: 403 },
    );
  }

  try {
    const json = await request.json();
    const data = createSchema.parse(json);

    const page = await createClientPage(session.sub, {
      projectName: data.projectName,
      boardId: data.boardId,
      boardName: data.boardName,
      ownerNote: data.ownerNote,
    });

    return NextResponse.json({
      page: {
        id: page.id,
        projectName: page.projectName,
        publicUrl: publicClientPageUrl(page.publicToken),
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Failed to create page" }, { status: 500 });
  }
}