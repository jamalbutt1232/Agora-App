#!/usr/bin/env bash
# Quick checks after deploying milestone-5 backend on VPS.
# Usage: ./scripts/verify_deployed_backend.sh https://api.agoraapp.tech

set -euo pipefail
API="${1:-http://127.0.0.1:8000}"

echo "=== Health ==="
curl -sS "$API/health" | head -c 200
echo

echo "=== Python imports (run on server in venv) ==="
echo "  python -c \"from logic.app_config import mobile_payment_cancel_url, mobile_payment_success_url; print('mobile URLs OK')\""

echo "=== Routes that must exist (expect 401 without token, NOT 404) ==="
for path in \
  /user/getAllFavourites \
  /user/addFavouriteBallot \
  /user/addFavouritePublicFigure \
  /politician/payment/status \
  /politician/payment/create-checkout-session; do
  code=$(curl -sS -o /dev/null -w "%{http_code}" -X POST "$API$path" \
    -H "Content-Type: application/x-www-form-urlencoded" -d "")
  echo "  POST $path -> HTTP $code (want 401/403/400, not 404)"
done
