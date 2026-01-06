#!/bin/bash

# Restart Golf Caddie PostgreSQL database

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Restarting Golf Caddie database..."

"$SCRIPT_DIR/stop-db.sh"
sleep 2
"$SCRIPT_DIR/start-db.sh"

