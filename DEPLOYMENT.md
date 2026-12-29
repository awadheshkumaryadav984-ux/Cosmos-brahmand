# COSMOVERSE Deployment Guide

## Quick Local Run
```bash
npm install --legacy-peer-deps
cp .env.example .env   # add your GEMINI_API_KEY (and optional NASA_API_KEY)
npm run dev
```

## Production Build
```bash
npm run build:all
NODE_ENV=production PORT=8080 npm start
```
The frontend builds into `dist/` and the Express server bundles into `dist-server/server.js`.

## Docker Deployment
```bash
docker build -t cosmoverse .
docker run -p 8080:8080 \
  -e GEMINI_API_KEY="your-key" \
  -e NASA_API_KEY="optional-key" \
  -e SESSION_SECRET="generate-a-long-random-secret" \
  -e ALLOW_INSECURE_COOKIE="true" \
  -v cosmoverse_data:/app/data \
  cosmoverse
```
*(Omit `ALLOW_INSECURE_COOKIE` when serving over HTTPS so cookies keep the `Secure` attribute.)*

## Google Cloud Run Deployment
```bash
gcloud run deploy cosmoverse \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars="SESSION_SECRET=$(openssl rand -hex 32)" \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest"
```

## Environment Variables
| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | For AI decks | Powers COSMO AI streaming, Creation Studio AI, Academy quizzes/flashcards, and AI Mission Review |
| `NASA_API_KEY` | Optional | Defaults to `DEMO_KEY` with smart TTL + stale-while-revalidate caching |
| `SESSION_SECRET` | Recommended in prod | Signs HttpOnly session cookies via HMAC-SHA256 |
| `COSMOVERSE_DATA_DIR` | Optional | Path for persisted accounts, synced profiles, and community gallery JSON DB (default `./data`) |
| `ALLOW_INSECURE_COOKIE` | Local HTTP only | Set to `true` only when testing `NODE_ENV=production` over plain `http://localhost` |

## Scaling to Firestore / Postgres
All auth, profile sync, and community gallery persistence lives cleanly inside `server/store.ts`. Swap the JSON file backing helpers with Firestore or Postgres without touching React components or API contracts.
