import React from "react";
import NewsChecker from "./NewsChecker";

export default function LandingPage(props) {
  return <main>
    <div className="content">
      <div className="eyebrow"><i /> AI-powered fact checking <i /></div>
      <h1>Check the <em>facts.<svg viewBox="0 0 200 16" preserveAspectRatio="none" aria-hidden="true">
        <path d="M3 13Q90 -4 197 9Q85 2 16 15" />
      </svg></em></h1>
      <p className="subtitle">Verify claims against web sources before you share.</p>
      <NewsChecker {...props} />
    </div>
  </main>;
}