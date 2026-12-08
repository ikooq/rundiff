import test from 'node:test';
import assert from 'node:assert/strict';
import { mountApp } from '../../src/ui/app.js';

function createMockElement(tagName) {
  const attrs = new Map();
  const listeners = new Map();
  const classSet = new Set();
  const el = {
    tagName: tagName.toUpperCase(),
    id: '',
    type: '',
    value: '',
    textContent: '',
    hidden: false,
    disabled: false,
    files: [],
    children: [],
    classList: {
      add: (...names) => names.forEach((n) => classSet.add(n)),
      remove: (...names) => names.forEach((n) => classSet.delete(n)),
      toggle: (name, force) => {
        if (force === undefined) {
          if (classSet.has(name)) classSet.delete(name);
          else classSet.add(name);
        } else if (force) classSet.add(name);
        else classSet.delete(name);
      },
      contains: (name) => classSet.has(name),
    },
    set className(val) {
      classSet.clear();
      String(val).split(/\s+/).filter(Boolean).forEach((n) => classSet.add(n));
    },
    get className() {
      return [...classSet].join(' ');
    },
    setAttribute: (k, v) => attrs.set(k, String(v)),
    getAttribute: (k) => attrs.get(k) ?? null,
    removeAttribute: (k) => attrs.delete(k),
    append: (...nodes) => {
      for (const n of nodes) {
        if (n && typeof n === 'object') el.children.push(n);
      }
    },
    replaceChildren: (...nodes) => {
      el.children = [];
      el.append(...nodes);
    },
    addEventListener: (type, fn) => {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    dispatchEvent: (event) => {
      const results = [];
      for (const fn of listeners.get(event.type) ?? []) {
        results.push(fn(event));
      }
      return results;
    },
    click: () => el.dispatchEvent({ type: 'click', target: el, preventDefault() {} }),
    querySelector: () => createMockElement('p'),
    focus: () => {},
  };
  return el;
}

function findAll(root, predicate, out = []) {
  if (!root || typeof root !== 'object') return out;
  if (predicate(root)) out.push(root);
  for (const child of root.children ?? []) {
    findAll(child, predicate, out);
  }
  return out;
}

const SAMPLE_COMPARISON = {
  baseline: {
    repository: 'o/r',
    workflowName: 'CI',
    runId: 1,
    attempt: 1,
    status: 'completed',
    conclusion: 'success',
    url: 'https://github.com/o/r/actions/runs/1',
    jobs: [],
  },
  candidate: {
    repository: 'o/r',
    workflowName: 'CI',
    runId: 2,
    attempt: 1,
    status: 'completed',
    conclusion: 'success',
    url: 'https://github.com/o/r/actions/runs/2',
    jobs: [],
  },
  warnings: [],
  summary: { baselineDurationMs: 1000, candidateDurationMs: 2000, deltaMs: 1000, deltaPercent: 100 },
  jobs: [],
};

test('Copy Markdown summary button enables on result, copies via clipboard, and falls back on rejection', async () => {
  const prevDocument = globalThis.document;
  const prevNavigator = globalThis.navigator;
  globalThis.document = {
    createElement: (tag) => createMockElement(tag),
    createTextNode: (text) => ({ nodeType: 3, textContent: text }),
  };

  let copiedText = null;
  let shouldReject = false;
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      clipboard: {
        writeText: async (text) => {
          if (shouldReject) throw new Error('Clipboard denied');
          copiedText = text;
        },
      },
    },
  });

  try {
    const root = createMockElement('main');
    let callbackCalls = 0;
    const ui = mountApp(root, {
      onCopyMarkdown: () => {
        callbackCalls += 1;
        return '## RunDiff Summary\n- Baseline: 1s\n- Candidate: 2s';
      },
    });

    const mdBtn = findAll(root, (n) => n.tagName === 'BUTTON' && n.textContent === 'Copy Markdown summary')[0];
    const fallbackBox = findAll(root, (n) => n.className === 'markdown-fallback')[0];
    const fallbackTextarea = findAll(root, (n) => n.tagName === 'TEXTAREA')[0];
    const formStatus = findAll(root, (n) => n.getAttribute('role') === 'alert')[0];

    assert.equal(mdBtn.disabled, true);
    assert.equal(fallbackBox.hidden, true);

    ui.setResult(SAMPLE_COMPARISON);
    assert.equal(mdBtn.disabled, false);

    // 1. Successful clipboard copy
    await Promise.all(mdBtn.click());
    assert.equal(callbackCalls, 1);
    assert.equal(copiedText, '## RunDiff Summary\n- Baseline: 1s\n- Candidate: 2s');
    assert.equal(formStatus.textContent, 'Markdown summary copied to clipboard.');
    assert.equal(fallbackBox.hidden, true);

    // 2. Clipboard rejection -> manual fallback textarea shown
    shouldReject = true;
    await Promise.all(mdBtn.click());
    assert.equal(callbackCalls, 2);
    assert.equal(fallbackBox.hidden, false);
    assert.equal(fallbackTextarea.value, '## RunDiff Summary\n- Baseline: 1s\n- Candidate: 2s');
    assert.equal(formStatus.textContent, 'Clipboard unavailable. Copy the Markdown summary below manually.');

    const previousMode = findAll(root, (n) => n.tagName === 'BUTTON' && n.textContent === 'Previous successful run')[0];
    previousMode.click();
    assert.equal(fallbackBox.hidden, true);
    assert.equal(fallbackTextarea.value, '');
    assert.equal(mdBtn.disabled, true);

    ui.setResult(SAMPLE_COMPARISON);
    await Promise.all(mdBtn.click());
    assert.equal(fallbackBox.hidden, false);

    // 3. Clearing stale fallback on error / loading / null result
    ui.setError('Network error');
    assert.equal(fallbackBox.hidden, true);
    assert.equal(fallbackTextarea.value, '');

    ui.setResult(null);
    assert.equal(mdBtn.disabled, true);

    ui.destroy();
  } finally {
    globalThis.document = prevDocument;
    if (prevNavigator === undefined) {
      delete globalThis.navigator;
    } else {
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: prevNavigator });
    }
  }
});
