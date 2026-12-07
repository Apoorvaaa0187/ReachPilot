# ReachPilot

ReachPilot is a web application prototype for helping students and early-career professionals find startup founders whose documented profiles overlap with their own, prepare personalized outreach drafts, and track outreach activity.

## Problem and scope

Finding relevant founders, understanding why a connection may be useful, and organizing careful outreach can take time. ReachPilot brings profile management, founder matching, startup search, editable email drafts, and a manual outreach tracker into one application. It is a discovery and drafting tool: it does not send email, and its bundled startup dataset must not be confused with a verified founder directory.

## Features

- Account registration and login with bcrypt password hashing and JWT-protected user routes.
- Saved profile fields for headline, education, skills, interests, and experience.
- PDF resume text extraction into reviewable suggestions. Suggestions are not saved into profile fields until the user reviews and saves them. The parser does not perform OCR on scanned PDFs.
- Founder discovery against the separate MongoDB `Founder` collection, with documented profile matches and inferred company-industry relevance returned separately.
- Optional semantic similarity sorting using local Transformers.js embeddings; the fixed evidence score remains separate and unchanged.
- Startup search over the separate `Startup` collection, with exact-name results prioritized, case-insensitive escaped search, filters, counts, and pagination.
- Find Founders for a selected startup record, with normalized exact company-name association.
- Editable personalized email drafts linked to a founder and saved outreach record. No email is sent.
- Outreach status tracking (`draft`, `sent`, `replied`, `follow-up`, `closed`); `sent` is a user-selected tracking state, not evidence of delivery.
- Authenticated CSV founder import with basic field/URL/email syntax checks, duplicate detection, and a 5 MB / 1,000-row limit.

## Architecture and stack

| Layer | Implementation |
|---|---|
| Frontend | React, TypeScript, Vite, CSS, Lucide icons |
| API client | Fetch wrapper in `src/api.ts`; base URL from `VITE_API_URL` |
| Backend | Node.js, CommonJS, Express 5 REST API |
| Persistence | MongoDB through Mongoose; `User`, `Profile`, `Startup`, `Founder`, and `Outreach` models |
| Authentication | bcryptjs password hashing and JWT bearer tokens |
| Resume handling | Multer PDF upload and `pdf-parse` text extraction; upload limit 5 MB |
| Semantic ranking | Transformers.js with the local `Xenova/all-MiniLM-L6-v2` ONNX sentence embedding model; weights download on the first semantic sort, with no inference API key |
| Dataset import | `csv-parser` for startup CSV and founder CSV; `hyparquet` tools are used by the optional Parquet-to-CSV converter |
| Draft generation | Deterministic JavaScript templates using saved profile and founder fields; no generative AI integration |

The React single-page app calls the Express API. Mongoose stores accounts, user-owned profiles and outreach records, plus startup and founder records. Startup and founder records are distinct collections: importing the startup dataset does not create founder records or prove that a founder is affiliated with a startup. The startup-to-founder view queries the founder collection by normalized exact company name.

## Repository layout

```text
ReachPilot_Frontend/
├── backend/
│   ├── config/                 # MongoDB connection
│   ├── controllers/            # API handlers
│   ├── middleware/             # JWT protection
│   ├── models/                 # Mongoose models
│   ├── routes/                 # Express routes
│   ├── services/               # Matching, parsing, drafts, search
│   ├── test/                   # Node test runner tests
│   ├── startup_india_dataset.csv
│   ├── founders.csv            # Example import format/data; not a verified directory
│   ├── importStartups.js
│   ├── seedFounders.js         # Explicit demo records; destructive reseed
│   ├── server.js
│   └── .env.example
├── src/                        # React pages, components, styles, API client
├── package.json
└── README.md
```

## Local setup

Prerequisites: Node.js/npm and access to a MongoDB instance (local MongoDB or MongoDB Atlas).

1. Clone the repository and enter the project directory:

   ```bash
   git clone https://github.com/Apoorvaaa0187/ReachPilot.git
   cd ReachPilot/ReachPilot_Frontend
   ```

2. Install frontend and backend dependencies:

   ```bash
   npm install
   cd backend
   npm install
   ```

3. Create `backend/.env` using the placeholder template below and configure a MongoDB database and a private JWT secret.

4. Start the API from `backend/`:

   ```bash
   npm run dev
   ```

5. In a second terminal, from the project root, optionally set `VITE_API_URL` in a root `.env` file, then start the frontend:

   ```bash
   npm run dev
   ```

   Open the local URL printed by Vite. The frontend defaults to `http://localhost:5000/api` when `VITE_API_URL` is not set.

6. Optional: import the bundled startup CSV into the configured database (run from `backend/`):

   ```bash
   node importStartups.js
   ```

   This upserts records by dataset ID. It does not import founder records. Founder records can be loaded using the authenticated `POST /api/founders/import` endpoint with a CSV file. `seedFounders.js` contains clearly labeled demo entries and first deletes all documents from the `Founder` collection; do not run it against a database whose founder records you need to preserve.

### Environment variables

Use placeholders only in documentation and keep real secrets in ignored local environment files. The backend loads `backend/.env`.

| Variable | Required | Purpose | Example placeholder |
|---|---:|---|---|
| `PORT` | No | Express listen port; defaults to `5000` | `5000` |
| `JWT_SECRET` | Yes for registration/login | Secret used to sign and verify JWTs; choose a long, random private value | `replace_with_a_long_random_secret` |
| `MONGODB_URI` | Yes for persistence | MongoDB connection string | `mongodb+srv://<username>:<password>@<cluster-host>/<database>?retryWrites=true&w=majority` |
| `VITE_API_URL` | No | Frontend API base URL; defaults to `http://localhost:5000/api` | `http://localhost:5000/api` |

The committed `backend/.env.example` contains the backend placeholders. `VITE_API_URL` is read by Vite at build/dev time; do not put credentials or server secrets in a `VITE_` variable because frontend variables are exposed to the browser.

### Semantic search setup

The semantic model is not downloaded during `npm install`. After starting the backend, the first request using semantic sorting downloads the model weights to the Transformers.js cache; allow the backend network access for that initial request. Later semantic searches run locally and do not need an inference API key. If the model cannot be downloaded or loaded, the API returns an error and the ordinary evidence-score sort remains available. To avoid the first-download delay during a demo, open **Discover Founders** once and select **Semantic similarity** while the backend has network access.

### MongoDB setup

Create a database and database user in MongoDB, and allow the development machine to connect through the database network rules. Copy the provider-issued connection URI into `MONGODB_URI` in `backend/.env`, replacing the placeholders locally. Keep credentials out of source control. The server logs a missing URI and can start without a database, but database-backed routes will not work until MongoDB is configured and connected.

## API overview

All routes are mounted under `/api`. Protected routes require `Authorization: Bearer <JWT>`. Request and response bodies are JSON except file uploads, which use `multipart/form-data`.

| Method | Endpoint | Access | Purpose |
|---|---|---|---|
| `POST` | `/auth/register` | Public | Create account |
| `POST` | `/auth/login` | Public | Authenticate and issue token |
| `GET` | `/auth/me` | Protected | Return authenticated user |
| `GET` | `/profile` | Protected | Get current user's profile |
| `PUT` | `/profile` | Protected | Create/update profile fields |
| `POST` | `/profile/resume` | Protected | Upload PDF field `resume`; returns extraction suggestions, does not auto-merge them into profile fields |
| `GET` | `/founders` | Public | List founder records |
| `GET` | `/founders/matches` | Protected | Rank founders against the current user's saved profile; optional `startupName`, `industry`, `designation`; `sort=semantic` enables local embedding similarity ordering |
| `POST` | `/founders/import` | Protected | Import CSV field `file`; syntax validation is not source/fact verification |
| `GET` | `/startups` | Public | Search/filter startup records; supports `q`, `state`, `city`, `industry`, `sector`, `stage`, `page`, `limit` |
| `GET` | `/startups/filters` | Public | Return available state/industry/sector/stage filter values |
| `GET` | `/startups/:id` | Public | Read one startup record |
| `GET` | `/startups/:id/founders` | Protected | Find founder records whose normalized company name exactly matches the selected startup |
| `POST` | `/outreach/generate` | Protected | Generate and save a draft; `founderId` required, optional `outreachId` regenerates an owned draft |
| `GET` | `/outreach` | Protected | List current user's saved outreach records |
| `PUT` | `/outreach/:id` | Protected | Edit an owned draft or update its tracker status/notes |
| `DELETE` | `/outreach/:id` | Protected | Delete an owned outreach record |

## Data sources and coverage

### Startup dataset

The bundled `backend/startup_india_dataset.csv` was produced from the Hugging Face dataset [`YashJO/startup-india-2026`](https://huggingface.co/datasets/YashJO/startup-india-2026), as shown in `backend/download_dataset.py`; the importer labels records with that source and a September 2026 snapshot. The CSV includes startup names, website/detail URLs, location, industry/sector/stage, identifiers and other fields. A line count of the bundled CSV at documentation time is 25,493 data rows, but this is a dataset row count, not a count of verified active companies or successfully imported MongoDB records. Source records can be incomplete, stale, duplicated, or inaccurate; ReachPilot does not independently certify them. Importing is optional and upserts by the dataset `id`.

### Founder database

Founder records live separately in MongoDB and are not populated by the startup dataset importer. The repository contains a founder CSV example/import file and `seedFounders.js` with records explicitly labeled as demos; neither should be represented as a verified founder directory. The import endpoint accepts user-supplied rows, checks required names, URL/email syntax, and duplicate name/company pairs, and stores the declared source/type/URL. Email addresses are unverified by default. A CSV may report an external verification only with `emailStatus=verified`, `emailSourceUrl`, `emailVerificationMethod`, and `emailVerifiedAt`; ReachPilot stores this as provider-reported metadata and does not independently verify it. The importer does not fetch source URLs or validate identity or affiliation. Review and document a permitted source for each real record before importing it. Keep the declared source and source URL with the record, and treat unsubstantiated fields as unknown rather than filling them by guesswork.

## Matching and scoring

Matching is deterministic and compares the user's saved profile with fields actually present on each founder record. It returns a fixed 100-point maximum:

| Dimension | Maximum | Evidence type |
|---|---:|---|
| Skills | 35 | Documented profile skill matched to documented founder skill |
| Interests | 20 | Documented profile interest matched to documented founder interest |
| Education | 15 | Documented profile education matched to documented founder education |
| Experience | 20 | Documented profile experience matched to documented founder experience |
| Industry relevance | 10 | Inferred from the founder record's company industry and profile skill/interest signals |

Within each available dimension, points are proportional to matching user profile items and rounded to an integer. The fixed weights are never redistributed when information is absent. Missing founder/profile fields contribute zero and appear in data-coverage metadata; consequently, a low score can reflect missing data as well as low overlap and should be read with coverage. Documented matches and inferred industry relevance are separate in the response. Industry matching includes Fintech, E-commerce, SaaS, HealthTech, EdTech, Logistics, and additional coded categories. Aliases include JS/JavaScript, Node/Node.js, React/React.js, frontend/front-end, and e-commerce/ecommerce. By default, results sort by evidence score, then founder data coverage, then name. In **Discover Founders**, choose **Semantic similarity** to reorder the same results using cosine similarity between the saved profile text and documented founder fields. The API supports the same option with `GET /api/founders/matches?sort=semantic`. It returns a separate `semanticSimilarity` value; this is a relative text-similarity signal, not a probability, and it does not alter the 100-point evidence score. The first semantic request downloads model weights; semantic sorting needs network access once for that download, but no inference API key. The model runs on the backend. Neither score is a validated prediction of likely collaboration.

## Email discovery and verification

ReachPilot does not contain an email-finder or verification-provider integration. During founder CSV import, an address must pass basic syntax validation and defaults to `unverified`. A CSV can carry a third-party result with the email's source URL, method, and date; the app stores it as `provider_reported` and does not independently validate it. A syntactically valid address is not thereby deliverable, current, verified, or consented. Public founder listings redact non-verified addresses; the authenticated exact-startup flow can display a provider-reported address with its source, method, and date. Do not infer or guess addresses. Personalized draft generation uses available profile/founder fields and does not send mail.

## Illustrative external email-finding cost (not ReachPilot spend)

The application currently makes no paid contact lookup or verification calls, so its implemented contact acquisition cost is **$0** and no actual cost per 1,000 contacts can be reported. For planning only, Hunter's public USD Starter price is **$49 for one month** with **2,000 monthly credits**; its Email Finder uses one credit per email found and includes verification in that credit. Under the assumption of one month of service used to find up to 1,000 successful contacts, the subscription outlay is $49 for the batch (about **$0.049 per found contact** if all 1,000 are found). Unsuccessful searches do not consume credits per Hunter's stated policy. This is an external vendor scenario, not an integration, ReachPilot expenditure, guaranteed yield, guarantee of accuracy, taxes/FX-inclusive amount, or complete operating cost. A different workflow using separately purchased address lists or a separate verification vendor changes the estimate. Pricing and credit policies were checked **7 December 2026**: [Hunter pricing and credits](https://hunter.io/pricing/) and [Hunter plan/credit details](https://help.hunter.io/en/articles/6001212-hunter-all-in-one-outreach-plans).

## Privacy, data quality, and responsible outreach

- Collect and retain only information needed for founder discovery; use permitted sources and keep source attribution with each record.
- Do not treat public visibility, syntax checks, or a matching score as evidence that information is correct, current, or appropriate to contact.
- Check applicable privacy, platform, and anti-spam requirements before collecting or contacting people. Respect opt-outs and requests not to be contacted; use small, relevant, individually reviewed outreach.
- Review every generated draft for accuracy and tone before using it. ReachPilot does not send the email; tracker status changes are user-entered records.
- Keep `.env` credentials private. Resume files contain personal information; protect the database and upload storage, restrict access, and establish retention/deletion practices before production use.
- Profile and outreach records are scoped to the authenticated user in their API operations. Startup and founder discovery data is shared application data.

## Known limitations and future work

- The bundled startup snapshot can be incomplete, stale, duplicated, or wrong; the importer does not independently verify rows.
- There is no bundled, established verified founder dataset, no automatic founder discovery from the startup CSV, and no automatic source or affiliation validation. Demo seed records are not production data.
- Email discovery and verification are not integrated. Email status is imported/maintained metadata, not a ReachPilot verification result.
- Resume parsing extracts text from selectable-text PDFs with heuristic rules; scanned PDFs need OCR outside this implementation. Extracted suggestions require human review.
- Matching uses fixed rules and the available imported fields. Sparse data reduces coverage and score reliability; no outcome-based evaluation is implemented.
- Outreach drafts are deterministic templates. Email sending, delivery/bounce monitoring, and automatic reply detection are not implemented. `sent` means the user selected that tracker status.
- Before production use, add data provenance/refresh controls, a vetted founder data pipeline, audited email verification integration, OCR with review, robust deletion/retention controls, and measured matching quality.

## Verification

Backend tests are run from `backend/` with `npm test`. The frontend production build is run from the project root with `npm run build`. Results depend on the current checkout and local environment; this README does not imply that a deployment or external-service integration has been tested.

## Methodology document

See [Data sourcing, matching, email verification, and cost methodology](docs/METHODOLOGY.md) for technical details and [the Proofr assignment submission draft](docs/PROOFR_ASSIGNMENT_SUBMISSION.md) for the assignment's requested narrative and heading order. The Markdown draft still needs to be pasted into a separate Google Doc and shared with anyone who has the link.

## License

No root-level license file is present. Confirm the repository's intended license before redistributing it.
