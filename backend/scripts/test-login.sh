#!/usr/bin/env bash
# Test admin and user login against the API. Start the backend first: npm run dev
set -e
API="${API_BASE_URL:-http://localhost:3001}"

echo "API base: $API"
echo ""

echo "=== 1. Health check ==="
health=$(curl -s -o /dev/null -w "%{http_code}" "$API/health" || true)
if [ "$health" = "200" ]; then
  echo "OK (200)"
else
  echo "FAIL (got $health). Start backend: npm run dev"
  exit 1
fi

echo ""
echo "=== 2. Admin login (admin@neckband.com / admin123) ==="
admin_res=$(curl -s -w "\n%{http_code}" -X POST "$API/api/admin/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@neckband.com","password":"admin123"}')
admin_body=$(echo "$admin_res" | head -n -1)
admin_code=$(echo "$admin_res" | tail -n 1)
if [ "$admin_code" = "200" ]; then
  echo "OK (200) - token present: $(echo "$admin_body" | grep -o '"token":"[^"]*"' | head -c 50)..."
else
  echo "FAIL ($admin_code)"
  echo "$admin_body" | head -c 500
  echo ""
fi

echo ""
echo "=== 3. User login (john.doe@example.com / user123) ==="
user_res=$(curl -s -w "\n%{http_code}" -X POST "$API/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"john.doe@example.com","password":"user123"}')
user_body=$(echo "$user_res" | head -n -1)
user_code=$(echo "$user_res" | tail -n 1)
if [ "$user_code" = "200" ]; then
  echo "OK (200) - token present: $(echo "$user_body" | grep -o '"token":"[^"]*"' | head -c 50)..."
else
  echo "FAIL ($user_code)"
  echo "$user_body" | head -c 500
  echo ""
fi

echo ""
if [ "$admin_code" = "200" ] && [ "$user_code" = "200" ]; then
  echo "All login tests passed. You can test at http://localhost:8081 (Expo web) or in the emulator."
else
  echo "Some tests failed. Ensure backend is running and DB is seeded: npm run dev, npm run setup-db or npm run reset-admin"
  exit 1
fi
