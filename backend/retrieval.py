"""Unicode BM25 and reciprocal rank fusion over a scoped Chroma collection."""
from collections import Counter, defaultdict
from heapq import nlargest
from math import log1p
import unicodedata


def terms(value):
    normalized = unicodedata.normalize("NFKC", value).casefold()
    return "".join(c if c.isalnum() or unicodedata.category(c).startswith("M")
                   else " " for c in normalized).split()


def lexical(query, chunks):
    vocab = set(terms(query))
    if not vocab:
        return []
    lengths, counts, df = {}, {}, Counter()
    for key, text in chunks.items():
        tokens = terms(text)
        lengths[key] = len(tokens)
        count = Counter(t for t in tokens if t in vocab)
        if count:
            df.update(count.keys())
            counts[key] = count
    n = len(lengths)
    avg = sum(lengths.values()) / max(n, 1) or 1
    scores = {}
    for key, count in counts.items():
        norm = 1.5 * (.25 + .75 * lengths[key] / avg)
        scores[key] = sum(log1p((n - df[t] + .5) / (df[t] + .5)) *
                          f * 2.5 / (f + norm) for t, f in count.items())
    return nlargest(30, scores, key=lambda k: (scores[k], k))


def search(collection, encoder, query, scope=None, k=5):
    if not terms(query):
        return []
    filters = {"where": {"documentId": scope}} if scope else {}
    records = {}
    offset = 0
    while True:
        page = collection.get(**filters, limit=512, offset=offset, include=["documents", "metadatas"])
        for key, text, meta in zip(page["ids"], page["documents"], page["metadatas"]):
            if text and meta and (not scope or meta.get("documentId") == scope):
                records[key] = (text, meta)
        offset += len(page["ids"])
        if len(page["ids"]) < 512:
            break
    if not records:
        return []
    sparse = lexical(query, {key: r[0] for key, r in records.items()})
    vectors = encoder.encode([query], show_progress_bar=False).tolist()
    result = collection.query(query_embeddings=vectors, n_results=min(30,len(records)),
                              include=["distances"], **filters)
    dense = [key for key, distance in zip(result["ids"][0], result["distances"][0])
             if key in records and distance <= .65]
    rankings = defaultdict(dict)
    for channel, ids in [("keywordRank", sparse), ("semanticRank", dense)]:
        for rank, key in enumerate(ids, 1):
            rankings[key][channel] = rank
    scores = {key: sum(1/(60+r) for r in ranks.values()) for key,ranks in rankings.items()}
    selected, seen, used = [], [], Counter()
    while scores and len(selected) < k:
        def priority(key):
            text, meta = records[key]
            tokens = set(terms(text))
            overlap = max((len(tokens & s)/max(1,len(tokens | s)) for s in seen), default=0)
            return scores[key] * (1-.45*overlap) / (1+.25*used[meta["documentId"]]), key
        key = max(scores, key=priority)
        text, meta = records[key]
        score = scores.pop(key)
        tokens = set(terms(text))
        if tokens in seen:
            continue
        seen.append(tokens)
        used[meta["documentId"]] += 1
        selected.append(dict(documentId=meta["documentId"], documentTitle=meta.get("documentTitle","Untitled"),
                             snippet=text, language=meta.get("language","en"), chunkId=key,
                             confidence=round(score * 30.5, 4), **rankings[key]))
    return selected


def extract(query, matches):
    if not matches:
        return "No matching passages. Try another phrase or widen the document selection."
    keys = set(terms(query))
    lines = []
    for index, match in enumerate(matches[:3], 1):
        sentences = match["snippet"].split(". ")
        best = max(sentences, key=lambda s: len(keys.intersection(terms(s))))
        lines.append(f"[{index}] {best.strip()}")
    return "\n\n".join(lines)
