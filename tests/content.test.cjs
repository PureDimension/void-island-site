const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const YAML = require('yaml');
const Ajv = require('ajv/dist/2020');
const { createRepository } = require('../.server-build/server/blog/repository');
const { createBlogService, blogService } = require('../.server-build/server/blog/service');
const { getHome } = require('../.server-build/server/home/service');
const { parsePostQuery } = require('../.server-build/server/blog/postQuery');
const { respond, ApiError } = require('../.server-build/server/http/errors');
const site = require('../config/site.json');
const friendLinks = require('../config/friend-links.json');

async function contractValidator() {
  const ajv = new Ajv({ strict: false, formats: { 'date-time': /^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/ } });
  const directory = path.join(__dirname, '../contracts');
  for (const name of await fs.readdir(directory)) {
    if (!name.endsWith('.yaml')) continue;
    const schema = YAML.parse(await fs.readFile(path.join(directory, name), 'utf8'));
    ajv.addSchema(schema, `https://contracts.local/${name}`);
  }
  return name => ajv.compile({ $ref: `https://contracts.local/openapi.yaml#/components/schemas/${name}` });
}

async function fixture(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'void-blog-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const directory = path.join(root, 'blog/white-hall');
  await fs.mkdir(directory, { recursive: true });
  const write = (slug, front, body = '正文') => fs.writeFile(path.join(directory, `${slug}.md`), `---\n${front}\n---\n${body}`);
  const service = createBlogService(createRepository(root));
  return { root, directory, write, service };
}

test('filter and stable pin/date ordering happen before pagination; summaries omit bodies', async t => {
  const { write, service } = await fixture(t);
  await write('new', 'date: 2026-11-17\ntags: [技术]');
  await write('pin', 'date: 2020-01-01\ntop: 2\ntags: [技术]');
  await write('same-a', 'date: 2026-11-16\ntags: [技术]');
  await write('same-b', 'date: 2026-11-16\ntags: [技术]');
  await write('other', 'top: 10\ntags: [生活]');
  const first = await service.list({ section: 'white-hall', tag: '技术', pageSize: 2 });
  const second = await service.list({ section: 'white-hall', tag: '技术', page: 2, pageSize: 2 });
  assert.deepEqual(first.items.map(x => x.slug), ['pin', 'new']);
  assert.deepEqual(second.items.map(x => x.slug), ['same-a', 'same-b']);
  assert.equal(first.hasMore, true);
  assert.equal(second.hasMore, false);
  assert.equal('content' in first.items[0], false);
  const sections = await service.sections();
  assert.deepEqual(sections.find(x => x.title === 'white-hall').tags, ['技术', '生活']);
  assert.equal((await service.detail('white-hall', 'same-b')).content.trim(), '正文');
  assert.deepEqual((await service.list({ section: 'white-hall', page: 99 })).items, []);
});

test('metadata cache follows edits and deletion; missing dates are explicit null', async t => {
  const { write, service, directory } = await fixture(t);
  await write('undated', 'title: 初稿');
  assert.equal((await service.detail('white-hall', 'undated')).publishedDate, null);
  await write('undated', 'title: 修改后的标题\ntags: [新增]');
  assert.equal((await service.detail('white-hall', 'undated')).title, '修改后的标题');
  await fs.unlink(path.join(directory, 'undated.md'));
  assert.equal((await service.list({ section: 'white-hall' })).items.length, 0);
});

test('detail rejects unknown sections and path traversal through indexed lookup', async t => {
  const { service } = await fixture(t);
  for (const [section, slug] of [['../', 'package'], ['white-hall', '../../package'], ['white-hall', 'missing']]) {
    await assert.rejects(service.detail(section, slug), error => error.status === 404);
  }
});

test('query parsing rejects invalid, repeated and unknown parameters', () => {
  assert.deepEqual(parsePostQuery(new URLSearchParams('section=white-hall')), { section: 'white-hall', tag: undefined, page: 1, pageSize: 20 });
  for (const query of ['', 'section=x&page=0', 'section=x&pageSize=51', 'section=x&page=1.2', 'section=x&page=2&page=3', 'section=x&extra=1', 'section=x&page=1000001']) {
    assert.throws(() => parsePostQuery(new URLSearchParams(query)), error => error.status === 400);
  }
});

test('real content responses match the OpenAPI schemas, including encrypted details', async () => {
  const validator = await contractValidator();
  const validate = (name, value) => {
    const check = validator(name);
    assert.ok(check(value), `${name}: ${JSON.stringify(check.errors)}`);
  };
  const home = await getHome();
  validate('Home', home);
  assert.ok(home.recentPosts.length <= 5);
  assert.deepEqual(home.selfIntroduce.documents, site.selfIntroduce.documents);
  assert.deepEqual(home.selfIntroduce.friendLinks.items, friendLinks);
  for (const section of await blogService.sections()) {
    validate('Section', section);
    const first = await blogService.list({ section: section.title });
    validate('PostPage', first);
    let page = 1;
    while (true) {
      const batch = await blogService.list({ section: section.title, page, pageSize: 50 });
      for (const post of batch.items) validate('PostDetail', await blogService.detail(section.title, post.slug));
      if (!batch.hasMore) break;
      page += 1;
    }
  }
  for (const doc of home.selfIntroduce.documents) {
    validate('PostDetail', await blogService.detail(home.selfIntroduce.documentSection, doc.slug));
  }
  const response = await respond(() => { throw new ApiError(404, 'POST_NOT_FOUND', '文章不存在。'); });
  assert.equal(response.status, 404);
  validate('Error', await response.json());
});

test('frontend business data crosses HTTP rather than importing backend files', async () => {
  async function walk(directory) {
    for (const item of await fs.readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, item.name);
      if (item.isDirectory()) await walk(file);
      else if (/\.(ts|tsx)$/.test(file)) {
        const source = await fs.readFile(file, 'utf8');
        assert.doesNotMatch(source, /from\s+['"][^'"]*(?:server\/|lib\/posts|commit-log|sections_config|@\/components\/|@\/lib\/theme)/, file);
      }
    }
  }
  await walk(path.join(__dirname, '../client'));
  for (const file of ['app/page.tsx', 'app/blog/[section]/page.tsx', 'app/project/LepidEye/page.tsx', 'app/project/Aether/page.tsx']) {
    assert.doesNotMatch(await fs.readFile(path.join(__dirname, '..', file), 'utf8'), /server\/|getPosts|getProjectByID|bootstrap/);
  }
});

test('Celis reads only its overview file, exposes contract data and reports missing content', async t => {
  const { getOverview } = require('../.server-build/server/project/celis/service');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'void-celis-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  await assert.rejects(getOverview(root), error => error.status === 404 && error.code === 'OVERVIEW_NOT_FOUND');
  const folder = path.join(root, 'project/Celis');
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, 'description.md'), '---\ntitle: 配置标题\n---\n# 星伞介绍\n正文');
  await fs.writeFile(path.join(folder, 'private.md'), '不应读取的额外文档');
  assert.deepEqual(await getOverview(root), { title: '配置标题', content: '# 星伞介绍\n正文', format: 'markdown' });
  await fs.writeFile(path.join(folder, 'description.md'), '# 更新标题\n更新内容');
  assert.equal((await getOverview(root)).title, '更新标题');
  const validate = (await contractValidator())('CelisOverview');
  assert.ok(validate(await getOverview()), JSON.stringify(validate.errors));
});

test('blog and project wrappers use the same Markdown renderer; Celis route only mounts client UI', async () => {
  for (const name of ['BlogModal', 'ProjectContent']) {
    const source = await fs.readFile(path.join(__dirname, `../client/shared/components/${name}.tsx`), 'utf8');
    assert.match(source, /<MarkdownContent/);
    assert.doesNotMatch(source, /react-markdown|rehype-raw|remark-gfm/);
  }
  const page = await fs.readFile(path.join(__dirname, '../app/project/Celis/page.tsx'), 'utf8');
  assert.match(page, /client\/project\/Celis/);
  assert.doesNotMatch(page, /getProjectByID|server\//);
});

test('Aether resolves only the requested public manual', async t => {
  const { getManual } = require('../.server-build/server/project/aether/manuals');
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'void-aether-manual-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const folder = path.join(root, 'project/Aether');
  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, 'userManual.md'), '---\ntitle: 用户手册\n---\n正文');
  await fs.writeFile(path.join(folder, 'other.md'), '不对外发布');
  assert.deepEqual(await getManual('user', root), { title: '用户手册', content: '正文', format: 'markdown' });
  for (const id of ['creator', 'other']) {
    await assert.rejects(getManual(id, root), error => error.status === 404 && error.code === 'MANUAL_NOT_FOUND');
  }
});
