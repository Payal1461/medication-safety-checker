from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from . import engine

app = FastAPI(title="Medication Safety Checker API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],  # React dev servers
    allow_methods=["*"],
    allow_headers=["*"],
)


class NormalizeRequest(BaseModel):
    medicines: list[str] = Field(min_length=1, max_length=30)


class QuestionsRequest(NormalizeRequest):
    age: int = Field(ge=0, le=120)


class CheckRequest(QuestionsRequest):
    answers: dict[str, bool] = {}


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/normalize")
def normalize(req: NormalizeRequest):
    """Step 1: show the user what each medicine was matched to (they confirm fuzzy matches)."""
    return {"medicines": engine.normalize(req.medicines)}


@app.post("/questions")
def questions(req: QuestionsRequest):
    """Step 2: which follow-up questions are needed for THESE medicines."""
    return {"questions": engine.required_questions(engine.normalize(req.medicines), req.age)}


@app.post("/check")
def check(req: CheckRequest):
    """Step 3: run the rules and return the report."""
    normalized = engine.normalize(req.medicines)
    report = engine.run_checks(normalized, req.age, req.answers)
    report["medicines"] = normalized
    return report
