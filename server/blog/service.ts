import type { components, operations } from "../../client/api/generated/schema";
import config from "../../config/site.json";
import { createRepository } from "./repository";
import { ApiError } from "../http/errors";

function createBlogService(repository: ReturnType<typeof createRepository>, site = config) {
  function checkSection(section: string, listing = false) {
    const known = site.mainSections.some(item => item.title === section);
    if (!known && (listing || section !== site.selfIntroduce.documentSection)) {
      throw new ApiError(404, "SECTION_NOT_FOUND", "栏目不存在。");
    }
  }

  async function sections(): Promise<components["schemas"]["Section"][]> {
    return Promise.all(site.mainSections.map(async section => ({
      ...section,
      tags: [...new Set((await repository.entries(section.title)).flatMap(post => post.tags))].sort(),
    })));
  }

  async function list({ section, tag, page = 1, pageSize = 20 }: NonNullable<operations["listPosts"]["parameters"]["query"]>): Promise<components["schemas"]["PostPage"]> {
    checkSection(section, true);
    const posts = (await repository.entries(section))
      .filter(post => !tag || post.tags.includes(tag))
      .sort((a, b) => {
        if (a.pinOrder !== b.pinOrder) {
          if (a.pinOrder === null) return 1;
          if (b.pinOrder === null) return -1;
          return b.pinOrder - a.pinOrder;
        }
        return (b.publishedDate || "").localeCompare(a.publishedDate || "") || a.slug.localeCompare(b.slug, "en");
      });
    const offset = (page - 1) * pageSize;
    return { items: posts.slice(offset, offset + pageSize), page, pageSize, hasMore: offset + pageSize < posts.length };
  }

  async function detail(section: string, slug: string) {
    checkSection(section);
    // Resolve only indexed filenames; URL input never becomes a filesystem path.
    const summary = (await repository.entries(section)).find(post => post.slug === slug);
    if (!summary) throw new ApiError(404, "POST_NOT_FOUND", "文章不存在。");
    return repository.detail(summary);
  }

  async function recent(limit: number) {
    const ids = [...site.mainSections.map(item => item.title), site.selfIntroduce.documentSection];
    const posts = (await Promise.all(ids.map(id => repository.entries(id)))).flat();
    return posts.sort((a, b) =>
      (b.updatedAt || b.publishedDate || "").localeCompare(a.updatedAt || a.publishedDate || "") || a.slug.localeCompare(b.slug, "en")
    ).slice(0, limit);
  }
  return { sections, list, detail, recent };
}
export { createBlogService };
export const blogService = createBlogService(createRepository());
