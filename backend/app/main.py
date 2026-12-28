from app import scan
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from . import engine

app = FastAPI(title="Medication Safety Checker API", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://medication-safety-checker.vercel.app"],
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_methods=["*"],
    allow_headers=["*"],
)


class NormalizeRequest(BaseModel):
    medicines: list[str] = Field(min_length=1, max_length=30)


class QuestionsRequest(NormalizeRequest):
    age: int = Field(ge=0, le=120)
    conditions: list[str] = []
    answers: dict[str, bool] = {}


class CheckRequest(QuestionsRequest):
    pass


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/conditions")
def conditions():
    """Tick-list of conditions the rules can use."""
    return {"conditions": engine.conditions_list()}


@app.get("/coverage")
def coverage():
    """How many STOPP/START criteria are implemented, verified and not assessable."""
    return engine.coverage()


@app.post("/normalize")
def normalize(req: NormalizeRequest):
    return {"medicines": engine.normalize(req.medicines)}


@app.post("/questions")
def questions(req: QuestionsRequest):
    normalized = engine.normalize(req.medicines)
    return {"questions": engine.required_questions(normalized, req.age, req.conditions, req.answers)}


class ExtractRequest(BaseModel):
    text: str = Field(max_length=5000)


@app.post("/extract")
def extract(req: ExtractRequest):
    """Medicine names found in text read from a photo. Nothing is stored."""
    return scan.read(req.text)


@app.post("/check")
def check(req: CheckRequest):
    normalized = engine.normalize(req.medicines)
    report = engine.run_checks(normalized, req.age, req.answers, req.conditions)
    report["medicines"] = normalized
    return report
