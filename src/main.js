import { compareRuns } from './core/compare.js';
import { analyzeHistory } from './core/history.js';
import { mountApp } from './ui/app.js';
import { fetchRun } from './github/client.js';
import { findHistoricalSuccessfulRuns, findPreviousSuccessfulRun } from './github/previous.js';
import { importSnapshot } from './github/snapshot.js';
import { createDemo, createHistoryDemo } from './samples/demo.js';
import { renderReport, renderHistoryReport, downloadFile } from './io/report.js';
import { renderHistoryMarkdownSummary, renderMarkdownSummary } from './io/markdown.js';

let result = null;
let historyResult = null;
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
  historyResult = null;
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
  historyResult = null;
  ui.setError(null);
  ui.setHistoryResult(null);
  ui.setLoading(true);
  try {
    const { candidate, baselines, branch, excludedReruns } = await load(controller.signal);
    if (currentRequest !== requestNumber) return;
    historyResult = analyzeHistory(candidate, baselines, { branch, excludedReruns });
    ui.setHistoryResult(historyResult);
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
    const candidate = await fetchRun(found.candidateUrl, { signal, runMetadata: found.candidateRun });
    const baselines = [];
    for (let index = 0; index < found.baselineUrls.length; index += 2) {
      baselines.push(...await Promise.all(found.baselineUrls.slice(index, index + 2).map((url) => fetchRun(url, { signal }))));
    }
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
    try { downloadFile(historyResult ? renderHistoryReport(historyResult) : renderReport(result), 'rundiff-report.html'); }
    catch (error) { ui.setError(error.message); }
  },
  onCopyMarkdown: () => historyResult ? renderHistoryMarkdownSummary(historyResult) : renderMarkdownSummary(result)
});
