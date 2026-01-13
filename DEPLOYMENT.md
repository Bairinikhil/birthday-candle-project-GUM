# 🎂 GUM Birthday Party - Deployment Guide

Complete guide to deploying your multiplayer birthday celebration app.

## 📋 Table of Contents
1. [Prerequisites](#prerequisites)
2. [Project Structure](#project-structure)
3. [Environment Setup](#environment-setup)
4. [Deployment Options](#deployment-options)
5. [Post-Deployment](#post-deployment)

---

## Prerequisites

### Required Accounts
- ✅ **LiveKit Cloud Account** (already set up)
  - URL: `wss://gum-birthday-party-s8t03ivq.livekit.cloud`
  - API Key & Secret in `server/.env`

### Choose ONE deployment platform:
- **Railway** (Recommended - easiest for full-stack)
- **Render** (Good free tier)
- **Vercel + Railway** (Frontend on Vercel, Backend on Railway)
- **Heroku** (Paid only)

---

## Project Structure

```
E:\GUM\
├── lobby.html              # Landing page
├── room.html               # Main celebration room
├── index.html              # Original demo (optional)
├── happy-birthday-266285.mp3  # Birthday song
├── server/                 # Backend server
│   ├── server.js          # Main server
│   ├── roomManager.js     # Room logic
│   ├── livekitManager.js  # Video tokens
│   ├── package.json       # Dependencies
│   └── .env              # LiveKit credentials (DO NOT COMMIT)
└── .gitignore            # Git ignore rules
```

---

## Environment Setup

### 1. Prepare Environment Variables

The `server/.env` file contains:
```env
LIVEKIT_URL=wss://gum-birthday-party-s8t03ivq.livekit.cloud
LIVEKIT_API_KEY=APIjX8DyGnFQ9kL
LIVEKIT_API_SECRET=ebdT9vSySnEfWRHr1QKeGMHoJYjiIlStXotHbjdtgeMD
```

**⚠️ IMPORTANT**: Never commit `.env` to git! It's already in `.gitignore`.

---

## Deployment Options

### Option 1: Railway (Recommended) ⭐

**Why Railway?**
- Deploys full-stack apps easily
- Free tier includes 500 hours/month
- Automatic deployments from GitHub
- Built-in environment variables
- WebSocket support out of the box

**Steps:**

1. **Prepare Git Repository**
   ```bash
   cd E:\GUM
   git add .
   git commit -m "Prepare for deployment"
   git push origin main
   ```

2. **Deploy on Railway**
   - Go to [railway.app](https://railway.app)
   - Click "Start a New Project"
   - Select "Deploy from GitHub repo"
   - Choose your `GUM` repository
   - Railway will auto-detect Node.js

3. **Configure Environment Variables**
   - In Railway dashboard, click your project
   - Go to "Variables" tab
   - Add these variables:
     ```
     LIVEKIT_URL=wss://gum-birthday-party-s8t03ivq.livekit.cloud
     LIVEKIT_API_KEY=APIjX8DyGnFQ9kL
     LIVEKIT_API_SECRET=ebdT9vSySnEfWRHr1QKeGMHoJYjiIlStXotHbjdtgeMD
     PORT=3001
     ```

4. **Configure Build Settings**
   - Root Directory: `/server`
   - Build Command: `npm install`
   - Start Command: `npm start`

5. **Deploy Static Files**
   - Create a second service in Railway for static files
   - Or use Railway's static file hosting
   - Point to root directory for HTML files

6. **Update Frontend URLs**
   - Once deployed, Railway gives you a URL like: `https://your-app.railway.app`
   - Update `lobby.html` and `room.html` to use this URL instead of `http://localhost:3001`

---

### Option 2: Vercel (Frontend) + Railway (Backend)

**Frontend on Vercel:**

1. **Deploy Frontend**
   ```bash
   cd E:\GUM
   vercel
   ```
   - Vercel will deploy: `lobby.html`, `room.html`, `index.html`, `happy-birthday-266285.mp3`
   - You'll get a URL like: `https://gum-birthday.vercel.app`

2. **Deploy Backend on Railway**
   - Follow Railway steps above for the `server/` folder
   - You'll get a backend URL like: `https://gum-server.railway.app`

3. **Update Frontend to Use Backend URL**
   - In `lobby.html` and `room.html`, find:
     ```javascript
     const socket = io('http://localhost:3001');
     ```
   - Replace with:
     ```javascript
     const socket = io('https://gum-server.railway.app');
     ```

---

### Option 3: Render

1. **Create Web Service**
   - Go to [render.com](https://render.com)
   - Click "New +" → "Web Service"
   - Connect your GitHub repo

2. **Configure Service**
   - **Name**: gum-birthday-server
   - **Root Directory**: `server`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`

3. **Add Environment Variables**
   - Same as Railway (above)

4. **Deploy Static Site**
   - Create another service: "Static Site"
   - Point to root directory
   - Render will serve your HTML files

---

## Post-Deployment

### 1. Update Socket.io URLs

In **both** `lobby.html` and `room.html`, update the socket connection:

**Find this line:**
```javascript
const socket = io('http://localhost:3001');
```

**Replace with your deployed backend URL:**
```javascript
const socket = io('https://your-backend-url.railway.app');
```

### 2. Test Deployment

1. Open your deployed frontend URL
2. Create a room
3. Open another browser tab/device
4. Join the room with the code
5. Test:
   - ✅ Video chat works
   - ✅ Both users see the same cake
   - ✅ Candle blow synchronizes
   - ✅ Birthday song plays
   - ✅ Leave room button works

### 3. Custom Domain (Optional)

**Railway:**
- Settings → Domains → Add Custom Domain
- Add CNAME record: `your-domain.com` → `your-app.railway.app`

**Vercel:**
- Settings → Domains → Add Domain
- Follow DNS instructions

---

## Troubleshooting

### WebSocket Connection Failed
- ✅ Check if backend URL is correct in frontend code
- ✅ Ensure backend is running (check Railway logs)
- ✅ Check CORS settings in `server/server.js`

### Video Chat Not Working
- ✅ Verify LiveKit environment variables are set
- ✅ Check browser console for token errors
- ✅ Ensure HTTPS is used (LiveKit requires secure connection)

### Birthday Song Not Playing
- ✅ Ensure `happy-birthday-266285.mp3` is deployed
- ✅ Check browser console for 404 errors
- ✅ Verify audio file path is correct

---

## Environment Variables Reference

| Variable | Description | Example |
|----------|-------------|---------|
| `LIVEKIT_URL` | LiveKit server URL | `wss://gum-birthday-party-s8t03ivq.livekit.cloud` |
| `LIVEKIT_API_KEY` | LiveKit API key | `APIjX8DyGnFQ9kL` |
| `LIVEKIT_API_SECRET` | LiveKit secret | `ebdT9vSy...` |
| `PORT` | Server port | `3001` |

---

## Quick Deploy Commands

### Railway:
```bash
# Install Railway CLI
npm install -g @railway/cli

# Login
railway login

# Link project
railway link

# Deploy
railway up
```

### Vercel:
```bash
# Install Vercel CLI
npm install -g vercel

# Deploy
vercel
```

---

## 🎉 Success!

Your multiplayer birthday celebration app is now live! Share the URL with friends and family to celebrate birthdays together, no matter where they are!

**Features:**
- ✅ Real-time multiplayer cake blowing
- ✅ Live video chat with all participants
- ✅ Birthday song on candle blow
- ✅ Connection status indicators
- ✅ Mobile responsive design

---

## Support

If you encounter issues:
1. Check Railway/Vercel logs
2. Verify environment variables
3. Test locally first: `cd server && npm start`
4. Check browser console for errors
