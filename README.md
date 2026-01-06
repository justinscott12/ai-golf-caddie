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
- Docker and Docker Compose
- PostgreSQL 15+ with pgvector extension

### Backend Setup

1. Create virtual environment:
```bash
cd backend
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. Install dependencies:
```bash
pip install -r requirements.txt
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. Start database with Docker:
```bash
docker compose up -d postgres
```

5. Initialize database:
```bash
python -m backend.db.session init_db
```

6. Run backend:
```bash
uvicorn backend.api.main:app --reload
```

### Frontend Setup

1. Install dependencies:
```bash
cd frontend
npm install
```

2. Run development server:
```bash
npm run dev
```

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

- `POST /auth/register` - User registration
- `POST /auth/login` - User login
- `GET /auth/me` - Get current user
- `GET /profile` - Get user profile
- `PUT /profile` - Update user profile
- `GET /courses/search?q={query}` - Search courses
- `POST /courses` - Create course
- `POST /rounds` - Create round (triggers pre-round strategy)
- `GET /rounds/{id}` - Get round
- `PUT /rounds/{id}/hole/{hole_number}/shot` - Update shot strategy
- `GET /rounds/{id}/hole/{hole_number}/shot/{shot_type}/strategy` - Get shot strategy

## License

Copyright © 2024 Sunshine Tech Solutions LLC. All rights reserved.

