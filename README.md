# Veri-Fact | AI fact checker

[Open Veri-Fact](https://fake-news-detection-one-iota.vercel.app/) · [Explore the API](https://fake-news-detector-api-jh62.onrender.com/docs)

Veri-Fact checks a factual statement against web search results, explains the verdict and links to the evidence. Try **Paris is the capital of France**, then ask **Which sources support this?** to explore the report.

## Check a claim

1. Type or paste a headline, choose an example, or select **Speak**. Edit the transcript before submitting. The checker shows a character count and accepts up to 2,000 characters.
2. Pick a language and select **Check fact** or press **Ctrl + Enter** / **⌘ + Enter**. Use **Clear** to start over or **Cancel** to stop waiting for a running request.
3. Read **Why this verdict?** and follow the numbered citations. The source list includes article titles and website domains.
4. Ask a follow-up about the verdict, missing context or evidence. Use **Recheck** for a fresh web search.

## Verdicts and evidence

| Verdict | Meaning |
| --- | --- |
| True | Direct evidence supports the material details. |
| False | Reliable evidence contradicts the central claim. |
| Misleading | Accurate elements create a wrong impression through framing or missing context. |
| Partially True | Evidence supports some material details and contradicts others. |
| Unverified | Evidence is missing, outdated, conflicting or insufficient. |

The confidence meter shows an AI estimate of evidence strength. It can be wrong. Unverified reports are capped at 20% and checks with no usable sources receive 0%. Review the original articles, especially for developing stories.

## Languages, voice and follow-ups

- **Auto language** requests an explanation in the language of the typed claim. For dictation, Auto uses the browser language.
- **Language choices** include English, Telugu, Hindi, Tamil, Kannada, Malayalam, Bengali, Marathi, Spanish and French. The selection controls voice recognition and the language requested for explanations and answers. The interface and verdict labels remain in English.
- **Voice input** uses browser speech recognition and requires microphone access. Availability varies by browser, device and language. Select **Stop** to finish listening. Text entry stays available when speech recognition is unavailable.
- **Follow-up questions** accept up to 500 characters. Answers use the report excerpts and up to three previous exchanges. The chat clears when you leave the report. Recheck older reports to enable explanations and chat.

## History and reports

| Feature | How to use it |
| --- | --- |
| Recent checks | Open **History → Recent** for the last 10 checks in this tab. Reopen a timestamped report or clear recent history. |
| Bookmarks | Choose **Save report** and find it in **History → Saved**. Remove individual bookmarks at any time. |
| Search and filters | Search claims or source URLs and filter by verdict. Older reports labeled Fake News remain accessible. |
| Compare checks | Recheck the same claim to compare the verdict, confidence change and number of new source links with the latest earlier report available. |
| Copy and download | Copy a report to the clipboard or download a plain-text file with the timestamp, claim, verdict, confidence, explanation and numbered sources. |

## Interface and privacy

The responsive interface includes day and night themes, an illustrated animated landscape, keyboard-friendly menus, loading feedback, reduced-motion support and a **How it works** guide. Both `/` and `/check` open the checker.

Recent checks use session storage. Saved reports and theme preference use local storage in the current browser. Clearing site data removes them. Reports include source excerpts. Clearing recent history leaves bookmarks intact.

Claims go to the FastAPI backend, which uses Tavily for search and Groq for analysis. Follow-ups send the claim, report evidence, question and recent conversation to the backend for Groq processing. Your browser may process speech online. Avoid entering private information.

## Run locally

Use Python 3.11, Node.js 20 with npm, and API keys from [Tavily](https://app.tavily.com/) and [Groq](https://console.groq.com/keys).

### Backend

From the repository root in PowerShell, create a virtual environment and install the dependencies.

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

On macOS or Linux, activate with `source .venv/bin/activate` before installing dependencies. Create a root `.env` file with these entries and keep it out of Git.

```dotenv
TAVILY_API_KEY=your_tavily_key
GROQ_API_KEY=your_groq_key
```

```bash
python -m uvicorn app:app --reload --port 8000
```

### Frontend

In another terminal, run the React frontend.

```bash
cd frontend
npm ci
npm start
```

Open the URL printed by the development server, usually [localhost:3000](http://localhost:3000). The default development API is [127.0.0.1:8000](http://127.0.0.1:8000/docs). Set `REACT_APP_API_URL` before starting or building to override the API origin. Never put provider keys in frontend variables.

### Tests and production build

Run these commands inside `frontend`.

```bash
npm test -- --watchAll=false --runInBand
npm run build
```

## API

FastAPI validates requests with Pydantic. Tavily returns up to five results. The backend sends numbered excerpts to Groq using `openai/gpt-oss-120b`. The React client uses Axios and React Router.

### POST /detect

```json
{"query":"Paris is the capital of France","language":"Telugu"}
```

The optional language defaults to `auto`. The response contains `claim`, `language`, `result`, `confidence`, `explanation` and `sources`. Each source includes `title`, `url` and `excerpt`.

### POST /follow-up

Use the report's claim as `query`. Send its `result`, `explanation`, ordered `sources`, the selected `language` and a `question`. Optional `history` holds up to three objects with `question` and `answer`. The response contains `answer`. See [interactive API examples](https://fake-news-detector-api-jh62.onrender.com/docs) for the request schemas.

## Deployment and troubleshooting

| Service | Configuration |
| --- | --- |
| Render | Repository root. Build with `pip install -r requirements.txt`. Start with `uvicorn app:app --host 0.0.0.0 --port $PORT`. Set both provider keys on Render. |
| Vercel | Root directory `frontend`. Build with `npm run build`. Output directory `build`. The production client defaults to the [Render API](https://fake-news-detector-api-jh62.onrender.com/docs). |

- **422** — Check input length and format. Submit a statement for detection and use the report chat for questions.
- **502** — Inspect Render logs, provider availability, configured keys and usage limits.
- **Connection issues** — Check the API documentation URL and the frontend's build-time API origin. A sleeping backend may take longer on its first request.
- **Voice or clipboard issues** — Check browser permissions and use HTTPS or localhost. Type or paste directly if needed.

## Contributing

Open a [GitHub issue](https://github.com/praneeth190/fake_news_detection/issues) for feedback or submit a pull request with a description and test results.

## License

MIT License

Created by Praneeth Sanda.
