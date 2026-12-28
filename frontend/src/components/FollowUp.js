import React, { useEffect, useRef, useState } from "react";
import api from "../utils/api";

export function EvidenceText({text, sources}) {
  return <p dir="auto">{text.split(/(\[\d+\])/g).map((part, idx) => {
    if (idx % 2 === 0) return part;
    const source = sources[Number(part.slice(1, -1)) - 1];
    return source ? <a className="citation" key={idx} href={source.url} title={source.title}
      target="_blank" rel="noreferrer">{part}</a> : null;
  })}</p>;
}

export default function FollowUp({data, language}) {
  const [question, setQuestion] = useState("");
  const [history, setHistory] = useState([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);

  async function ask(event) {
    event.preventDefault();
    const text = question.trim();
    if (!text || pending) return;
    setPending(true);
    setError("");
    const controller = new AbortController();
    request.current = controller;
    try {
      const response = await api.post("/follow-up", {
        query: data.claim, result: data.result, explanation: data.explanation,
        sources: data.sources, language, question: text, history: history.slice(-3)
      }, {signal: controller.signal});
      if (!controller.signal.aborted) {
        setHistory([...history, {question: text, answer: response.data.answer}]);
        setQuestion("");
      }
    } catch {
      if (!controller.signal.aborted) setError("Could not answer right now. Please try again.");
    } finally {
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return <div className="discussion">
    <h3>Ask about this verdict</h3>
    <small>Answers use this report’s sources. Chat clears when you leave this report.</small>
    <div aria-live="polite">
      {history.map((turn, i) => <div className="turn" key={i}>
        <strong dir="auto">{turn.question}</strong>
        <EvidenceText text={turn.answer} sources={data.sources} />
      </div>)}
      {error && <p role="alert">{error}</p>}
    </div>
    <form className="ask" onSubmit={ask}>
      <input aria-label="Follow-up question" placeholder="What evidence supports this?" value={question}
        readOnly={pending} maxLength={500} dir="auto" onChange={e => setQuestion(e.target.value)} />
      <button disabled={pending || !question.trim()}>{pending ? "Asking…" : "Ask"}</button>
    </form>
  </div>;
}