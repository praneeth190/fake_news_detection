from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, ValidationError
from typing import Literal
import requests
import os
from groq import Groq, GroqError
from dotenv import load_dotenv

load_dotenv()

TAVILY_API_KEY = os.getenv("TAVILY_API_KEY")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

app = FastAPI()

# CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

class Query(BaseModel):
    query: str

class DetectionAnalysis(BaseModel):
    result: Literal["True", "Fake News", "Not applicable"]
    confidence: int = Field(ge=0, le=100, strict=True)

@app.post("/detect")
def detect_fake_news(data: Query):
    query = data.query

    # Step 1: Tavily web search
    tavily_url = "https://api.tavily.com/search"
    tavily_payload = {
        "api_key": TAVILY_API_KEY,
        "query": query,
        "search_depth": "advanced",
        "include_answer": True,
        "max_results": 5
    }

    try:
        tavily_res = requests.post(tavily_url, json=tavily_payload, timeout=20)
        tavily_res.raise_for_status()
        tavily_data = tavily_res.json()
    except requests.RequestException as exc:
        raise HTTPException(502, "Search failed. Please try again later.") from exc

    # Step 2: Include source details so the assessment can consider evidence quality.
    search_results = tavily_data.get("results", [])
    context = "\n\n".join(
        f"Title: {r.get('title', '')}\n"
        f"URL: {r.get('url', '')}\n"
        f"Search relevance: {r.get('score', 'unknown')}\n"
        f"Content: {r.get('content', '')}"
        for r in search_results
    )

    # Step 3: Ask Groq for a query-specific verdict and evidence-based confidence.
    prompt = f"""
Assess the claim using only the supplied search evidence. Do not rely on prior knowledge.
Judge whether the evidence is direct, relevant, consistent, and comes from distinct sources.
Always return JSON. For a question or input without a checkable claim, return exactly
{{"result": "Not applicable", "confidence": 0}} and do not answer the question.

Claim: {query}
Evidence:
{context}

For a checkable claim, return a JSON object with exactly these fields:
- "result": either "True" or "Fake News", choosing the best-supported verdict.
- "confidence": an integer from 0 to 100 representing confidence that the evidence supports
  that verdict, not the model's general certainty.

Use low confidence when evidence is missing, indirect, contradictory, or from few sources.
Only use very high confidence when multiple distinct sources directly support the same verdict
and there is no substantial contradiction. If no useful evidence is provided, confidence must
be at most 20.
"""

    try:
        with Groq(api_key=GROQ_API_KEY, timeout=30) as client:
            response = client.chat.completions.create(
                model="openai/gpt-oss-120b",
                messages=[{"role": "user", "content": prompt}],
                temperature=0.2,
                response_format={"type": "json_object"}
            )
        analysis = DetectionAnalysis.model_validate_json(
            response.choices[0].message.content or ""
        )
    except GroqError as exc:
        raise HTTPException(502, "Analysis failed. Please try again later.") from exc
    except ValidationError as exc:
        raise HTTPException(
            status_code=502,
            detail="The analysis service returned an invalid verdict or confidence score."
        ) from exc

    if analysis.result == "Not applicable":
        raise HTTPException(422, "Please enter a factual claim to check instead of a question.")

    return {
        "claim": query,
        "result": analysis.result,
        "confidence": analysis.confidence,
        "sources": [
            {"title": r.get("title", ""), "url": r.get("url", "")}
            for r in search_results
        ]
    }
