const fs = require("node:fs/promises");
const path = require("node:path");
const matter = require("gray-matter");

// Cache metadata only. Article bodies are read when a detail request arrives.
function createRepository(root = process.cwd()) {
  const cache = new Map();

  async function history() {
    try {
      return JSON.parse(await fs.readFile(path.join(root, "data/blog-history.json"), "utf8"));
    } catch (error) {
      if (error.code === "ENOENT") return { lastModified: {} };
      throw error;
    }
  }

  function dateOnly(value) {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString().slice(0, 10);
  }

  async function entries(section) {
    const directory = path.join(root, "blog", section);
    let filenames;
    try {
      filenames = await fs.readdir(directory);
    } catch (error) {
      if (error.code === "ENOENT") return [];
      throw error;
    }
    const { lastModified = {} } = await history();
    return Promise.all(filenames.filter(name => name.endsWith(".md")).map(async filename => {
      const file = path.join(directory, filename);
      const stat = await fs.stat(file);
      const stamp = `${stat.mtimeMs}:${stat.ctimeMs}:${stat.size}`;
      let entry = cache.get(file);
      if (entry?.stamp !== stamp) {
        const { data } = matter(await fs.readFile(file, "utf8"));
        const slug = filename.slice(0, -3);
        entry = { stamp, summary: {
          section, slug,
          title: String(data.title || slug),
          excerpt: data.excerpt ? String(data.excerpt) : null,
          publishedDate: dateOnly(data.date || filename.match(/^\d{4}-\d{1,2}-\d{1,2}/)?.[0]),
          tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
          pinOrder: typeof data.top === "number" ? data.top : null,
          encrypted: Boolean(data.encrypted),
        } };
        cache.set(file, entry);
      }
      const modified = lastModified[`blog/${section}/${filename}`];
      const timestamp = modified ? new Date(modified.includes("T") ? modified : modified.replace(" ", "T") + "+08:00") : null;
      return { ...entry.summary, updatedAt: timestamp && !Number.isNaN(timestamp.getTime()) ? timestamp.toISOString() : null };
    }));
  }

  async function detail(summary) {
    const { data, content } = matter(await fs.readFile(path.join(root, "blog", summary.section, `${summary.slug}.md`), "utf8"));
    return {
      ...summary, content,
      encryption: summary.encrypted ? {
        verify: data.verify, salt: data.salt, iv: data.iv, iterations: data.iterations || 120000,
      } : null,
    };
  }
  return { entries, detail };
}
module.exports = { createRepository };
