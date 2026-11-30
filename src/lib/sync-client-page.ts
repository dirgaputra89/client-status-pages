import { getTrelloConnection } from "./trello-connection";
import {
  getClientPageByToken,
  getMappingsForPage,
  updateClientPageSyncCache,
} from "./client-pages";
import { computeCurrentStage, type StageResult } from "./stage";
import { fetchBoardCards, fetchBoardLists } from "./trello-api";

export type SyncedPublicView = {
  projectName: string;
  ownerNote: string;
  stage: StageResult | null;
  lastSyncedAt: Date;
  syncError: string | null;
};

export async function syncClientPageByToken(
  token: string,
): Promise<{ page: Awaited<ReturnType<typeof getClientPageByToken>>; view: SyncedPublicView } | null> {
  const page = await getClientPageByToken(token);
  if (!page) return null;

  const connection = await getTrelloConnection(page.userId);
  const mappings = getMappingsForPage(page);
  const now = new Date();

  if (!connection) {
    return {
      page,
      view: {
        projectName: page.projectName,
        ownerNote: page.ownerNote,
        stage: page.cachedStageLabel
          ? {
              stageLabel: page.cachedStageLabel,
              listId: "",
              listName: page.cachedStageLabel,
              lastActivityAt: page.cachedLastActivityAt ?? page.updatedAt,
              cardName: "",
            }
          : null,
        lastSyncedAt: page.lastSyncedAt ?? page.updatedAt,
        syncError: "Board connection unavailable",
      },
    };
  }

  try {
    const [lists, cards] = await Promise.all([
      fetchBoardLists(connection, page.boardId),
      fetchBoardCards(connection, page.boardId),
    ]);
    const stage = computeCurrentStage(
      cards,
      lists,
      mappings.hiddenListIds,
      mappings.stageLabels,
    );

    await updateClientPageSyncCache(page.id, {
      cachedStageLabel: stage?.stageLabel ?? null,
      cachedLastActivityAt: stage?.lastActivityAt ?? null,
      lastSyncedAt: now,
    });

    return {
      page,
      view: {
        projectName: page.projectName,
        ownerNote: page.ownerNote,
        stage,
        lastSyncedAt: now,
        syncError: null,
      },
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to refresh from Trello";
    return {
      page,
      view: {
        projectName: page.projectName,
        ownerNote: page.ownerNote,
        stage: page.cachedStageLabel
          ? {
              stageLabel: page.cachedStageLabel,
              listId: "",
              listName: page.cachedStageLabel,
              lastActivityAt: page.cachedLastActivityAt ?? page.updatedAt,
              cardName: "",
            }
          : null,
        lastSyncedAt: page.lastSyncedAt ?? page.updatedAt,
        syncError: message,
      },
    };
  }
}