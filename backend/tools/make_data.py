"""Generates app/data/classes.json, conditions.json, asks.json and drugs.csv.
Class memberships and brand compositions are DRAFT knowledge that a pharmacist must confirm."""
import csv, json
from pathlib import Path
OUT = Path(__file__).resolve().parent.parent / "app" / "data"

CLASSES = {
 "beta_blocker": ["atenolol","metoprolol","bisoprolol","carvedilol","propranolol","nebivolol","labetalol","sotalol","nadolol"],
 "non_selective_beta_blocker": ["propranolol","nadolol","sotalol","carvedilol","labetalol"],
 "calcium_channel_blocker": ["amlodipine","nifedipine","felodipine","cilnidipine","lercanidipine","verapamil","diltiazem"],
 "loop_diuretic": ["furosemide","torsemide","bumetanide"],
 "thiazide_diuretic": ["hydrochlorothiazide","chlorthalidone","indapamide","metolazone"],
 "centrally_acting_antihypertensive": ["methyldopa","clonidine","moxonidine","rilmenidine","guanfacine"],
 "ace_inhibitor": ["enalapril","ramipril","lisinopril","perindopril","captopril","benazepril","fosinopril","quinapril"],
 "arb": ["losartan","telmisartan","olmesartan","valsartan","candesartan","irbesartan","azilsartan"],
 "aldosterone_antagonist": ["spironolactone","eplerenone"],
 "potassium_sparing_diuretic": ["amiloride","triamterene"],
 "alpha_blocker_antihypertensive": ["doxazosin","terazosin","prazosin"],
 "antihypertensive": ["beta_blocker","calcium_channel_blocker","loop_diuretic","thiazide_diuretic","centrally_acting_antihypertensive","ace_inhibitor","arb","aldosterone_antagonist","alpha_blocker_antihypertensive"],
 "pde5_inhibitor": ["sildenafil","tadalafil","vardenafil","avanafil"],
 "nitrate": ["isosorbide_mononitrate","isosorbide_dinitrate","glyceryl_trinitrate"],
 "nsaid": ["ibuprofen","diclofenac","naproxen","aceclofenac","nimesulide","piroxicam","ketorolac","indomethacin","mefenamic_acid","etoricoxib","celecoxib","meloxicam"],
 "nsaid_non_cox2": ["ibuprofen","diclofenac","naproxen","aceclofenac","nimesulide","piroxicam","ketorolac","indomethacin","mefenamic_acid","meloxicam"],
 "systemic_corticosteroid": ["prednisolone","prednisone","methylprednisolone","dexamethasone","deflazacort","hydrocortisone","betamethasone"],
 "statin": ["atorvastatin","rosuvastatin","simvastatin","pravastatin","pitavastatin","lovastatin"],
 "antiplatelet": ["aspirin","clopidogrel","prasugrel","ticagrelor","ticlopidine","dipyridamole"],
 "vitamin_k_antagonist": ["warfarin","acenocoumarol"],
 "factor_xa_inhibitor": ["rivaroxaban","apixaban","edoxaban"],
 "anticoagulant": ["vitamin_k_antagonist","dabigatran","factor_xa_inhibitor"],
 "macrolide": ["azithromycin","clarithromycin","erythromycin","roxithromycin"],
 "p_gp_inhibitor": ["amiodarone","carvedilol","ciclosporin","dronedarone","itraconazole","ketoconazole","macrolide","quinine","ranolazine","tamoxifen","ticagrelor","verapamil"],
 "ssri": ["fluoxetine","sertraline","paroxetine","citalopram","escitalopram","fluvoxamine"],
 "snri": ["venlafaxine","desvenlafaxine","duloxetine"],
 "tca": ["amitriptyline","nortriptyline","imipramine","clomipramine","doxepin","dosulepin"],
 "antidepressant": ["ssri","snri","tca","mirtazapine","bupropion","trazodone","vortioxetine","agomelatine"],
 "non_tca_antidepressant": ["ssri","snri","mirtazapine","bupropion","trazodone","vortioxetine","agomelatine"],
 "antipsychotic": ["haloperidol","risperidone","olanzapine","quetiapine","clozapine","aripiprazole","chlorpromazine","trifluoperazine","amisulpride","sulpiride","lurasidone","paliperidone","flupentixol","fluphenazine","thioridazine"],
 "antipsychotic_anticholinergic": ["chlorpromazine","clozapine","olanzapine","flupentixol","fluphenazine","thioridazine"],
 "antipsychotic_except_clozapine_quetiapine": ["haloperidol","risperidone","olanzapine","aripiprazole","chlorpromazine","trifluoperazine","amisulpride","sulpiride","lurasidone","paliperidone","flupentixol","fluphenazine","thioridazine"],
 "benzodiazepine": ["alprazolam","clonazepam","diazepam","lorazepam","chlordiazepoxide","nitrazepam","oxazepam","clobazam","midazolam","temazepam"],
 "z_drug": ["zolpidem","zopiclone","eszopiclone","zaleplon"],
 "first_generation_antihistamine": ["chlorpheniramine","diphenhydramine","promethazine","hydroxyzine","pheniramine","cyproheptadine","dimenhydrinate","meclizine","doxylamine","triprolidine","brompheniramine"],
 "systemic_antimuscarinic": ["oxybutynin","tolterodine","trospium","solifenacin","darifenacin","fesoterodine"],
 "potent_anticholinergic": ["tca","chlorpromazine","clozapine","thioridazine","first_generation_antihistamine","systemic_antimuscarinic","hyoscine","procyclidine","benztropine","tizanidine","trihexyphenidyl"],
 "anticholinergic_burden_drugs": ["systemic_antimuscarinic","tca","first_generation_antihistamine","antipsychotic","hyoscine","dicyclomine","flavoxate"],
 "anticholinergic_antiparkinson": ["biperiden","orphenadrine","procyclidine","trihexyphenidyl"],
 "acetylcholinesterase_inhibitor": ["donepezil","rivastigmine","galantamine"],
 "nootropic": ["piracetam","aniracetam","ginkgo_biloba","phosphatidylserine","modafinil","omega_3","panax_ginseng","creatine"],
 "dopamine_agonist": ["pramipexole","ropinirole","rotigotine","bromocriptine"],
 "opioid": ["morphine","tramadol","codeine","fentanyl","buprenorphine","oxycodone","tapentadol","pethidine","methadone","pentazocine","dihydrocodeine"],
 "oral_iron": ["ferrous_sulphate","ferrous_fumarate","ferrous_ascorbate","ferrous_bisglycinate","ferrous_gluconate","carbonyl_iron","iron_polymaltose","ferric_ammonium_citrate"],
 "constipating_drug": ["systemic_antimuscarinic","oral_iron","opioid","verapamil","aluminium_hydroxide"],
 "laxative": ["lactulose","macrogol","bisacodyl","senna","sodium_picosulfate","liquid_paraffin","magnesium_hydroxide","lactitol","ispaghula","glycerin"],
 "osmotic_laxative": ["lactulose","macrogol","lactitol","sorbitol"],
 "fibre_supplement": ["ispaghula","psyllium","methylcellulose","sterculia","bran"],
 "ppi": ["omeprazole","esomeprazole","pantoprazole","rabeprazole","lansoprazole","dexrabeprazole","ilaprazole"],
 "h2_blocker": ["famotidine","ranitidine","cimetidine","nizatidine"],
 "gabapentinoid": ["gabapentin","pregabalin"],
 "antiepileptic": ["carbamazepine","oxcarbazepine","phenytoin","valproate","levetiracetam","lamotrigine","topiramate","phenobarbital","lacosamide"],
 "alpha_1_blocker": ["tamsulosin","silodosin","alfuzosin","doxazosin","terazosin","prazosin"],
 "alpha_1_blocker_except_silodosin": ["tamsulosin","alfuzosin","doxazosin","terazosin","prazosin"],
 "lama": ["tiotropium","umeclidinium","aclidinium","glycopyrronium"],
 "laba": ["formoterol","salmeterol","indacaterol","olodaterol","vilanterol","bambuterol"],
 "inhaled_corticosteroid": ["budesonide_inhaled","beclometasone_inhaled","fluticasone_inhaled","ciclesonide_inhaled","mometasone_inhaled"],
 "thiazolidinedione": ["pioglitazone","rosiglitazone"],
 "sglt2_inhibitor": ["dapagliflozin","empagliflozin","canagliflozin","ertugliflozin"],
 "long_half_life_sulfonylurea": ["glibenclamide","chlorpropamide","glimepiride"],
 "systemic_oestrogen": ["estradiol_oral","estradiol_valerate","conjugated_oestrogens"],
 "vaginal_oestrogen": ["estradiol_vaginal","estriol_vaginal","promestriene"],
 "progestogen": ["norethisterone","medroxyprogesterone","dydrogesterone","progesterone"],
 "systemic_androgen": ["testosterone"],
 "dmard": ["methotrexate","leflunomide","sulfasalazine","hydroxychloroquine","tofacitinib","baricitinib"],
 "oral_bisphosphonate": ["alendronate","risedronate","ibandronate"],
 "bisphosphonate": ["oral_bisphosphonate","zoledronic_acid"],
 "anti_resorptive": ["bisphosphonate","denosumab","raloxifene"],
 "vitamin_d": ["cholecalciferol","ergocalciferol","alfacalcidol","calcitriol"],
 "calcium": ["calcium_carbonate","calcium_citrate"],
 "xanthine_oxidase_inhibitor": ["allopurinol","febuxostat"],
 "five_alpha_reductase_inhibitor": ["finasteride","dutasteride"],
 "antibiotic": ["amoxicillin","clavulanic_acid","azithromycin","clarithromycin","erythromycin","ciprofloxacin","levofloxacin","ofloxacin","norfloxacin","cefixime","cefuroxime","cefpodoxime","ceftriaxone","doxycycline","cotrimoxazole","nitrofurantoin","metronidazole","linezolid"],
 "probiotic": ["bacillus_clausii","saccharomyces_boulardii","lactobacillus","bifidobacterium"],
 "topical_lidocaine_patch": ["lidocaine_patch"],
}
OTHER_GENERICS = ["metformin","sitagliptin","vildagliptin","levothyroxine","ondansetron","domperidone","metoclopramide","prochlorperazine",
 "cetirizine","levocetirizine","fexofenadine","montelukast","digoxin","amiodarone","dabigatran","memantine","theophylline",
 "colchicine","folic_acid","megestrol","desmopressin","levodopa","carbidopa","rivastigmine","teriparatide","propranolol","duloxetine",
 "paracetamol","aspirin","clopidogrel","ticagrelor","ticlopidine","denosumab","dipyridamole"]

CONDITIONS = {
 "vascular_disease":"Heart attack, stroke, heart stent or narrowed leg arteries","coronary_artery_disease":"Coronary artery disease (heart arteries narrowed)",
 "angina":"Angina (chest pain from the heart)","heart_failure":"Heart failure","atrial_fibrillation":"Atrial fibrillation (irregular heartbeat)",
 "heart_conduction_problem":"Heart block or other heart conduction problem","aortic_stenosis":"Narrowed aortic valve (aortic stenosis)","coronary_stent":"A heart stent",
 "severe_carotid_stenosis":"Severely narrowed neck (carotid) artery","acute_coronary_syndrome":"Recent heart attack or unstable angina","previous_stroke":"Previous stroke",
 "bleeding_disorder":"A bleeding disorder","recent_bleeding":"Recent serious bleeding","previous_major_bleeding":"A previous major bleed","previous_blood_clot":"Previous blood clot (leg or lung)",
 "low_bp_on_standing":"Dizziness or low blood pressure on standing","symptomatic_low_bp":"Low blood pressure with symptoms","fainting_history":"Fainting (syncope)",
 "gout":"Gout","diabetes":"Diabetes","frequent_hypoglycaemia":"Frequent low blood sugar episodes","dementia":"Dementia or serious memory problems","alzheimers_dementia":"Alzheimer's disease",
 "lewy_body_dementia":"Lewy body dementia","parkinson_disease_dementia":"Dementia with Parkinson's disease","delirium":"Delirium (sudden confusion)","parkinsonism":"Parkinson's disease or parkinsonism",
 "drug_induced_parkinsonism":"Parkinson-like symptoms caused by a medicine","essential_tremor":"Essential tremor","seizure_disorder":"Epilepsy or seizures",
 "psychotic_illness":"A psychotic illness (for example schizophrenia)","major_depression":"Major depression","severe_anxiety":"Severe, long-lasting anxiety","recurrent_falls":"Repeated falls",
 "narrow_angle_glaucoma":"Narrow-angle glaucoma","bph_symptoms":"Enlarged prostate (BPH) with urinary symptoms","urinary_retention":"Trouble emptying the bladder (urinary retention)",
 "bladder_outflow_obstruction":"Blocked urine flow (bladder outlet obstruction)","urinary_incontinence":"Bladder leakage (incontinence)","urge_incontinence":"Urgent need to pass urine or urge incontinence",
 "recurrent_uti":"Repeated urine infections","erectile_dysfunction":"Erectile dysfunction causing distress","atrophic_vaginitis":"Vaginal dryness or irritation after menopause",
 "breast_cancer":"Breast cancer (past or present)","constipation":"Long-standing constipation","peptic_ulcer_history":"Stomach or duodenal ulcer (past or present)",
 "upper_gi_disease":"Inflamed food pipe, stomach or duodenum","gi_bleeding":"Previous stomach or gut bleeding","gave":"Watermelon stomach (GAVE)","swallowing_difficulty":"Difficulty swallowing",
 "severe_reflux":"Severe acid reflux or a narrowed food pipe needing dilation","diverticular_disease":"Diverticular disease of the bowel","chronic_liver_disease":"Chronic liver disease",
 "copd":"COPD","asthma":"Chronic asthma","rheumatoid_arthritis":"Rheumatoid arthritis","osteoarthritis":"Osteoarthritis","osteoporosis":"Osteoporosis",
 "fragility_fracture":"A fracture from a minor fall or bump","neuropathic_pain":"Nerve pain (for example after shingles)",
}

ASK = {
 "taken_daily":"Are both taken every day (not only when needed)?",
 "beta_blocker_only_for_bp":"Is the beta-blocker the only blood pressure medicine, and taken only for high blood pressure (not for angina, heart rhythm or another heart problem)?",
 "loop_diuretic_for_bp":"Is the water tablet (loop diuretic) taken for high blood pressure?",
 "potassium_checked_6m":"Has blood potassium been checked at least every 6 months?",
 "nsaid_long_term":"Is the pain medicine (NSAID) taken long term (more than 3 months)?",
 "antipsychotic_long_term":"Is the antipsychotic taken long term (more than 3 months)?",
 "aspirin_high_dose_long_term":"Is aspirin taken long term at more than 100 mg a day?",
 "has_vascular_disease":"Has the person had a heart attack, stroke, heart stent or narrowed leg arteries?",
 "dual_antiplatelet_over_4_weeks":"Have aspirin and clopidogrel been taken together for more than 4 weeks?",
 "antipsychotic_dementia_unreviewed":"Is the antipsychotic for dementia-related behaviour, at an unchanged dose for over 3 months with no review?",
 "benzo_4_weeks":"Has the benzodiazepine been taken for 4 weeks or more?",
 "benzo_for_agitation":"Is the benzodiazepine used for agitation or psychotic symptoms?",
 "benzo_for_sleep_2_weeks":"Is the benzodiazepine used for sleep, for 2 weeks or more?",
 "zdrug_for_sleep_2_weeks":"Is the sleeping tablet (Z-drug) used for sleep, for 2 weeks or more?",
 "antipsychotic_for_sleep":"Is the antipsychotic used to help with sleep?",
 "antihistamine_for_sleep":"Is the antihistamine used to help with sleep?",
 "megestrol_for_appetite":"Is megestrol used to increase appetite?",
 "nsaid_oa_over_3m_paracetamol_untried":"Is the NSAID used for joint (osteoarthritis) pain for over 3 months, without paracetamol having been tried first?",
 "steroid_over_3_months":"Have steroid tablets been taken for more than 3 months?",
 "gout_drug_over_3_months":"Has this gout treatment (NSAID or colchicine) been taken for more than 3 months?",
 "opioid_long_term":"Is the opioid taken long term (more than 3 months)?",
 "has_uterus":"Does she still have her womb (uterus)?",
 "desmopressin_for_bladder":"Is desmopressin used for bladder leakage or frequent urination?",
 "opioid_daily":"Is the opioid taken every day (not only when needed)?",
 "gabapentinoid_for_nerve_pain":"Is gabapentin or pregabalin used for nerve pain?",
 "paracetamol_3g_daily":"Is paracetamol taken at 3 g or more in 24 hours?",
 "immunocompromised_or_very_frail":"Is the person immunocompromised or severely debilitated?",
 "steroid_long_term":"Are steroid tablets taken long term?",
}

BRANDS = {
 "dolo 650":"paracetamol","crocin":"paracetamol","calpol":"paracetamol","combiflam":"ibuprofen;paracetamol","brufen":"ibuprofen",
 "voveran":"diclofenac","voltaren":"diclofenac","zerodol p":"aceclofenac;paracetamol","nise":"nimesulide","naprosyn":"naproxen","arcoxia":"etoricoxib",
 "ecosprin 75":"aspirin","ecosprin 150":"aspirin","disprin":"aspirin","clopilet":"clopidogrel","plavix":"clopidogrel","brilinta":"ticagrelor",
 "acitrom":"acenocoumarol","eliquis":"apixaban","xarelto":"rivaroxaban","pradaxa":"dabigatran",
 "lipitor":"atorvastatin","atorva":"atorvastatin","rosuvas":"rosuvastatin","crestor":"rosuvastatin",
 "telma":"telmisartan","telma h":"telmisartan;hydrochlorothiazide","amlokind":"amlodipine","amlong":"amlodipine","stamlo":"amlodipine",
 "losar":"losartan","losar h":"losartan;hydrochlorothiazide","met xl":"metoprolol","metolar":"metoprolol","concor":"bisoprolol","nebicard":"nebivolol",
 "tenormin":"atenolol","inderal":"propranolol","ciplar":"propranolol","cardace":"ramipril","envas":"enalapril",
 "lasix":"furosemide","lasilactone":"furosemide;spironolactone","aldactone":"spironolactone","lanoxin":"digoxin","sorbitrate":"isosorbide_dinitrate",
 "isordil":"isosorbide_dinitrate","cordarone":"amiodarone","calaptin":"verapamil","dilzem":"diltiazem",
 "glycomet":"metformin","amaryl":"glimepiride","daonil":"glibenclamide","diamicron":"gliclazide","januvia":"sitagliptin","forxiga":"dapagliflozin","jardiance":"empagliflozin","actos":"pioglitazone",
 "avil":"pheniramine","cetzine":"cetirizine","zyrtec":"cetirizine","allegra":"fexofenadine","phenergan":"promethazine","atarax":"hydroxyzine","periactin":"cyproheptadine","benadryl":"diphenhydramine",
 "alprax":"alprazolam","restyl":"alprazolam","calmpose":"diazepam","valium":"diazepam","ativan":"lorazepam","rivotril":"clonazepam","lonazep":"clonazepam","clonotril":"clonazepam","nitrest":"nitrazepam","zolfresh":"zolpidem",
 "nexito":"escitalopram","zoloft":"sertraline","daxid":"sertraline","prozac":"fluoxetine","fludac":"fluoxetine","tryptomer":"amitriptyline","duzela":"duloxetine","cymbalta":"duloxetine","mirtaz":"mirtazapine","remeron":"mirtazapine",
 "risperdal":"risperidone","oleanz":"olanzapine","serenace":"haloperidol","largactil":"chlorpromazine","seroquel":"quetiapine",
 "aricept":"donepezil","exelon":"rivastigmine","admenta":"memantine","syndopa":"levodopa;carbidopa","tidomet":"levodopa;carbidopa","pacitane":"trihexyphenidyl","mirapex":"pramipexole",
 "detrusitol":"tolterodine","vesicare":"solifenacin","oxytol":"oxybutynin","urimax":"tamsulosin","veltam":"tamsulosin","dutas":"dutasteride","finast":"finasteride",
 "tadacip":"tadalafil","viagra":"sildenafil","manforce":"sildenafil",
 "pan 40":"pantoprazole","pantocid":"pantoprazole","nexpro":"esomeprazole","omez":"omeprazole","razo":"rabeprazole","rabeloc":"rabeprazole","famocid":"famotidine",
 "cremaffin":"liquid_paraffin;magnesium_hydroxide","duphalac":"lactulose","dulcolax":"bisacodyl",
 "wysolone":"prednisolone","omnacortil":"prednisolone","medrol":"methylprednisolone","dexona":"dexamethasone","defcort":"deflazacort",
 "shelcal":"calcium_carbonate;cholecalciferol","uprise d3":"cholecalciferol","zyloric":"allopurinol","uloric":"febuxostat","folitrax":"methotrexate","folvite":"folic_acid","hcqs":"hydroxychloroquine",
 "tegretol":"carbamazepine","eptoin":"phenytoin","levipil":"levetiracetam","keppra":"levetiracetam","oxetol":"oxcarbazepine","lyrica":"pregabalin","gabapin":"gabapentin",
 "tramazac":"tramadol","ultracet":"tramadol;paracetamol","durogesic":"fentanyl","thyronorm":"levothyroxine","eltroxin":"levothyroxine",
 "perinorm":"metoclopramide","stemetil":"prochlorperazine","emeset":"ondansetron",
 "augmentin":"amoxicillin;clavulanic_acid","azithral":"azithromycin","ciplox":"ciprofloxacin","cifran":"ciprofloxacin","taxim o":"cefixime","norflox":"norfloxacin",
 "enterogermina":"bacillus_clausii","econorm":"saccharomyces_boulardii","maxepa":"omega_3","nootropil":"piracetam",
 "spiriva":"tiotropium","foracort":"formoterol;budesonide_inhaled","seroflo":"salmeterol;fluticasone_inhaled",
 "fosamax":"alendronate","actonel":"risedronate","prolia":"denosumab","forteo":"teriparatide","progynova":"estradiol_valerate","premarin":"conjugated_oestrogens",
}

def leaves():
    out = set()
    def walk(tok):
        if tok in CLASSES:
            for m in CLASSES[tok]: walk(m)
        else: out.add(tok)
    for c in CLASSES: walk(c)
    return sorted(out)

def main():
    (OUT / "classes.json").write_text(json.dumps({"_comment": "DRAFT class memberships. A pharmacist must confirm every list.", **CLASSES}, indent=1))
    (OUT / "conditions.json").write_text(json.dumps(CONDITIONS, indent=1))
    (OUT / "asks.json").write_text(json.dumps(ASK, indent=1))
    rows = [(i.replace("_", " "), "generic", i, "generic name") for i in sorted(set(leaves()) | set(OTHER_GENERICS))]
    rows += [(b, "brand", ing, "DRAFT brand composition - confirm on the strip") for b, ing in BRANDS.items()]
    with open(OUT / "drugs.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f); w.writerow(["name","type","ingredients","source_note"]); w.writerows(rows)
    print(len(CLASSES), "classes;", len(CONDITIONS), "conditions;", len(rows), "drug rows;", len(ASK), "questions")

if __name__ == "__main__":
    main()
