# 🚀 Deployment Checklist

Use this checklist to ensure smooth deployment of your GUM Birthday Party app.

## Pre-Deployment

- [ ] **Git Repository Ready**
  - [ ] All changes committed
  - [ ] `.gitignore` includes `.env` and `node_modules/`
  - [ ] Repository pushed to GitHub/GitLab

- [ ] **Environment Variables Documented**
  - [ ] `server/.env.example` created
  - [ ] LiveKit credentials ready
  - [ ] `.env` file NOT committed to git

- [ ] **Local Testing Complete**
  - [ ] Server runs: `cd server && npm start`
  - [ ] Can create rooms
  - [ ] Can join rooms
  - [ ] Video chat works
  - [ ] Candle blow synchronizes
  - [ ] Birthday song plays
  - [ ] Leave room button works

## Choose Deployment Platform

- [ ] **Railway** (Full-stack, recommended)
- [ ] **Vercel + Railway** (Frontend + Backend split)
- [ ] **Render** (Alternative full-stack)

## Deployment Steps

### For Railway:

- [ ] **Account Setup**
  - [ ] Created Railway account
  - [ ] Connected GitHub repository

- [ ] **Backend Deployment**
  - [ ] Created new project on Railway
  - [ ] Set root directory to `/server`
  - [ ] Added environment variables:
    - [ ] `LIVEKIT_URL`
    - [ ] `LIVEKIT_API_KEY`
    - [ ] `LIVEKIT_API_SECRET`
    - [ ] `PORT`
  - [ ] Build command: `npm install`
  - [ ] Start command: `npm start`
  - [ ] Backend deployed successfully
  - [ ] Backend URL noted: `___________________`

- [ ] **Frontend Deployment**
  - [ ] Created static site service OR
  - [ ] Used Railway's static hosting
  - [ ] Frontend URL noted: `___________________`

### For Vercel + Railway:

- [ ] **Backend on Railway**
  - [ ] Same as Railway backend above
  - [ ] Backend URL: `___________________`

- [ ] **Frontend on Vercel**
  - [ ] Installed Vercel CLI: `npm install -g vercel`
  - [ ] Ran `vercel` in project root
  - [ ] Frontend URL: `___________________`

## Post-Deployment Configuration

- [ ] **Update Frontend URLs**
  - [ ] In `lobby.html`, line ~93:
    ```javascript
    const socket = io('YOUR_BACKEND_URL');
    ```
  - [ ] In `room.html`, line ~1237:
    ```javascript
    const socket = io('YOUR_BACKEND_URL');
    ```
  - [ ] Committed and pushed changes
  - [ ] Redeployed frontend

## Testing Deployed App

- [ ] **Basic Functionality**
  - [ ] Can access lobby page
  - [ ] Can create a room
  - [ ] Room code displays correctly
  - [ ] Can copy room code

- [ ] **Multiplayer**
  - [ ] Opened second browser/device
  - [ ] Can join room with code
  - [ ] Both users see each other in participant list
  - [ ] Connection status shows "Connected"

- [ ] **Video Chat**
  - [ ] Camera permission requested
  - [ ] Microphone permission requested
  - [ ] Video feeds appear for both users
  - [ ] Mute button works
  - [ ] Camera toggle works

- [ ] **Cake Interaction**
  - [ ] Both users see the same 3D cake
  - [ ] Host can select birthday person
  - [ ] Blow detection works
  - [ ] Candle blow synchronizes to both users
  - [ ] Birthday song plays on both devices
  - [ ] Confetti appears for both users

- [ ] **UI Features**
  - [ ] Leave room button works
  - [ ] Returns to lobby after leaving
  - [ ] Mobile responsive (test on phone)

## Production Optimization (Optional)

- [ ] **Custom Domain**
  - [ ] Domain purchased
  - [ ] DNS configured
  - [ ] SSL certificate active
  - [ ] Domain: `___________________`

- [ ] **Analytics**
  - [ ] Google Analytics added (optional)
  - [ ] Error tracking setup (Sentry, etc.)

- [ ] **Performance**
  - [ ] Lighthouse score checked
  - [ ] Images optimized
  - [ ] Audio file compressed if needed

## Monitoring

- [ ] **Set up monitoring**
  - [ ] Railway/Vercel dashboard bookmarked
  - [ ] Email notifications enabled
  - [ ] Server logs accessible

## Documentation

- [ ] **Share with team**
  - [ ] URLs documented
  - [ ] Access credentials shared (securely)
  - [ ] User guide created if needed

## Launch! 🎉

- [ ] **Final verification**
  - [ ] Test with real users
  - [ ] Collect feedback
  - [ ] Note any issues for future updates

- [ ] **Share the app**
  - [ ] URL shared with intended users
  - [ ] Instructions provided
  - [ ] Support channel established

---

## Rollback Plan

If something goes wrong:

1. **Check Logs**
   - Railway: Dashboard → Deployments → View Logs
   - Vercel: Dashboard → Deployments → View Function Logs

2. **Verify Environment Variables**
   - All variables set correctly?
   - No typos in keys/values?

3. **Rollback to Previous Version**
   - Railway: Dashboard → Deployments → Redeploy previous
   - Vercel: Dashboard → Deployments → Promote to Production

4. **Local Testing**
   - Pull latest code
   - Test locally first
   - Identify and fix issue
   - Redeploy

---

**Deployment Date**: ___________________
**Deployed By**: ___________________
**URLs**:
- Frontend: ___________________
- Backend: ___________________

**Notes**:
___________________
___________________
___________________
