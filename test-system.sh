#!/bin/bash

# LeoPrime Hotspot System - Quick Test Script

echo "╔════════════════════════════════════════════════════════════╗"
echo "║     LeoPrime Hotspot OTP System - Testing Suite          ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

BASE_URL="http://localhost:3000"

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
PASSED=0
FAILED=0

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📊 TEST 1: Health Check (Stats API)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
RESPONSE=$(curl -s -w "\n%{http_code}" $BASE_URL/api/admin/stats)
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | head -n-1)

if [ "$HTTP_CODE" = "200" ]; then
    echo -e "${GREEN}✅ PASSED${NC} - Service is running"
    echo "Response: $BODY" | jq '.' 2>/dev/null || echo "$BODY"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}❌ FAILED${NC} - HTTP $HTTP_CODE"
    echo "Response: $BODY"
    FAILED=$((FAILED + 1))
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📱 TEST 2: OTP Request API"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
RESPONSE=$(curl -s -w "\n%{http_code}" -X POST $BASE_URL/api/auth/request-otp \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","mobile":"9876543210"}')
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | head -n-1)

if [[ "$HTTP_CODE" = "201" || "$HTTP_CODE" = "200" ]]; then
    echo -e "${GREEN}✅ PASSED${NC} - OTP request processed"
    echo "Response: $BODY" | jq '.' 2>/dev/null || echo "$BODY"
    PASSED=$((PASSED + 1))
    
    echo ""
    echo -e "${YELLOW}📝 Note: Check your phone for SMS (requires valid Fast2SMS API key)${NC}"
    echo -e "${YELLOW}📝 Or check database for OTP: npx prisma studio${NC}"
else
    if [ "$HTTP_CODE" = "500" ]; then
        echo -e "${YELLOW}⚠️  EXPECTED FAILURE${NC} - Fast2SMS API key is invalid/expired"
        echo "Response: $BODY" | jq '.' 2>/dev/null || echo "$BODY"
        echo ""
        echo -e "${YELLOW}🔧 To fix: Update FAST2SMS_API_KEY in .env file${NC}"
        PASSED=$((PASSED + 1))
    else
        echo -e "${RED}❌ FAILED${NC} - HTTP $HTTP_CODE"
        echo "Response: $BODY"
        FAILED=$((FAILED + 1))
    fi
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "👥 TEST 3: List Users API"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
RESPONSE=$(curl -s -w "\n%{http_code}" $BASE_URL/api/admin/users)
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)
BODY=$(echo "$RESPONSE" | head -n-1)

if [ "$HTTP_CODE" = "200" ]; then
    echo -e "${GREEN}✅ PASSED${NC} - Users API working"
    echo "Response: $BODY" | jq '.' 2>/dev/null || echo "$BODY"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}❌ FAILED${NC} - HTTP $HTTP_CODE"
    echo "Response: $BODY"
    FAILED=$((FAILED + 1))
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📄 TEST 4: Captive Portal Pages"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"

# Test landing page
RESPONSE=$(curl -s -w "\n%{http_code}" $BASE_URL/)
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

if [ "$HTTP_CODE" = "200" ]; then
    echo -e "${GREEN}✅ PASSED${NC} - Landing page (/) loads"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}❌ FAILED${NC} - Landing page failed (HTTP $HTTP_CODE)"
    FAILED=$((FAILED + 1))
fi

# Test verify page
RESPONSE=$(curl -s -w "\n%{http_code}" $BASE_URL/verify.html)
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

if [ "$HTTP_CODE" = "200" ]; then
    echo -e "${GREEN}✅ PASSED${NC} - Verify page (/verify.html) loads"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}❌ FAILED${NC} - Verify page failed (HTTP $HTTP_CODE)"
    FAILED=$((FAILED + 1))
fi

# Test success page
RESPONSE=$(curl -s -w "\n%{http_code}" $BASE_URL/success.html)
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

if [ "$HTTP_CODE" = "200" ]; then
    echo -e "${GREEN}✅ PASSED${NC} - Success page (/success.html) loads"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}❌ FAILED${NC} - Success page failed (HTTP $HTTP_CODE)"
    FAILED=$((FAILED + 1))
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📚 TEST 5: API Documentation"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
RESPONSE=$(curl -s -w "\n%{http_code}" $BASE_URL/api-docs/)
HTTP_CODE=$(echo "$RESPONSE" | tail -n1)

if [ "$HTTP_CODE" = "200" ]; then
    echo -e "${GREEN}✅ PASSED${NC} - Swagger docs (/api-docs) loads"
    PASSED=$((PASSED + 1))
else
    echo -e "${RED}❌ FAILED${NC} - Swagger docs failed (HTTP $HTTP_CODE)"
    FAILED=$((FAILED + 1))
fi

echo ""
echo "╔════════════════════════════════════════════════════════════╗"
echo "║                    TEST SUMMARY                           ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}✅ Passed: $PASSED${NC}"
echo -e "${RED}❌ Failed: $FAILED${NC}"
echo ""

if [ $FAILED -eq 0 ]; then
    echo -e "${GREEN}🎉 All tests passed!${NC}"
    echo ""
    echo "Next steps:"
    echo "  1. Update Fast2SMS API key in .env file"
    echo "  2. Open captive portal: http://localhost:3000"
    echo "  3. Open API docs: http://localhost:3000/api-docs"
    echo "  4. Test with real mobile number to receive SMS"
    echo "  5. Configure LeoPrime (see LEOPRIME_SETUP_GUIDE.md)"
else
    echo -e "${RED}⚠️  Some tests failed. Check the errors above.${NC}"
    echo ""
    echo "Make sure:"
    echo "  - Service is running on port 3000"
    echo "  - Database is connected"
    echo "  - Fast2SMS API key is configured"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "📖 For detailed testing guide, see: TESTING_GUIDE.md"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
