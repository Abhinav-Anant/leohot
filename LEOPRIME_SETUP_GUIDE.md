# LeoPrime RouterOS v7 Setup Guide
## Complete Configuration for OTP-based Hotspot Authentication

---

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Install UserManager Package](#install-usermanager-package)
3. [Enable LeoPrime REST API](#enable-leoprime-rest-api)
4. [Configure UserManager as RADIUS Server](#configure-usermanager-as-radius-server)
5. [Set Up Hotspot](#set-up-hotspot)
6. [Configure RADIUS Accounting](#configure-radius-accounting)
7. [Create RADIUS Profile](#create-radius-profile)
8. [Set Up Accounting Script (NAT Logging)](#set-up-accounting-script)
9. [Test the Configuration](#test-the-configuration)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

- **LeoPrime Router** running RouterOS v7.x
- **Access** to router via Winbox or SSH
- **Admin credentials** for the router
- **Deployed backend service** URL (e.g., `https://your-service.abacusai.app`)
- **Basic networking knowledge**

---

## 1. Install UserManager Package

In RouterOS v7, the UserManager package is **not included by default** and must be installed separately.

### Steps:

1. **Download the UserManager package:**
   - Go to [LeoPrime Download Page](https://leoprime.com/download)
   - Select your RouterOS version and architecture
   - Download the **user-manager** package (.npk file)

2. **Upload the package to your router:**
   ```bash
   # Via FTP/SFTP, upload the .npk file to the router's root directory
   # Or use Winbox: Files → Drag and drop the .npk file
   ```

3. **Reboot the router:**
   ```routeros
   /system reboot
   ```

4. **Verify installation:**
   ```routeros
   /user-manager
   # If this menu appears, UserManager is installed successfully
   ```

---

## 2. Enable LeoPrime REST API

The REST API allows the backend service to create users programmatically.

### Steps:

1. **Enable the www-ssl service:**
   ```routeros
   /ip service
   set www-ssl disabled=no
   set www-ssl port=443
   set www-ssl certificate=auto
   ```

2. **Create an API user (recommended for security):**
   ```routeros
   /user add name=api_user password=YourSecurePassword group=full
   ```

3. **Test REST API access:**
   ```bash
   # From your computer (replace with your router's IP)
   curl -k -u admin:password https://192.168.88.1/rest/system/resource
   ```

4. **Update your `.env` file:**
   ```env
   MIKROTIK_API_URL=https://192.168.88.1/rest
   MIKROTIK_USERNAME=api_user
   MIKROTIK_PASSWORD=YourSecurePassword
   ```

---

## 3. Configure UserManager as RADIUS Server

### Step 1: Enable UserManager Database

```routeros
/user-manager database
set enabled=yes
```

### Step 2: Configure RADIUS Settings

```routeros
/user-manager router
add name="Self" address=127.0.0.1 shared-secret="YourRadiusSecret"
```

### Step 3: Enable Authentication and Accounting

```routeros
/user-manager
set enabled=yes
set authentication=yes auth-port=1812
set accounting=yes acct-port=1813
```

### Step 4: Add RADIUS Client in RouterOS

```routeros
/radius
add service=hotspot address=127.0.0.1 secret="YourRadiusSecret" timeout=3000ms
```

### Step 5: Enable RADIUS for Hotspot

```routeros
/ip hotspot profile
set default use-radius=yes
```

---

## 4. Set Up Hotspot

### Quick Setup Wizard:

```routeros
/ip hotspot setup
# Follow the wizard:
# 1. Hotspot interface: ether2 (or your LAN interface)
# 2. Local address of network: 10.10.10.1/24
# 3. Address pool: 10.10.10.100-10.10.10.200
# 4. SSL certificate: none (or use auto-generated)
# 5. SMTP server: 0.0.0.0 (if not using email)
# 6. DNS servers: 8.8.8.8 (or your preferred DNS)
# 7. DNS name: hotspot.local
# 8. Local hotspot user: admin
# 9. Password: (leave blank if using RADIUS only)
```

### Configure Hotspot to Use RADIUS:

```routeros
/ip hotspot profile
set default use-radius=yes
```

### Set Up Login Redirect:

1. **Upload your captive portal files** to the router:
   ```routeros
   # The hotspot will redirect users to your backend service
   # You don't need to upload HTML files if using external captive portal
   ```

2. **Configure HTTP CHAP (for modern browsers):**
   ```routeros
   /ip hotspot profile
   set default login-by=http-chap,http-pap
   ```

3. **Set up walled garden** (allow access to your backend service before authentication):
   ```routeros
   /ip hotspot walled-garden
   add dst-host=your-service.abacusai.app action=allow comment="Backend Service"
   add dst-host=www.fast2sms.com action=allow comment="SMS Gateway"
   ```

---

## 5. Configure RADIUS Accounting

RADIUS accounting sends session data to UserManager, which our backend webhook will capture.

### Enable Accounting:

```routeros
/radius
set [find] accounting=yes
```

### Configure Interim Updates (optional, for real-time data):

```routeros
/ip hotspot profile
set default accounting=yes interim-update=5m
```

---

## 6. Create RADIUS Profile

Create a profile that defines session duration and bandwidth limits.

### Via UserManager Web Interface:

1. **Access UserManager:**
   - Open browser: `http://192.168.88.1/userman`
   - Login with admin credentials

2. **Navigate to Profiles → Add:**
   - **Name:** `hotspot-24h`
   - **Price:** 0
   - **Validity:** 1 day
   - **Session timeout:** 86400 seconds (24 hours)
   - **Idle timeout:** 0 (unlimited)
   - **Rate limit:** (optional, e.g., `10M/10M`)

3. **Save the profile**

### Via CLI (Alternative):

```routeros
/user-manager profile
add name="hotspot-24h" validity=1d price=0

/user-manager profile limitation
add profile="hotspot-24h" name="session-timeout" value=86400
```

**Important:** Make sure the profile name matches the `RADIUS_PROFILE_NAME` in your `.env` file (default: `hotspot-24h`).

---

## 7. Set Up Accounting Script (NAT Logging)

Since LeoPrime doesn't have native webhook support for RADIUS accounting, we'll use a script to send data to our backend.

### Create Accounting Script:

```routeros
/system script
add name="send-accounting-data" source={
    # Get active hotspot sessions
    :foreach i in=[/ip hotspot active find] do={
        :local user [/ip hotspot active get $i user]
        :local ip [/ip hotspot active get $i address]
        :local mac [/ip hotspot active get $i mac-address]
        :local bytesIn [/ip hotspot active get $i bytes-in]
        :local bytesOut [/ip hotspot active get $i bytes-out]
        
        # Send data to webhook
        /tool fetch url="https://your-service.abacusai.app/api/webhook/leoprime" \
            mode=https \
            http-method=post \
            http-header-field="Content-Type: application/json" \
            http-data="{\"username\":\"$user\",\"sourceIp\":\"$ip\",\"macAddress\":\"$mac\",\"bytesIn\":$bytesIn,\"bytesOut\":$bytesOut}" \
            keep-result=no
    }
}
```

**Replace** `your-service.abacusai.app` with your actual deployed service URL.

### Schedule the Script:

```routeros
/system scheduler
add name="accounting-sync" interval=5m on-event=send-accounting-data start-time=startup
```

This will send accounting data every 5 minutes.

### Alternative: Use RADIUS Accounting (Recommended)

For more reliable accounting, configure LeoPrime to send RADIUS accounting packets:

```routeros
# Enable interim accounting updates
/ip hotspot profile
set default accounting=yes interim-update=5m
```

Then, create a script that monitors UserManager's session database and sends updates to your webhook.

---

## 8. Test the Configuration

### Test 1: REST API Access

```bash
# Test from your backend server
curl -k -u api_user:YourSecurePassword \
  https://192.168.88.1/rest/system/resource
```

Expected: JSON response with system resources.

### Test 2: Create User via API

```bash
curl -k -u api_user:YourSecurePassword \
  -X POST https://192.168.88.1/rest/tool/user-manager/user/create-and-activate-profile \
  -H "Content-Type: application/json" \
  -d '{
    "username": "9876543210",
    "password": "test123",
    "subscriber": "9876543210",
    "profile": "hotspot-24h"
  }'
```

### Test 3: Connect to Hotspot

1. **Connect a device** to the hotspot WiFi
2. **Open browser** - should redirect to captive portal
3. **Enter details** and request OTP
4. **Verify OTP** - should grant internet access

### Test 4: Check Accounting Data

```bash
# Check if accounting script is running
/system script run send-accounting-data

# Check scheduler
/system scheduler print

# View active sessions
/ip hotspot active print
```

---

## 9. Advanced Configuration

### Custom Captive Portal Redirect

To redirect users to your custom captive portal:

```routeros
/ip hotspot profile
set default login-by=http-chap html-directory=hotspot

# Modify hotspot/login.html to redirect to your service
```

Create a simple `login.html`:

```html
<!DOCTYPE html>
<html>
<head>
    <meta http-equiv="refresh" content="0; url=https://your-service.abacusai.app" />
</head>
<body>
    <p>Redirecting to login page...</p>
</body>
</html>
```

Upload this file to the router:
```routeros
# Via Winbox: Files → hotspot folder → upload login.html
```

### Enable HTTPS for Hotspot

```routeros
/ip hotspot profile
set default use-https=yes https-redirect=yes

# Generate or upload SSL certificate
/certificate
add name=hotspot-cert common-name=hotspot.local key-size=2048
sign hotspot-cert

/ip hotspot profile
set default ssl-certificate=hotspot-cert
```

---

## 10. Troubleshooting

### Issue: Users can't authenticate

**Check RADIUS connectivity:**
```routeros
/radius monitor [find]
# Should show "status: connected"
```

**Check UserManager logs:**
```routeros
/log print where topics~"user-manager"
```

### Issue: REST API returns 401 Unauthorized

- Verify username and password
- Check if API user has correct permissions:
  ```routeros
  /user print detail
  ```

### Issue: Accounting data not reaching webhook

**Test webhook manually:**
```routeros
/tool fetch url="https://your-service.abacusai.app/api/webhook/leoprime" \
    mode=https \
    http-method=post \
    http-header-field="Content-Type: application/json" \
    http-data="{\"username\":\"9876543210\",\"sourceIp\":\"10.10.10.100\"}" \
    output=user
```

**Check script execution:**
```routeros
/system script run send-accounting-data
/log print where message~"fetch"
```

### Issue: Profile not found

```routeros
# List all profiles
/user-manager profile print

# Ensure profile name matches .env variable
# Default: hotspot-24h
```

### Issue: Hotspot not redirecting

```routeros
# Check hotspot status
/ip hotspot print

# Verify DNS settings
/ip dns print

# Check walled garden
/ip hotspot walled-garden print
```

---

## Security Best Practices

1. **Change default credentials:**
   ```routeros
   /user set admin password=NewSecurePassword
   ```

2. **Restrict API access:**
   ```routeros
   /ip service
   set www-ssl address=192.168.88.0/24
   ```

3. **Use strong RADIUS secret:**
   - Minimum 16 characters
   - Mix of letters, numbers, and symbols

4. **Enable firewall rules:**
   ```routeros
   /ip firewall filter
   add chain=input protocol=tcp dst-port=443 src-address-list=!api_allowed action=drop comment="Restrict API access"
   
   /ip firewall address-list
   add list=api_allowed address=your-backend-server-ip comment="Backend Service"
   ```

5. **Regular backups:**
   ```routeros
   /system backup save name=backup-$(date +%Y%m%d)
   ```

---

## Summary

✅ **UserManager installed and configured**  
✅ **REST API enabled for user creation**  
✅ **RADIUS server configured with hotspot integration**  
✅ **Captive portal redirects to your service**  
✅ **Accounting script sends NAT logs to webhook**  
✅ **24-hour session profile created**  

**Your LeoPrime hotspot is now ready for OTP-based authentication!**

For support, refer to:
- [LeoPrime Documentation](https://help.leoprime.com/docs/display/ROS/User+Manager)
- [LeoPrime Forum](https://forum.leoprime.com/)
- Backend API documentation at `https://your-service.abacusai.app/api-docs`

---

**Last Updated:** February 2026  
**Compatible with:** RouterOS v7.x
