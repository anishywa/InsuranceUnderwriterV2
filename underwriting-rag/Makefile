.PHONY: up down init ingest backend frontend clean

PYTHON := python3
PIP    := pip3
VENV   := backend/.venv
ACTIVATE := source $(VENV)/bin/activate

up:
	docker compose up -d
	@echo "Waiting for OpenSearch to be healthy..."
	@until curl -s http://localhost:9200/_cluster/health | grep -qv '"status":"red"'; do sleep 2; done
	@echo "OpenSearch is up."

down:
	docker compose down

init: up
	@echo "--- Creating Python virtualenv ---"
	$(PYTHON) -m venv $(VENV)
	$(ACTIVATE) && pip install --upgrade pip && pip install -r backend/requirements.txt
	@echo "--- Installing frontend dependencies ---"
	cd frontend && npm install
	@echo "--- Initialising OpenSearch index ---"
	$(ACTIVATE) && python backend/scripts/init_opensearch.py
	@echo "--- Initialising SQLite DB ---"
	$(ACTIVATE) && cd backend && python -c "from app.models import init_db; init_db()"

ingest:
	$(ACTIVATE) && python backend/scripts/reindex_all.py

backend:
	$(ACTIVATE) && uvicorn app.main:app --app-dir backend --reload --host 0.0.0.0 --port 8000

frontend:
	cd frontend && npm run dev

clean:
	docker compose down -v
	rm -rf $(VENV) frontend/node_modules data/processed/*.jsonl data/uploads/*
	find . -type d -name __pycache__ -exec rm -rf {} + 2>/dev/null; true
