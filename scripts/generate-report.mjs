import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, basename, dirname } from 'node:path'

const RESULTS_PATH = resolve('test-results/results.json')
const REPORTS_DIR = resolve('reports')

if (!existsSync(RESULTS_PATH)) {
  console.error('No test results found. Run "yarn test:e2e" first.')
  process.exit(1)
}

const results = JSON.parse(readFileSync(RESULTS_PATH, 'utf-8'))

function formatTimestamp(iso) {
  const d = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`
}

function deriveSuiteName(suites) {
  if (suites.length === 1) {
    const file = suites[0].title
    return basename(file, '.spec.ts').replace(/\./g, '-')
  }
  const firstFile = suites[0]?.file ?? suites[0]?.title ?? 'tests'
  return basename(dirname(firstFile)) || 'tests'
}

function collectTests(suites) {
  const tests = []
  for (const suite of suites) {
    for (const inner of suite.suites ?? []) {
      for (const spec of inner.specs ?? []) {
        for (const result of spec.tests ?? []) {
          tests.push({
            suite: inner.title,
            name: spec.title,
            status: result.status,
            duration: result.results?.[0]?.duration ?? 0,
            error: result.results?.[0]?.error?.message ?? null,
          })
        }
      }
    }
    for (const spec of suite.specs ?? []) {
      for (const result of spec.tests ?? []) {
        tests.push({
          suite: suite.title,
          name: spec.title,
          status: result.status,
          duration: result.results?.[0]?.duration ?? 0,
          error: result.results?.[0]?.error?.message ?? null,
        })
      }
    }
  }
  return tests
}

const suites = results.suites ?? []
const tests = collectTests(suites)
const suiteName = deriveSuiteName(suites)
const timestamp = formatTimestamp(results.stats?.startTime ?? new Date().toISOString())
const fileName = `${suiteName}_${timestamp}.html`

const passed = tests.filter((t) => t.status === 'expected').length
const failed = tests.filter((t) => t.status === 'unexpected').length
const skipped = tests.filter((t) => t.status === 'skipped').length
const total = tests.length
const totalDuration = tests.reduce((sum, t) => sum + t.duration, 0)
const overallStatus = failed > 0 ? 'FAILED' : 'PASSED'

function statusIcon(status) {
  if (status === 'expected') return '✅'
  if (status === 'unexpected') return '❌'
  return '⏭️'
}

function statusClass(status) {
  if (status === 'expected') return 'pass'
  if (status === 'unexpected') return 'fail'
  return 'skip'
}

function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Test Report – ${escapeHtml(suiteName)}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      background: #0f172a;
      color: #e2e8f0;
      padding: 2rem;
      line-height: 1.6;
    }
    .container { max-width: 900px; margin: 0 auto; }
    header {
      background: linear-gradient(135deg, #1e293b 0%, #334155 100%);
      border-radius: 12px;
      padding: 2rem;
      margin-bottom: 1.5rem;
      border: 1px solid #475569;
    }
    header h1 { font-size: 1.5rem; color: #f8fafc; margin-bottom: 0.5rem; }
    header .timestamp { color: #94a3b8; font-size: 0.875rem; }
    .summary {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 1rem;
      margin-bottom: 1.5rem;
    }
    .summary-card {
      background: #1e293b;
      border-radius: 10px;
      padding: 1.25rem;
      text-align: center;
      border: 1px solid #334155;
    }
    .summary-card .value { font-size: 2rem; font-weight: 700; }
    .summary-card .label { font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: #94a3b8; margin-top: 0.25rem; }
    .value.pass { color: #4ade80; }
    .value.fail { color: #f87171; }
    .value.skip { color: #fbbf24; }
    .value.total { color: #60a5fa; }
    .value.time { color: #c084fc; }
    .badge {
      display: inline-block;
      padding: 0.25rem 0.75rem;
      border-radius: 9999px;
      font-size: 0.75rem;
      font-weight: 700;
      letter-spacing: 0.05em;
    }
    .badge.pass-bg { background: #166534; color: #4ade80; }
    .badge.fail-bg { background: #7f1d1d; color: #f87171; }
    table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      background: #1e293b;
      border-radius: 10px;
      overflow: hidden;
      border: 1px solid #334155;
    }
    th {
      background: #334155;
      padding: 0.75rem 1rem;
      text-align: left;
      font-size: 0.75rem;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: #94a3b8;
    }
    td { padding: 0.75rem 1rem; border-top: 1px solid #334155; }
    tr:hover td { background: #273549; }
    .test-name { font-weight: 500; }
    .suite-name { color: #94a3b8; font-size: 0.8rem; }
    .duration { color: #94a3b8; font-size: 0.875rem; }
    .error-row td {
      background: #2a1215;
      border-top: none;
      padding: 0.5rem 1rem 0.75rem 3rem;
    }
    .error-msg {
      font-family: 'Fira Code', 'Cascadia Code', monospace;
      font-size: 0.8rem;
      color: #fca5a5;
      white-space: pre-wrap;
      word-break: break-word;
    }
    footer {
      text-align: center;
      margin-top: 2rem;
      color: #475569;
      font-size: 0.75rem;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>📊 ${escapeHtml(suiteName)} <span class="badge ${overallStatus === 'PASSED' ? 'pass-bg' : 'fail-bg'}">${overallStatus}</span></h1>
      <div class="timestamp">🕐 ${timestamp.replace('_', ' ').replace(/-/g, ':').replace('::', '-').replace(/(\\d{4}):(\\d{2}):(\\d{2})/, '$1-$2-$3')}</div>
    </header>

    <div class="summary">
      <div class="summary-card"><div class="value total">${total}</div><div class="label">Total</div></div>
      <div class="summary-card"><div class="value pass">${passed}</div><div class="label">Passed</div></div>
      <div class="summary-card"><div class="value fail">${failed}</div><div class="label">Failed</div></div>
      <div class="summary-card"><div class="value skip">${skipped}</div><div class="label">Skipped</div></div>
      <div class="summary-card"><div class="value time">${(totalDuration / 1000).toFixed(2)}s</div><div class="label">Duration</div></div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:40px"></th>
          <th>Test</th>
          <th style="width:100px">Duration</th>
        </tr>
      </thead>
      <tbody>
${tests
  .map(
    (t) => `        <tr>
          <td>${statusIcon(t.status)}</td>
          <td><div class="test-name">${escapeHtml(t.name)}</div><div class="suite-name">${escapeHtml(t.suite)}</div></td>
          <td class="duration">${t.duration}ms</td>
        </tr>${
      t.error
        ? `\n        <tr class="error-row"><td colspan="3"><div class="error-msg">${escapeHtml(t.error)}</div></td></tr>`
        : ''
    }`
  )
  .join('\n')}
      </tbody>
    </table>

    <footer>Generated by QA Workshop Report Generator</footer>
  </div>
</body>
</html>`

const outputPath = resolve(REPORTS_DIR, fileName)
writeFileSync(outputPath, html, 'utf-8')
console.log(`\n📊 Report generated: reports/${fileName}\n`)
