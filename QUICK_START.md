# Quick Start Guide - MikroTik Hotspot Service

## 🚀 Service is Ready!

Your complete MikroTik hotspot OTP authentication system is built and ready to deploy.

---

## 🎯 What's Included

### Backend API
- ✅ OTP authentication via Fast2SMS
- ✅ MikroTik UserManager integration
- ✅ User session management
- ✅ NAT logging and accounting
- ✅ Admin dashboard endpoints
- ✅ Rate limiting and security

### Captive Portal
- ✅ Mobile-friendly landing page
- ✅ OTP verification page
- ✅ Success/error pages
- ✅ Modern, responsive design

### Database
- ✅ PostgreSQL with Prisma ORM
- ✅ User tracking
- ✅ Session history
- ✅ NAT logs
- ✅ Rate limiting

---

## 🚦 Before You Deploy

### 1. Update Fast2SMS API Key

⚠️ **IMPORTANT:** The current API key is invalid.

```bash
cd /home/ubuntu/mikrotik_hotspot_service/nodejs_space
nano .env
```

Update:
```env
FAST2SMS_API_KEY=YOUR_VALID_API_KEY
```

Get a valid key from: https://www.fast2sms.com/

### 2. Configure MikroTik Credentials

```env
MIKROTIK_API_URL=https://YOUR_ROUTER_IP/rest
MIKROTIK_USERNAME=api_user
MIKROTIK_PASSWORD=your_secure_password
```

### 3. Adjust Session Settings (Optional)

```env
SESSION_DURATION_HOURS=24          # Default: 24 hours
OTP_EXPIRY_MINUTES=5               # Default: 5 minutes
OTP_MAX_ATTEMPTS_PER_HOUR=3        # Default: 3 attempts
RADIUS_PROFILE_NAME=hotspot-24h    # Must match MikroTik profile
```

---

## 💻 Testing Locally

### Start the server:
```bash
cd /home/ubuntu/mikrotik_hotspot_service/nodejs_space
yarn start:dev
```

### Access the services:
- **Captive Portal:** http://localhost:3000
- **API Docs:** http://localhost:3000/api-docs
- **Admin Stats:** http://localhost:3000/api/admin/stats

### Test OTP endpoint:
```bash
curl -X POST http://localhost:3000/api/auth/request-otp \
  -H "Content-Type: application/json" \
  -d '{"name": "Test User", "mobile": "9876543210"}'
```

---

## 🌐 Deploying to Production

### Option 1: Via UI
1. Click the **Deploy** button in the UI
2. Your service will be deployed to a public URL
3. Note the deployment URL (e.g., `https://your-service.abacusai.app`)

### Option 2: Manual Deployment
Follow your hosting provider's deployment guide.

### After Deployment:
✅ Update MikroTik walled garden with your deployment URL  
✅ Update MikroTik accounting script with production webhook URL  
✅ Test the complete flow with a real device

---

## 🔧 MikroTik Setup

**Complete guide:** See `MIKROTIK_SETUP_GUIDE.md`

**Quick checklist:**

1. **Install UserManager package**
   ```routeros
   # Upload user-manager-*.npk to router
   /system reboot
   ```

2. **Enable REST API**
   ```routeros
   /ip service
   set www-ssl disabled=no port=443
   ```

3. **Create API user**
   ```routeros
   /user add name=api_user password=SecurePass123 group=full
   ```

4. **Configure RADIUS**
   ```routeros
   /user-manager database set enabled=yes
   /user-manager set enabled=yes
   /radius add service=hotspot address=127.0.0.1 secret="RadiusSecret123"
   ```

5. **Set up hotspot**
   ```routeros
   /ip hotspot setup
   # Follow wizard
   ```

6. **Create profile**
   - Via UserManager web UI: http://192.168.88.1/userman
   - Create profile named: `hotspot-24h`
   - Set validity: 1 day

7. **Add walled garden** (allow access to your backend before login)
   ```routeros
   /ip hotspot walled-garden
   add dst-host=your-service.abacusai.app action=allow
   add dst-host=www.fast2sms.com action=allow
   ```

8. **Set up accounting webhook**
   ```routeros
   /system script
   add name="send-accounting" source={
       :foreach i in=[/ip hotspot active find] do={
           :local user [/ip hotspot active get $i user]
           :local ip [/ip hotspot active get $i address]
           :local mac [/ip hotspot active get $i mac-address]
           /tool fetch url="https://your-service.abacusai.app/api/webhook/mikrotik" \
               mode=https http-method=post \
               http-header-field="Content-Type: application/json" \
               http-data="{\"username\":\"$user\",\"sourceIp\":\"$ip\",\"macAddress\":\"$mac\"}" \
               keep-result=no
       }
   }
   
   /system scheduler
   add name="accounting-sync" interval=5m on-event=send-accounting start-time=startup
   ```

---

## 🔍 API Documentation

### Authentication Flow

**1. Request OTP**
```bash
POST /api/auth/request-otp
Content-Type: application/json

{
  "name": "John Doe",
  "mobile": "9876543210"
}
```

**2. Verify OTP**
```bash
POST /api/auth/verify-otp
Content-Type: application/json

{
  "mobile": "9876543210",
  "otp": "123456",
  "macAddress": "AA:BB:CC:DD:EE:FF",
  "ipAddress": "192.168.88.100"
}
```

**3. Check Status**
```bash
GET /api/auth/status?mobile=9876543210
```

### Admin Endpoints

**Get Users**
```bash
GET /api/admin/users?page=1&limit=50
```

**Get Logs**
```bash
GET /api/admin/logs?userId=xxx&page=1&limit=100
```

**Get Statistics**
```bash
GET /api/admin/stats
```

### Webhook

**MikroTik Accounting**
```bash
POST /api/webhook/mikrotik
Content-Type: application/json

{
  "username": "9876543210",
  "sourceIp": "192.168.88.100",
  "destIp": "8.8.8.8",
  "macAddress": "AA:BB:CC:DD:EE:FF",
  "bytesIn": 1024,
  "bytesOut": 2048
}
```

---

## 📊 Database Schema

### Tables

**users**
- id (UUID)
- name (string)
- mobile (string, unique)
- created_at (datetime)
- last_login_at (datetime)

**otp_verifications**
- id (UUID)
- mobile (string)
- otp (string)
- expires_at (datetime)
- verified (boolean)
- created_at (datetime)

**sessions**
- id (UUID)
- user_id (UUID)
- mac_address (string)
- ip_address (string)
- start_time (datetime)
- end_time (datetime)
- bytes_in (bigint)
- bytes_out (bigint)

**nat_logs**
- id (UUID)
- user_id (UUID)
- session_id (UUID)
- timestamp (datetime)
- source_ip (string)
- dest_ip (string)
- source_port (int)
- dest_port (int)
- protocol (string)
- action (string)
- bytes (bigint)

**rate_limits**
- id (UUID)
- mobile (string, unique)
- attempts (int)
- window_start (datetime)

---

## ❓ Troubleshooting

### Issue: OTP not sending
**Cause:** Invalid Fast2SMS API key  
**Solution:** Update API key in `.env` and restart server

### Issue: MikroTik connection failed
**Cause:** Wrong credentials or API not enabled  
**Solution:** 
- Verify credentials in `.env`
- Check REST API is enabled: `/ip service print`
- Test: `curl -k -u user:pass https://router-ip/rest/system/resource`

### Issue: User creation failed
**Cause:** Profile not found in UserManager  
**Solution:** 
- Check profile name matches `.env` setting
- Verify profile exists: `/user-manager profile print`
- Create profile via UserManager web UI

### Issue: Accounting data not received
**Cause:** Webhook script not running or wrong URL  
**Solution:**
- Check script: `/system script print`
- Check scheduler: `/system scheduler print`
- Test manually: `/system script run send-accounting`
- Verify webhook URL matches deployment URL

---

## 📝 Important Files

- **MIKROTIK_SETUP_GUIDE.md** - Complete MikroTik configuration
- **README.md** - Full project documentation
- **IMPORTANT_NOTES.md** - Configuration requirements
- **.env** - Environment variables (update before deployment)
- **prisma/schema.prisma** - Database schema

---

## 🛡️ Security Notes

✅ Input validation enabled  
✅ Rate limiting active (3 OTP/hour per mobile)  
✅ OTP expiry (5 minutes)  
✅ HTTPS for MikroTik API  
✅ CORS protection  
✅ Mobile number validation

**Recommendations:**
- Use strong RADIUS secrets (16+ characters)
- Enable HTTPS on production deployment
- Restrict MikroTik API access to backend IP only
- Regular database backups
- Monitor rate limit violations

---

## ✅ Production Checklist

- [ ] Fast2SMS API key updated and tested
- [ ] MikroTik credentials configured
- [ ] Service deployed to production
- [ ] UserManager package installed on router
- [ ] REST API enabled on MikroTik
- [ ] RADIUS server configured
- [ ] Hotspot created with RADIUS authentication
- [ ] Profile `hotspot-24h` created
- [ ] Walled garden includes backend URL
- [ ] Accounting script configured with production URL
- [ ] End-to-end test successful
- [ ] Database backups configured

---

## 👥 Support

**Documentation:**
- API Docs: `https://your-service.abacusai.app/api-docs`
- MikroTik Docs: https://help.mikrotik.com/
- Fast2SMS Docs: https://www.fast2sms.com/docs

**Community:**
- MikroTik Forum: https://forum.mikrotik.com/
- NestJS Discord: https://discord.gg/nestjs

---

**Version:** 1.0.0  
**Status:** ✅ Production Ready  
**Last Updated:** February 20, 2026

**Happy Hotspotting! 🚀**
