# ReachPilot Data and Matching Methodology

This document describes what the current repository actually does, where its bundled startup data comes from, how founder records can enter the application, what matching scores mean, and how to interpret an external email-finding cost scenario. It separates implemented behavior from recommended data operations and hypothetical vendor spend.

## 1. Data model and separation

ReachPilot stores startups and founders in different MongoDB collections:

- `Startup` records describe companies and include names, URLs, locations, industries, sectors, stages, identifiers, an idea brief, a source label, and dataset snapshot metadata.
- `Founder` records describe people and may include a name, designation, startup name, description, industry, location, skills, interests, education, experience, LinkedIn URL, email, declared source, source type, and verification metadata. Email statuses include unknown, unverified, provider-reported, and verified (legacy/manual records).

The startup importer does not create founders. The startup page's Find Founders flow uses the chosen `Startup` document's exact name and then queries the `Founder` collection for a normalized exact company-name match. Whitespace and case are normalized; different company names remain distinct. This association rule prevents partial-name matches from attaching a similarly named company, but it does not independently prove the founder's affiliation.

## 2. Startup dataset source and import

### Evidence in the repository

`backend/download_dataset.py` calls Hugging Face `load_dataset("YashJO/startup-india-2026")`, selects the `train` split, and writes it as `startup_india_dataset.csv`. The CSV includes `startup_name`, `website`, `detail_url`, `country`, `state`, `city`, `industries`, `sectors`, `stages`, `dipp_number`, `cin`, `cin_type`, `cin_valid`, `listed_date`, `scraped_at`, `idea_brief`, `id`, and `split`. Its detail URLs include Startup India profile URLs. The model/importer records the source as `YashJO/startup-india-2026`, source type as `independent_dataset`, and snapshot as `September 2026`.

At the time these docs were prepared (7 December 2026), the bundled CSV had 25,493 data rows, counted from its 25,494 lines including a header. This is a row count of the checked-in file. It is not an assertion that each row is current, unique, active, verified, or present in a running database.

### Import behavior

Run `node importStartups.js` from `backend/` after setting `MONGODB_URI` in `backend/.env`. The importer requires a name and dataset ID, parses list-valued industry/sector/stage cells, imports in batches, and uses `$setOnInsert` keyed by `datasetId`. Re-running the script inserts new IDs but does not refresh already imported documents. It reports rows read, skipped, inserted, and collection count. It does not check source websites or validate business identifiers independently.

### Limitations

The source data may be incomplete, stale, duplicated, or erroneous. A populated field such as `cinValid` is a source value, not a ReachPilot audit. A source URL records where the upstream dataset points; importing that URL does not mean the project re-fetched or confirmed it. Keep the dataset's terms, attribution, and update cadence under review before using the data beyond a class or prototype setting.

## 3. Founder record sourcing and import

### What is present

The repository does not establish a bundled authoritative/verified founder directory. `backend/founders.csv` shows the import columns and currently contains an example record referencing `example.com`; it is format/sample data, not a substantiated person record. `backend/seedFounders.js` creates three records with names such as “Demo Founder 1” and a source label explicitly calling them demo records. The seed script first runs `Founder.deleteMany({})`, so it is destructive to the current founder collection and should only be run against a disposable development database.

Real records can be submitted through authenticated `POST /api/founders/import` as a CSV file field named `file`. The importer caps a file at 5 MB and 1,000 rows. It requires `founderName` and `startupName`, does simple email syntax validation, checks URL syntax for website/LinkedIn/source/email URL, de-duplicates normalized founder-name/company-name pairs, parses semicolon-delimited list fields, and stores declared source/source URL/source type. An unknown source type falls back to `demo`. Imported email fields default to `unverified` when non-empty and `unknown` when blank. To import a reported external verifier result, supply `emailStatus=verified`, `emailSourceUrl`, `emailVerificationMethod`, and a parseable `emailVerifiedAt` date. The app records those values as `provider_reported` but does not independently check them.

The supported contact evidence columns are `email`, `emailStatus`, `emailSourceUrl`, `emailVerificationMethod`, and `emailVerifiedAt`. Use the actual result and source from the verifier; do not substitute fictional values. If a reported verified row is missing any evidence field, it remains unverified. Imported external results use status `provider_reported`, not a ReachPilot-verified result. The public founder listing redacts these email addresses; authenticated founder matches and exact-startup lookups can show the address with its evidence metadata.

### What this process does not validate

CSV validation does not establish that the individual exists, currently holds the listed role, is affiliated with the specified startup, owns the supplied profile, or has authorized contact. A syntactically valid URL or email can still be false or stale. The importer does not open source URLs, scrape websites, reconcile conflicting sources, or run email verification. An administrator or data steward must review each claim and preserve a genuine source citation. The public founder listing endpoint and matching service operate on records present in MongoDB, so demo/sample data can appear if it was seeded or imported.

### Recommended record-level review

Before adding a real founder record:

1. Use a permitted source appropriate to the claim (for example, official company pages, government/accelerator records, a licensed dataset, or a documented user submission).
2. Record the source name and direct source URL. Record when facts were checked in a controlled process; `lastVerifiedAt` exists in the model but is not automatically populated by CSV import.
3. Confirm that the source supports the founder name, current designation, and startup association. Do not infer personal skills, interests, education, or experience from the company's industry.
4. Keep unsupported fields empty. Add only facts the source supports; do not synthesize profile details.
5. Respect licenses, terms of use, privacy rules, and deletion/correction requests.

These are operational recommendations. They are not an automated workflow implemented by the current code.

## 4. Matching algorithm

### Inputs

The API loads the signed-in user's saved `Profile` and founder records from `Founder`. Profile dimensions are skills, interests, education, and experience. Founder data includes those same documented dimensions plus an industry string. The user's profile must be saved; resume extraction suggestions are not automatically merged into it.

### Fixed weights

| Dimension | Weight | Comparison |
|---|---:|---|
| Skills | 35 points | Canonicalized user skills against documented founder skills |
| Interests | 20 points | Canonicalized user interests against documented founder interests |
| Education | 15 points | Canonicalized/phrase-comparable saved education against founder education |
| Experience | 20 points | Canonicalized/phrase-comparable saved experience against founder experience |
| Industry relevance | 10 points | Inferred from the founder record's industry and user's saved skill/interest signals |
| **Total** | **100 points** | Fixed scale |

For the first four dimensions, the service deduplicates canonical values. If both sides have values, the points are `round(weight × number of matched profile items / number of unique profile items)`; otherwise the dimension receives zero. Industry points use the number of distinct profile skill/interest signals that match the coded signal vocabulary for the company's industry, divided by the number of distinct available profile signals and multiplied by 10. A missing industry or no profile signals yields zero industry points. No dimension is rescaled when data is missing.

### Normalization and industry inference

The matching service normalizes letter case, punctuation, whitespace, and supported aliases, including JS/JavaScript, Node/Node.js, React/React.js, frontend/front-end, backend/back-end, and e-commerce/ecommerce. The industry vocabulary includes Fintech, E-commerce, SaaS, HealthTech, EdTech, Logistics, and additional coded categories such as Artificial Intelligence, ClimateTech, Agritech, Cybersecurity, Mobility, and Biotechnology. The vocabulary is explicit rule data in `backend/services/founderMatching.js`; it is not a learned classifier or independent source of facts.

An industry result is labeled as inferred and explains that it is based on the company's listed industry and a user's profile signal. It does not assert a founder's personal capability or preference. Documented founder skills/interests/education/experience appear separately with evidence strings showing the compared stored values.

### Response and ranking interpretation

Match results return score and max score, `matchType`, matched documented dimensions, industry matches, evidence, per-dimension score breakdown, and profile/founder data coverage and missing fields. They sort by score descending, founder data coverage descending, and founder name ascending. A low score may mean little overlap, missing information, or both. Coverage is shown to help interpret that uncertainty; the score is not normalized to data coverage and is not an empirically calibrated probability of a successful introduction.

The Discover Founders page also offers an optional semantic sort. It uses Transformers.js with the local `Xenova/all-MiniLM-L6-v2` sentence embedding model to embed the saved profile text and only the fields present in founder records. Cosine similarity reorders the same result set and is returned separately as `semanticSimilarity`; it does not change or add points to the fixed evidence score. Similarity is a relative text signal, not a probability or a validated prediction. The first semantic request downloads model weights and therefore needs network access; subsequent inference is local and requires no inference API key. The normal evidence-score sort does not load the model.

The `startupName`, `industry`, and `designation` filters narrow the founder records before ranking. A supplied startup name is an anchored, case-insensitive normalized exact match, not a partial association.

## 5. Email discovery and verification

### Implemented behavior

There is no live provider integration for discovering or verifying contact addresses. Founder CSV import checks basic address syntax; non-empty email defaults to `unverified`. It can also store a user-supplied report from an external verification process when the CSV contains the status, email source URL, method, and date. In the UI this appears as “External result recorded.” This means the import claims an external verifier reported the result; ReachPilot does not call the provider or independently confirm it. Public founder listings hide provider-reported addresses; authenticated founder-match and exact-startup responses can return them with provenance. Legacy records explicitly marked `verified` continue to pass the existing verified-address gate.

Do not infer emails from common naming patterns, treat a valid syntax as deliverability, or mark an address verified without an actual documented verification process. Verification is time-sensitive and may not prove that the intended person controls an inbox or consents to outreach.

### Recommended process if an external provider is adopted

First establish that the founder identity, company affiliation, source permissions, and provider terms support processing the data. Use a documented email-finder/verifier service; store the provider/method and check timestamp with the result; preserve `unknown` or `unverified` when the service cannot establish a useful result; and periodically re-check stale records. A provider's `deliverable` or `valid` result should still be described precisely as the provider's status at a time, not as a guarantee of identity or future delivery. The current application does not perform these steps automatically.

## 6. Per-1,000 contact cost scenario

### Current ReachPilot cost

The current code makes no external email discovery or verification calls and has no paid finder/verifier configured. Therefore the code's implemented vendor spend for this purpose is **$0**. Since the application does not acquire founder contact data, it cannot support an actual ReachPilot cost per 1,000 acquired contacts.

### Hypothetical Hunter scenario

For an illustrative external benchmark only, Hunter's published USD Starter plan lists $49 for one month (or $34/month on annual billing, billed $408 upfront) and includes 2,000 monthly credits. Hunter's documentation says one Email Finder result costs one credit and that email finding includes verification in that same credit; unsuccessful searches consume no credit.

Assumptions for the batch estimate:

- The operator subscribes for one monthly cycle at the published monthly USD price, rather than annual billing.
- The operator runs Email Finder for names/domains and receives 1,000 found results.
- Each successful result costs one credit; included finder verification is used, so no separate verifier credit is added.
- Taxes, currency conversion, staff time, domain research, data licensing, other tools, and email sending are excluded.

Under those assumptions, one month costs **$49** for the batch of up to 1,000 successful finder results: `$49 ÷ 1,000 = $0.049 per found address`. The plan includes 2,000 credits, so if the same subscription is used for 2,000 successful finds, subscription allocation is `$49 ÷ 2,000 = $0.0245 per found address`; that larger batch assumption is not the 1,000-contact case. If fewer than 1,000 are found, the monthly charge remains $49 and the average per found address rises; the number of successful results is not guaranteed. Separate standalone verification, additional plan features, annual commitment, applicable taxes/FX, or a different provider changes the calculation. This is not a ReachPilot integration or an asserted accuracy result.

Prices and credit terms checked 7 December 2026 from [Hunter's pricing page](https://hunter.io/pricing/) and [Hunter's plan and credit explanation](https://help.hunter.io/en/articles/6001212-hunter-all-in-one-outreach-plans). Recheck vendor pages before budgeting because offers and prices can change.

## 7. Privacy and responsible use

- Collect only information with a legitimate, documented purpose and a permitted source. Keep source-level provenance rather than relying on a record-level assertion with no citation.
- Do not infer founder personal facts from startup industry, other people, or resume/profile text. Keep missing values missing.
- Apply data minimization, access controls, secure storage, retention limits, correction/deletion handling, and breach-response processes before production use. Uploaded resumes and contact details are personal data.
- Follow applicable privacy law, service terms, and anti-spam rules in each jurisdiction. Identify the sender accurately, use relevant one-to-one outreach, and honor opt-outs and no-contact requests.
- Review generated drafts manually. The application stores drafts and tracker statuses; it does not send email or automatically establish that a message was sent or replied to.

## 8. Gaps and suitable future work

The repository does not yet provide an independently verified founder dataset, automated source checking, email discovery or verification integration, automatic founder-to-startup discovery from source data, OCR, an outcome-validated matching model, automated reply detection, or email sending. Future work could add a governed ingestion pipeline with licensing/provenance fields, scheduled freshness checks, explicit verification states and audit trails, consent/retention controls, optional OCR with review, and a measured evaluation dataset for matching quality. Each addition should preserve evidence and never turn an inferred match into a claimed personal fact.
