# Thrift — Deployment Guide

Deploy all three services (Database, Backend, Frontend) to get a shareable public URL for your team.

**Recommended platform: [Render.com](https://render.com)** — free tier, hosts all three, no credit card required.

---

## Option A — One-Click Blueprint (Render) ✅ Recommended

This deploys everything in one shot using the `render.yaml` file at the root of this repo.

### Prerequisites
- A free [Render.com](https://render.com) account
- This repo pushed to GitHub or GitLab (must be a git repo)

### Steps

1. **Push to GitHub**
   ```bash
   git init          # (if not already a git repo)
   git add .
   git commit -m "initial commit"
   # Create a new repo on github.com, then:
   git remote add origin https://github.com/YOUR_USERNAME/thrift.git
   git push -u origin main
   ```

2. **Connect to Render**
   - Go to [render.com/blueprints](https://dashboard.render.com/blueprints)
   - Click **New Blueprint Instance**
   - Connect your GitHub account and select the `thrift` repo
   - Render reads `render.yaml` automatically and shows you 3 services to deploy:
     - `thrift-db` (PostgreSQL)
     - `thrift-backend` (Node.js API)
     - `thrift-frontend` (React SPA via nginx)

3. **Review and Deploy**
   - Render auto-generates a secure `JWT_SECRET`
   - Click **Apply** — all three services start deploying (takes ~5 minutes)

4. **Get your URLs**
   - After deploy, Render gives each service a public URL:
     - Backend: `https://thrift-backend.onrender.com`
     - Frontend: `https://thrift-frontend.onrender.com` ← **share this with your team**

5. **Update frontend env var** (if needed)
   - Render injects `VITE_API_URL` from the backend service automatically via the blueprint
   - If you need to update it manually: Dashboard → thrift-frontend → Environment → set `VITE_API_URL=https://thrift-backend.onrender.com`
   - Trigger a redeploy

---

## Option B — Deploy Frontend Only (Vercel) ⚡ Fastest

If the backend is already deployed (e.g. the existing `https://thrift-backend-qbrrc2.dhiwise.co`), you only need to deploy the frontend.

### Steps

1. **Install Vercel CLI**
   ```bash
   npm install -g vercel
   ```

2. **Deploy from the frontend folder**
   ```bash
   cd thrift__frontend
   vercel
   ```
   - Follow the prompts: link to your account, create new project
   - Vercel detects Vite automatically

3. **Set the backend URL**
   - Vercel asks for environment variables during setup
   - Set: `VITE_API_URL` = `https://thrift-backend-qbrrc2.dhiwise.co`
   - Or set it in the Vercel dashboard after deploy: Project → Settings → Environment Variables

4. **Get your URL**
   - Vercel gives you: `https://thrift.vercel.app` (or similar)
   - Share this link with your team

5. **Future deploys**
   ```bash
   cd thrift__frontend
   vercel --prod
   ```

---

## Option C — Manual Deploy (Render, step by step)

Use this if you don't want to push the entire monorepo to GitHub.

### Step 1 — Database (PostgreSQL)

1. Render Dashboard → **New → PostgreSQL**
2. Name: `thrift-db`, Plan: Free, Region: Oregon
3. Click **Create Database**
4. Copy the **Internal Database URL** (used by the backend on Render's network)

### Step 2 — Backend (Node.js)

1. Render Dashboard → **New → Web Service**
2. Connect your GitHub repo (or use **Deploy from existing image**)
3. Settings:
   - **Root Directory**: `thrift__backend`
   - **Runtime**: Docker
   - **Dockerfile Path**: `./Dockerfile`
4. Environment variables:
   | Key | Value |
   |-----|-------|
   | `NODE_ENV` | `production` |
   | `PORT` | `4011` |
   | `DATABASE_URL` | *(paste Internal DB URL from Step 1)* |
   | `JWT_SECRET` | *(generate with `openssl rand -hex 32`)* |
5. Click **Create Web Service**
6. Copy the public URL: `https://thrift-backend-xxxx.onrender.com`

### Step 3 — Frontend (React)

1. Render Dashboard → **New → Web Service**
2. Connect your GitHub repo
3. Settings:
   - **Root Directory**: `thrift__frontend`
   - **Runtime**: Docker
   - **Dockerfile Path**: `./Dockerfile`
4. Environment variables:
   | Key | Value |
   |-----|-------|
   | `VITE_API_URL` | `https://thrift-backend-xxxx.onrender.com` |
5. Click **Create Web Service**
6. Your team URL: `https://thrift-frontend-xxxx.onrender.com` 🎉

---

## Demo Credentials

Once deployed, teammates can log in with:

| Field | Value |
|-------|-------|
| Email | `demo@thrift.app` |
| Password | `password123` |

The demo account is seeded automatically on first backend startup.

---

## Environment Variable Reference

### Backend (`thrift__backend/.env`)
| Variable | Required | Description |
|----------|----------|-------------|
| `NODE_ENV` | Yes | `production` in prod |
| `PORT` | No | Default: `4011` |
| `DATABASE_URL` | **Yes** | PostgreSQL connection string |
| `JWT_SECRET` | **Yes** | Min 32 chars — generate with `openssl rand -hex 32` |

### Frontend (`thrift__frontend/.env`)
| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_API_URL` | **Yes** | Full URL of deployed backend (no trailing slash) |

### Database (`thrift__database/.env`)
| Variable | Required | Description |
|----------|----------|-------------|
| `POSTGRES_USER` | Yes | DB username |
| `POSTGRES_PASSWORD` | Yes | DB password — use a strong random value |
| `POSTGRES_DB` | Yes | Database name |

---

## Troubleshooting

**Frontend shows blank page / API errors**
→ Check that `VITE_API_URL` points to the correct backend URL and does not have a trailing slash.

**Backend crashes on startup**
→ Check that `DATABASE_URL` and `JWT_SECRET` are set. The backend exits immediately if either is missing.

**Database connection refused**
→ Render free tier PostgreSQL can take ~30s to wake up. The backend retries 5 times with exponential backoff — wait 60s then check logs.

**Free tier sleep**
→ Render free services sleep after 15 minutes of inactivity. The first request after sleep takes ~30s. Upgrade to a paid plan to avoid this.
