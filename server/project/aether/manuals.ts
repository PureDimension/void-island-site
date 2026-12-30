import { readFile } from "node:fs/promises";
import { join } from "node:path";
import matter from "gray-matter";
import type { operations } from "../../../client/api/generated/schema";
import { ApiError } from "../../http/errors";

const files = { user: "userManual.md", creator: "creatorManual.md" };

export async function getManual(id: string, root = process.cwd()): Promise<operations["getAetherManual"]["responses"][200]["content"]["application/json"]> {
  const missing = () => new ApiError(404, "MANUAL_NOT_FOUND", "手册暂未发布。");
  if (id !== "user" && id !== "creator") throw missing();
  try {
    const { data, content } = matter(await readFile(join(root, "project", "Aether", files[id]), "utf8"));
    return { title: String(data.title || id), content, format: "markdown" };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") throw missing();
    throw error;
  }
}
