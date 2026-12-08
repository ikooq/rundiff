import { fetchRun } from '../src/github/client.js';
import { compareRuns } from '../src/core/compare.js';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { renderReport } from '../src/io/report.js';

const urls = process.argv.slice(2);
if (urls.length !== 2) {
  console.error('Usage: npm run smoke:live -- BASELINE_RUN_URL CANDIDATE_RUN_URL');
  process.exitCode = 1;
} else {
  const signal = AbortSignal.timeout(60000);
  const [baseline, candidate] = await Promise.all(urls.map(url => fetchRun(url, { signal })));
  const result = compareRuns(baseline, candidate);
  const target = fileURLToPath(new URL('../work/live/', import.meta.url));
  await mkdir(target, { recursive: true });
  await writeFile(`${target}/baseline.json`, JSON.stringify(baseline, null, 2));
  await writeFile(`${target}/candidate.json`, JSON.stringify(candidate, null, 2));
  await writeFile(`${target}/report.html`, renderReport(result));
  console.log(JSON.stringify({ baseline: baseline.runId, candidate: candidate.runId,
    baselineJobs: baseline.jobs.length, candidateJobs: candidate.jobs.length,
    comparedJobs: result.jobs.length, summary: result.summary, warnings: result.warnings }, null, 2));
}
