import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteClientPage,
  getClientPageById,
  getMappingsForPage,
  updateClientPage,
} from "@/lib/client-pages";
import { publicClientPageUrl } from "@/lib/app-url";
import { getSession } from "@/lib/session";
import { getTrelloConnection } from "@/lib/trello-connection";
import { fetchBoardLists } from "@/lib/trello-api";

const updateSchema = z.object({
  projectName: z.string().min(1).max(200).optional(),
  ownerNote: z.string().max(2000).optional(),
  hiddenListIds: z.array(z.string()).optional(),
  stageLabels: z.record(z.string(), z.string()).optional(),
});

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const page = await getClientPageById(session.sub, id);
  if (!page) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const connection = await getTrelloConnection(session.sub);
  let lists: Awaited<ReturnType<typeof fetchBoardLists>> = [];
  if (connection) {
    try {
      lists = await fetchBoardLists(connection, page.boardId);
    } catch {
      lists = [];
    }
  }

  return NextResponse.json({
    page: {
      id: page.id,
      projectName: page.projectName,
      boardId: page.boardId,
      boardName: page.boardName,
      ownerNote: page.ownerNote,
      publicUrl: publicClientPageUrl(page.publicToken),
      ...getMappingsForPage(page),
    },
    lists,
  });
}

export async function PATCH(request: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;

  try {
    const json = await request.json();
    const data = updateSchema.parse(json);
    const existing = await getClientPageById(session.sub, id);
    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    const currentMappings = getMappingsForPage(existing);
    const updated = await updateClientPage(session.sub, id, {
      projectName: data.projectName,
      ownerNote: data.ownerNote,
      mappings:
        data.hiddenListIds !== undefined || data.stageLabels !== undefined
          ? {
              hiddenListIds:
                data.hiddenListIds ?? currentMappings.hiddenListIds,
              stageLabels: data.stageLabels ?? currentMappings.stageLabels,
            }
          : undefined,
    });
    if (!updated) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    console.error(err);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await context.params;
  const ok = await deleteClientPage(session.sub, id);
  if (!ok) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}