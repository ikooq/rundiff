import { writeFile } from 'node:fs/promises';
import { fetchRun } from '../src/github/client.js';

const [url, output] = process.argv.slice(2);
if (!url || !output || process.argv.length !== 4) {
  console.error('Usage: npm run snapshot -- RUN_URL OUTPUT.json');
  process.exitCode = 1;
} else {
  const snapshot = await fetchRun(url, { signal: AbortSignal.timeout(60000) });
  // Refuse accidental replacement of an existing file.
  await writeFile(output, `${JSON.stringify(snapshot, null, 2)}\n`, { flag: 'wx' });
  console.log(`Saved ${snapshot.jobs.length} jobs from attempt ${snapshot.attempt} to ${output}`);
}
