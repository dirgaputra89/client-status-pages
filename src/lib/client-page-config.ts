export type ListMappings = {
  hiddenListIds: string[];
  stageLabels: Record<string, string>;
};

export function parseListMappings(page: {
  hiddenListIdsJson: string;
  stageLabelsJson: string;
}): ListMappings {
  let hiddenListIds: string[] = [];
  let stageLabels: Record<string, string> = {};
  try {
    const parsed = JSON.parse(page.hiddenListIdsJson) as unknown;
    if (Array.isArray(parsed)) {
      hiddenListIds = parsed.filter((id): id is string => typeof id === "string");
    }
  } catch {
    hiddenListIds = [];
  }
  try {
    const parsed = JSON.parse(page.stageLabelsJson) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      stageLabels = Object.fromEntries(
        Object.entries(parsed).filter(
          (entry): entry is [string, string] =>
            typeof entry[0] === "string" && typeof entry[1] === "string",
        ),
      );
    }
  } catch {
    stageLabels = {};
  }
  return { hiddenListIds, stageLabels };
}

export function serializeListMappings(mappings: ListMappings): {
  hiddenListIdsJson: string;
  stageLabelsJson: string;
} {
  return {
    hiddenListIdsJson: JSON.stringify(mappings.hiddenListIds),
    stageLabelsJson: JSON.stringify(mappings.stageLabels),
  };
}