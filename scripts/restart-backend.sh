#!/bin/bash

# Restart Golf Caddie backend Docker container

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

echo "Restarting Golf Caddie backend..."

"$SCRIPT_DIR/stop-backend.sh"
sleep 2
"$SCRIPT_DIR/start-backend.sh"

