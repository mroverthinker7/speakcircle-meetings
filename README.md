# SpeakCircle — Live Meeting Rooms & Admin Panel

A friendly, real-time meeting room web application with account registration/login, moderated speak-request queues, WebRTC microphone & camera controls, Light & Dark modes, and a full-control Admin Panel.

## Running Locally

```powershell
npm install
npm start
```

Open `http://localhost:3000` in your browser.

### Getting Admin Access
- **Automatic first user**: On a fresh database, the very first account you register automatically becomes the **Site Admin** and unlocks the **🛡️ Admin Panel** button in the top bar.
- **Via Environment Variables (recommended for Render)**: Set `ADMIN_USERNAME`, `ADMIN_PASSWORD`, and optionally `ADMIN_NAME`. That admin account is guaranteed on every startup.

## Deploying Free on Render (HTTPS + WebSockets)

Because browsers require **HTTPS** for microphone and camera access on other devices (phones, tablets, other PCs), deploying on Render gives you an automatic `https://` URL where everyone can join and talk immediately.

1. Push this folder to a GitHub (or GitLab) repository.
2. Go to https://dashboard.render.com and click **New + → Blueprint** (or **New + → Web Service**).
3. Connect your repository:
   - If using **Blueprint**, Render reads `render.yaml` automatically and prompts you for `ADMIN_USERNAME` and `ADMIN_PASSWORD`.
   - If using **Web Service**, choose **Node**, Build Command `npm install`, Start Command `npm start`, Health Check Path `/api/health`, Free plan, and add `ADMIN_USERNAME` & `ADMIN_PASSWORD` under **Environment**.
4. Click **Deploy** — in ~1–2 minutes Render gives you a live `https://your-app.onrender.com` URL that works on phones, tablets, and computers worldwide.
