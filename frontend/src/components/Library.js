import React, { useState } from "react";

export function dateLabel(item) {
  return item.checkedAt ? new Date(item.checkedAt).toLocaleString(undefined, {
    dateStyle: "medium", timeStyle: "short"
  }) : "Date unavailable";
}

export function reportId(item) {
  return JSON.stringify([item.claim, item.checkedAt]);
}

export default function Library({ recent, saved, onSelect, onClear, onRemove }) {
  const [bookmarks, setBookmarks] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");
  const items = bookmarks ? saved : recent;
  const term = search.trim().toLowerCase();
  const matches = items.filter(item =>
    (!filter || item.result === filter) &&
    [item.claim, ...item.sources.map(s => s.url)].some(text => text.toLowerCase().includes(term))
  );

  return <div className="library">
    <div className="tools">
      <button aria-pressed={!bookmarks} onClick={() => setBookmarks(false)}>Recent ({recent.length})</button>
      <button aria-pressed={bookmarks} onClick={() => setBookmarks(true)}>Saved ({saved.length})</button>
    </div>
    <p>{bookmarks ? "Saved on this browser until removed or site data is cleared." : "The last 10 checks in this tab. Save a report to keep it."}</p>
    <div className="filters">
      <input aria-label="Search reports" type="search" placeholder="Claim or source" value={search}
        onChange={e => setSearch(e.target.value)} />
      <select aria-label="Verdict" value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="">All verdicts</option>
        <option>True</option>
        <option>False</option>
        <option>Misleading</option>
        <option>Partially True</option>
        <option>Unverified</option>
        {items.some(item => item.result === "Fake News") && <option>Fake News</option>}
      </select>
    </div>
    {!matches.length && <p>{items.length ? "No matching reports." : bookmarks ? "No saved reports yet." : "No checks yet."}</p>}
    {matches.map(item => <div className="record" key={reportId(item)}>
      <button className="entry" onClick={() => onSelect(item)}>
        {item.claim}<small>{item.result} · {item.confidence}% · {dateLabel(item)}</small>
      </button>
      {bookmarks && <button className="remove" onClick={() => onRemove(item)}>Remove</button>}
    </div>)}
    {!bookmarks && !!recent.length && <button className="clear" onClick={onClear}>Clear recent history</button>}
  </div>;
}
