from typing import Dict
import re

STOPWORDS = set("""
a an and the is are was were to of in for on with at by from up as about into over after before under again further then once here there when where why how all any both each few more most other some such no nor not only own same so than too very can will just don should now
after before above below between during without within against while through because until unless although though if or but
are isn't wasn't weren't haven't hasn't hadn't don't doesn't didn't won't wouldn't can't cannot
""".split())


def summarize_text(text: str, max_sentences: int = 3) -> str:
    sentences = re.split(r"(?<=[.!?])\s+", text.strip())
    if len(sentences) <= max_sentences:
        return text.strip()
    words = re.findall(r"\w+", text.lower())
    freq = {}
    for w in words:
        if w in STOPWORDS:
            continue
        freq[w] = freq.get(w, 0) + 1
    scores = []
    for s in sentences:
        s_words = re.findall(r"\w+", s.lower())
        score = sum(freq.get(w, 0) for w in s_words)
        scores.append((score, s))
    top = [s for _, s in sorted(scores, key=lambda t: t[0], reverse=True)[:max_sentences]]
    return " ".join(top)


ALERT_KEYWORDS = ["critical", "abnormal", "high", "low", "positive", "negative", "urgent"]


def analyze_report(content: str) -> Dict:
    summary = summarize_text(content)
    alerts = []
    for k in ALERT_KEYWORDS:
        if re.search(rf"\b{k}\b", content, re.IGNORECASE):
            alerts.append(k)
    return {"summary": summary, "alerts": list(sorted(set(alerts)))} 