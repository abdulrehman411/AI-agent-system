# Weaviate + LangGraph Hierarchical Agent (Node.js)

## Overview
- **Weaviate (Docker)**: Vector DB with multi-tenancy. Class `QAItem` with fields `fileId`, `question`, `answer`. `vectorizer: none` (no embeddings needed).
- **LangGraph**: Delegating agent orchestrating a mocked Chart.js tool and a RAG agent over Weaviate.
- **LangChain + Gemini (optional)**: Delegation decisions via LLM if `GOOGLE_API_KEY` is set, otherwise keyword heuristics.

## Prerequisites
- Node.js 18+
- Docker

## Setup
1. Copy env and adjust if needed:
   ```bash
   cp .env.example .env
   ```
2. Start Weaviate:
   ```bash
   docker compose up -d
   ```
3. Install deps:
   ```bash
   npm i
   ```
4. Create schema and seed 3 entries:
   ```bash
   npm run schema
   npm run seed
   ```

## Run
- Single query run:
  ```bash
  npm start -- "Show a bar chart of sample data and answer the FAQ about warranty"
  ```
- Demo covering direct, chart, rag, combined:
  ```bash
  npm run demo
  ```

## Notes
- Multi-tenancy: data is written under tenant from `WEAVIATE_TENANT` (default `tenant-a`).
- RAG agent uses Objects API to fetch and locally rank when no embeddings; returns `answer`, `fileIds`, and `references`.
- Delegating agent merges outputs. Response always includes:
  - `answer`
  - `references` (separate object)
  - `fileIds` (if RAG)
  - `chart` (if charting)

## Submission Guidance
Record a short video showing:
- Architecture and code walkthrough
- Docker + Weaviate startup and schema creation
- Seeding and demo runs (all cases)
- Assumptions and improvements
