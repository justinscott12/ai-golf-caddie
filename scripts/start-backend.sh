#!/bin/bash

# Start Golf Caddie backend Docker container

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

cd "$PROJECT_DIR"

echo "Starting Golf Caddie backend..."

# Check if .env file exists
if [ ! -f "$PROJECT_DIR/backend/.env" ]; then
    echo "Warning: backend/.env file not found. Creating from .env.example..."
    if [ -f "$PROJECT_DIR/backend/.env.example" ]; then
        cp "$PROJECT_DIR/backend/.env.example" "$PROJECT_DIR/backend/.env"
        echo "Please edit backend/.env and add your OPENAI_API_KEY"
    else
        echo "Error: backend/.env.example not found"
        exit 1
    fi
fi

# Start backend container
docker compose up -d backend

# Wait for backend to be ready
echo "Waiting for backend to be ready..."
sleep 3

# Check if backend is healthy
for i in {1..30}; do
    if curl -f http://localhost:8000/health > /dev/null 2>&1; then
        echo "✓ Backend is ready and healthy"
        echo ""
        echo "Backend API is running at: http://localhost:8000"
        echo "API docs available at: http://localhost:8000/docs"
        exit 0
    fi
    echo "Waiting for backend... ($i/30)"
    sleep 2
done

echo "Warning: Backend may not be fully ready. Check logs with: docker compose logs backend"

