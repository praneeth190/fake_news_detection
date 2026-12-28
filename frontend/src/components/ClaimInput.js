import React, { useEffect, useRef, useState } from "react";

const languages = {
  auto: ["Auto", navigator.language || "en-US"],
  English: ["English", "en-IN"],
  Telugu: ["తెలుగు", "te-IN"],
  Hindi: ["हिन्दी", "hi-IN"],
  Tamil: ["தமிழ்", "ta-IN"],
  Kannada: ["ಕನ್ನಡ", "kn-IN"],
  Malayalam: ["മലയാളം", "ml-IN"],
  Bengali: ["বাংলা", "bn-IN"],
  Marathi: ["मराठी", "mr-IN"],
  Spanish: ["Español", "es-ES"],
  French: ["Français", "fr-FR"]
};

export default function ClaimInput({language, onLanguage, onTranscript, disabled, onListening}) {
  const recognition = useRef(null);
  const [notice, setNotice] = useState("");
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;

  useEffect(() => () => {
    const active = recognition.current;
    recognition.current = null;
    active?.abort();
  }, []);

  function listen() {
    if (recognition.current) {
      recognition.current.stop();
      return;
    }
    if (!Speech) {
      setNotice("Voice input is unavailable in this browser. Try Chrome or type a claim.");
      return;
    }
    function finish(message) {
      recognition.current = null;
      onListening(false);
      setNotice(message);
    }
    try {
      const mic = new Speech();
      recognition.current = mic;
      mic.lang = languages[language][1];
      mic.onresult = event => {
        if (recognition.current !== mic) return;
        onTranscript(event.results[0][0].transcript);
        finish("");
      };
      mic.onerror = event => {
        if (recognition.current !== mic) return;
        finish(event.error === "not-allowed" ? "Microphone blocked. Allow access or type your claim."
          : "Could not capture speech. Check the microphone and language, or type your claim.");
      };
      mic.onend = () => {
        if (recognition.current === mic) finish("No speech detected. Please try again.");
      };
      mic.start();
      onListening(true);
      setNotice("Listening… Speak your claim, then pause.");
    } catch {
      finish("Voice input could not start. Try typing instead.");
    }
  }

  return <>
    <div className="input-options">
      <select aria-label="Response and voice language" value={language} disabled={disabled || !!recognition.current}
        title="Auto matches typed claims and uses your browser language for speech"
        onChange={e => { onLanguage(e.target.value); setNotice(""); }}>
        {Object.entries(languages).map(([key, [label]]) =>
          <option value={key} key={key}>{key === "auto" ? "Auto language" : label}</option>)}
      </select>
      <button type="button" disabled={disabled} onClick={listen} aria-pressed={!!recognition.current}
        title={"Browser speech recognition · " + languages[language][1]}>
        <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
          <rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M8 22h8"/>
        </svg>{recognition.current ? "Stop" : "Speak"}
      </button>
    </div>
    {notice && <small role="status">{notice}</small>}
  </>;
}