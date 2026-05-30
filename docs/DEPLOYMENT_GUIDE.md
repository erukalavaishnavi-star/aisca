# Deployment Guide

This guide describes how to deploy the **AI Complaint Summary Assistant** to cloud hosting services.

## 1. Local Environment Requirements
* **Node.js**: `v18.x` or higher
* **npm**: `v9.x` or higher
* **Gemini API Key**: Free/Paid API key from Google AI Studio.

---

## 2. Backend Deployment on Railway
The Express backend can be deployed onto Railway or Render.

### Steps:
1. Register/Login to [Railway](https://railway.app/).
2. Create a **New Project** and choose **Deploy from GitHub**.
3. Choose your repository containing the codebase.
4. Set the **Root Directory** settings variable to `/backend`.
5. Add a **PostgreSQL** service database to the project on Railway. Railway will automatically inject the `DATABASE_URL` environment variable.
6. Configure the following environment variables in the variables tab:
   * `PORT`: `8080` (or leave default, Railway binds dynamic port)
   * `DATABASE_URL`: `${{postgres.DATABASE_URL}}` (automatic on Railway)
   * `GEMINI_API_KEY`: `AIzaSy...` (your Google Gen AI key)
   * `JWT_SECRET`: `your_random_secret_string_for_signing_tokens`
   * `NODE_ENV`: `production`
7. Click **Deploy**. Once completed, copy the generated public domain (e.g., `https://backend-production-xyz.up.railway.app`).

---

## 3. Frontend Deployment on Netlify
The Next.js client is configured for deployment to Netlify via the workspace `netlify.toml` layout.

### Steps:
1. Register/Login to [Netlify](https://www.netlify.com/).
2. Click **Add new site** -> **Import an existing project**.
3. Select your Git provider (GitHub) and authorize connection.
4. Select your complaint summary repository.
5. Configure Build & deploy settings:
   * **Base directory**: `frontend`
   * **Build command**: `npm run build`
   * **Publish directory**: `frontend/.next`
6. Expand **Advanced build settings** and add the following Environment Variable:
   * `NEXT_PUBLIC_API_URL`: `https://backend-production-xyz.up.railway.app` (the public URL of your backend deployed on Railway)
7. Click **Deploy site**. Netlify will install dependencies, load the Next.js plugin, compile static pages, and activate your dashboard.

---

## 4. Production Database Migrations
The backend database connection adapter (`src/db.js`) performs **Auto-Migrations** upon launch.
When the Express server boots up on Railway, it checks the database schema tables. If the tables (`users`, `complaints`, `comments`) do not exist, it runs the DDL schema commands automatically, preventing manual setup mistakes.
To load seed data in production, run the seed script:
```bash
cd backend
npm run seed
```
(You can run this via Railway's web console or run it locally by pointing `DATABASE_URL` to your production database URL).
