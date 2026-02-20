# Important Configuration Notes

## Fast2SMS API Key

⚠️ **The current Fast2SMS API key in the `.env` file appears to be invalid or expired.**

When testing the OTP functionality, you'll receive an error:
```json
{"return":false,"status_code":412,"message":"Invalid Authentication, Check Authorization Key"}
```

### To Fix:

1. **Get a valid Fast2SMS API key:**
   - Visit: https://www.fast2sms.com/
   - Create an account or log in
   - Navigate to your API section
   - Copy your valid API key

2. **Update the `.env` file:**
   ```bash
   cd /home/ubuntu/mikrotik_hotspot_service/nodejs_space
   nano .env
   ```
   
   Replace the `FAST2SMS_API_KEY` value with your new key:
   ```env
   FAST2SMS_API_KEY=YOUR_NEW_VALID_API_KEY_HERE
   ```

3. **Restart the service:**
   ```bash
   yarn start:dev
   ```

### Testing SMS Functionality:

```bash
curl -X POST http://localhost:3000/api/auth/request-otp \
  -H "Content-Type: application/json" \
  -d '{"name": "Test User", "mobile": "9876543210"}'
```

Expected successful response:
```json
{
  "message": "OTP sent successfully",
  "expiresIn": 300
}
```

## MikroTik Configuration

⚠️ **Before the system can create users in MikroTik, you need to:**

1. **Complete MikroTik setup** following `MIKROTIK_SETUP_GUIDE.md`
2. **Update MikroTik credentials** in `.env`:
   ```env
   MIKROTIK_API_URL=https://YOUR_ROUTER_IP/rest
   MIKROTIK_USERNAME=api_user
   MIKROTIK_PASSWORD=your_actual_password
   ```

3. **Test MikroTik connectivity:**
   ```bash
   curl -k -u admin:password https://192.168.88.1/rest/system/resource
   ```

## Current Status

✅ **Working Components:**
- Database schema and migrations
- All API endpoints (authentication, admin, webhook)
- Captive portal frontend (HTML/CSS/JS)
- Rate limiting and OTP generation
- Session management
- NAT logging system
- Swagger API documentation

⚠️ **Requires Configuration:**
- Fast2SMS API key (invalid/expired)
- MikroTik RouterOS credentials and setup
- Deployment to production URL

## Next Steps

1. **Update Fast2SMS API key**
2. **Configure MikroTik router** (see MIKROTIK_SETUP_GUIDE.md)
3. **Deploy the service** to production
4. **Update MikroTik webhook script** with deployed URL
5. **Test end-to-end flow** with a real device

## Deployment Checklist

- [ ] Fast2SMS API key updated and tested
- [ ] MikroTik UserManager installed
- [ ] MikroTik REST API enabled
- [ ] RADIUS server configured
- [ ] Hotspot profile created (hotspot-24h)
- [ ] Backend service deployed
- [ ] MikroTik walled garden updated with backend URL
- [ ] Accounting script configured with production webhook URL
- [ ] End-to-end test completed

## Support

If you encounter issues:

1. Check server logs: `yarn start:dev` (watch for errors)
2. Check database connectivity: `yarn prisma studio`
3. Test API endpoints: `http://localhost:3000/api-docs`
4. Review MikroTik logs: `/log print where topics~"user-manager"`
5. Verify network connectivity between MikroTik and backend

---

**Last Updated:** February 20, 2026
