import type { components } from "../../../client/api/generated/schema";
import { readOverview } from "./repository";
import { ApiError } from "../../http/errors";

async function getOverview(root = process.cwd()): Promise<components["schemas"]["CelisOverview"]> {
  try {
    return { ...await readOverview(root), format: "markdown" };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") throw new ApiError(404, "OVERVIEW_NOT_FOUND", "星伞计划介绍尚未发布。");
    throw error;
  }
}
export { getOverview };
