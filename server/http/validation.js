const { ApiError } = require("./errors");

function parsePostQuery(params) {
  const invalid = () => { throw new ApiError(400, "INVALID_QUERY", "请提供有效的栏目和分页参数。"); };
  for (const key of params.keys()) {
    if (!["section", "tag", "page", "pageSize"].includes(key) || params.getAll(key).length !== 1) invalid();
  }
  const section = params.get("section");
  const tag = params.get("tag") || undefined;
  if (!section || section.length > 100 || (tag && tag.length > 100)) invalid();
  function integer(name, fallback, max) {
    const value = params.get(name);
    if (value === null) return fallback;
    if (!/^[1-9]\d*$/.test(value)) invalid();
    const number = Number(value);
    if (!Number.isSafeInteger(number) || number > max) invalid();
    return number;
  }
  return { section, tag, page: integer("page", 1, 1000000), pageSize: integer("pageSize", 20, 50) };
}
module.exports = { parsePostQuery };
