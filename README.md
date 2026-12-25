# Cypher · Evidence studio

Search multilingual documents with LaBSE, Chroma and BM25. Compare the keyword and semantic ranks of each passage in a two-pane reader.

**Public demo** · Use public or synthetic documents only. The welcome screen provides navigation only. The API has no production access controls. The query route builds local excerpts, but ingestion can use Gemini for summaries and the application uses an external database. Model downloads may require network access.

## How a query runs

```mermaid
flowchart LR
 A[Question and scope] --> B[Unicode BM25]
 A --> C[LaBSE + Chroma]
 B --> D[Reciprocal rank fusion]
 C --> D
 D --> E[Overlap and document diversity]
 E --> F[Extracted passages and source reader]
```

- [Retrieval](backend/retrieval.py) reads scoped chunks in pages of 512. BM25 uses k1 1.5 and b 0.75. The dense branch retains Chroma distances up to 0.65. This cutoff needs corpus-specific evaluation.
- Each branch contributes up to 30 candidates. Fused scores sum 1/(60 + rank). Selection penalizes token overlap and repeated documents. The API's legacy confidence field is a normalized rank score, never a probability.
- [FastAPI](backend/main.py) returns up to five passages and extracts sentences from the leading three. Single-document searches use the same ranking. Read the original passage before drawing conclusions. The lexical scan scales linearly with the scoped corpus.
- [Evidence studio](src/routes/_app.query.tsx) supports document filters, keyboard submission and ranked source inspection. Dashboard drafts are consumed on opening the console. Results remain in component memory.

### Checks

Run `cd backend && python -m unittest test_retrieval` to exercise multilingual token matching, scope filtering, rank fusion and empty queries with a mock vector store. The full demo requires the existing database and model configuration. Use `TESSERACT_CMD` if the OCR binary is outside PATH.

## Internship background and original evaluation

The following archived description covers the internship design, prior screenshots and historical metrics. Those figures do not evaluate the current public retrieval implementation.

<details>
<summary>Original project notes, contributors and references</summary>

## 👥 Developers

This project was developed by:

**Mr. Anant Arora**
B.Tech, Computer Science Engineering (Specialization: Data Science) — 3rd Year

**Ms. Shriya Dwivedi**
B.Tech, Computer Science Engineering (Specialization: Data Science) — 3rd Year

This project was built as part of their **3rd Year Summer Internship at the SSPL (Scientific Analysis Group / Solid State Physics Laboratory), DRDO**, under the guidance of their assigned mentor.

---

> ## ⚠️ Important: This is a Prototype/Demonstration Build
>
> This repository is a **reconstructed prototype** built to showcase the architecture, design decisions, and technical approach developed during a DRDO–SSPL internship.
>
> The original project was developed and executed **entirely on DRDO's secured internal desktop infrastructure**, under strict offline, no-Wi-Fi conditions, as required for defence-related work. **Interns are not permitted to develop, store, or carry classified/organizational project code on personal laptops or external devices.**
>
> As a result, **this GitHub version is a self-built replica/prototype**, created independently after the internship, to demonstrate the same system design, pipeline architecture, and technical stack that was implemented at DRDO — using only open-source data and tools. It is intended as a **portfolio and evaluation artifact**, not the original DRDO deployment.
>
> All performance numbers, architecture decisions, and challenges documented below reflect the actual internship work and evaluation report.

---

## 📌 Overview

Defence intelligence analysts in India work with open-source intelligence (OSINT) — news articles, reports, and field documentation — written across **Hindi, English, Urdu, and Tamil**, often mixed within the same document or sentence. Cloud-based AI tools are not viable in this setting due to strict **data confidentiality requirements**.

This project builds a **fully local, offline Retrieval-Augmented Generation (RAG) pipeline** that allows an analyst to type a question in plain English and receive a **grounded, cited answer** — drawn only from indexed multilingual documents, with **zero data ever leaving the system**.

---

## 🎯 Objectives

- Build a multilingual document ingestion and chunking pipeline for technical/intelligence-domain content
- Integrate a cross-lingual embedding model that works across Hindi, English, Urdu, and Tamil without language-specific logic
- Design a vector database schema enriched with entity, language, and source metadata
- Deploy a quantized, local LLM with structured prompting to prevent hallucination
- Implement a programmatic citation-tracking module (not LLM-generated citations)
- Build an analyst-facing chat interface combining all components
- Evaluate the system across retrieval accuracy, groundedness, citation accuracy, and query success rate

---

The system **never sends data over a network** — every model, from embeddings to generation, runs entirely on local hardware.

---

## 🛠️ Technology Stack

| Component | Technology | Purpose / Justification |
|---|---|---|
| **Document Ingestion** | PyMuPDF, pdfplumber | Robust PDF text extraction, including multi-column technical report layouts |
| **Language Detection** | Lingua (Python) | Higher accuracy than `langdetect` on short Indic-language text segments |
| **Text Preprocessing** | Custom Python pipeline | Fine-grained Unicode normalization across Devanagari, Arabic, and Roman scripts |
| **Named Entity Recognition (NER)** | mBERT + IndicBERT (HuggingFace, Hybrid) | Combines general multilingual coverage (mBERT) with Indian-language specialization (IndicBERT) for PERSON, LOCATION, ORGANIZATION, EVENT, DATE-TIME extraction |
| **Sentence Embeddings** | LaBSE (HuggingFace) | Cross-lingual semantic alignment — lets an English query retrieve a relevant Hindi/Urdu/Tamil chunk |
| **Vector Database** | ChromaDB (primary), FAISS (fallback) | Native metadata filtering (language, entity type) combined with semantic similarity search |
| **LLM Orchestration** | LangChain | Manages prompt construction, chunking splitter, and the Ollama generation call chain |
| **Local LLM** | LLaMA 3 8B Instruct, Q4_K_M quantized | Best open-weight instruction-following model that runs smoothly on CPU hardware after quantization |
| **Local Inference Server** | Ollama | Serves the quantized LLM via a local REST API — no external network calls |
| **Citation Tracking** | Custom Python module | Builds citations programmatically from retrieved-chunk metadata (not LLM-generated) to prevent hallucinated citations |
| **User Interface** | Gradio | Chat-style analyst interface with citation panel, confidence indicator, and document upload |

---

## 🌐 Languages Supported (Tier 1)

| Language | Reasoning |
|---|---|
| Hindi | High document volume in OSINT corpus; strong pre-trained model support |
| English | Primary query language for analysts |
| Urdu | Common in regional intelligence sources |
| Tamil | Common in regional/field documentation |

*Architecture is designed to extend to additional Indian languages, but this would require new validation data per language before being claimed as reliable.*

---

## 📊 Dataset Summary

| Language | Documents | Chunks | Source Type |
|---|---|---|---|
| English | 87 | 6,240 | Technical reports, open-source research papers |
| Hindi | 54 | 3,890 | News articles, government publications |
| Urdu | 31 | 2,180 | News portals, public intelligence reports |
| Tamil | 28 | 1,950 | Regional news, field documentation |
| Mixed/Code-switched | 19 | 980 | Social media content, informal field notes |
| **Total** | **219** | **15,240** | — |

> All documents were collected exclusively from **publicly available, open-source** repositories, news portals, and research archives. **No classified or restricted material was used at any stage.**

---

## 📈 Evaluation Results

### Retrieval Performance

| Metric | Score |
|---|---|
| Precision @ Top-1 | 0.74 |
| Precision @ Top-3 | 0.81 |
| Precision @ Top-5 | 0.85 |
| Mean Reciprocal Rank (MRR) | 0.79 |
| Cross-lingual retrieval precision (Top-3) | 0.80 |
| Recall @ Top-5 | 0.88 |

### LLM Response Quality

| Metric | Score |
|---|---|
| End-to-end query resolution accuracy | 87.5% (43/50 queries) |
| Context-adherence (groundedness) rate | 92% |
| Citation accuracy | 96% |
| Hallucination rate | 4% |
| Correct fallback on unanswerable queries | 100% (8/8 queries) |

### NER Performance (Hybrid mBERT + IndicBERT)

| Entity Type | Precision | Recall | F1 Score |
|---|---|---|---|
| PERSON | 0.81 | 0.77 | 0.79 |
| LOCATION | 0.84 | 0.80 | 0.82 |
| ORGANIZATION | 0.76 | 0.71 | 0.73 |
| EVENT | 0.69 | 0.65 | 0.67 |
| DATE-TIME | 0.88 | 0.85 | 0.86 |
| **Average** | **0.796** | **0.756** | **0.774** |

### System Performance Benchmarks

| Metric | Value |
|---|---|
| Average query-to-response latency | 4.2 seconds |
| Document ingestion speed | 12.4 chunks/second |
| Embedding generation speed | 38 chunks/second (CPU) |
| ChromaDB index size (15,240 chunks) | 847 MB |
| Peak RAM usage during query | 9.2 GB |
| Peak RAM usage during ingestion | 6.8 GB |

---

## 🖥️ System Requirements

| Component | Specification |
|---|---|
| Operating System | Ubuntu 22.04 LTS |
| Processor | Intel Core i7 (8-core, 2.6 GHz) or equivalent |
| RAM | 16 GB DDR4 (minimum) |
| Storage | 50 GB free disk space |
| Python | 3.10.12 |
| Ollama | 0.1.32 |
| LLaMA 3 Model | Meta-LLaMA-3-8B-Instruct, Q4_K_M (4.7 GB) |
| ChromaDB | 0.4.22 |
| LaBSE Model | 1.88 GB |
| LangChain | 0.1.16 |
| Gradio | 4.26.0 |

---

## 🧩 Key Design Decisions

- **Chunking strategy:** 512-token window with 50-token overlap — empirically tested against 256 and 1024-token windows; 512 gave the best retrieval precision (0.81 @ top-3).
- **LaBSE over multilingual-e5-large:** LaBSE scored a Mean Reciprocal Rank of 0.79 vs. 0.71 on cross-lingual query-document pairs, with the largest gap on Hindi↔English and Urdu↔English pairs.
- **ChromaDB over FAISS as primary index:** Native metadata filtering (by language, entity type) was more valuable than FAISS's raw speed advantage for this use case. FAISS is retained as a fallback.
- **Programmatic citations, not LLM-generated:** Citations are built directly from the metadata of chunks that were actually retrieved and injected into the LLM's context — not generated by the LLM itself — because LLMs can and do hallucinate citations.
- **Confidence-threshold refusal:** The system is explicitly instructed to respond with `"Insufficient context found in the indexed documents"` when retrieved chunks are not relevant enough, rather than generating a plausible-sounding but ungrounded answer.

---

## 🐞 Challenges Encountered

| Challenge | Root Cause | Fix | Result |
|---|---|---|---|
| Cross-lingual retrieval failure on transliterated Hindi (Roman script) | LaBSE poorly trained on transliterated text | Added transliteration normalization step before embedding | Accuracy improved 0.61 → 0.78 |
| LLaMA 3 ignoring citation instructions | Weak prompt structure | Added explicit negative instruction + structured context block with labeled metadata | Citation omission dropped 34% → 6% |
| ChromaDB metadata filtering latency (>8s) | Filtering applied across full 15,240-chunk collection | Two-step retrieval: top-20 via vector search first, then metadata filter on the smaller set | Latency dropped 6.8s → 2.1s |
| PDF extraction inconsistencies on multi-column DRDO reports | Standard extraction libraries jumbled multi-column text | Custom layout-detection step using pdfplumber to isolate columns before extraction | Clean, reading-order text extraction |

---

## ⚠️ Limitations

- **Language coverage:** Reliable only for Hindi, English, Urdu, Tamil. Other Indian languages are not consistently supported by the current NER/preprocessing pipeline.
- **Hardware requirements:** Needs ≥16 GB RAM to run LaBSE and LLaMA 3 concurrently — may be restrictive in lightweight field deployments.
- **Static document index:** No live/automatic ingestion — documents must be manually uploaded.
- **Single-turn queries only:** The system does not retain conversational memory between queries; follow-up questions like *"tell me more about the second person"* are not supported.
- **Multi-source synthesis limits:** When a query requires combining 5+ chunks at once, the 8B model under 4-bit quantization can lose track of earlier context.

---

## 🔮 Future Work

- Hybrid sparse-dense retrieval (BM25 + LaBSE) for domain-specific technical queries
- Extend NER/preprocessing to all 22 scheduled Indian languages
- Add lightweight conversational memory for follow-up queries
- Real-time/automated document ingestion pipeline
- Evaluate LLaMA 3 70B on higher-RAM hardware for improved multi-source synthesis
- Fine-tune LaBSE on a domain-specific intelligence corpus to improve retrieval precision beyond the current 0.80 baseline

---

## 📸 Dashboard Screenshots

### **Project Screenshots**

#### **1. Login Page**
![Login Page](screenshots/login_page.png)

#### **2. Dashboard**
![Dashboard](screenshots/dashboard.png)

#### **3. Query Console**
![Query Console](screenshots/query.png)

#### **4. Document Ingestion**
![Ingestion](screenshots/ingestion.png)

#### **5. Case Files**
![Case Files](screenshots/case_files.png)

#### **6. Summary & Details**
![Summary](screenshots/summary.png)

---

## 📚 References

This project's design was informed by prior research, including:

- Lewis et al., *Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks*, NeurIPS 2020
- Feng et al., *Language-Agnostic BERT Sentence Embedding (LaBSE)*, 2020
- Frantar et al., *GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers*, 2022
- Meta AI, *Introducing Meta Llama 3*, 2024
- Nakano et al., *WebGPT: Browser-assisted Question-Answering with Human Feedback*, 2021

*(Full reference list available in the project report.)*

---

## 👤 Author

**Developed as part of a DRDO–SSPL Internship**
Mentor: Mr. Pankaj Kashyap Scientist-E, SSPL, DRDO
**Developers: Mr Anant Arora and Ms Shriya Dwivedi**
> This repository reflects the technical design and findings of that internship, rebuilt independently as an offline-safe, non-classified prototype for demonstration purposes.

---

## 📄 License

This project is shared for educational and portfolio purposes only. No classified, restricted, or DRDO-proprietary material is included in this repository.


</details>
