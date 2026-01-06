#!/bin/bash

# Start Golf Caddie PostgreSQL database

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

cd "$PROJECT_DIR"

echo "Starting Golf Caddie database..."

# Start PostgreSQL database
echo "Starting PostgreSQL database..."
docker compose up -d postgres

# Wait for database to be ready
echo "Waiting for database to be ready..."
sleep 5

# Check if database is healthy
until docker compose exec -T postgres pg_isready -U golfcaddie_user -d golfcaddie_db > /dev/null 2>&1; do
    echo "Waiting for database..."
    sleep 2
done

echo "✓ Database is ready"
echo ""
echo "To start the backend API, run:"
echo "  cd backend"
echo "  source venv/bin/activate  # or: . venv/bin/activate"
echo "  uvicorn backend.api.main:app --reload"
echo ""
echo "To start the frontend, run:"
echo "  cd frontend"
echo "  npm run dev"

