# Push to GitHub Instructions

## Repository Details
**GitHub URL:** https://github.com/Abhinav-Anant/leohot.git

---

## ✅ Current Status

✅ Git repository initialized  
✅ Remote origin configured  
✅ All files committed  
✅ Branch set to `main`  
⏳ **Awaiting authentication to push**

---

## 🔐 Authentication Required

GitHub requires authentication to push code. You have **3 options**:

---

## **Option 1: Personal Access Token (Recommended)**

### Step 1: Create a Personal Access Token
1. Go to: https://github.com/settings/tokens
2. Click **"Generate new token"** → **"Generate new token (classic)"**
3. Give it a name: `LeoPrime Hotspot Service`
4. Select scopes:
   - ✅ **repo** (full control of private repositories)
5. Click **"Generate token"**
6. **Copy the token** (you won't see it again!)

### Step 2: Push with Token
```bash
cd /home/ubuntu/mikrotik_hotspot_service

# Replace YOUR_TOKEN with the token you copied
git push https://YOUR_TOKEN@github.com/Abhinav-Anant/leohot.git main
```

**Example:**
```bash
git push https://ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxx@github.com/Abhinav-Anant/leohot.git main
```

---

## **Option 2: GitHub CLI (Easiest)**

### Step 1: Install GitHub CLI
```bash
curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo dd of=/usr/share/keyrings/githubcli-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list > /dev/null
sudo apt update
sudo apt install gh -y
```

### Step 2: Authenticate
```bash
gh auth login
```

Follow the prompts:
- Choose: **GitHub.com**
- Protocol: **HTTPS**
- Authenticate: **Login with a web browser**
- Copy the one-time code and open the URL in your browser

### Step 3: Push
```bash
cd /home/ubuntu/mikrotik_hotspot_service
git push -u origin main
```

---

## **Option 3: SSH Key (Most Secure)**

### Step 1: Generate SSH Key
```bash
ssh-keygen -t ed25519 -C "abhinav@leoprime.com" -f ~/.ssh/github_leoprime
```

Press Enter for no passphrase (or set one if you prefer).

### Step 2: Add SSH Key to GitHub
```bash
# Copy the public key
cat ~/.ssh/github_leoprime.pub
```

1. Go to: https://github.com/settings/keys
2. Click **"New SSH key"**
3. Title: `LeoPrime Server`
4. Paste the key content
5. Click **"Add SSH key"**

### Step 3: Configure SSH
```bash
cat >> ~/.ssh/config << 'EOF'
Host github.com
  HostName github.com
  User git
  IdentityFile ~/.ssh/github_leoprime
EOF

chmod 600 ~/.ssh/config
```

### Step 4: Change Remote to SSH
```bash
cd /home/ubuntu/mikrotik_hotspot_service
git remote set-url origin git@github.com:Abhinav-Anant/leohot.git
```

### Step 5: Push
```bash
git push -u origin main
```

---

## 🚀 Quick Push Script (Using Token)

I've created a helper script for you:

```bash
cd /home/ubuntu/mikrotik_hotspot_service
./push-to-github.sh YOUR_GITHUB_TOKEN
```

---

## 📦 What Will Be Pushed

The following will be pushed to GitHub:

### **Source Code:**
- ✅ Complete NestJS backend (`src/`)
- ✅ LeoPrime service integration
- ✅ Authentication module
- ✅ Admin APIs
- ✅ Webhook endpoints
- ✅ Database schema (Prisma)

### **Frontend:**
- ✅ Captive portal pages (HTML/CSS/JS)
- ✅ OTP verification UI
- ✅ Success/error pages

### **Documentation:**
- ✅ README.md
- ✅ LEOPRIME_SETUP_GUIDE.md
- ✅ TESTING_GUIDE.md
- ✅ QUICK_START.md
- ✅ REBRANDING_SUMMARY.md
- ✅ All other docs

### **Configuration:**
- ✅ .env.example
- ✅ package.json
- ✅ tsconfig.json
- ✅ .gitignore

### **Excluded (via .gitignore):**
- ❌ node_modules/
- ❌ dist/
- ❌ .yarn/ (except necessary files)
- ❌ Build artifacts
- ❌ .env (secrets protected)

---

## ✅ Verification After Push

After successfully pushing, verify on GitHub:

1. Visit: https://github.com/Abhinav-Anant/leohot
2. Check that you see:
   - All source files
   - Documentation files
   - README.md displayed on the main page
   - Latest commit: "Rebranded from MikroTik to LeoPrime"

---

## 🔄 Future Updates

To push future changes:

```bash
cd /home/ubuntu/mikrotik_hotspot_service

# Make your changes, then:
git add -A
git commit -m "Your commit message"
git push origin main
```

---

## ❓ Troubleshooting

### Issue: "fatal: could not read Username"
**Solution:** Use one of the authentication methods above (token, SSH, or gh CLI)

### Issue: "Authentication failed"
**Solution:** 
- Verify your token hasn't expired
- Ensure you have write access to the repository
- Check that the token has `repo` scope

### Issue: "Updates were rejected"
**Solution:**
```bash
# If you're sure you want to overwrite remote
git push -f origin main

# Or pull and merge first
git pull origin main --rebase
git push origin main
```

### Issue: Repository is empty on GitHub
**Solution:** The repository might be new. First push will create the main branch:
```bash
git push -u origin main --force
```

---

## 📞 Need Help?

If you encounter any issues:
1. Check that you have write access to the repository
2. Verify your authentication method is correct
3. Ensure your token/SSH key hasn't expired
4. Try the GitHub CLI method (easiest for beginners)

---

**Ready to push!** Choose your preferred authentication method above and execute the push command.
