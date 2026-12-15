# Data sources

## Criteria
- **STOPP/START criteria, version 3.** O'Mahony D, et al. Eur Geriatr Med 2023;14(4):625-632.
  https://link.springer.com/doi/10.1007/s41999-023-00777-y . Open access, CC BY 4.0 - credit the authors wherever the criteria are used.
  The 190 criteria are in the article's Appendix 1. Rule messages in this repo are written in plain language by the developer; each rule carries its criterion code.
- Practice-tool article (single-entry tables, notes on wording differences between supplementary files):
  https://pmc.ncbi.nlm.nih.gov/articles/PMC12378565/
- **AGS Beers Criteria 2023** (planned, phase 2). J Am Geriatr Soc 2023;71(7):2052-2081. Copyrighted by the American Geriatrics Society: cite, paraphrase, and check reuse terms.

## Epidemiology used in the project slides
Bhagavathula et al., Front Pharmacol 2021 (doi 10.3389/fphar.2021.685518); Sci Rep 2025;15:4062; UNFPA/IIPS India Ageing Report 2023.

## Draft data needing pharmacist confirmation
`backend/app/data/classes.json` (drug groups), `drugs.csv` (brand compositions), `conditions.json`, `asks.json`.
Brand names are Indian market brands; composition must be confirmed against the medicine strip.

## Rules for contributors
- Do not invent rules: every rule needs its criterion code; write messages in your own words.
- Use only synthetic prescriptions. Never commit real patient data or secrets.
