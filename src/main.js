import { compareRuns } from './core/compare.js';
import { analyzeHistory } from './core/history.js';
import { mountApp } from './ui/app.js';
import { fetchRun } from './github/client.js';
import { findHistoricalSuccessfulRuns, findPreviousSuccessfulRun } from './github/previous.js';
import { importSnapshot } from './github/snapshot.js';
import { createDemo, createHistoryDemo } from './samples/demo.js';
import { renderReport, downloadFile } from './io/report.js';
import { renderMarkdownSummary } from './io/markdown.js';

let result = null;
let requestNumber = 0;
let activeController;

async function compare(load) {
  const currentRequest = ++requestNumber;
  activeController?.abort();
  const controller = new AbortController();
  activeController = controller;
  ui.setError(null);
  ui.setLoading(true);
  // Never leave an older result available for export after a failed new request.
  result = null;
  ui.setResult(null);
  try {
    const [baseline, candidate, resolvedUrls] = await load(controller.signal);
    if (currentRequest !== requestNumber) return;
    if (resolvedUrls) ui.setResolvedUrls(resolvedUrls);
    result = compareRuns(baseline, candidate);
    ui.setResult(result);
  } catch (error) {
    if (currentRequest === requestNumber) {
      controller.abort();
      ui.setError(error instanceof Error ? error.message : 'Comparison failed. Please try again.');
    }
  } finally {
    if (currentRequest === requestNumber) ui.setLoading(false);
  }
}

async function compareHistory(load) {
  const currentRequest = ++requestNumber;
  activeController?.abort();
  const controller = new AbortController();
  activeController = controller;
  result = null;
  ui.setError(null);
  ui.setHistoryResult(null);
  ui.setLoading(true);
  try {
    const { candidate, baselines, branch, excludedReruns } = await load(controller.signal);
    if (currentRequest !== requestNumber) return;
    ui.setHistoryResult(analyzeHistory(candidate, baselines, { branch, excludedReruns }));
  } catch (error) {
    if (currentRequest === requestNumber) {
      controller.abort();
      ui.setError(error instanceof Error ? error.message : 'Could not analyze run history.');
    }
  } finally {
    if (currentRequest === requestNumber) ui.setLoading(false);
  }
}

const ui = mountApp(document.querySelector('#app'), {
  onCompare: ({ baselineUrl, candidateUrl }) => compare(signal => Promise.all([
    fetchRun(baselineUrl, { signal }), fetchRun(candidateUrl, { signal })
  ])),
  onComparePrevious: ({ candidateUrl }) => compare(async signal => {
    const resolvedUrls = await findPreviousSuccessfulRun(candidateUrl, { signal });
    const snapshots = await Promise.all([
      fetchRun(resolvedUrls.baselineUrl, { signal }),
      fetchRun(resolvedUrls.candidateUrl, { signal })
    ]);
    return [...snapshots, resolvedUrls];
  }),
  onCompareHistory: ({ candidateUrl }) => compareHistory(async signal => {
    const found = await findHistoricalSuccessfulRuns(candidateUrl, { signal });
    const candidate = await fetchRun(found.candidateUrl, { signal });
    const baselines = [];
    for (const url of found.baselineUrls) baselines.push(await fetchRun(url, { signal }));
    return { ...found, candidate, baselines };
  }),
  onHistoryDemo: () => compareHistory(() => createHistoryDemo()),
  onDemo: () => compare(() => {
    const { baseline, candidate } = createDemo();
    return [baseline, candidate];
  }),
  onImport: ({ baselineFile, candidateFile }) => compare(() => Promise.all([
    importSnapshot(baselineFile), importSnapshot(candidateFile)
  ])),
  onExport: () => {
    try { downloadFile(renderReport(result), 'rundiff-report.html'); }
    catch (error) { ui.setError(error.message); }
  },
  onCopyMarkdown: () => renderMarkdownSummary(result)
});
