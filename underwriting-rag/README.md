# Auto Insurance Underwriting RAG Agent

A fully local retrieval-augmented generation app for US auto insurance underwriting.  
Chat with a local LLM that cites specific passages from a pre-indexed corpus of reference documents.

**Stack:** FastAPI · OpenSearch 2.13 (Docker) · Ollama · React + Vite · shadcn/ui · SQLite

---

## Prerequisites & Installation

### 1. Homebrew (macOS)

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

### 2. Docker Desktop

Download and install from https://www.docker.com/products/docker-desktop/

After installing, open Docker Desktop → Settings → Resources → Memory: **set to at least 6 GB**.  
OpenSearch needs 2 GB reserved via Java heap (`-Xms2g -Xmx2g`).

### 3. Node.js 20+

```bash
brew install node@20
node --version   # should print v20.x.x
```

### 4. Python 3.11+

```bash
brew install python@3.11
python3.11 --version
```

### 5. Ollama

```bash
brew install ollama
ollama serve &   # start the daemon (runs on localhost:11434)
```

---

## Pull Required Ollama Models

```bash
ollama pull qwen2.5:7b-instruct
ollama pull nomic-embed-text
```

Verify:

```bash
ollama list
# Should show both models with their sizes
```

---

## Download the 10 Reference Documents

All files go into `data/raw/` inside the project directory.

```bash
cd underwriting-rag   # project root

# 1 – NAIC Consumer Auto Insurance Guide
curl -L "https://content.naic.org/sites/default/files/publication-aut-pp-consumer-auto.pdf" \
  -o data/raw/naic_consumer_guide.pdf

# 2 – NAIC Shopping Tool
curl -L "https://content.naic.org/sites/default/files/inline-files/topic_transparency_readability_consumer_auto_tool.pdf" \
  -o data/raw/naic_shopping_tool.pdf

# 3 – NAIC Model Law 670 (Privacy)
curl -L "https://content.naic.org/sites/default/files/model-law-670.pdf" \
  -o data/raw/naic_model_670_privacy.pdf

# 4 – NAIC Model Law 725 (Cancellation / Non-renewal)
curl -L "https://content.naic.org/sites/default/files/model-law-725.pdf" \
  -o data/raw/naic_model_725_cancellation.pdf

# 5 – Werner & Modlin – Basic Ratemaking (CAS Study Note)
curl -L "https://www.casact.org/sites/default/files/old/studynotes_werner_modlin_ratemaking.pdf" \
  -o data/raw/werner_modlin_ratemaking.pdf

# 6 – ASOP 12 – Risk Classification
curl -L "http://www.actuarialstandardsboard.org/wp-content/uploads/2014/07/asop012_101.pdf" \
  -o data/raw/asop_12_risk_classification.pdf

# 7 – III Auto Insurance Facts & Statistics (HTML snapshot)
# Open https://www.iii.org/fact-statistic/facts-statistics-auto-insurance in your browser,
# then File → Save Page As → "Web Page, Single File" → save as:
#   data/raw/iii_auto_facts.html
# (curl cannot render the JavaScript-heavy page correctly)

# 8 – HLDI Losses by Make and Model (HTML snapshot)
# Open https://www.iihs.org/topics/auto-insurance/insurance-losses-by-make-and-model,
# then File → Save Page As → "Web Page, Single File" → save as:
#   data/raw/hldi_losses_by_model.html

# 9 – GAINSCO OH Personal Auto Program Rules Manual
curl -L "https://www.gainsco.com/wp-content/uploads/2021/12/OH-MGA-Personal-Auto-Program-Rules-Manual.pdf" \
  -o data/raw/gainsco_oh_underwriting_manual.pdf

# 10 – NAIC Auto Insurance Database Report (latest available)
# Visit https://content.naic.org/publications and search "Auto Insurance Database Report".
# Download the most recent edition PDF and save as:
#   data/raw/naic_auto_database_report.pdf
```

> **Note on HTML files:** The III and HLDI pages require a real browser (they load data via JavaScript).  
> Use Chrome/Safari → File → Save Page As → "Webpage, HTML Only" or "Single File".  
> The ingest pipeline will strip navigation chrome automatically.

---

## Run Sequence

### Step 1 — Start OpenSearch

```bash
make up
```

**Verify:**

```bash
curl localhost:9200/_cluster/health
# Expected: {"status":"green",...} or "yellow" (both are fine for single-node)
```

### Step 2 — Initialize (create index + install deps)

```bash
make init
```

This will:
- Create a Python virtualenv at `backend/.venv`
- Install all Python dependencies
- Run `npm install` for the frontend
- Create the OpenSearch index (`underwriting_chunks`) with BM25 + kNN mapping
- Create the SQLite database (`backend/underwriting.db`)

**Verify:**

```bash
curl "localhost:9200/_cat/indices?v"
# Should show: underwriting_chunks    green  open   0  ...
```

### Step 3 — Ingest Documents

```bash
make ingest
```

This embeds every file in `data/raw/` and bulk-indexes into OpenSearch.  
Embedding is done sequentially via Ollama (nomic-embed-text, 768-dim).

**Expected output:**

```
Found 10 file(s) to ingest:
  asop_12_risk_classification.pdf
  ...
→ Ingesting naic_consumer_guide.pdf …
  ✓ 342 chunks indexed for 'naic_consumer_guide'
→ Ingesting werner_modlin_ratemaking.pdf …
  ✓ 1204 chunks indexed for 'werner_modlin_ratemaking'
...
Total chunks in OpenSearch: ~6000–10000
```

Full ingest takes 20–60 minutes depending on CPU (embedding is the bottleneck).  
Debug artifacts (chunk text without embeddings) are written to `data/processed/*.jsonl`.

**Verify:**

```bash
curl "localhost:9200/underwriting_chunks/_count"
# {"count": 6000, ...}
```

### Step 4 — Start Backend

```bash
make backend
```

Uvicorn starts at **http://localhost:8000**. Leave this terminal open.

**Verify:**

```bash
curl localhost:8000/health
# {"ollama":"ok","opensearch":"green"}
```

### Step 5 — Start Frontend

In a **new terminal**:

```bash
make frontend
```

Vite starts at **http://localhost:5173**. Open that URL in your browser.

---

## Using the App

1. **Documents tab** — You can upload additional files here. Drag-and-drop PDF/HTML/TXT.
2. **Driver Info tab** — Fill in the driver form and click "Save Driver & Continue to Chat".  
   The driver context will be injected into every subsequent prompt.
3. **Chat tab** — Ask your question. The response streams token-by-token with `[chunk_N]` citation badges.  
   Click any badge to open the source passage in the right-side panel.

---

## Test Prompts

Try these to validate the system is working correctly:

**1. Risk classification criteria**
> "What factors does ASOP 12 say should be used when classifying risks for auto insurance, and what are the ethical limits?"

Expected: citations from `asop_12_risk_classification` (page-level references), discussion of homogeneity, credibility, and prohibited discriminatory factors.

**2. State cancellation rules**
> "Under NAIC Model Law 725, under what circumstances can an insurer cancel a personal auto policy mid-term?"

Expected: citations from `naic_model_725_cancellation`, discussion of fraud, non-payment, licence suspension as permissible grounds.

**3. Vehicle loss data**
> "Which vehicle makes and models have the lowest comprehensive loss ratios according to HLDI data?"

Expected: citations from `hldi_losses_by_model` with specific make/model entries and relative loss indices.

---

## Common Issues

### Ollama not running

```bash
# Check if the daemon is up
curl localhost:11434/api/tags

# Start it if not running
ollama serve
```

### OpenSearch Out of Memory

Docker Desktop default RAM (2 GB) is too low. Fix:  
Docker Desktop → Settings → Resources → Memory → set **6 GB or more** → Apply & Restart.

Then:

```bash
make down && make up
```

### Port conflict on 9200 or 5173/8000

Check what is using the port:

```bash
lsof -i :9200
lsof -i :8000
lsof -i :5173
```

Kill the conflicting process or change the port in `docker-compose.yml` / `vite.config.ts` / uvicorn args.

### Embedding model not found

```bash
ollama pull nomic-embed-text
# Verify:
ollama list | grep nomic
```

### Ingest hanging or very slow

- This is normal — Ollama embeds sequentially. A 400-page PDF produces ~800 chunks × ~0.3 s/embed ≈ 4 min per file.
- Watch progress: the script prints a line per file.
- If it hangs permanently, check `ollama serve` is still running in another terminal.
- If a file fails, it prints `✗ ERROR:` and continues to the next file.

### `unstructured` install fails

Install system dependencies first:

```bash
brew install libmagic poppler tesseract
pip install "unstructured[pdf]"
```

### Backend import errors on startup

Make sure you activated the virtualenv:

```bash
source backend/.venv/bin/activate
make backend
```

Or run `make init` again to re-create the venv.

---

## Architecture Note

The app uses **Reciprocal Rank Fusion (RRF)** to merge BM25 (keyword) and kNN (semantic) results:  
`score = Σ 1/(60 + rank_i)` across both result lists. This outperforms either retrieval method alone on short, jargon-heavy underwriting questions.

All LLM calls and embeddings run fully locally — no data leaves your machine.
