# AI Complaint Summary Assistant

AI-powered complaint triage prototype for logistics and transportation teams. It converts long customer complaints from text, WhatsApp-style messages, and email-style inputs into structured operational insights.

## Features

- JWT authentication for support agents and managers
- Complaint ingestion from text, WhatsApp simulation, and email simulation
- Gemini-powered structured JSON analysis with local heuristic fallback
- Extracts issue type, subcategory, root cause, priority, sentiment, team, next action, and summary
- Complaint dashboard with totals, priority/status metrics, analytics charts, search, and filters
- Complaint history with status updates, team assignment, comments, and AI resolution suggestions
- PostgreSQL support for production and SQLite fallback for local development

## Tech Stack

- Frontend: Next.js, React, Tailwind CSS, Recharts, Lucide icons
- Backend: Node.js, Express.js
- AI: Gemini API structured JSON output
- Database: PostgreSQL in production, SQLite locally
- Auth: JWT and bcrypt
- Deployment: Vercel for frontend, Railway/Render for backend

## Project Structure

```text
docs/
  API_DESIGN.md
  DATABASE_DESIGN.md
  DEPLOYMENT_GUIDE.md
  PRD.md
  SRS.md
  SYSTEM_ARCHITECTURE.md
backend/
  src/
    auth.js
    db.js
    gemini.js
    seed.js
    server.js
  .env.example
  package.json
frontend/
  src/app/
    dashboard/page.js
    globals.css
    layout.js
    page.js
  .env.example
  package.json
package.json
README.md
```

## Local Setup

Install dependencies:

```bash
npm run setup
```

Create `backend/.env` from `backend/.env.example`:

```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key_here
JWT_SECRET=your_random_jwt_secret
FRONTEND_URL=http://localhost:3000
```

Create `frontend/.env.local` from `frontend/.env.example`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

Seed local demo data:

```bash
npm run seed
```

Run locally:

```bash
npm run dev
```

Open `http://localhost:3000`.

Demo credentials after seeding:

```text
agent@logistics.com
agent123
```

## Deployment

Deploy the backend first on Railway or Render.

Backend environment variables:

```env
GEMINI_API_KEY=your_gemini_api_key
JWT_SECRET=your_random_jwt_secret
DATABASE_URL=your_postgres_connection_string
FRONTEND_URL=https://your-vercel-app.vercel.app
NODE_ENV=production
```

Deploy the frontend on Vercel from the `frontend` directory.

Frontend environment variable:

```env
NEXT_PUBLIC_API_URL=https://your-backend-url
```

After changing environment variables in Vercel, redeploy the frontend.

## Resume Project Description

Built an AI-powered complaint triage SaaS prototype for logistics companies using Next.js, Node.js/Express, PostgreSQL, JWT authentication, and Gemini structured JSON output. The system classifies unstructured customer complaints, detects sentiment and priority, assigns responsible teams, recommends next actions, and provides analytics dashboards for operations and support teams.

## Future Enhancements

- Real WhatsApp webhook integration
- Email ingestion through SendGrid or Gmail APIs
- pgvector/Pinecone RAG for past complaint resolution retrieval
- Multilingual response drafting
- SLA timers and escalation automation
- Role-based access control for managers, agents, QA, and finance
