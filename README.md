# Golf Caddie - Personalized AI Golf Strategy

> AI-powered golf caddie that generates personalized hole-by-hole strategies pre-round and adapts them in real-time during play based on photos, distances, weather, and lie conditions.

## Overview

Golf Caddie is a mobile-first Progressive Web App that provides personalized golf strategy recommendations. The AI agent generates strategies for teebox, fairway, and chip shots, automatically adjusted based on the golfer's handicap level.

## Tech Stack

### Backend
- Python 3.12+
- FastAPI (Async)
- LangGraph (Agent orchestration)
- LangChain
- PostgreSQL with pgvector
- Pydantic v2

### Frontend
- Next.js 15 (App Router)
- React 19
- TypeScript
- Tailwind CSS 4.0
- Framer Motion
- Lucide React icons

## Features

- **Pre-Round Strategy**: AI generates personalized strategies for all 18 holes (teebox, fairway, chip)
- **In-Round Updates**: Real-time strategy updates based on photos, distances, weather, and lie conditions
- **Handicap-Adjusted**: Strategies automatically adjust based on handicap level (high/mid/low)
- **Multiple Shot Types**: Support for teebox, fairway, and chip shots
- **Photo Analysis**: Vision AI analyzes course photos to identify hazards and green position
- **Mobile-First PWA**: Installable web app optimized for on-course use

## Setup

### Prerequisites
- Python 3.12+
- Node.js 20+
- Docker (for PostgreSQL with the pgvector extension)

### Backend

Run these from the repository root.

```bash
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r backend/requirements.txt

cp backend/.env.example backend/.env   # set JWT_SECRET_KEY and OPENAI_API_KEY
docker compose up -d postgres          # Postgres + pgvector on localhost:5433

python -m backend.db.init_db
uvicorn backend.api.main:app --reload
```

The API refuses to issue or check tokens until `JWT_SECRET_KEY` is set.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
```

### Tests

The API tests run against a real Postgres database; the LLM call is stubbed.

```bash
pip install -r backend/requirements-dev.txt
DATABASE_URL=postgresql://golfcaddie_user:golfcaddie_pass@localhost:5433/golfcaddie_test python -m pytest
```

Use a throwaway database (create it once with `docker compose exec postgres createdb -U golfcaddie_user golfcaddie_test`): the tests drop and recreate every table. CI runs them, plus the frontend typecheck and build, on every push.

## Project Structure

```
golfcaddie/
├── backend/
│   ├── agents/          # LangGraph agents for strategy generation
│   ├── api/             # FastAPI application
│   ├── db/              # Database models and session
│   ├── lib/             # Utilities (auth, logging, handicap adjustments)
│   └── services/        # Business logic (course lookup, weather, image analysis)
├── frontend/
│   ├── app/             # Next.js app directory
│   ├── components/      # React components (mobile-first)
│   └── lib/             # Client utilities
└── docker-compose.yml   # PostgreSQL + pgvector setup
```

## API Endpoints

- `GET /health` - Database and OpenAI reachability
- `POST /auth/register` - Create an account
- `POST /auth/login` - Log in
- `GET /auth/me` - Current user
- `GET /profile` - Handicap, club distances and confidence
- `PUT /profile` - Update the profile
- `POST /strategy` - Plan a hole (tee shot, approach, chip) from par, yardage, hazards, wind and lie
- `POST /rounds` - Save a round with per-hole feedback, which tunes later plans
- `GET /rounds` - The current user's rounds

## License

Copyright © 2026 Justin Scott. All rights reserved.

