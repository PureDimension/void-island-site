const fs = require("node:fs/promises");
const path = require("node:path");
const matter = require("gray-matter");

async function readOverview(root) {
  const source = await fs.readFile(path.join(root, "project/Celis/description.md"), "utf8");
  const { data, content } = matter(source);
  return { title: String(data.title || content.match(/^#\s+(.+)$/m)?.[1] || "星伞计划"), content };
}
module.exports = { readOverview };
