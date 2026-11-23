const { readOverview } = require("./repository");
const { ApiError } = require("../../http/errors");

async function getOverview(root = process.cwd()) {
  try {
    return { ...await readOverview(root), format: "markdown" };
  } catch (error) {
    if (error.code === "ENOENT") throw new ApiError(404, "OVERVIEW_NOT_FOUND", "星伞计划介绍尚未发布。");
    throw error;
  }
}
module.exports = { getOverview };
