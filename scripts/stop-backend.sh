#!/bin/bash

# Stop Golf Caddie backend Docker container

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

cd "$PROJECT_DIR"

echo "Stopping Golf Caddie backend..."

# Stop backend container
docker compose stop backend

echo "✓ Backend stopped"

