import React, { useEffect, useRef, useState } from "react";
import { AutoAwesome, NorthEast, ContentPaste, Close } from "./Icon";
import { dateLabel, reportId } from "./Library";
import ClaimInput from "./ClaimInput";
import FollowUp, { EvidenceText } from "./FollowUp";
import api from "../utils/api";

const examples = ["The Great Wall is visible from space", "Honey never spoils", "Lightning never strikes twice"];

export function reportText(data) {
  return ["Veri-Fact · " + dateLabel(data), data.claim,
    data.result + " · AI confidence: " + data.confidence + "%",
    data.explanation || "",
    "AI estimate based on available evidence. Review the sources before sharing.",
    "", "Sources", ...data.sources.map((s, i) => ["[" + (i + 1) + "] " + (s.title || ""), s.url].filter(Boolean).join("\n"))
  ].join("\n");
}

function download(data) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([reportText(data)], {type: "text/plain;charset=utf-8"}));
  link.download = "veri-fact-" + (data.checkedAt || "report") + ".txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function Comparison({ data, previous }) {
  const links = new Set(previous.sources.map(source => source.url));
  const added = new Set(data.sources.map(source => source.url).filter(url => !links.has(url)));
  const difference = data.confidence - previous.confidence;
  return <details className="comparison">
    <summary>{data.result === previous.result ? "Verdict unchanged" : "Verdict changed"} · Compare checks</summary>
    <p>Previous check on {dateLabel(previous)} — {previous.result} ({previous.confidence}% confidence).</p>
    <p>{difference === 0 ? "Confidence unchanged" :
      "Confidence " + (difference > 0 ? "rose" : "fell") + " by " + Math.abs(difference) + " percentage points"}.
      {" "}{added.size} new source {added.size === 1 ? "link" : "links"}.</p>
  </details>;
}

function Report({ language, data, previous, saved, toggleSaved, storageError }) {
  const bookmarked = saved.some(item => reportId(item) === reportId(data));
  const [copyStatus, setCopyStatus] = useState("Copy report");
  const card = useRef(null);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    card.current.scrollIntoView({behavior: reduced ? "instant" : "smooth", block: "start"});
    setCopyStatus("Copy report");
  }, [data]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(reportText(data));
      setCopyStatus("Copied!");
    } catch { setCopyStatus("Copy failed — retry"); }
  }

  return <section ref={card} className="report" data-verdict={data.result} aria-label="Fact check result">
    <small>Checked · {dateLabel(data)}</small>
    <h3 className="claim">{data.claim}</h3>
    <div className="row">
      <h2 className="verdict">{data.result}</h2>
      <strong>{data.confidence}% confidence</strong>
    </div>
    <div className="meter"><div style={{width: data.confidence + "%"}} /></div>
    <small>AI estimate of evidence strength. Review the sources before sharing.</small>
    {data.explanation ? <>
      <h3>Why this verdict?</h3>
      <EvidenceText text={data.explanation} sources={data.sources} />
      <FollowUp key={reportId(data)} data={data} language={language} />
    </> : <p>Recheck this older report for an explanation and follow-up questions.</p>}
    {previous && <Comparison data={data} previous={previous} />}
    <div className="tools">
      <button aria-pressed={bookmarked} onClick={() => toggleSaved(data)}>{bookmarked ? "★ Saved" : "☆ Save report"}</button>
      <button onClick={copy}>{copyStatus}</button>
      <button onClick={() => download(data)}>Download .txt</button>
    </div>
    {storageError && <p role="alert">{storageError}</p>}
    <h3>Sources ({data.sources.length})</h3>
    {data.sources.map(({title, url}, i) => <a className="entry row" key={i} href={url} target="_blank" rel="noreferrer">
      <span>[{i + 1}] {title || url}<small>{new URL(url).hostname}</small></span><NorthEast />
    </a>)}
  </section>;
}

function safeSource(source) {
  try { return ["https:", "http:"].includes(new URL(source.url).protocol); }
  catch { return false; }
}

export default function NewsChecker({ selected, remember, recent = [], saved = [], toggleSaved, storageError }) {
  const input = useRef(null);
  const request = useRef(null);
  const [language, setLanguage] = useState("auto");
  const [listening, setListening] = useState(false);
  const [voiceKey, resetVoice] = useState(0);
  const [query, setQuery] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!selected) return;
    request.current?.abort();
    setLoading(false);
    resetVoice(key => key + 1);
    setListening(false);
    if (selected.claim) setLanguage(selected.language || "auto");
    setQuery(selected.claim || "");
    setReport(selected.claim ? {...selected, sources: selected.sources.filter(safeSource)} : null);
    setError("");
    if (!selected.claim) input.current.focus();
  }, [selected]);

  function edit(value) {
    setQuery(value.slice(0, 2000));
    setReport(null);
    setError("");
    if (document.activeElement !== input.current) input.current.focus();
  }

  function cancel() {
    request.current?.abort();
    setLoading(false);
    input.current.focus();
  }

  async function paste() {
    try { edit(await navigator.clipboard.readText()); }
    catch { setError("Clipboard access is unavailable. Paste directly into the text box."); }
  }

  async function check(e) {
    e.preventDefault();
    if (loading || listening) return;
    if (!query.trim()) {
      input.current.focus();
      setError("Enter a factual claim or choose an example below.");
      return;
    }
    setLoading(true);
    setReport(null);
    setError("");
    const controller = new AbortController();
    request.current = controller;
    try {
      const {data} = await api.post("/detect", {query: query.trim(), language}, {signal: controller.signal});
      if (controller.signal.aborted) return;
      if (!data.result || !Number.isFinite(data.confidence)) throw new Error();
      const item = {...data, checkedAt: Date.now(), claim: query.trim(), sources: (data.sources || []).filter(safeSource)};
      setReport(item);
      remember(item);
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (!controller.signal.aborted) setError(typeof detail === "string" ? detail : "Unable to check this claim. Please try again shortly.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  const previous = report && [...recent, ...saved]
    .filter(item => item.claim === report.claim && item.checkedAt < report.checkedAt)
    .sort((a, b) => b.checkedAt - a.checkedAt)[0];

  return <>
    <form onSubmit={check} className={loading ? "busy" : ""}>
      <ClaimInput key={voiceKey} language={language} onLanguage={setLanguage} disabled={loading}
        onListening={setListening} onTranscript={text => edit([query.trim(), text].filter(Boolean).join(" "))} />
      <textarea ref={input} dir="auto" readOnly={loading || listening} value={query} maxLength={2000}
        aria-label="Claim to check" placeholder="Paste a headline or enter a claim..."
        onChange={e => edit(e.target.value)}
        onKeyDown={e => {
          if ((e.ctrlKey || e.metaKey) && e.key === "Enter") check(e);
        }} />
      <div className="row">
        <button type="button" className="secondary" disabled={listening} onClick={loading ? cancel : query ? () => edit("") : paste}>
          {loading ? <><Close /> Cancel</> : query ? <><Close /> Clear</> : <><ContentPaste /> Paste</>}
        </button>
        <span className="count">{query.length} / 2000</span>
        <button className="primary" title="Ctrl / ⌘ + Enter" disabled={loading || listening}>
          {loading ? <><i /> Checking…</> : <><AutoAwesome /> {report ? "Recheck" : "Check fact"}</>}
        </button>
      </div>
    </form>
    <div className="feedback" aria-live="polite">
      {error && <p className="error" role="alert">{error}</p>}
      {loading && <p className="status">Searching the web and comparing evidence…</p>}
      {report && <Report language={language} data={report} previous={previous} saved={saved} toggleSaved={toggleSaved} storageError={storageError} />}
    </div>
    {!loading && !listening && !report && <div className="examples">
      <span>Try an example</span>
      {examples.map(text => <button key={text} onClick={() => edit(text)}>{text}</button>)}
    </div>}
  </>;
}
