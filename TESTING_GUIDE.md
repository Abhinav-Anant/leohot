# Testing Guide - LeoPrime Hotspot OTP System

## 🧪 Testing Approach

There are **3 levels of testing**:
1. **Local API Testing** (without LeoPrime) - Test backend APIs directly
2. **Captive Portal Testing** (without LeoPrime) - Test user interface flow
3. **End-to-End Testing** (with LeoPrime) - Test complete integration

---

## ✅ Level 1: Local API Testing (Start Here)

### Prerequisites
- Fast2SMS API key must be **valid and active**
- Service must be running on port 3000
- Database must be connected

### Step 1: Check Service Health

```bash
curl http://localhost:3000/api/admin/stats
```

**Expected Response:**
```json
{
  "totalUsers": 0,
  "activeUsers": 0,
  "totalSessions": 0,
  "activeSessions": 0,
  "totalNatLogs": 0,
  "timestamp": "2026-02-21T..."
}
```

### Step 2: Test OTP Request API

```bash
curl -X POST http://localhost:3000/api/auth/request-otp \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test User",
    "mobile": "9876543210"
  }'
```

**Expected Response (Success):**
```json
{
  "success": true,
  "message": "OTP sent successfully to 9876543210",
  "expiresIn": 300
}
```

**Expected Response (If Fast2SMS API key is invalid):**
```json
{
  "statusCode": 500,
  "message": "Failed to send OTP",
  "error": "Internal Server Error"
}
```

⚠️ **If you get an error**: Your Fast2SMS API key needs to be updated (see Configuration section below)

### Step 3: Check OTP in Database

```bash
cd /home/ubuntu/leoprime_hotspot_service/nodejs_space
npx prisma studio
```

This opens a database GUI at http://localhost:5555. Check:
- **OtpVerifications** table - Should have a record with the OTP
- **Users** table - Should have a record with name and mobile
- Note the OTP code (6 digits)

### Step 4: Test OTP Verification API

```bash
curl -X POST http://localhost:3000/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{
    "mobile": "9876543210",
    "otp": "123456",
    "macAddress": "AA:BB:CC:DD:EE:FF",
    "ipAddress": "192.168.88.100"
  }'
```

**Replace `123456`** with the actual OTP from the database.

**Expected Response (Success):**
```json
{
  "success": true,
  "message": "Authentication successful",
  "sessionDuration": 24,
  "expiresAt": "2026-02-22T..."
}
```

**Expected Response (Wrong OTP):**
```json
{
  "statusCode": 401,
  "message": "Invalid or expired OTP",
  "error": "Unauthorized"
}
```

### Step 5: Test Session Status API

```bash
curl "http://localhost:3000/api/auth/status?mobile=9876543210"
```

**Expected Response:**
```json
{
  "authenticated": true,
  "user": {
    "name": "Test User",
    "mobile": "9876543210"
  },
  "session": {
    "startTime": "2026-02-21T...",
    "expiresAt": "2026-02-22T...",
    "remainingHours": 23.9
  }
}
```

### Step 6: Test Rate Limiting

Try requesting OTP **4 times in a row** with the same mobile number:

```bash
for i in {1..4}; do
  curl -X POST http://localhost:3000/api/auth/request-otp \
    -H "Content-Type: application/json" \
    -d '{"name": "Test", "mobile": "9876543210"}'
  echo ""
  sleep 1
done
```

**Expected**: The 4th request should fail with:
```json
{
  "statusCode": 429,
  "message": "Too many OTP requests. Please try again after 1 hour.",
  "error": "Too Many Requests"
}
```

---

## ✅ Level 2: Captive Portal Testing

### Step 1: Access Captive Portal

Open in your browser:
```
http://localhost:3000
```

You should see a beautiful purple gradient page with login form.

### Step 2: Submit Name and Mobile

1. Enter your name
2. Enter a valid 10-digit mobile number (Indian format)
3. Click "Get OTP"

**What should happen:**
- Loading spinner appears
- If successful: Redirects to `/verify.html?mobile=XXXXXXXXXX`
- If error: Shows error message below button

### Step 3: Check SMS on Your Phone

⚠️ **IMPORTANT**: This only works if your Fast2SMS API key is **valid and has credits**.

You should receive an SMS like:
```
Your OTP for WiFi access is 123456. Valid for 5 minutes.
```

### Step 4: Enter OTP

1. Enter the 6-digit OTP (one digit per box)
2. Click "Verify OTP"

**What should happen:**
- If correct: Redirects to `/success.html` with session details
- If wrong: Shows "Invalid OTP" error
- If expired: Shows "OTP expired" error

### Step 5: Check Success Page

The success page should show:
- Welcome message with your name
- Session expiry time
- "Start Browsing" button

---

## ✅ Level 3: End-to-End Testing with LeoPrime

### Prerequisites
- LeoPrime router configured (see MIKROTIK_SETUP_GUIDE.md)
- Service **deployed to production** (not localhost)
- LeoPrime API credentials configured
- RADIUS server configured
- Hotspot enabled

### Step 1: Connect to Hotspot WiFi

1. On your phone/laptop, go to WiFi settings
2. Connect to your LeoPrime hotspot SSID
3. Open any website (e.g., http://google.com)

**What should happen:**
- Browser automatically redirects to captive portal
- You see the login page

### Step 2: Complete Authentication

1. Enter name and mobile number
2. Receive OTP via SMS
3. Enter OTP
4. Click "Verify"

**What should happen:**
- Success page appears
- **Internet access is granted**
- You can browse normally

### Step 3: Verify in LeoPrime

SSH into your LeoPrime router:

```bash
ssh admin@YOUR_ROUTER_IP
```

Check active users:
```
/user-manager/user print
```

You should see your mobile number as username.

Check hotspot active connections:
```
/ip hotspot active print
```

You should see your device's MAC address and IP.

### Step 4: Check Backend Logs

View NAT logs:
```bash
curl http://localhost:3000/api/admin/logs?limit=10
```

Or open in browser:
```
http://localhost:3000/api/admin/logs
```

### Step 5: Test Session Expiry

Wait 24 hours (or change `SESSION_DURATION_HOURS` to 1 minute for testing):

1. Try browsing after session expires
2. You should be redirected back to captive portal
3. Enter OTP again to get new session

---

## 🔧 Configuration Required for Real Testing

### Update Fast2SMS API Key

```bash
cd /home/ubuntu/leoprime_hotspot_service/nodejs_space
nano .env
```

Update:
```env
FAST2SMS_API_KEY=YOUR_VALID_API_KEY
```

Restart service:
```bash
Ctrl+C  # Stop current server
yarn start:dev  # Restart
```

### Update LeoPrime Credentials

```env
MIKROTIK_API_URL=https://192.168.88.1/rest
MIKROTIK_USERNAME=api_user
MIKROTIK_PASSWORD=your_password
```

---

## 🐛 Troubleshooting

### Issue: "Failed to send OTP"
**Cause**: Invalid Fast2SMS API key or no credits  
**Solution**: Update API key in `.env` and restart

### Issue: "Invalid or expired OTP"
**Cause**: OTP expired (5 minutes) or wrong code  
**Solution**: Request new OTP

### Issue: "Failed to create user in LeoPrime"
**Cause**: LeoPrime API not reachable or wrong credentials  
**Solution**: Check MIKROTIK_API_URL and credentials

### Issue: Rate limit error
**Cause**: Requested OTP more than 3 times in 1 hour  
**Solution**: Wait 1 hour or delete rate limit record from database

### Issue: Captive portal not loading
**Cause**: Service not running  
**Solution**: Check if service is running on port 3000

### Issue: No internet after OTP verification
**Cause**: LeoPrime RADIUS not configured correctly  
**Solution**: Check RADIUS server settings and profile

---

## 📊 Quick Test Commands

Run all tests at once:

```bash
cd /home/ubuntu/leoprime_hotspot_service

# Test 1: Health check
echo "=== Test 1: Health Check ==="
curl -s http://localhost:3000/api/admin/stats | jq

# Test 2: Request OTP
echo "\n=== Test 2: Request OTP ==="
curl -s -X POST http://localhost:3000/api/auth/request-otp \
  -H "Content-Type: application/json" \
  -d '{"name":"Test User","mobile":"9876543210"}' | jq

# Test 3: Check users
echo "\n=== Test 3: List Users ==="
curl -s http://localhost:3000/api/admin/users | jq

echo "\n✅ Tests completed!"
```

---

## 🎯 Testing Checklist

- [ ] Service running on port 3000
- [ ] Database connected (stats API works)
- [ ] OTP request API returns success
- [ ] SMS received on phone (requires valid Fast2SMS key)
- [ ] OTP verification API works
- [ ] Session created in database
- [ ] Rate limiting works (4th request fails)
- [ ] Captive portal loads in browser
- [ ] OTP input fields work correctly
- [ ] Success page shows session details
- [ ] LeoPrime integration works (requires router setup)
- [ ] Internet access granted after OTP
- [ ] NAT logs received via webhook
- [ ] Session expires after configured duration

---

**Start with Level 1 (API Testing) to verify the backend works correctly, then move to Level 2 (Captive Portal), and finally Level 3 (Full Integration with LeoPrime).**
