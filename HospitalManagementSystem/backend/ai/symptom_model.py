from typing import List, Dict
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB

# Tiny illustrative dataset; replace with real data in production
TRAIN_SYMPTOMS = [
    "fever cough sore throat fatigue",
    "chest pain shortness breath sweating",
    "headache nausea sensitivity light",
    "abdominal pain diarrhea vomiting",
    "fever rash joint pain",
    "sneezing runny nose congestion",
]
TRAIN_LABELS = [
    "flu",
    "heart_attack",
    "migraine",
    "food_poisoning",
    "dengue",
    "common_cold",
]

class SymptomClassifier:
    def __init__(self):
        self.vectorizer = TfidfVectorizer()
        self.model = MultinomialNB()
        X = self.vectorizer.fit_transform(TRAIN_SYMPTOMS)
        self.model.fit(X, TRAIN_LABELS)

    def predict(self, symptoms: List[str]) -> List[Dict]:
        text = " ".join(symptoms)
        X = self.vectorizer.transform([text])
        proba = self.model.predict_proba(X)[0]
        classes = list(self.model.classes_)
        ranked = sorted(zip(classes, proba), key=lambda t: t[1], reverse=True)
        results = [{"disease": c, "probability": round(float(p), 4)} for c, p in ranked[:3]]
        return results


MODEL = SymptomClassifier() 