# Data sources

Every rule in `backend/app/data/rules.json` must carry a source and be checked against it.
Entries marked VERIFY or SAMPLE have not been verified yet.

## Rule sources
- STOPP/START criteria, version 3. O'Mahony D, et al. Eur Geriatr Med 2023;14(4):625-632.
  https://link.springer.com/doi/10.1007/s41999-023-00777-y (open access, CC BY 4.0: credit the authors).
  Easier single-table version: https://pmc.ncbi.nlm.nih.gov/articles/PMC12378565/
- 2023 American Geriatrics Society Beers Criteria. J Am Geriatr Soc 2023;71(7):2052-2081.
  https://pubmed.ncbi.nlm.nih.gov/37139824/ (copyrighted by AGS: cite, and check reuse terms before copying text).

## Drug table
`drugs.csv` maps names to active ingredients. Source of truth: the composition printed on the medicine strip or label.
Add a note for where each entry came from.

## Rules for contributors
- Do not invent rules. Copy the criterion and its ID from the source.
- Use only synthetic prescriptions. Never commit real patient data.
- Do not commit secrets or API keys.
