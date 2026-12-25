from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional
from pydantic import BaseModel, Field
import pytesseract
import shutil
import time
STARTED = time.monotonic()
import os
import re
import uuid
import pdfplumber
from PIL import Image
from langdetect import detect
import spacy
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

import db as database
import ml_engine
import retrieval
from fastapi.concurrency import run_in_threadpool

nlp = spacy.load("en_core_web_sm")
pytesseract.pytesseract.tesseract_cmd = os.getenv("TESSERACT_CMD", "tesseract")

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# ---- models ----
class DocumentRecord(BaseModel):
    id: str
    title: str
    language: str
    sourceType: str
    date: str
    ingested: str
    excerpt: str
    summary: str = ""
    excerptOriginal: Optional[str] = None
    pages: int

class QuerySources(BaseModel):
    documentId: str
    documentTitle: str
    snippet: str
    language: str
    keywordRank: Optional[int] = None
    semanticRank: Optional[int] = None
    chunkId: str
    confidence: float
    page: int = 1

class QueryResult(BaseModel):
    id: str
    query: str
    detectedLanguage: str
    answer: str
    sources: List[QuerySources]
    generatedAt: str

class LoginRequest(BaseModel):
    username: str
    password: str

class CaseRecord(BaseModel):
    id: str
    title: str
    status: str
    owner: str
    updated: str
    summary: str
    queries: List[str] = []
    findings: List[str] = []

class QueryRequest(BaseModel):
    query: str = Field(min_length=1, max_length=1500)
    document_id: Optional[str] = None

# ---- load from Supabase at startup ----
documents_db: List[DocumentRecord] = []

@app.on_event("startup")
async def load_documents():
    global documents_db
    try:
        documents_db = [DocumentRecord(**d) for d in database.get_all_documents()]
        print(f"Loaded {len(documents_db)} documents from DB.")
    except Exception as e:
        print(f"Warning: Could not load documents from DB at startup: {e}")
        documents_db = []
entities_db = database.get_all_entities()
edges_db = database.get_all_edges()
ingestion_jobs = database.get_all_ingestion_jobs()
cases_db: List[CaseRecord] = [CaseRecord(**c) for c in database.get_all_cases()]

# ---- helpers ----
def extract_text_from_pdf(path: str) -> str:
    text = ""
    with pdfplumber.open(path) as pdf:
        for page in pdf.pages:
            page_text = page.extract_text()
            if page_text:
                text += page_text + "\n"
    return text.strip()

def extract_text_from_image(path: str) -> str:
    img = Image.open(path)
    return pytesseract.image_to_string(img).strip()

def extract_entities(text: str):
    if not text:
        return []
    doc = nlp(text[:100000])
    entity_map = {}
    for ent in doc.ents:
        if ent.label_ not in ["PERSON", "ORG", "GPE", "LOC"]:
            continue
        name = ent.text.strip()
        if len(name) < 3 or re.match(r'^[\d\W]+$', name):
            continue
        type_map = {"PERSON": "person", "ORG": "org", "GPE": "location", "LOC": "location"}
        etype = type_map[ent.label_]
        key = (name.lower(), etype)
        if key not in entity_map:
            entity_map[key] = {"id": f"E-{uuid.uuid4().hex[:6]}", "name": name, "type": etype, "mentions": 0}
        entity_map[key]["mentions"] += 1
    result = list(entity_map.values())
    result.sort(key=lambda e: -e["mentions"])
    return result[:15]

def compute_edges(entities: list):
    edges = []
    for i in range(len(entities)):
        for j in range(i + 1, len(entities)):
            edges.append({"from": entities[i]["id"], "to": entities[j]["id"], "weight": 1})
    return edges

def get_document_full_text(document_id: str) -> Optional[dict]:
    text = None
    for job in ingestion_jobs:
        if job.get("id") == document_id:
            text = job.get("extractedText")
            break
    if not text:
        return None
    title = None
    for doc in documents_db:
        if doc.id == document_id:
            title = doc.title
            break
    if title is None:
        return None
    return {"text": text, "title": title}

def process_document(job_id: str, filename: str, text: str, lang: str) -> dict:
    job = {
        "id": job_id,
        "filename": filename,
        "language": lang,
        "stage": "indexed" if text else "failed",
        "progress": 100 if text else 0,
        "extractedText": text,
        "textLength": len(text),
    }
    ingestion_jobs.append(job)
    database.save_ingestion_job(job)

    doc = DocumentRecord(
        id=job_id,
        title=filename,
        language=lang,
        sourceType="report",
        date="2026-07-01",
        ingested=datetime.utcnow().isoformat() + "Z",
        excerpt=text[:300] if text else "(no text extracted)",
        summary=ml_engine.generate_summary(text),
        pages=1,
    )
    documents_db.append(doc)
    database.save_document(doc.model_dump())

    new_entities = extract_entities(text)
    for ent in new_entities:
        ent["documentId"] = job_id
    entities_db.extend(new_entities)
    database.save_entities(new_entities)

    new_edges = compute_edges(new_entities)
    for edge in new_edges:
        edge["documentId"] = job_id
    edges_db.extend(new_edges)
    database.save_edges(new_edges)

    if text:
        ml_engine.index_document(job_id, text, filename, lang)

    return job

# ---- routes ----
@app.get("/")
def root():
    return {"status": "backend is alive"}

@app.get("/api/health")
def get_system_health():
    total_bytes = sum(
        os.path.getsize(os.path.join(UPLOAD_DIR, f))
        for f in os.listdir(UPLOAD_DIR)
        if os.path.isfile(os.path.join(UPLOAD_DIR, f))
    )
    index_size_gb = round(total_bytes / (1024 ** 3), 4)
    return {
        "offline": False,
        "externalCalls": None,
        "uptimeHours": round((time.monotonic()-STARTED)/3600, 2),
        "indexSizeGB": index_size_gb,
        "lastIngestion": documents_db[-1].ingested if documents_db else None,
        "services": [
            {"name": "Index", "status": "ok" if ml_engine._collection.count() else "empty"},
            {"name": "OCR", "status": "ok" if shutil.which(pytesseract.pytesseract.tesseract_cmd) else "missing"},
            {"name": "Embedding", "status": "ok" if ml_engine._embedder is not None else "missing"},
        ],
    }

@app.get("/api/corpus-stats")
def get_corpus_stats():
    return {
        "documents": len(documents_db),
        "languagesPresent": len(set(d.language for d in documents_db)) if documents_db else 0,
        "lastIngestion": documents_db[-1].ingested if documents_db else None,
        "newToday": sum(d.ingested.startswith(datetime.utcnow().date().isoformat()) for d in documents_db),
    }

@app.get("/api/documents", response_model=List[DocumentRecord])
def get_documents():
    return documents_db

@app.get("/api/documents/{doc_id}", response_model=Optional[DocumentRecord])
def get_document(doc_id: str):
    for doc in documents_db:
        if doc.id == doc_id:
            return doc
    return None

@app.post("/api/ingest")
async def ingest_document(file: UploadFile = File(...)):
    job_id = "J-" + uuid.uuid4().hex[:8]
    file_path = os.path.join(UPLOAD_DIR, file.filename)

    with open(file_path, "wb") as f:
        f.write(await file.read())

    ext = file.filename.lower().split(".")[-1]

    if ext == "pdf":
        text = extract_text_from_pdf(file_path)
    elif ext in ["png", "jpg", "jpeg", "tiff", "bmp"]:
        text = extract_text_from_image(file_path)
    else:
        text = ""

    try:
        lang = detect(text) if text else "unknown"
    except Exception:
        lang = "unknown"

    return await run_in_threadpool(process_document, job_id, file.filename, text, lang)

@app.get("/api/ingestion-jobs")
def get_ingestion_jobs():
    return ingestion_jobs

@app.get("/api/entities")
def get_entities(document_id: Optional[str] = None):
    if document_id:
        filtered_entities = [e for e in entities_db if e.get("documentId") == document_id]
        entity_ids = {e["id"] for e in filtered_entities}
        filtered_edges = [
            e for e in edges_db
            if e.get("documentId") == document_id
            and e.get("from") in entity_ids
            and e.get("to") in entity_ids
        ]
        return {"entities": filtered_entities, "edges": filtered_edges}
    return {"entities": entities_db, "edges": edges_db}

@app.get("/api/cases", response_model=List[CaseRecord])
def get_cases():
    return cases_db

@app.get("/api/cases/{case_id}", response_model=Optional[CaseRecord])
def get_case(case_id: str):
    for c in cases_db:
        if c.id == case_id:
            return c
    return None

@app.delete("/api/documents/{doc_id}")
def delete_document(doc_id: str):
    global documents_db, entities_db, edges_db, ingestion_jobs

    documents_db[:] = [d for d in documents_db if d.id != doc_id]
    entities_db[:] = [e for e in entities_db if e.get("documentId") != doc_id]
    edges_db[:] = [e for e in edges_db if e.get("documentId") != doc_id]
    ingestion_jobs[:] = [j for j in ingestion_jobs if j.get("id") != doc_id]

    try:
        ml_engine._collection.delete(where={"documentId": doc_id})
    except Exception:
        pass

    database.delete_document_row(doc_id)
    database.delete_entities_for_document(doc_id)
    database.delete_edges_for_document(doc_id)
    database.delete_ingestion_job(doc_id)

    return {"success": True, "message": f"Document {doc_id} deleted"}

@app.post("/api/cases", response_model=CaseRecord)
def create_case(case: CaseRecord):
    cases_db.append(case)
    database.save_case(case.model_dump())
    return case

@app.post("/api/login")
def login(payload: LoginRequest):
    user = database.get_user(payload.username)
    if user and user["password"] == payload.password:
        return {"success": True, "username": user["username"], "role": user["role"]}
    return {"success": False, "message": "Invalid username or password"}

@app.post("/api/register")
def register(payload: LoginRequest):
    if database.get_user(payload.username):
        return {"success": False, "message": "Username already exists"}
    database.create_user(payload.username, payload.password, "analyst")
    return {"success": True, "message": "User created"}

@app.post("/api/query", response_model=QueryResult)
def run_query(payload: QueryRequest):
    query_text = payload.query

    try:
        detected_lang = detect(query_text) if query_text else "en"
    except Exception:
        detected_lang = "en"

    raw = retrieval.search(ml_engine._collection, ml_engine._embedder,
                           query_text, payload.document_id)
    return QueryResult(
        id="Q-" + uuid.uuid4().hex[:6], query=query_text,
        detectedLanguage=detected_lang, answer=retrieval.extract(query_text, raw),
        sources=[QuerySources(**m) for m in raw],
        generatedAt=datetime.utcnow().isoformat() + "Z",
    )
