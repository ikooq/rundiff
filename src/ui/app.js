/**
 * Comparison interface. The host owns network, parsing, and export;
 * this module only renders and forwards user actions through callbacks.
 */

import { describeDelta, formatDuration, laneScale, summarizeChange } from "./format.js";
import { absentSide, describeChange, describeStatus, safeHttpUrl, statusText } from "./status.js";
import { defaultDirection, directionText, sortRows } from "./sort.js";
import { buildShareUrl, normalizePublicRunUrl, parseShareParams } from "./share.js";

let nextMountId = 1;

function appendNodes(node, child) {
  if (child == null || child === false) return;
  if (Array.isArray(child)) {
    for (const item of child) appendNodes(node, item);
    return;
  }
  node.append(child);
}

function h(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  if (props.className) node.className = props.className;
  if (props.id) node.id = props.id;
  if (props.type) {
    node.type = props.type;
    node.setAttribute("type", props.type);
  }
  if (props.value != null) node.value = props.value;
  if (props.disabled) node.disabled = true;
  if (props.hidden) node.hidden = true;
  if (props.attrs) {
    for (const [name, value] of Object.entries(props.attrs)) {
      if (value == null || value === false) continue;
      node.setAttribute(name, value === true ? "" : String(value));
    }
  }
  if (props.text != null) node.textContent = String(props.text);
  appendNodes(node, children);
  if (props.on) {
    for (const [type, fn] of Object.entries(props.on)) node.addEventListener(type, fn);
  }
  return node;
}

function chip(described, text) {
  return h("span", { className: `badge tone-${described.tone}` }, [
    h("span", { className: "mark", attrs: { "aria-hidden": "true" }, text: described.mark }),
    h("span", { className: "badge-text", text }),
  ]);
}

function eventElement(event) {
  const target = event.target;
  if (!target) return null;
  if (target.nodeType === 1) return target;
  return target.parentElement ?? target.parentNode ?? null;
}

function rowsOf(value) {
  if (!Array.isArray(value)) return [];
  return value.filter((row) => row && typeof row === "object");
}

function rowKey(row, index) {
  return typeof row.key === "string" && row.key ? row.key : `missing-key-${index}`;
}

function finiteNumber(value) {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function stepNumberText(row) {
  const baseline = finiteNumber(row.baseline?.number);
  const candidate = finiteNumber(row.candidate?.number);
  if (baseline == null && candidate == null) return "";
  if (baseline != null && candidate != null && baseline === candidate) return `Step ${baseline}`;
  if (baseline != null && candidate != null) {
    return `Baseline step ${baseline}, candidate step ${candidate}`;
  }
  if (baseline != null) return `Baseline step ${baseline}`;
  return `Candidate step ${candidate}`;
}

function stepControlText(count, open) {
  const noun = count === 1 ? "step" : "steps";
  return `${open ? "Hide" : "Show"} ${count} ${noun}`;
}

function parseRunUrl(value) {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return { ok: false, reason: "empty" };
  let url;
  try {
    url = new URL(raw);
  } catch {
    return { ok: false, reason: "invalid" };
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return { ok: false, reason: "protocol" };
  return { ok: true, raw };
}

function validateUrls(baselineValue, candidateValue) {
  const baseline = parseRunUrl(baselineValue);
  const candidate = parseRunUrl(candidateValue);
  if (!baseline.ok && baseline.reason === "empty" && !candidate.ok && candidate.reason === "empty") {
    return { ok: false, message: "Enter a baseline URL and a candidate URL.", invalid: ["baseline", "candidate"] };
  }
  if (!baseline.ok && baseline.reason === "empty") {
    return { ok: false, message: "Enter a baseline URL.", invalid: ["baseline"] };
  }
  if (!candidate.ok && candidate.reason === "empty") {
    return { ok: false, message: "Enter a candidate URL.", invalid: ["candidate"] };
  }
  if (!baseline.ok) {
    return {
      ok: false,
      message: "Enter a baseline URL that starts with http:// or https://.",
      invalid: ["baseline"],
    };
  }
  if (!candidate.ok) {
    return {
      ok: false,
      message: "Enter a candidate URL that starts with http:// or https://.",
      invalid: ["candidate"],
    };
  }
  return { ok: true, baselineUrl: baseline.raw, candidateUrl: candidate.raw, invalid: [] };
}

function validateCandidateUrl(candidateValue) {
  if (!candidateValue.trim()) {
    return { ok: false, message: "Enter a candidate URL.", invalid: ["candidate"] };
  }
  const candidateUrl = normalizePublicRunUrl(candidateValue);
  if (!candidateUrl) {
    return {
      ok: false,
      message: "Enter a valid public GitHub Actions run URL on github.com.",
      invalid: ["candidate"],
    };
  }
  return { ok: true, candidateUrl, invalid: [] };
}

function selectedFile(input) {
  const list = input?.files;
  if (!list || list.length < 1) return null;
  return list[0] ?? null;
}

function fileCaption(file) {
  return file && typeof file.name === "string" && file.name ? file.name : "No file selected";
}

function displayText(value) {
  if (value == null || value === "") return "Unknown";
  return String(value);
}

function renderUrl(value) {
  const raw = typeof value === "string" ? value : "";
  if (!raw.trim()) return h("span", { text: "Unknown" });
  const safe = safeHttpUrl(raw);
  if (!safe) return h("span", { className: "url-text", text: raw });
  return h("a", { className: "url-text" }, [
    h("span", { text: raw }),
    h("span", { className: "sr-only", text: " (opens in a new tab)" }),
  ]);
}

function linkUrl(node, value) {
  const safe = safeHttpUrl(value);
  if (!safe || node.tagName !== "A") return node;
  node.setAttribute("href", safe);
  node.setAttribute("rel", "noreferrer noopener");
  node.setAttribute("target", "_blank");
  return node;
}

function definition(term, valueNode) {
  return h("div", {}, [h("dt", { text: term }), h("dd", {}, [valueNode])]);
}

function renderRun(title, run) {
  const urlNode = renderUrl(run?.url);
  linkUrl(urlNode, run?.url);
  const conclusion = run ? statusText(run) : "Unknown";
  return h("article", { className: "run-card" }, [
    h("h3", { text: title }),
    h("dl", {}, [
      definition("Repository", h("span", { text: displayText(run?.repository) })),
      definition("Workflow", h("span", { text: displayText(run?.workflowName) })),
      definition("Run", h("span", { text: displayText(run?.runId) })),
      definition("Attempt", h("span", { text: displayText(run?.attempt) })),
      definition("Conclusion", h("span", { text: conclusion })),
      definition("URL", urlNode),
    ]),
  ]);
}

export function mountApp(root, callbacks = {}) {
  if (!root || typeof root.append !== "function") {
    throw new Error("mountApp requires a DOM element.");
  }
  const uid = `rd${nextMountId++}`;
  const onCompare = typeof callbacks.onCompare === "function" ? callbacks.onCompare : null;
  const onComparePrevious = typeof callbacks.onComparePrevious === "function" ? callbacks.onComparePrevious : null;
  const onDemo = typeof callbacks.onDemo === "function" ? callbacks.onDemo : null;
  const onImport = typeof callbacks.onImport === "function" ? callbacks.onImport : null;
  const onExport = typeof callbacks.onExport === "function" ? callbacks.onExport : null;
  const onCopyMarkdown = typeof callbacks.onCopyMarkdown === "function" ? callbacks.onCopyMarkdown : null;
  const controller = new AbortController();
  const listen = (node, type, fn) => node.addEventListener(type, fn, { signal: controller.signal });

  const state = {
    destroyed: false,
    loading: false,
    error: null,
    comparison: null,
    sortMode: "source",
    sortDir: "asc",
    expanded: new Set(),
    mode: "pair",
  };
  const panels = new Map();
  let seq = 0;
  const nid = (prefix) => `${uid}-${prefix}-${++seq}`;

  root.classList.add("shell");
  root.replaceChildren();

  const baselineUrl = h("input", {
    id: `${uid}-baseline-url`,
    type: "url",
    attrs: {
      name: "baselineUrl",
      inputmode: "url",
      autocomplete: "off",
      spellcheck: "false",
      placeholder: "https://github.com/owner/repo/actions/runs/123",
      required: true,
      "aria-describedby": `${uid}-form-status`,
    },
  });
  const candidateUrl = h("input", {
    id: `${uid}-candidate-url`,
    type: "url",
    attrs: {
      name: "candidateUrl",
      inputmode: "url",
      autocomplete: "off",
      spellcheck: "false",
      placeholder: "https://github.com/owner/repo/actions/runs/456",
      required: true,
      "aria-describedby": `${uid}-form-status`,
    },
  });
  const baselineFile = h("input", {
    id: `${uid}-baseline-file`,
    type: "file",
    attrs: { accept: ".json,application/json", "aria-describedby": `${uid}-form-status` },
  });
  const candidateFile = h("input", {
    id: `${uid}-candidate-file`,
    type: "file",
    attrs: { accept: ".json,application/json", "aria-describedby": `${uid}-form-status` },
  });
  const baselineFileName = h("p", { className: "file-name", text: "No file selected" });
  const candidateFileName = h("p", { className: "file-name", text: "No file selected" });
  const compareButton = h("button", { className: "primary", type: "submit", text: "Compare runs" });
  const demoButton = h("button", { className: "secondary", type: "button", text: "Try example" });
  const importButton = h("button", { className: "secondary", type: "button", text: "Import JSON" });
  const exportButton = h("button", {
    className: "secondary export-action",
    type: "button",
    text: "Export report",
    disabled: true,
    attrs: { "aria-describedby": `${uid}-export-hint` },
  });
  const markdownButton = h("button", {
    className: "secondary",
    type: "button",
    text: "Copy Markdown summary",
    disabled: true,
  });
  const markdownFallbackText = h("textarea", {
    id: `${uid}-markdown-fallback`,
    className: "markdown-fallback-text",
    attrs: { readonly: true, rows: "6", "aria-label": "Markdown summary for manual copy" },
  });
  const markdownFallback = h("div", { className: "markdown-fallback" }, [
    h("label", { attrs: { for: markdownFallbackText.id }, text: "Markdown summary (copy manually)" }),
    markdownFallbackText,
  ]);
  markdownFallback.hidden = true;
  const shareButton = h("button", {
    className: "secondary",
    type: "button",
    text: "Copy share link",
    disabled: true,
  });
  const formStatus = h("p", { id: `${uid}-form-status`, className: "form-status", attrs: { role: "alert" } });
  const exportHint = h("p", {
    id: `${uid}-export-hint`,
    className: "hint",
    text: "Export is available after a comparison is shown.",
  });
  const pairModeButton = h("button", {
    className: "secondary mode-btn",
    type: "button",
    text: "Compare two runs",
    attrs: { "aria-pressed": "true" },
  });
  const previousModeButton = h("button", {
    className: "secondary mode-btn",
    type: "button",
    text: "Previous successful run",
    attrs: { "aria-pressed": "false" },
  });
  const modeHint = h("p", {
    className: "hint",
    text: "Finds the previous successful run of the same workflow and branch. Timing differences are observations, not proof of a root cause.",
  });
  modeHint.hidden = true;
  const baselineGroup = h("div", { className: "run-input" }, [
    h("label", { attrs: { for: baselineUrl.id }, text: "Baseline URL" }),
    baselineUrl,
  ]);
  const form = h("form", { className: "compare-form", attrs: { novalidate: true } }, [
    h("fieldset", {}, [
      h("legend", { text: "Runs to compare" }),
      h("div", { className: "mode-toggle", attrs: { role: "group", "aria-label": "Comparison mode" } }, [
        pairModeButton,
        previousModeButton,
      ]),
      modeHint,
      h("div", { className: "pair" }, [
        baselineGroup,
        h("div", { className: "run-input" }, [
          h("label", { attrs: { for: candidateUrl.id }, text: "Candidate URL" }),
          candidateUrl,
        ]),
      ]),
      h("div", { className: "actions" }, [compareButton, demoButton, shareButton, markdownButton, exportButton]),
      exportHint,
      markdownFallback,
      h("details", { className: "import-panel" }, [
        h("summary", { text: "Compare local JSON files" }),
        h("div", { className: "pair" }, [
          h("div", {}, [h("label", { attrs: { for: baselineFile.id }, text: "Baseline JSON" }), baselineFile, baselineFileName]),
          h("div", {}, [h("label", { attrs: { for: candidateFile.id }, text: "Candidate JSON" }), candidateFile, candidateFileName]),
        ]),
        importButton,
        h("p", { className: "hint", text: "RunDiff snapshots, up to 10 MiB each. Files stay in your browser." }),
      ]),
      formStatus,
    ]),
  ]);

  const loadStatus = h("p", { className: "loading", attrs: { role: "status" } });
  const errorBanner = h("div", { className: "banner-error", hidden: true }, [
    h("p", { className: "banner-title" }, [
      h("span", { className: "mark", attrs: { "aria-hidden": "true" }, text: "✕" }),
      h("span", { text: " Could not compare" }),
    ]),
    h("p", { className: "banner-body" }),
  ]);
  const outcome = h("p", { className: "outcome", attrs: { role: "status" } });
  const results = h("div", { className: "results" });

  root.append(
    h("header", { className: "mast" }, [
      h("h1", { text: "See where your CI slowed down." }),
      h("p", { text: "Compare two GitHub Actions runs and see which jobs and steps took longer." }),
    ]),
    form,
    loadStatus,
    errorBanner,
    outcome,
    results,
  );

  function setFormStatus(message, invalid = []) {
    formStatus.textContent = message ?? "";
    for (const input of [baselineUrl, candidateUrl]) input.removeAttribute("aria-invalid");
    if (invalid.includes("baseline")) baselineUrl.setAttribute("aria-invalid", "true");
    if (invalid.includes("candidate")) candidateUrl.setAttribute("aria-invalid", "true");
  }

  function refreshFileNames() {
    baselineFileName.textContent = fileCaption(selectedFile(baselineFile));
    candidateFileName.textContent = fileCaption(selectedFile(candidateFile));
  }

  function clearMarkdownFallback() {
    markdownFallbackText.value = "";
    markdownFallback.hidden = true;
  }

  function syncActions() {
    const busy = state.loading;
    const isPrevious = state.mode === "previous";
    pairModeButton.disabled = busy;
    previousModeButton.disabled = busy;
    pairModeButton.setAttribute("aria-pressed", isPrevious ? "false" : "true");
    previousModeButton.setAttribute("aria-pressed", isPrevious ? "true" : "false");
    baselineGroup.hidden = isPrevious;
    modeHint.hidden = !isPrevious;
    compareButton.textContent = isPrevious ? "Find & compare" : "Compare runs";
    compareButton.disabled = busy;
    demoButton.disabled = busy;
    importButton.disabled = busy;
    baselineUrl.disabled = busy;
    candidateUrl.disabled = busy;
    baselineFile.disabled = busy;
    candidateFile.disabled = busy;
    const canShare =
      typeof window !== "undefined" &&
      buildShareUrl(window.location.href, baselineUrl.value, candidateUrl.value) !== null;
    shareButton.disabled = busy || isPrevious || !canShare;
    markdownButton.disabled = busy || !state.comparison;
    exportButton.disabled = busy || !state.comparison;
    exportHint.textContent = state.comparison
      ? "Export uses the comparison currently on screen."
      : "Export is available after a comparison is shown.";
    root.setAttribute("aria-busy", busy ? "true" : "false");
    results.classList.toggle("is-loading", busy);
    loadStatus.textContent = busy ? "Comparing runs." : "";
  }

  function showError(message) {
    const body = errorBanner.querySelector(".banner-body");
    if (typeof message === "string" && message.trim()) {
      state.error = message;
      body.textContent = message;
      errorBanner.hidden = false;
      errorBanner.setAttribute("role", "alert");
      return;
    }
    state.error = null;
    body.textContent = "";
    errorBanner.hidden = true;
    errorBanner.removeAttribute("role");
  }

  function renderLane(side, row) {
    const item = row[side];
    const durationKey = side === "baseline" ? "baselineDurationMs" : "candidateDurationMs";
    const duration = row[durationKey];
    const scale = laneScale(row.baselineDurationMs, row.candidateDurationMs);
    const width = scale[side];
    const absent = item == null;
    const described = absent ? absentSide(row.change) : describeStatus(item);
    const copy = absent ? described.label : statusText(item);
    const track = h("span", {
      className: `track${absent ? " is-absent" : ""}${!absent && width == null ? " is-unknown" : ""}`,
      attrs: { "aria-hidden": "true" },
    });
    if (!absent && width != null) {
      const bar = h("span", {
        className: `bar bar-${side}${width === 0 ? " is-zero" : ""}`,
        attrs: { "data-side": side },
      });
      bar.style.width = width === 0 ? "3px" : `${width}%`;
      track.append(bar);
    }
    const time = h("span", {
      className: "lane-time",
      text: absent ? "—" : formatDuration(duration),
    });
    if (absent) time.setAttribute("aria-hidden", "true");
    return h("div", { className: `lane lane-${side}` }, [
      h("span", { className: "lane-label", text: side === "baseline" ? "Baseline" : "Candidate" }),
      chip(described, copy),
      track,
      time,
    ]);
  }

  function renderRow(row, index, kind) {
    const name = typeof row.name === "string" && row.name ? row.name : "Unnamed";
    const key = rowKey(row, index);
    const change = describeChange(row.change);
    const delta = describeDelta(row.deltaMs, row.deltaPercent);
    const steps = kind === "job" ? rowsOf(row.steps) : [];
    const open = kind === "job" && state.expanded.has(key);
    const nameId = nid(kind === "job" ? "job-name" : "step-name");
    const heading = h("h3", { id: nameId, className: kind === "job" ? "job-name" : "step-name", text: name });
    const badges = [chip(change, change.label)];
    if (row.statusChanged === true) badges.push(chip({ mark: "≠", tone: "changed" }, "Status changed"));
    const numberLine = kind === "step" ? stepNumberText(row) : "";
    const head = h("div", { className: "item-head" }, [
      heading,
      h("div", { className: "badges" }, badges),
      chip(delta, delta.text),
    ]);
    const lanes = h("div", { className: "lanes" }, [renderLane("baseline", row), renderLane("candidate", row)]);
    const main = [head];
    if (numberLine) main.push(h("p", { className: "step-number", text: numberLine }));
    main.push(lanes);

    if (kind === "step") return h("li", { className: "step" }, main);

    let control = null;
    let panel = null;
    if (steps.length > 0) {
      const panelId = nid("steps");
      control = h("button", {
        className: "job-toggle",
        type: "button",
        text: stepControlText(steps.length, open),
        attrs: {
          "aria-expanded": open ? "true" : "false",
          "aria-controls": panelId,
          "aria-describedby": nameId,
          "data-row-key": key,
          "data-step-count": String(steps.length),
        },
      });
      const sortedSteps = sortRows(steps, state.sortMode, state.sortDir);
      panel = h("div", { id: panelId, className: "steps", hidden: !open }, [
        h("ol", { attrs: { "aria-labelledby": nameId } }, sortedSteps.map((step, stepIndex) => renderRow(step, stepIndex, "step"))),
      ]);
      panels.set(panelId, panel);
    } else {
      main.push(h("p", { className: "no-steps", text: "No steps" }));
    }

    return h("li", { className: "job" }, [
      h("div", { className: "job-main" }, control ? [control, ...main] : main),
      panel,
    ]);
  }

  function renderJobs() {
    panels.clear();
    const list = results.querySelector(".jobs");
    if (!list || !state.comparison) return;
    const jobs = sortRows(rowsOf(state.comparison.jobs), state.sortMode, state.sortDir);
    const items = jobs.map((job, index) => {
      const rendered = renderRow(job, index, "job");
      return rendered;
    });
    list.replaceChildren(...items);
    const heading = results.querySelector(".jobs-heading");
    if (heading) {
      heading.textContent = jobs.length === 1 ? "1 job" : `${jobs.length} jobs`;
    }
    const emptyJobs = results.querySelector(".no-jobs");
    if (emptyJobs) emptyJobs.hidden = jobs.length !== 0;
    syncSortControls();
  }

  function syncSortControls() {
    const select = results.querySelector(".sort-mode");
    const button = results.querySelector(".sort-direction");
    if (select) select.value = state.sortMode;
    if (!button) return;
    const source = state.sortMode === "source";
    button.hidden = source;
    button.disabled = source;
    button.textContent = source ? "Source order" : directionText(state.sortMode, state.sortDir);
  }

  function renderResults() {
    panels.clear();
    outcome.replaceChildren();
    results.classList.toggle("is-loading", state.loading);
    if (!state.comparison) {
      results.replaceChildren(
        h("div", { className: "empty" }, [
          h("h2", { text: "No comparison yet" }),
          h("p", {
            text: "Paste two run URLs and compare them, try the built-in example, or import two JSON snapshots.",
          }),
        ]),
      );
      return;
    }

    const summary = summarizeChange(state.comparison.summary);
    outcome.append(
      h("span", { className: "mark", attrs: { "aria-hidden": "true" }, text: summary.mark }),
      h("span", { text: ` ${summary.sentence}` }),
    );
    outcome.setAttribute("data-tone", summary.tone);

    const warnings = Array.isArray(state.comparison.warnings)
      ? state.comparison.warnings.filter((warning) => typeof warning === "string" && warning.trim())
      : [];
    const jobs = rowsOf(state.comparison.jobs);
    const warningBlock = warnings.length
      ? h("section", { className: "section warnings", attrs: { "aria-labelledby": `${uid}-warnings` } }, [
          h("h2", { id: `${uid}-warnings`, text: warnings.length === 1 ? "1 warning" : `${warnings.length} warnings` }),
          h("ul", {}, warnings.map((warning) =>
            h("li", {}, [
              h("span", { className: "mark", attrs: { "aria-hidden": "true" }, text: "!" }),
              h("span", { className: "warning-text", text: warning }),
            ]),
          )),
        ])
      : null;

    results.replaceChildren(...[
      h("section", { className: "section summary", attrs: { "aria-labelledby": `${uid}-summary` } }, [
        h("h2", { id: `${uid}-summary`, text: "Wall-clock change" }),
        h("div", { className: "figures" }, [
          figure("Baseline", summary.baseline, "neutral", "•"),
          figure("Candidate", summary.candidate, "neutral", "•"),
          figure("Change", summary.change, summary.tone, summary.mark, summary.qualifier),
        ]),
        h("p", {
          className: "note",
          text: "These times are elapsed durations. Parallel jobs are not added together.",
        }),
      ]),
      warningBlock,
      h("section", { className: "section job-section", attrs: { "aria-labelledby": `${uid}-jobs` } }, [
        h("div", { className: "job-toolbar" }, [
          h("h2", { id: `${uid}-jobs`, className: "jobs-heading", text: "Jobs" }),
          h("div", { className: "sort-control" }, [
            h("label", { attrs: { for: `${uid}-sort` }, text: "Sort" }),
            h("select", { id: `${uid}-sort`, className: "sort-mode" }, [
              option("source", "Source order"),
              option("name", "Name"),
              option("delta", "Time change"),
              option("candidate", "Candidate duration"),
              option("baseline", "Baseline duration"),
              option("status", "Status changes"),
            ]),
            h("button", { className: "secondary sort-direction", type: "button", text: "Source order" }),
          ]),
        ]),
        h("ul", { className: "legend" }, [
          h("li", {}, [
            h("span", { className: "swatch swatch-baseline", attrs: { "aria-hidden": "true" } }),
            h("span", { text: "Striped bar: baseline duration" }),
          ]),
          h("li", {}, [
            h("span", { className: "swatch swatch-candidate", attrs: { "aria-hidden": "true" } }),
            h("span", { text: "Solid bar: candidate duration" }),
          ]),
          h("li", { text: "Bar length compares the two durations in that row." }),
        ]),
        h("p", {
          className: "key-hint",
          text: "When a job with steps is focused, Down and Up move between those jobs. Right shows the steps. Left or Escape hides them.",
        }),
        h("p", { className: "no-jobs", text: "No jobs in this comparison.", hidden: jobs.length !== 0 }),
        h("ol", { className: "jobs" }),
      ]),
      h("section", { className: "section runs", attrs: { "aria-labelledby": `${uid}-runs` } }, [
        h("h2", { id: `${uid}-runs`, text: "Runs" }),
        h("div", { className: "run-pair" }, [
          renderRun("Baseline", state.comparison.baseline),
          renderRun("Candidate", state.comparison.candidate),
        ]),
      ]),
    ].filter(Boolean));
    renderJobs();
  }

  function figure(label, value, tone, mark, qualifier) {
    const node = h("div", { className: `figure tone-${tone}` }, [
      h("span", { className: "figure-label" }, [
        h("span", { className: "mark", attrs: { "aria-hidden": "true" }, text: mark }),
        h("span", { text: ` ${label}` }),
      ]),
      h("strong", { text: value }),
      qualifier ? h("span", { className: "figure-note", text: qualifier }) : null,
    ]);
    return node;
  }

  function option(value, text) {
    const node = h("option", { value, text });
    node.value = value;
    return node;
  }

  function toggleJob(button) {
    const panelId = button.getAttribute("aria-controls");
    const panel = panels.get(panelId) ?? null;
    const key = button.getAttribute("data-row-key");
    if (!panel || !key) return;
    const count = Number(button.getAttribute("data-step-count")) || 0;
    const open = button.getAttribute("aria-expanded") !== "true";
    if (open) state.expanded.add(key);
    else state.expanded.delete(key);
    button.setAttribute("aria-expanded", open ? "true" : "false");
    button.textContent = stepControlText(count, open);
    panel.hidden = !open;
  }

  listen(form, "submit", (event) => {
    event.preventDefault();
    if (state.destroyed || state.loading) return;
    if (event.submitter && event.submitter !== compareButton) return;
    if (state.mode === "previous") {
      const check = validateCandidateUrl(candidateUrl.value);
      if (!check.ok) {
        setFormStatus(check.message, check.invalid);
        state.comparison = null;
        clearMarkdownFallback();
        state.expanded.clear();
        renderResults();
        syncActions();
        return;
      }
      setFormStatus("");
      onComparePrevious?.({ candidateUrl: check.candidateUrl });
      return;
    }
    const check = validateUrls(baselineUrl.value, candidateUrl.value);
    if (!check.ok) {
      setFormStatus(check.message, check.invalid);
      state.comparison = null;
      clearMarkdownFallback();
      state.expanded.clear();
      renderResults();
      syncActions();
      return;
    }
    setFormStatus("");
    onCompare?.({ baselineUrl: check.baselineUrl, candidateUrl: check.candidateUrl });
  });

  listen(pairModeButton, "click", () => {
    if (state.destroyed || state.loading || state.mode === "pair") return;
    state.mode = "pair";
    state.comparison = null;
    clearMarkdownFallback();
    state.expanded.clear();
    setFormStatus("");
    renderResults();
    syncActions();
  });

  listen(previousModeButton, "click", () => {
    if (state.destroyed || state.loading || state.mode === "previous") return;
    state.mode = "previous";
    state.comparison = null;
    clearMarkdownFallback();
    state.expanded.clear();
    setFormStatus("");
    renderResults();
    syncActions();
  });

  listen(demoButton, "click", () => {
    if (state.destroyed || state.loading) return;
    setFormStatus("");
    onDemo?.();
  });

  listen(importButton, "click", () => {
    if (state.destroyed || state.loading) return;
    refreshFileNames();
    const baseline = selectedFile(baselineFile);
    const candidate = selectedFile(candidateFile);
    if (!baseline && !candidate) {
      setFormStatus("Choose a JSON file for the baseline and a JSON file for the candidate.");
      return;
    }
    if (!baseline) {
      setFormStatus("Choose a JSON file for the baseline.");
      return;
    }
    if (!candidate) {
      setFormStatus("Choose a JSON file for the candidate.");
      return;
    }
    setFormStatus("");
    onImport?.({ baselineFile: baseline, candidateFile: candidate });
  });

  listen(exportButton, "click", () => {
    if (state.destroyed || state.loading || !state.comparison) return;
    onExport?.();
  });

  listen(markdownButton, "click", async () => {
    if (state.destroyed || state.loading || !state.comparison) return;
    let markdown = "";
    try {
      markdown = onCopyMarkdown ? String(onCopyMarkdown() ?? "") : "";
    } catch (error) {
      clearMarkdownFallback();
      setFormStatus(error instanceof Error ? error.message : "Could not generate Markdown summary.");
      return;
    }
    if (!markdown) {
      clearMarkdownFallback();
      setFormStatus("Markdown summary is unavailable.");
      return;
    }
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(markdown);
        clearMarkdownFallback();
        setFormStatus("Markdown summary copied to clipboard.");
        return;
      }
    } catch {
      // Fall back to manual copy textarea below.
    }
    markdownFallbackText.value = markdown;
    markdownFallback.hidden = false;
    setFormStatus("Clipboard unavailable. Copy the Markdown summary below manually.");
  });

  listen(shareButton, "click", async () => {
    if (state.destroyed || state.loading || typeof window === "undefined") return;
    const shareUrl = buildShareUrl(window.location.href, baselineUrl.value, candidateUrl.value);
    if (!shareUrl) {
      setFormStatus("Enter two valid public GitHub Actions run URLs to share.");
      return;
    }
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(shareUrl);
        setFormStatus("Share link copied to clipboard.");
      } else {
        setFormStatus(`Share link ready: ${shareUrl}`);
      }
    } catch {
      setFormStatus(`Could not access clipboard. Share link: ${shareUrl}`);
    }
  });

  listen(baselineUrl, "input", syncActions);
  listen(candidateUrl, "input", syncActions);

  if (typeof window !== "undefined" && window.location?.search) {
    const shared = parseShareParams(window.location.search);
    if (shared.baselineUrl) baselineUrl.value = shared.baselineUrl;
    if (shared.candidateUrl) candidateUrl.value = shared.candidateUrl;
    if (shared.hadInvalid) {
      setFormStatus("Ignored invalid or unsupported share link parameters.");
    }
  }

  listen(baselineFile, "change", refreshFileNames);
  listen(candidateFile, "change", refreshFileNames);

  listen(results, "change", (event) => {
    const select = eventElement(event);
    if (!select || !select.classList.contains("sort-mode")) return;
    const next = select.value || "source";
    if (next !== state.sortMode) {
      state.sortMode = next;
      state.sortDir = defaultDirection(next);
    }
    syncSortControls();
    renderJobs();
  });

  listen(results, "click", (event) => {
    const origin = eventElement(event);
    if (!origin) return;
    const toggle = origin.closest("button.job-toggle");
    if (toggle && !toggle.disabled) {
      toggleJob(toggle);
      return;
    }
    const direction = origin.closest("button.sort-direction");
    if (direction && !direction.disabled && state.sortMode !== "source") {
      state.sortDir = state.sortDir === "desc" ? "asc" : "desc";
      syncSortControls();
      renderJobs();
    }
  });

  listen(results, "keydown", (event) => {
    const list = results.querySelector(".jobs");
    const origin = eventElement(event);
    if (!list || !origin || !list.contains(origin)) return;
    const current = origin.closest("button.job-toggle");
    if (!current || current.disabled) return;
    const toggles = [...list.querySelectorAll("button.job-toggle")].filter((button) => !button.disabled);
    const index = toggles.indexOf(current);
    if (index < 0) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      toggles[Math.min(toggles.length - 1, index + 1)].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      toggles[Math.max(0, index - 1)].focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      toggles[0].focus();
    } else if (event.key === "End") {
      event.preventDefault();
      toggles[toggles.length - 1].focus();
    } else if (event.key === "ArrowRight" && current.getAttribute("aria-expanded") === "false") {
      event.preventDefault();
      toggleJob(current);
    } else if ((event.key === "ArrowLeft" || event.key === "Escape") && current.getAttribute("aria-expanded") === "true") {
      event.preventDefault();
      toggleJob(current);
    }
  });

  renderResults();
  syncActions();

  return {
    setLoading(isLoading) {
      if (state.destroyed) return;
      state.loading = isLoading === true;
      if (state.loading) clearMarkdownFallback();
      syncActions();
    },
    setError(message) {
      if (state.destroyed) return;
      clearMarkdownFallback();
      showError(message);
    },
    setResult(comparison) {
      if (state.destroyed) return;
      state.comparison = comparison && typeof comparison === "object" ? comparison : null;
      clearMarkdownFallback();
      state.expanded.clear();
      renderResults();
      syncActions();
    },
    setResolvedUrls({ baselineUrl: nextBaseline, candidateUrl: nextCandidate } = {}) {
      if (state.destroyed) return;
      if (typeof nextBaseline === "string") baselineUrl.value = nextBaseline;
      if (typeof nextCandidate === "string") candidateUrl.value = nextCandidate;
      state.mode = "pair";
      syncActions();
    },
    destroy() {
      if (state.destroyed) return;
      state.destroyed = true;
      controller.abort();
      panels.clear();
      root.replaceChildren();
      root.classList.remove("shell");
      root.removeAttribute("aria-busy");
    },
  };
}
