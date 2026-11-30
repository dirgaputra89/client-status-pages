import type { TrelloCard, TrelloList } from "./trello-api";

export type StageResult = {
  stageLabel: string;
  listId: string;
  listName: string;
  lastActivityAt: Date;
  cardName: string;
};

export function resolveStageLabel(
  listId: string,
  listName: string,
  stageLabels: Record<string, string>,
): string {
  const custom = stageLabels[listId]?.trim();
  return custom || listName;
}

export function computeCurrentStage(
  cards: TrelloCard[],
  lists: TrelloList[],
  hiddenListIds: string[],
  stageLabels: Record<string, string>,
): StageResult | null {
  const hidden = new Set(hiddenListIds);
  const listById = new Map(lists.map((l) => [l.id, l]));

  const candidates = cards
    .filter((c) => !c.closed && !hidden.has(c.idList))
    .sort(
      (a, b) =>
        new Date(b.dateLastActivity).getTime() -
        new Date(a.dateLastActivity).getTime(),
    );

  const top = candidates[0];
  if (!top) return null;

  const list = listById.get(top.idList);
  const listName = list?.name ?? "Unknown";
  return {
    stageLabel: resolveStageLabel(top.idList, listName, stageLabels),
    listId: top.idList,
    listName,
    lastActivityAt: new Date(top.dateLastActivity),
    cardName: top.name,
  };
}