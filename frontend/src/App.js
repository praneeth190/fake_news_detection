import React, { useRef, useState } from "react";
import { BrowserRouter, Link, Route, Routes } from "react-router-dom";
import { History, Close, Moon, Sun } from "./components/Icon";
import Library, { reportId } from "./components/Library";
import Landscape from "./components/Landscape";
import LandingPage from "./components/LandingPage";
import "./App.css";

const steps = [
  ["Enter a claim", "Paste a headline or write one factual statement. Include names, dates and places when relevant."],
  ["Choose a language", "Auto matches the written claim. For voice, choose your spoken language before pressing Speak. Auto uses your browser language for speech. Your browser may process audio online."],
  ["Compare the evidence", "Veri-Fact searches the web and asks an AI model to assess how well the results support the claim."],
  ["Read the verdict", "True and False indicate direct support or contradiction. Misleading flags missing context. Partially True means mixed details. Unverified means the evidence is insufficient."],
  ["Review the sources", "Confidence is an AI estimate. Read the linked sources before sharing, especially for breaking news."]
];

function App() {
  const [night, setNight] = useState(() => {
    try { return localStorage.getItem("verifact.theme") === "night"; }
    catch { return false; }
  });

  function switchTheme() {
    setNight(!night);
    try { localStorage.setItem("verifact.theme", night ? "day" : "night"); }
    catch { /* The switch still works when storage is disabled. */ }
  }

  const dialog = useRef(null);
  const [panel, setPanel] = useState("");
  const [selected, setSelected] = useState(null);
  const [recent, setRecent] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem("verifact.history")) || []; }
    catch { return []; }
  });

  const [saved, setSaved] = useState(() => {
    try {
      const items = JSON.parse(localStorage.getItem("verifact.saved"));
      return Array.isArray(items) ? items : [];
    } catch { return []; }
  });
  const [storageError, setStorageError] = useState("");

  function toggleSaved(item) {
    const remaining = saved.filter(entry => reportId(entry) !== reportId(item));
    const next = remaining.length === saved.length ? [item, ...saved] : remaining;
    try {
      localStorage.setItem("verifact.saved", JSON.stringify(next));
      setSaved(next);
      setStorageError("");
    } catch {
      setStorageError("Browser storage unavailable. Download the report to keep a copy.");
    }
  }

  function save(items) {
    setRecent(items);
    try { sessionStorage.setItem("verifact.history", JSON.stringify(items)); }
    catch { /* History remains available in memory. */ }
  }

  function open(title) {
    setPanel(title);
    dialog.current.showModal();
  }

  const home = <LandingPage selected={selected} saved={saved} toggleSaved={toggleSaved}
    storageError={storageError} recent={recent} remember={data =>
    save([data, ...recent].slice(0, 10))
  } />;

  return (
    <BrowserRouter>
      <div className={night ? "page night" : "page"}>
      <Landscape />
      <header>
        <Link className="brand" to="/" onClick={() => setSelected({})}>
          <img src="/mark.svg" width="38" height="38" alt="" />Veri-Fact
        </Link>
        <nav>
          <button onClick={() => open("How it works")}>How it works</button>
          <button className="history" onClick={() => open("History")}><History /> History</button>
          <button className="theme" aria-label={night ? "Use day theme" : "Use night theme"} onClick={switchTheme}>
            {night ? <Sun /> : <Moon />}
          </button>
        </nav>
      </header>
      <Routes>
        <Route path="/" element={home} />
        <Route path="/check" element={home} />
      </Routes>
      <footer><span>© {new Date().getFullYear()} Veri-Fact</span><span>Created by Praneeth Sanda</span></footer>
      <dialog ref={dialog} onClose={() => setPanel("")} aria-labelledby="panel" onClick={e => {
        if (e.target === dialog.current) dialog.current.close();
      }}>
        <section>
          <div className="row">
            <h2 id="panel">{panel}</h2>
            <button aria-label="Close" onClick={() => dialog.current.close()}><Close /></button>
          </div>
          {panel === "History" ? <>
            <Library recent={recent} saved={saved} onClear={() => save([])} onRemove={toggleSaved}
              onSelect={item => {
                setSelected({...item});
                dialog.current.close();
              }} />
            {storageError && <p role="alert">{storageError}</p>}
          </> : steps.map(([title, text], i) => <article key={title}>
            <strong>0{i + 1} &nbsp; {title}</strong><p>{text}</p>
          </article>)}
        </section>
      </dialog>
    </div>
    </BrowserRouter>
  );
}

export default App;
