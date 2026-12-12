// Summarises a Playwright JSON report: unexpected/flaky results, expected failures
// (known defects, test.fail) with their first error, and runtime annotations.
// Usage: node tests/tools/failures.mjs test-results/report.json [maxChars] [--notes] [--known]
import { readFileSync } from 'node:fs';

const file = process.argv[2] || 'test-results/report.json';
const max = Number(process.argv[3] || 1500);
const notes = process.argv.includes('--notes');
const known = process.argv.includes('--known');
const report = JSON.parse(readFileSync(file, 'utf8'));
// eslint-disable-next-line no-control-regex -- strips ANSI colour codes from reporter output
const strip = (s) => String(s || '').replace(/\x1b\[[0-9;]*m/g, '');
const counts = { expectedPass: 0, expectedFail: 0, unexpected: 0, flaky: 0, skipped: 0 };
const out = [];
const walk = (suite, trail) => {
  for (const s of suite.suites || []) walk(s, [...trail, s.title]);
  for (const spec of suite.specs || []) {
    for (const t of spec.tests) {
      const last = t.results[t.results.length - 1];
      const failMarked = t.expectedStatus === 'failed';
      const name = `[${t.projectName}] ${[...trail, spec.title].slice(1).join(' > ')}`;
      if (t.status === 'expected') counts[failMarked ? 'expectedFail' : 'expectedPass'] += 1;
      else counts[t.status] = (counts[t.status] || 0) + 1;
      const firstError = (last?.errors || []).map((e) => strip(e.message).split('\n').slice(0, 12).join('\n').slice(0, max))[0] || '';
      if (t.status === 'unexpected' || t.status === 'flaky') out.push(`## [${t.status}] ${name} (${last?.duration} ms)\n${firstError}`);
      else if (known && failMarked) {
        const why = [...(t.annotations || []), ...(last?.annotations || [])].find((a) => a.type === 'fail')?.description;
        out.push(`## [known] ${name}\n   ${why}\n   first error: ${firstError.split('\n').slice(0, 4).join(' | ')}`);
      }
      if (notes) for (const a of last?.annotations || []) if (a.type !== 'fail') out.push(`   note ${name} ${a.type}: ${String(a.description).slice(0, 900)}`);
    }
  }
};
walk(report, []);
console.log(out.join('\n'));
console.log('\nCOUNTS', JSON.stringify(counts), 'stats', JSON.stringify(report.stats));
