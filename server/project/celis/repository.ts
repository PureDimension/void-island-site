import fs from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";

async function readOverview(root: string) {
  const source = await fs.readFile(path.join(root, "project/Celis/description.md"), "utf8");
  const { data, content } = matter(source);
  return { title: String(data.title || content.match(/^#\s+(.+)$/m)?.[1] || "星伞计划"), content };
}
export { readOverview };
