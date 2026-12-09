import { performance } from 'node:perf_hooks';
import { findHistoricalSuccessfulRuns } from '../src/github/previous.js';
import { fetchRun } from '../src/github/client.js';
import { analyzeHistory } from '../src/core/history.js';

const candidateUrl = process.argv[2];
if (!candidateUrl) {
  console.error('Usage: npm run measure:history -- PUBLIC_GITHUB_RUN_URL');
  process.exitCode = 2;
} else {
  let requests = 0;
  const fetchImpl = async (...args) => {
    requests++;
    return fetch(...args);
  };
  const started = performance.now();
  try {
    const found = await findHistoricalSuccessfulRuns(candidateUrl, { fetchImpl });
    const candidate = await fetchRun(found.candidateUrl, { fetchImpl, runMetadata: found.candidateRun });
    const baselines = [];
    for (let index = 0; index < found.baselineUrls.length; index += 2) {
      baselines.push(...await Promise.all(found.baselineUrls.slice(index, index + 2).map((url) => fetchRun(url, { fetchImpl }))));
    }
    const result = analyzeHistory(candidate, baselines, found);
    console.log(JSON.stringify({ requests, elapsedMs: Math.round(performance.now() - started),
      baselineCount: result.discoveredCount, timedCount: result.sampleCount,
      candidateConclusion: candidate.conclusion, deltaMs: result.deltaMs }));
  } catch (error) {
    console.error(JSON.stringify({ requests, elapsedMs: Math.round(performance.now() - started),
      error: error instanceof Error ? error.message : String(error) }));
    process.exitCode = 1;
  }
}
