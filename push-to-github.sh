#!/bin/bash

# Push to GitHub Helper Script
# Usage: ./push-to-github.sh YOUR_GITHUB_TOKEN

set -e

echo "═══════════════════════════════════════════════════════════"
echo "  LeoPrime Hotspot - Push to GitHub"
echo "═══════════════════════════════════════════════════════════"
echo ""

if [ -z "$1" ]; then
    echo "❌ Error: GitHub token required"
    echo ""
    echo "Usage:"
    echo "  ./push-to-github.sh YOUR_GITHUB_TOKEN"
    echo ""
    echo "To get a token:"
    echo "  1. Go to https://github.com/settings/tokens"
    echo "  2. Generate new token (classic)"
    echo "  3. Select 'repo' scope"
    echo "  4. Copy the token and run this script again"
    echo ""
    exit 1
fi

TOKEN="$1"
REPO_URL="github.com/Abhinav-Anant/leohot.git"

echo "📦 Checking repository status..."
cd /home/ubuntu/mikrotik_hotspot_service

# Check if there are uncommitted changes
if [[ -n $(git status -s) ]]; then
    echo "📝 Uncommitted changes found. Committing..."
    git add -A
    git commit -m "Update: $(date +'%Y-%m-%d %H:%M:%S')" || echo "Nothing to commit"
fi

echo ""
echo "🚀 Pushing to GitHub..."
echo "Repository: https://$REPO_URL"
echo ""

# Push with token authentication
git push "https://${TOKEN}@${REPO_URL}" main 2>&1

if [ $? -eq 0 ]; then
    echo ""
    echo "═══════════════════════════════════════════════════════════"
    echo "  ✅ Successfully pushed to GitHub!"
    echo "═══════════════════════════════════════════════════════════"
    echo ""
    echo "View your repository at:"
    echo "  https://github.com/Abhinav-Anant/leohot"
    echo ""
    echo "Latest commits:"
    git log --oneline -5
    echo ""
else
    echo ""
    echo "═══════════════════════════════════════════════════════════"
    echo "  ❌ Push failed"
    echo "═══════════════════════════════════════════════════════════"
    echo ""
    echo "Possible reasons:"
    echo "  • Invalid token"
    echo "  • Token doesn't have 'repo' scope"
    echo "  • No write access to repository"
    echo "  • Repository doesn't exist"
    echo ""
    echo "Solutions:"
    echo "  1. Verify token at: https://github.com/settings/tokens"
    echo "  2. Check repository exists: https://github.com/Abhinav-Anant/leohot"
    echo "  3. Try with --force flag (only if you're sure):"
    echo "     git push --force https://${TOKEN}@${REPO_URL} main"
    echo ""
    exit 1
fi
