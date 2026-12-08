import { compareRuns } from './core/compare.js';
import { mountApp } from './ui/app.js';
import { fetchRun } from './github/client.js';
import { findPreviousSuccessfulRun } from './github/previous.js';
import { importSnapshot } from './github/snapshot.js';
import { createDemo } from './samples/demo.js';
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
