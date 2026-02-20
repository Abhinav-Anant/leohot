# MikroTik Hotspot Service - OTP Authentication System

## Overview

A complete production-ready NodeJS backend service for MikroTik RouterOS v7 hotspots with OTP-based authentication via SMS. This system integrates with MikroTik UserManager as a RADIUS server and provides a modern captive portal experience.

## Features

✨ **Core Features:**
- 📱 OTP-based authentication via Fast2SMS
- 🔐 MikroTik UserManager integration via REST API
- 🌐 Mobile-friendly captive portal
- 📊 User session management and tracking
- 📝 NAT logging and accounting data storage
- 🔒 Rate limiting to prevent OTP spam
- ⚡ Real-time session status checking
- 📈 Admin dashboard for user and log management

## Tech Stack

- **Framework:** NestJS (TypeScript)
- **Database:** PostgreSQL with Prisma ORM
- **SMS Gateway:** Fast2SMS
- **RADIUS:** MikroTik UserManager
- **API Documentation:** Swagger/OpenAPI

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL database
- MikroTik Router running RouterOS v7.x
- Fast2SMS API account

### Installation

1. **Clone the repository:**
   ```bash
   cd /home/ubuntu/mikrotik_hotspot_service/nodejs_space
   ```

2. **Install dependencies:**
   ```bash
   yarn install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Set up the database:**
   ```bash
   yarn prisma generate
   yarn prisma db push
   ```

5. **Start the development server:**
   ```bash
   yarn start:dev
   ```

6. **Access the application:**
   - Captive Portal: `http://localhost:3000`
   - API Documentation: `http://localhost:3000/api-docs`

## Environment Variables

### Required Configuration

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/mikrotik_hotspot"

# Fast2SMS API
FAST2SMS_API_KEY="your_fast2sms_api_key_here"

# MikroTik Configuration
MIKROTIK_API_URL="https://192.168.88.1/rest"
MIKROTIK_USERNAME="api_user"
MIKROTIK_PASSWORD="your_mikrotik_password"

# Session Configuration
SESSION_DURATION_HOURS=24

# OTP Configuration
OTP_EXPIRY_MINUTES=5
OTP_MAX_ATTEMPTS_PER_HOUR=3

# RADIUS Profile
RADIUS_PROFILE_NAME="hotspot-24h"

# Server
PORT=3000
```

## API Endpoints

### Authentication Endpoints

- **POST /api/auth/request-otp** - Request OTP for mobile number
- **POST /api/auth/verify-otp** - Verify OTP and authorize user
- **GET /api/auth/status** - Check session status

### Admin Endpoints

- **GET /api/admin/users** - List all users with pagination
- **GET /api/admin/logs** - View NAT logs with filtering
- **GET /api/admin/stats** - Get system statistics

### Webhook Endpoints

- **POST /api/webhook/mikrotik** - Receive RADIUS accounting data

## MikroTik Setup

For complete MikroTik RouterOS v7 configuration instructions, see:
**[MIKROTIK_SETUP_GUIDE.md](./MIKROTIK_SETUP_GUIDE.md)**

Key setup steps:
1. Install UserManager package
2. Enable REST API
3. Configure RADIUS server
4. Set up hotspot with captive portal
5. Create session profiles
6. Configure accounting scripts

## Database Schema

### Tables

- **users** - User registration data
- **otp_verifications** - OTP records with expiry
- **sessions** - Active and historical user sessions
- **nat_logs** - Network activity logs
- **rate_limits** - OTP request rate limiting

## Captive Portal Flow

1. **User connects to WiFi** → Redirected to captive portal
2. **Landing page** → User enters name and mobile number
3. **OTP sent** → 6-digit code sent via Fast2SMS
4. **Verification page** → User enters OTP
5. **Backend validates** → Creates user in MikroTik UserManager
6. **Success page** → User granted internet access for 24 hours

## Security Features

- ✅ Input validation with class-validator
- ✅ Rate limiting (max 3 OTP requests per hour)
- ✅ OTP expiry (5 minutes)
- ✅ Mobile number validation (Indian format)
- ✅ HTTPS for MikroTik API communication
- ✅ CORS protection

## Production Deployment

### Build the application:

```bash
yarn build
```

### Start in production mode:

```bash
yarn start:prod
```

### Environment Variables for Production:

- Set `NODE_ENV=production`
- Use strong database passwords
- Configure proper RADIUS secrets
- Enable HTTPS on MikroTik
- Set up firewall rules

## Monitoring & Logs

### View application logs:

```bash
# Development
yarn start:dev

# Production logs
PM2 or your process manager logs
```

### Check database health:

```bash
yarn prisma studio
```

## Troubleshooting

### Common Issues:

**1. OTP not sending:**
- Check Fast2SMS API key validity
- Verify mobile number format (10 digits, Indian)
- Check SMS gateway logs

**2. MikroTik API errors:**
- Verify REST API is enabled on router
- Check username/password credentials
- Ensure UserManager package is installed
- Test API connectivity with curl

**3. Users can't authenticate:**
- Check RADIUS server configuration
- Verify profile name matches .env setting
- Check hotspot walled garden includes backend URL

**4. Accounting data not received:**
- Verify webhook script is scheduled on MikroTik
- Check firewall allows outbound HTTPS
- Test webhook endpoint manually

## Development

### Run tests:

```bash
yarn test
yarn test:e2e
```

### Lint code:

```bash
yarn lint
```

### Format code:

```bash
yarn format
```

## Project Structure

```
src/
├── auth/              # Authentication module (OTP)
│   ├── dto/          # Data transfer objects
│   ├── auth.controller.ts
│   ├── auth.service.ts
│   └── auth.module.ts
├── admin/            # Admin endpoints
│   ├── admin.controller.ts
│   ├── admin.service.ts
│   └── admin.module.ts
├── webhook/          # MikroTik webhook handler
│   ├── dto/
│   ├── webhook.controller.ts
│   ├── webhook.service.ts
│   └── webhook.module.ts
├── mikrotik/         # MikroTik API client
│   └── mikrotik.service.ts
├── sms/              # SMS service (Fast2SMS)
│   └── sms.service.ts
├── database/         # Prisma service
│   └── prisma.service.ts
├── config/           # Configuration service
│   └── config.service.ts
├── app.module.ts     # Main app module
└── main.ts           # Application entry point

public/               # Captive portal frontend
├── index.html        # Landing page
├── verify.html       # OTP verification
├── success.html      # Success page
├── error.html        # Error page
├── css/
│   └── styles.css
└── js/
    ├── login.js
    ├── verify.js
    └── success.js

prisma/
└── schema.prisma     # Database schema
```

## API Documentation

Once the server is running, access the interactive API documentation at:

**http://localhost:3000/api-docs**

The Swagger UI provides:
- Complete endpoint documentation
- Request/response schemas
- Interactive testing interface
- Authentication examples

## Performance Considerations

- Database connection pooling enabled
- Prisma query optimization
- Rate limiting prevents abuse
- Efficient session cleanup
- Indexed database queries

## Future Enhancements

- [ ] Multi-language support
- [ ] SMS OTP alternatives (email, WhatsApp)
- [ ] Advanced user analytics
- [ ] Bandwidth usage charts
- [ ] Custom session durations per user
- [ ] Payment gateway integration
- [ ] Multiple RADIUS profiles
- [ ] API key authentication for admin endpoints

## License

MIT License - feel free to use this for personal or commercial projects.

## Support

- **MikroTik Documentation:** https://help.mikrotik.com/
- **Fast2SMS Docs:** https://www.fast2sms.com/docs
- **NestJS Docs:** https://docs.nestjs.com/
- **Prisma Docs:** https://www.prisma.io/docs

## Credits

Built with ❤️ using:
- NestJS Framework
- MikroTik RouterOS
- Fast2SMS API
- Prisma ORM
- PostgreSQL

---

**Version:** 1.0.0  
**Last Updated:** February 2026  
**Status:** Production Ready ✅
