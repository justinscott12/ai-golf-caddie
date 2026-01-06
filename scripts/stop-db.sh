#!/bin/bash

# Stop Golf Caddie PostgreSQL database

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

cd "$PROJECT_DIR"

echo "Stopping Golf Caddie database..."

# Stop PostgreSQL container
docker compose stop postgres

echo "✓ Database stopped"

