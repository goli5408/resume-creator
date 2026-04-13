# ResumeForge ⚡

A local desktop tool for PM job seekers to manage, filter, and assemble resume bullet points tailored to specific job descriptions — without an AI API or cloud dependency.

---

## What It Does

Most resume tools generate content for you. ResumeForge takes the opposite approach: **you write the bullets once, tag them richly, and let the tool surface the right ones for each JD.**

The workflow:
1. **Paste a job description** → the app extracts high-frequency PM keywords and maps them to your tag taxonomy
2. **Apply suggested filters** (or build your own) → the bullet library narrows to the most relevant entries
3. **Select bullets** → a live preview assembles them grouped by company and role
4. **Copy to clipboard** → paste directly into your resume template

Everything runs locally. No AI API calls. No cloud sync. Your bullets are stored in a single `data/bullets.json` file you can version-control.

---

## Features

- **Multi-dimensional tagging** — each bullet carries tags across 9 dimensions: Role, Function, Skills, Mindset, AI Fluency, Product Type, Evidence, Scope, and Context
- **AND / OR filter logic** — combine dimensions to narrow or broaden results
- **JD keyword extraction** — paste a job description and get a ranked keyword map with one-click filter suggestions, covering 35+ PM-relevant term groups including 2025–2026 vocabulary (MCP, agentic, HITL, LLM-as-Judge, RAG, vibe coding)
- **Live preview** — selected bullets render grouped by company/role, ready to copy
- **Full CRUD** — add, edit, and delete bullets with a modal form directly in the UI; changes persist to `data/bullets.json`
- **Search** — free-text search across bullet text, company, and title
- **43 pre-loaded bullets** extracted from real PM resume versions across Soul Seated Journey, Taiwan AI Labs, Delta Electronics, and Synology

---

## Tag Taxonomy

Each bullet is tagged across 9 dimensions:

| Dimension | Options |
|---|---|
| **Role** | Product PM, Growth PM, Program PM, Project PM |
| **Function** | Strategy, Discovery, Execution, Stakeholder, Analytics, Growth |
| **Skills** | Data Analysis, Cross-functional, Communication, GTM, Roadmapping, User Research, A/B Testing, SQL, Prioritization, Alignment |
| **Mindset** | Customer Obsession, End-to-End Ownership, Influencing Without Authority, Ambiguity Tolerance, Data-Driven, Builder Mindset |
| **AI Fluency** | AI-Aware, AI User, AI Builder, Agentic Product Design, LLM Evaluation |
| **Product Type** | AI-Native, B2B SaaS, Consumer App, Platform/Infra, API/Developer Tool, Data Product, E-Commerce |
| **Evidence** | Quantitative (has numbers), Qualitative, Process |
| **Scope** | Individual → Team → Org → Company |
| **Context** | B2B, B2C, Enterprise, Startup, Scale-up, Marketplace, 0-to-1, Growth Stage, Optimization |

Filtering across dimensions uses **AND** logic by default (switch to **OR** in the UI). Within each dimension, multiple selections use **OR**.

> Example: `Mindset = [customer-obsession OR data-driven]` AND `AI Fluency = ai-builder` AND `Role = product-pm`

---

## Getting Started

### Prerequisites

- Node.js 18+

### Install

```bash
git clone https://github.com/YOUR_USERNAME/resume-forge.git
cd resume-forge
npm install
```

### Run

```bash
npm start
```

Opens `http://localhost:3000` automatically.

---

## Project Structure

```
resume-forge/
├── server.js           # Express backend — CRUD endpoints for bullets
├── package.json
├── data/
│   ├── bullets.json    # All bullet points with tags (edit directly or via UI)
│   └── taxonomy.json   # Tag options for all 9 dimensions
└── public/
    ├── index.html      # Single-page UI
    ├── style.css       # Dark theme
    └── app.js          # All frontend logic — filtering, JD analysis, preview
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/bullets` | Return all bullets |
| `POST` | `/api/bullets` | Create a new bullet |
| `PUT` | `/api/bullets/:id` | Update a bullet |
| `DELETE` | `/api/bullets/:id` | Delete a bullet |
| `GET` | `/api/taxonomy` | Return tag taxonomy |

---

## Data Format

Each bullet in `data/bullets.json` follows this schema:

```json
{
  "id": "tal-16",
  "company": "Taiwan AI Labs",
  "title": "Growth Product Manager",
  "dates": "Mar 2024 – Aug 2025",
  "text": "Diagnosed through support ticket analysis that agents spent 40% of their time searching unstructured documents; pivoted product strategy to a Retrieval-Augmented Generation (RAG) knowledge system, reducing ticket handling time by 40% within eight months.",
  "tags": {
    "roles":       ["product-pm"],
    "functions":   ["discovery", "strategy", "execution"],
    "skills":      ["user-research", "data-analysis", "roadmapping"],
    "mindset":     ["customer-obsession", "data-driven", "end-to-end-ownership"],
    "aiLevel":     "ai-builder",
    "productType": ["ai-native-product", "b2b-saas"],
    "evidence":    "quantitative",
    "scope":       "org",
    "context":     ["b2b", "enterprise"]
  }
}
```

`bullets.json` is the source of truth. You can edit it directly or use the in-app modal.

---

## JD Keyword Extraction

The JD analyzer uses a client-side keyword map (no API calls) that covers:

- **Standard PM vocabulary** — roadmap, OKR, GTM, A/B testing, SQL, stakeholder alignment, prioritization
- **2025–2026 AI PM vocabulary** — MCP, agentic, HITL, RAG, LLM-as-Judge, prompt engineering, evaluation frameworks, Cursor, Claude Code, LangChain, n8n
- **Mindset signals** — customer obsession, end-to-end ownership, influencing without authority, ambiguity tolerance, builder mindset
- **Product type signals** — B2B SaaS, platform product, API/developer tool, ai-native, data product

Detected keywords are ranked by frequency. PM-relevant terms are highlighted and mapped to filter suggestions you can apply in one click.

---

## Design Decisions

- **No AI generation** — bullets are written by the user; the tool handles curation and presentation, not creation
- **No cloud** — all data lives in `data/bullets.json`; nothing leaves your machine
- **No build step** — vanilla HTML/CSS/JS served by Express; open the repo and run `npm start`
- **Version-control friendly** — `bullets.json` is human-readable JSON; meaningful diffs, easy to back up

---

## Tech Stack

| Layer | Choice |
|---|---|
| Runtime | Node.js 18+ |
| Backend | Express |
| Frontend | Vanilla HTML / CSS / JS |
| Storage | Local JSON file |
| Packaging | None — runs in your default browser |
