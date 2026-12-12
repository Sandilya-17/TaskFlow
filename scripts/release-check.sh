#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
(cd backend && npm test -- --silent)
(cd frontend && npm run build)
printf '\nRelease build and backend tests passed. Manual deployment checks remain.\n'
