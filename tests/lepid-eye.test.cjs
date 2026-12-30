const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { timelineDays, forEachOccurrence, day } = require('../.server-build/server/project/lepid-eye/occurrences');
const { pieForRange } = require('../.server-build/server/project/lepid-eye/statistics');
const event = { id: 1, major_category: '工作', minor_category: '开发', task_name: '测试', start_at: '2026-11-18 10:00:00', end_at: '2026-11-18 11:00:00', repeat_type: 'daily', repeat_until: '2026-11-19', nature: 'core', permission_level: 0, displayMajor: '工作', displayMinor: '开发', displayTaskName: '测试' };

test('recurrence includes cutoff day; timeline and statistics share occurrences', () => {
  const start = Date.parse('2026-11-18T00:00:00Z'), end = start + 2 * day;
  const dates = []; forEachOccurrence(event, start, end, value => dates.push(new Date(value).getUTCDate()));
  assert.deepEqual(dates, [18, 19]);
  const cards = timelineDays([event], start, 2).flatMap(d => d.tasks);
  assert.equal(cards.length, 2);
  const stats = pieForRange([event], 2, end);
  assert.equal(stats.find(x => x.label === '工作').value, 4);
});

test('nested event replaces enclosing event for its duration', () => {
  const parent = { ...event, repeat_type: 'none', end_at: '2026-11-18 14:00:00' };
  const child = { ...parent, id: 2, displayMajor: '休息', start_at: '2026-11-18 11:00:00', end_at: '2026-11-18 12:00:00' };
  const stats = pieForRange([parent, child], 1, Date.parse('2026-11-19T00:00:00Z'));
  assert.equal(stats.find(x => x.label === '工作').value, 13);
  assert.equal(stats.find(x => x.label === '休息').value, 4);
});

test('isolated database supports event/plan CRUD and enforces session roles on writes', async (t) => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'lepid-refactor-'));
  const cwd = process.cwd();
  fs.symlinkSync(path.join(cwd, 'project'), path.join(directory, 'project'), 'dir');
  process.chdir(directory);
  const { db } = require('../.server-build/server/project/lepid-eye/database');
  try {
    const repository = require('../.server-build/server/project/lepid-eye/repository');
    const { handleRead } = require('../.server-build/server/project/lepid-eye/readHttp');
    const read = (resource, query = '', cookie = '') => handleRead(new Request('http://local/?' + query, { headers: { cookie } }), resource);
    const readDays = async cookie => (await (await read('timeline', 'start=2026-11-17', cookie)).json()).days;
    assert((await readDays()).every(d => d.tasks.length === 0));
    const added = repository.addLepidEyeRecord({ entity: 'event', payload: event });
    repository.mutateLepidEyeRecord({ entity: 'event', action: 'update', id: added.id, payload: { task_name: '更新' } });
    assert.equal((await readDays()).flatMap(d => d.tasks)[0].label, '更新');
    const plan = repository.addLepidEyeRecord({ entity: 'plan', payload: { major_category: '工作', minor_category: '开发', task_name: '计划', start_date: '2026-11-18', nodes: [{ title: '开始', node_date: '2026-11-18', status: 'active', progress_value: 0 }] } });
    repository.mutateLepidEyeRecord({ entity: 'plan', action: 'update', id: plan.id, payload: { nodes: [{ title: '完成', node_date: '2026-11-18', status: 'done', progress_value: 100 }] } });
    assert.equal((await (await read('plans', 'status=done')).json()).items[0].completedAt, '2026-11-18');
    const { handleRecordRequest } = require('../.server-build/server/project/lepid-eye/writeHttp');
    assert.equal((await handleRecordRequest(new Request('http://local', { method: 'POST', body: JSON.stringify({ key: 'invalid' }) }))).status, 401);
    t.mock.method(global, 'fetch', async (url, options) => {
      const user = options.headers.cookie === 'lepidEyeSession=test' ? { id: '42', account: 'tester' } : null;
      const headers = new Headers();
      if (url.pathname === '/internal/auth/lepidEye/activity') {
        assert.equal(options.headers['X-Auth-Service'], process.env.AUTH_INTERNAL_KEY);
        headers.set('Set-Cookie', 'lepidEyeSession=test; HttpOnly');
      }
      return Response.json({ user }, { headers });
    });
    const origin = 'http://localhost:3000';
    const originalOrigin = process.env.AUTH_ORIGIN;
    const originalKey = process.env.AUTH_INTERNAL_KEY;
    t.after(() => {
      if (originalOrigin === undefined) delete process.env.AUTH_ORIGIN;
      else process.env.AUTH_ORIGIN = originalOrigin;
      if (originalKey === undefined) delete process.env.AUTH_INTERNAL_KEY;
      else process.env.AUTH_INTERNAL_KEY = originalKey;
    });
    process.env.AUTH_ORIGIN = origin;
    process.env.AUTH_INTERNAL_KEY = 'test-service-key';
    const guest = await read('overview');
    assert.match(guest.headers.get('cache-control'), /no-store/);
    const guestData = await guest.json();
    assert.equal(guestData.viewerName, null);
    assert.equal(guestData.accessLevel, 'low');
    assert.match(guestData.description, /蝶眼系统/);
    assert.equal(guestData.permissionMatrix.length, 4);
    const write = (cookie, source = origin, changes = {}) => handleRecordRequest(new Request(origin, {
      method: 'POST', headers: { origin: source, cookie },
      body: JSON.stringify({ entity: 'event', action: 'create', payload: { ...event, permission_level: 3, task_name: 'private-test' }, ...changes }),
    }));
    assert.equal((await write('lepidEyeSession=expired')).status, 401);
    assert.equal((await write('lepidEyeSession=test')).status, 403);
    db.prepare("INSERT INTO lepid_eye_account_roles (account_id, role) VALUES (?, 'creator')").run('42');
    const creator = await (await read('overview', '', 'lepidEyeSession=test')).json();
    assert.equal(creator.accessLevel, 'creator');
    assert.equal(creator.viewerName, 'tester');
    assert.equal((await write('lepidEyeSession=test', 'http://other')).status, 403);
    const invalid = await write('lepidEyeSession=test', origin, { action: 'delete' });
    assert.equal(invalid.status, 400);
    assert.equal((await invalid.json()).error.code, 'invalidRecord');
    const response = await write('lepidEyeSession=test');
    assert.equal(response.status, 200);
    assert.match(response.headers.get('set-cookie'), /lepidEyeSession=test/);
    const secret = await response.json();
    assert.equal(secret.entity, 'event');
    const publicDays = await readDays();
    assert(publicDays.some(d => d.tasks.some(r => r.label === '秘密事务')));
    assert(!JSON.stringify(publicDays).includes('private-test'));
    assert(JSON.stringify(await readDays('lepidEyeSession=test')).includes('private-test'));
    assert.equal((await read('picker', 'entity=event')).status, 401);
    assert.equal((await read('editor', 'entity=plan&id=' + plan.id, 'lepidEyeSession=test')).status, 200);
    const picker = await (await read('picker', 'entity=event&keyword=private-test', 'lepidEyeSession=test')).json();
    assert.equal(picker.groups.flatMap(g => g.records).length, 1);
    const summary = await (await read('statistics', 'days=15')).json();
    assert.equal(summary.pieSegments.reduce((sum, s) => sum + s.value, 0), 100);
    for (const [resource, query] of [['timeline','start=2026-02-31'],['plans','status=unknown'],['statistics','days=2']]) {
      assert.equal((await read(resource, query)).status, 400);
    }
    for (let i = 0; i < 23; i++) {
      repository.addLepidEyeRecord({ entity: 'plan', payload: { major_category: '私密分类', minor_category: '小类',
        task_name: '隐藏的计划', permission_level: 3, start_date: '2026-11-18',
        nodes: [{ title: '私密节点', node_date: '2026-11-18', status: 'active', progress_value: i }] } });
    }
    const planPage = async (category, page) => (await (await read('plans', new URLSearchParams({ category, page }))).json());
    const first = await planPage('秘密计划', 1), second = await planPage('秘密计划', 2);
    assert.equal(first.hasMore, true); assert.equal(first.items.length, 20);
    assert.equal(second.hasMore, false); assert.equal(second.items.length, 3);
    assert.equal(new Set([...first.items, ...second.items].map(r => r.id)).size, 23);
    assert.equal((await planPage('私密分类',1)).items.length, 0);
    assert(!JSON.stringify(first).includes('私密'));
    const selection = await (await read('picker', 'entity=plan&major=私密分类&page=2', 'lepidEyeSession=test')).json();
    assert.equal(selection.groups[0].count, 23); assert.equal(selection.groups[0].records.length, 3);
    const form = await (await read('editor', 'entity=plan&id=' + first.items[0].id, 'lepidEyeSession=test')).json();
    assert.equal(form.record.nodes[0].title, '私密节点');
    repository.mutateLepidEyeRecord({ entity: 'plan', action: 'delete', id: plan.id, payload: {} });
    const update = await write('lepidEyeSession=test', origin, { id: secret.id, action: 'update', payload: { task_name: 'modified' } });
    assert.deepEqual(await update.json(), { entity: 'event', id: secret.id, action: 'update' });
    assert(JSON.stringify(await readDays('lepidEyeSession=test')).includes('modified'));
    const remove = await write('lepidEyeSession=test', origin, { id: secret.id, action: 'delete', payload: undefined });
    assert.equal(remove.status, 200);
    assert(!JSON.stringify(await readDays('lepidEyeSession=test')).includes('modified'));
    assert.equal(db.prepare("SELECT count(*) FROM lepid_eye_plan_nodes WHERE plan_id = ?").pluck().get(plan.id), 0);
  } finally { db.close(); process.chdir(cwd); fs.rmSync(directory, { recursive: true, force: true }); }
});

test('visibility uses the same permission rule for events and plans', () => {
  const { sanitizeEventForMode, sanitizePlanForMode, getPermissionMatrix } = require('../.server-build/server/project/lepid-eye/visibility');
  for (const [mode, rank] of Object.entries({ low: 0, medium: 1, high: 2, creator: 3 })) {
    for (let level = 0; level <= 3; level++) {
      const value = { ...event, permission_level: level, note: '备注' };
      const hidden = Math.max(0, level - rank);
      for (const transform of [sanitizeEventForMode, sanitizePlanForMode]) {
        const result = transform(value, mode);
        assert.equal(result.displayTaskName === value.task_name, hidden === 0);
        assert.equal(result.displayMajor === value.major_category, hidden < 3);
      }
      assert.equal(getPermissionMatrix(mode).length, 4);
    }
  }
});

test('donut renders complete circles, large slices and empty input without degenerate geometry', () => {
  const { buildDonutSegmentPath, buildPieGeometry } = require('../.server-build/client/project/LepidEye/model/pieGeometry');
  for (const segments of [[{ value: 100 }], [{ value: 75 }, { value: 25 }], [{ value: 100 }, { value: 0 }]]) {
    const geometry = buildPieGeometry(segments);
    for (const segment of geometry) {
      const path = buildDonutSegmentPath(124, 94, 108, 74, 58, 40, segment.startAngle, segment.endAngle);
      assert.equal((path.match(/A /g) || []).length, 4);
      assert.ok(!/NaN|Infinity/.test(path));
    }
    assert.ok(geometry.some(segment => segment.visibleOuterRanges.length));
  }
  assert.deepEqual(buildPieGeometry([]), []);
  assert.deepEqual(buildPieGeometry([{ value: 0 }]), []);
});

test('cross-midnight occurrences are clipped at both ends of the visible timeline', () => {
  const span = { ...event, repeat_type: 'none', start_at: '2026-11-17 23:30:00', end_at: '2026-11-20 00:15:00' };
  const days = timelineDays([span], Date.parse('2026-11-18T00:00:00Z'), 2);
  assert.deepEqual(days.flatMap((d,i) => d.tasks.map(t => [i, t.startMinuteInDay, t.endMinuteInDay])), [[0, 0, 1440], [1, 0, 1440]]);
});

test('editing a plan preserves the order and progress of nodes on the same date', () => {
  const { createRecordDraft, recordPayload } = require('../.server-build/client/project/LepidEye/model/recordDraft');
  const { collectCategoryOptions } = require('../.server-build/client/project/LepidEye/model/selectors');
  const { trackSegments } = require('../.server-build/server/project/lepid-eye/queries');
  const record = { major_category: '工作', minor_category: '开发', task_name: '发版', start_date: '2026-11-18',
    nodes: ['active', 'primary'].map((status, i) => ({
      node_date: '2026-11-18', title: status, status, progress_value: i * 40, sort_order: i, note: '',
    })) };
  const draft = createRecordDraft('plan', record, collectCategoryOptions([record]), [], 0);
  assert.deepEqual(recordPayload('plan', draft).nodes, record.nodes);
  const segments = trackSegments(record, record.nodes, '2026-11-20');
  assert.deepEqual(segments.map(s => [s.status, s.progress]), [['primary', 40]]);
});
