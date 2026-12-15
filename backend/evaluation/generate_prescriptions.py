"""Creates synthetic (made-up) prescriptions for older adults. NO real patient data.
Each is built from a realistic 'persona' plus random add-ons, so a pharmacist sees plausible lists.
Run from backend/:  python3 -m evaluation.generate_prescriptions"""
import csv
import random
from pathlib import Path

from app import engine

SEED, N = 2026, 100
OUT = Path(__file__).parent / "synthetic_prescriptions.csv"

# slot = (probability it is included, [alternatives])
PERSONAS = [
 dict(name="Diabetes and blood pressure", conds=["diabetes"], maybe={"vascular_disease":.3,"frequent_hypoglycaemia":.2},
      slots=[(1,["Glycomet","Amaryl","Daonil","Januvia","Forxiga","Jardiance","Actos"]),(1,["Telma","Telma H","Amlokind","Stamlo","Losar","Cardace","Envas","Met XL"]),(.6,["Atorva","Rosuvas"]),(.5,["Ecosprin 75"])]),
 dict(name="Heart failure", conds=["heart_failure"], maybe={"atrial_fibrillation":.4},
      slots=[(1,["Lasix","Lasilactone"]),(1,["Cardace","Envas","Telma"]),(.8,["Concor","Metolar","Nebicard"]),(.4,["Aldactone"]),(.3,["Lanoxin"]),(.3,["Brufen","Voveran","Wysolone"])]),
 dict(name="Atrial fibrillation", conds=["atrial_fibrillation"], maybe={"previous_stroke":.3,"vascular_disease":.3},
      slots=[(.8,["Eliquis","Xarelto","Acitrom","Pradaxa"]),(.5,["Clopilet","Ecosprin 75"]),(.8,["Met XL","Concor"]),(.3,["Calaptin","Dilzem"])]),
 dict(name="Coronary disease", conds=["coronary_artery_disease","vascular_disease"], maybe={"angina":.5},
      slots=[(1,["Ecosprin 75"]),(.5,["Clopilet"]),(.7,["Atorva","Rosuvas"]),(.4,["Sorbitrate","Isordil"]),(.8,["Met XL","Concor"]),(.5,["Cardace"]),(.3,["Brufen","Voveran","Combiflam"])]),
 dict(name="Osteoarthritis pain", conds=["osteoarthritis"], maybe={"peptic_ulcer_history":.2,"gout":.15},
      slots=[(1,["Brufen","Voveran","Zerodol P","Combiflam","Dolo 650","Tramazac"]),(.2,["Wysolone"]),(.4,["Pan 40","Omez","Razo"]),(.3,["Shelcal"])]),
 dict(name="Dementia", conds=["dementia"], maybe={"parkinsonism":.15,"recurrent_falls":.3},
      slots=[(1,["Aricept","Admenta","Exelon"]),(.35,["Avil","Atarax"]),(.3,["Oxytol","Detrusitol"]),(.35,["Risperdal","Oleanz","Seroquel"]),(.3,["Alprax","Rivotril"]),(.3,["Concor","Metolar"])]),
 dict(name="Prostate and bladder", conds=["bph_symptoms"], maybe={"urge_incontinence":.3,"constipation":.3},
      slots=[(.9,["Urimax","Veltam"]),(.4,["Dutas","Finast"]),(.4,["Oxytol","Detrusitol"]),(.2,["Tadacip"]),(.3,["Sorbitrate"])]),
 dict(name="Parkinson's", conds=["parkinsonism"], maybe={"recurrent_falls":.4},
      slots=[(1,["Syndopa","Tidomet"]),(.5,["Pacitane"]),(.3,["Mirapex"]),(.3,["Perinorm","Stemetil"]),(.2,["Risperdal","Serenace"])]),
 dict(name="Anxiety, sleep, mood", conds=[], maybe={"major_depression":.6,"severe_anxiety":.5,"recurrent_falls":.4},
      slots=[(.9,["Alprax","Rivotril","Zolfresh","Nitrest","Calmpose"]),(.6,["Nexito","Zoloft","Tryptomer","Duzela","Mirtaz"]),(.3,["Avil"]),(.3,["Telma","Amlokind"])]),
 dict(name="COPD or asthma", conds=["copd"], maybe={"asthma":.3},
      slots=[(.8,["Spiriva","Foracort","Seroflo"]),(.3,["theophylline"]),(.25,["Wysolone"]),(.3,["Alprax"])]),
 dict(name="Gout and blood pressure", conds=["gout"], maybe={"vascular_disease":.2},
      slots=[(.5,["Zyloric","Uloric"]),(.5,["Brufen","Voveran","colchicine"]),(1,["Telma H","Losar H","Lasix","Amlokind"]),(.3,["Ecosprin 75"])]),
 dict(name="Osteoporosis", conds=[], maybe={"osteoporosis":.8,"fragility_fracture":.5},
      slots=[(1,["Shelcal","Uprise D3"]),(.5,["Fosamax"]),(.3,["Wysolone"]),(.3,["Pan 40"])]),
 dict(name="Epilepsy or nerve pain", conds=[], maybe={"seizure_disorder":.5,"neuropathic_pain":.5,"recurrent_falls":.4},
      slots=[(.7,["Tegretol","Eptoin","Levipil","Oxetol","Keppra"]),(.6,["Lyrica","Gabapin"]),(.3,["Nexito","Zoloft"])]),
 dict(name="Blood thinner and pain", conds=["atrial_fibrillation"], maybe={"previous_major_bleeding":.2},
      slots=[(1,["Acitrom","Eliquis"]),(.6,["Brufen","Voveran","Dolo 650"]),(.3,["Nexito","Zoloft"])]),
 dict(name="Simple list (control)", conds=[], maybe={},
      slots=[(.7,["Dolo 650"]),(.8,["Shelcal","Uprise D3"]),(.5,["Thyronorm"]),(.4,["Pan 40"]),(.3,["Folvite"])]),
]

def main():
    rng = random.Random(SEED)
    rows = []
    for i in range(N):
        p = PERSONAS[i % len(PERSONAS)]
        meds = []
        for prob, alts in p["slots"]:
            if rng.random() < prob:
                m = rng.choice(alts)
                if m not in meds: meds.append(m)
        if not meds: meds = ["Dolo 650"]
        conds = list(p["conds"]) + [c for c, pr in p["maybe"].items() if rng.random() < pr]
        age = rng.randint(65, 92)
        norm = engine.normalize(meds)
        answers = {q["key"]: rng.random() < .5 for q in engine.required_questions(norm, age, conds)}
        rows.append({
            "id": f"P{i+1:03d}", "persona": p["name"], "age": age, "medicines": ";".join(meds),
            "conditions": ";".join(conds), "answers": ";".join(f"{k}={'yes' if v else 'no'}" for k, v in answers.items()),
        })
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
    print(f"wrote {len(rows)} synthetic prescriptions to {OUT}")

if __name__ == "__main__":
    main()
