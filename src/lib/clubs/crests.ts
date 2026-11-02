import {
  z,
} from "zod";

import crestCatalogData from "@/data/club-crests.generated.json";

const crestCatalogEntrySchema =
  z.object({
    path:
      z.string()
        .min(1),
    wikidataId:
      z.string()
        .regex(
          /^Q\d+$/,
        ),
    commonsFile:
      z.string()
        .min(1),
    property:
      z.enum([
        "P154",
        "P94",
      ]),
  });

const crestCatalogSchema =
  z.record(
    z.string(),
    crestCatalogEntrySchema,
  );

const crestCatalog =
  crestCatalogSchema.parse(
    crestCatalogData,
  );

type GetClubCrestPathParams = {
  clubId: string;
  clubName: string;
};

export function getClubCrestPath({
  clubId,
}: GetClubCrestPathParams):
  string | null {
  return (
    crestCatalog[
      clubId
    ]?.path ??
    null
  );
}
