import {
  z,
} from "zod";

import crestCatalogData from "@/data/club-crests.generated.json";

const crestCatalogEntrySchema =
  z.object({
    path:
      z.string()
        .min(1),
  })
  .passthrough();

const crestCatalogSchema =
  z.record(
    z.string(),
    crestCatalogEntrySchema,
  );

const crestCatalog =
  crestCatalogSchema.parse(
    crestCatalogData,
  );

export function getChatClubCrestPath(
  clubId:
    string | null,
): string | null {
  if (
    clubId ===
    null
  ) {
    return null;
  }

  return (
    crestCatalog[
      clubId
    ]?.path ??
    null
  );
}
