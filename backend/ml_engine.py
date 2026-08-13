import os
import re
from typing import Any, Dict, List, Optional

import chromadb
from google import genai
from google.genai import types
from sentence_transformers import SentenceTransformer
from langdetect import detect, DetectorFactory
DetectorFactory.seed = 0

def detect_document_language(text: str) -> str:
    if not text or len(text.strip()) < 10:
        return "en"
    try:
        # Detects ISO language code (e.g., 'ta' for Tamil, 'hi' for Hindi, 'en' for English)
        return detect(text[:5000])
    except Exception:
        return "en"
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = "gemini-2.5-flash"

CONFIDENCE_THRESHOLD = 0.35
SNIPPET_MAX_CHARS = 400
FULL_TEXT_MAX_CHARS = 150000

print("Loading ML models (LaBSE + ChromaDB)…")
_embedder = SentenceTransformer("sentence-transformers/LaBSE")
_chroma = chromadb.PersistentClient(path=os.path.join(os.path.dirname(__file__), "chroma_db"))
_collection = _chroma.get_or_create_collection(name="document_chunks")


def _chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> List[str]:
    if not text:
        return []
    cleaned = re.sub(r"\s+", " ", text.strip())
    if len(cleaned) <= chunk_size:
        return [cleaned]
    chunks = []
    start = 0
    while start < len(cleaned):
        end = start + chunk_size
        chunks.append(cleaned[start:end])
        if end >= len(cleaned):
            break
        start = end - overlap
    return chunks


def _gemini_generate(prompt: str, max_output_tokens: int = 800, temperature: float = 0) -> str:
    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is not set. Add it to your .env file or environment variables.")

    client = genai.Client(api_key=GEMINI_API_KEY)
    response = client.models.generate_content(
        model=GEMINI_MODEL,
        contents=prompt,
        config=types.GenerateContentConfig(
            max_output_tokens=max_output_tokens,
            temperature=temperature,
            thinking_config=types.ThinkingConfig(thinking_budget=0),
        ),
    )
    return (response.text or "").strip()


def index_document(
    document_id: str,
    text: str,
    document_title: str,
    language: str,
) -> None:
    chunks = _chunk_text(text)
    if not chunks:
        return

    existing = _collection.get(where={"documentId": document_id})
    if existing and existing.get("ids"):
        _collection.delete(ids=existing["ids"])

    ids = []
    metadatas = []
    documents = []

    for i, chunk in enumerate(chunks):
        chunk_id = f"{document_id}-chunk-{i}"
        ids.append(chunk_id)
        documents.append(chunk)
        metadatas.append(
            {
                "documentId": document_id,
                "documentTitle": document_title,
                "language": language,
                "page": 1,
            }
        )

    embeddings = _embedder.encode(documents, show_progress_bar=False).tolist()
    _collection.add(ids=ids, embeddings=embeddings, documents=documents, metadatas=metadatas)


def semantic_search(
    query_text: str,
    top_k: int = 2,
    document_id: Optional[str] = None,
) -> List[Dict[str, Any]]:
    if not query_text.strip():
        return []

    query_embedding = _embedder.encode([query_text], show_progress_bar=False).tolist()
    query_kwargs: Dict[str, Any] = {
        "query_embeddings": query_embedding,
        "n_results": top_k,
    }
    if document_id is not None:
        query_kwargs["where"] = {"documentId": document_id}

    if _collection.count() == 0:
        return []

    results = _collection.query(**query_kwargs)

    matches: List[Dict[str, Any]] = []
    ids = results.get("ids", [[]])[0]
    documents = results.get("documents", [[]])[0]
    metadatas = results.get("metadatas", [[]])[0]
    distances = results.get("distances", [[]])[0]

    for i, _chunk_id in enumerate(ids):
        distance = distances[i] if i < len(distances) else 1.0
        confidence = max(0.0, 1.0 - distance)
        if confidence < CONFIDENCE_THRESHOLD:
            continue

        meta = metadatas[i] if i < len(metadatas) else {}
        snippet = documents[i] if i < len(documents) else ""
        matches.append(
            {
                "documentId": meta.get("documentId", ""),
                "documentTitle": meta.get("documentTitle", ""),
                "snippet": snippet[:SNIPPET_MAX_CHARS],
                "language": meta.get("language", "en"),
                "confidence": round(confidence, 3),
                "page": int(meta.get("page", 1)),
            }
        )

    return matches


def generate_answer_from_full_text(query_text: str, document_text: str, document_title: str) -> str:
    if not GEMINI_API_KEY:
        return "Error: GEMINI_API_KEY environment variable is not set."

    truncated = document_text[:FULL_TEXT_MAX_CHARS]

    prompt = f"""You are a helpful assistant answering questions about a document titled '{document_title}'. Read the full document text below carefully.

Answer the user's question thoroughly and in your own words, based on what the document says — even if the question is phrased differently than the document's wording. Interpret the intent of the question, not just exact keyword matches. Give a complete answer with relevant detail, not just a short fragment.

Only say the information isn't in the document if you're genuinely confident it's absent after considering the full text.

Document Text:
{truncated}

Question:
{query_text}

Answer:"""

    try:
        return _gemini_generate(prompt, max_output_tokens=1000, temperature=0.2)
    except Exception as e:
        return f"Error connecting to Gemini API: {str(e)}"

def generate_rag_answer(query_text: str, matches: List[Dict[str, Any]]) -> str:
    if not matches:
        return "No relevant information found in the corpus for this query."

    context_parts = []
    for i, m in enumerate(matches, start=1):
        snippet = m.get("snippet", "")[:SNIPPET_MAX_CHARS]
        title = m.get("documentTitle", "Unknown")
        context_parts.append(f"[{i}] ({title}): {snippet}")

    context = "\n\n".join(context_parts)
    prompt = f"""Answer the user's question thoroughly and in your own words, based on the excerpts below from the document corpus. Interpret the intent of the question even if it's phrased differently than the source text. Cite sources as [1], [2], etc. where relevant. Give a complete, natural answer, not just a short fragment.

Only say the information isn't available if you're genuinely confident none of the excerpts answer the question.

Excerpts:
{context}

Question: {query_text}

Answer:"""

    try:
        return _gemini_generate(prompt, max_output_tokens=800, temperature=0.2)
    except Exception:
        return (
            f"Found {len(matches)} relevant passage(s). "
            "Review the cited sources below for exact context."
        )

    
def generate_summary(text: str, max_points: int = 4) -> str:
    if not text:
        return "No text could be extracted from this document."

    cleaned = re.sub(r"\s+", " ", text.strip())[:3000]
    prompt = (
        f"You are summarizing an academic project report. Write a neutral, factual summary "
        f"in exactly {max_points} concise bullet points. One point per line, no numbering prefix. "
        f"Do not mention weapons, threats, or anything sensitive — treat this as a routine "
        f"technical software project report.\n\n{cleaned}\n\nSummary:"
    )

    try:
        summary = _gemini_generate(prompt, max_output_tokens=500, temperature=0.3)
        if summary and len(summary) > 30:
            return summary
        print(f"GEMINI SUMMARY TOO SHORT: '{summary}'")
    except Exception as e:
        print(f"GEMINI SUMMARY ERROR: {type(e).__name__}: {str(e)}")

    sentences = re.split(r"(?<=[.!?])\s+", cleaned)
    sentences = [s.strip() for s in sentences if len(s.strip()) > 25]
    if not sentences:
        return cleaned[:400]
    ranked = sorted(sentences, key=len, reverse=True)[:max_points]
    return "\n".join(s[0].upper() + s[1:] if s else s for s in ranked)


print("ML engine ready.")