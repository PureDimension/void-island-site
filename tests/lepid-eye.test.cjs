const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const originalLoader = require.extensions['.js'];
require.extensions['.js'] = (module, filename) => {
  if (filename.startsWith(path.join(root, 'client/project/LepidEye/model'))) {
    module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
  } else originalLoader(module, filename);
};
const { expandTimelineEvents } = require('../client/project/LepidEye/model/timeline');
const { buildStatsForRange } = require('../client/project/LepidEye/model/statistics');
const { forEachOccurrence } = require('../client/project/LepidEye/model/occurrences');
const event = { id: 1, major_category: '工作', minor_category: '开发', task_name: '测试', start_at: '2026-11-18 10:00:00', end_at: '2026-11-18 11:00:00', repeat_type: 'daily', repeat_until: '2026-11-19', nature: 'core', permission_level: 0, displayMajor: '工作', displayMinor: '开发', displayTaskName: '测试' };

test('recurrence includes cutoff day; timeline and statistics share occurrences', () => {
  const start = new Date('2026-11-18T00:00:00'), end = new Date('2026-11-20T00:00:00');
  const dates = []; forEachOccurrence(event, start, end, value => dates.push(value.getDate()));
  assert.deepEqual(dates, [18, 19]);
  const cards = expandTimelineEvents([event], start, end, 0);
  assert.equal(cards.length, 2);
  const stats = buildStatsForRange([event], [], 2, end);
  assert.equal(stats.pieSegments.find(x => x.label === '工作').value, 4);
});

test('nested event replaces enclosing event for its duration', () => {
  const parent = { ...event, repeat_type: 'none', end_at: '2026-11-18 14:00:00' };
  const child = { ...parent, id: 2, displayMajor: '休息', start_at: '2026-11-18 11:00:00', end_at: '2026-11-18 12:00:00' };
  const stats = buildStatsForRange([parent, child], [], 1, new Date('2026-11-19T00:00:00'));
  assert.equal(stats.pieSegments.find(x => x.label === '工作').value, 13);
  assert.equal(stats.pieSegments.find(x => x.label === '休息').value, 4);
});

test('isolated database supports event/plan CRUD and rejects unauthorized requests', async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'lepid-refactor-'));
  const cwd = process.cwd();
  process.chdir(directory);
  const { db } = require('../server/lepidEye/database');
  try {
    const repository = require('../server/lepidEye/repository');
    const initial = repository.getLepidEyeBootstrap({});
    assert.deepEqual(initial.events, []);
    const added = repository.addLepidEyeRecord({ entity: 'event', payload: event });
    repository.mutateLepidEyeRecord({ entity: 'event', action: 'update', id: added.id, payload: { task_name: '更新' } });
    assert.equal(repository.getLepidEyeBootstrap({}).events[0].task_name, '更新');
    const plan = repository.addLepidEyeRecord({ entity: 'plan', payload: { major_category: '工作', minor_category: '开发', task_name: '计划', start_date: '2026-11-18', nodes: [{ title: '开始', node_date: '2026-11-18', status: 'active', progress_value: 0 }] } });
    repository.mutateLepidEyeRecord({ entity: 'plan', action: 'update', id: plan.id, payload: { nodes: [{ title: '完成', node_date: '2026-11-18', status: 'done', progress_value: 100 }] } });
    assert.equal(repository.getLepidEyeBootstrap({}).plans[0].completed_at, '2026-11-18');
    const { handleRecordRequest } = require('../server/lepidEye/http');
    assert.equal((await handleRecordRequest(new Request('http://local', { method: 'POST', body: JSON.stringify({ key: 'invalid' }) }), 'add')).status, 401);
    repository.mutateLepidEyeRecord({ entity: 'plan', action: 'delete', id: plan.id, payload: {} });
    repository.mutateLepidEyeRecord({ entity: 'event', action: 'delete', id: added.id, payload: {} });
    assert.equal(repository.getLepidEyeBootstrap({}).planNodes.length, 0);
  } finally { db.close(); process.chdir(cwd); fs.rmSync(directory, { recursive: true, force: true }); }
});

test('visibility uses the same permission rule for events and plans', () => {
  const { sanitizeEventForMode, sanitizePlanForMode, getPermissionMatrix } = require('../client/project/LepidEye/model/visibility');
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
  const { buildDonutSegmentPath, buildPieGeometry } = require('../client/project/LepidEye/model/pieGeometry');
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
