# Deployment & Production Guide — PDI 360 Points

## Option A: Full-Stack Deploy on Vercel (Frontend + `/api/*` Serverless Backend)
This repository includes a root `vercel.json` and `api/index.js` serverless entrypoint so **both** the React SPA (`frontend/dist`) and Express API (`/api/*`) deploy together on a single Vercel domain (`https://www.pdi360points.com` or `*.vercel.app`).

1. **Vercel Project Settings** (auto-detected from root `vercel.json`):
   - **Root Directory**: `.` (repository root)
   - **Install Command**: `npm install && npm --prefix backend install && npm --prefix frontend install`
   - **Build Command**: `npm --prefix frontend run build`
   - **Output Directory**: `frontend/dist`
2. **Required Environment Variables in Vercel Dashboard (`Settings -> Environment Variables`)**:
   - `NODE_ENV=production`
   - `MONGODB_URI` — MongoDB Atlas connection string (ensure Atlas Network Access allows `0.0.0.0/0` for Vercel serverless IPs)
   - `JWT_ACCESS_SECRET` — 64+ character random string
   - `JWT_REFRESH_SECRET` — 64+ character random string
   - `FRONTEND_ORIGIN` — `https://www.pdi360points.com,https://pdi360points.com`
   - `GEMINI_API_KEY` & `GEMINI_MODEL=gemini-2.5-flash`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - Optional WhatsApp Cloud API: `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`

## Option B: Single-Service Deploy (Render / Railway / VPS / Docker)
Express serves both `/api/*` endpoints and the compiled React bundle from `frontend/dist` on a single domain (`https://www.pdi360points.com`), so `HttpOnly` SameSite cookies work seamlessly without cross-origin restrictions.

1. **Build & Start Commands** (configured in `package.json` & `render.yaml`):
   - Build: `npm run install:all && npm run build`
   - Start: `npm start` (`node backend/server.js`)
2. **Required Environment Variables (`NODE_ENV=production`)**:
   - `MONGODB_URI`: MongoDB Atlas connection string
   - `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`: 64+ character random secrets (never placeholder strings)
   - `FRONTEND_ORIGIN`: `https://www.pdi360points.com,https://pdi360points.com`
   - `SERVE_FRONTEND`: `true`
   - `GEMINI_API_KEY` & `GEMINI_MODEL=gemini-2.5-flash`
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - Optional WhatsApp Cloud API: `WHATSAPP_CLOUD_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`

## Option B: Docker Deployment
```bash
docker build -t pdi-360-points .
docker run -p 5003:5003 --env-file backend/.env -e NODE_ENV=production pdi-360-points
```

## Option C: Split Frontend (Vercel) + Backend (Render)
1. Deploy `frontend/` to Vercel (`vercel.json` handles React Router SPA rewrites). Set `VITE_API_URL=https://api.pdi360points.com`.
2. Deploy `backend/` to Render/Railway with `FRONTEND_ORIGIN=https://www.pdi360points.com` and `CROSS_SITE_COOKIES=true`.

## Post-Deployment Security Checklist
- Log into `/admin/login` using initial seeded Admin credentials and **change the default Admin & Inspector passwords immediately** (or set `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` before first boot).
- Restrict MongoDB Atlas Network Access to your cloud host IPs (or VPC peering).
- Enable MongoDB Atlas **Cloud Backups** (daily snapshots + point-in-time recovery) and schedule periodic offline exports:
  ```bash
  mongodump --uri="$MONGODB_URI" --archive="pdi360_$(date +%F).gz" --gzip
  ```
