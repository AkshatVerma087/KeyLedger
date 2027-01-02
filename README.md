# APILedger

An API key manager with a usage dashboard, built with MongoDB, Express, React
and Node.js, and Redis for rate limits.

When many apps use one API, its owner needs to know who is calling it, stop one
app from overusing it, and block a leaked key without affecting the others.
APILedger gives each app its own key and shows how much each one uses.

## Features

- Create keys with read or write access and a limit of requests per minute
- Revoke a key at once, or rotate it: the old key works for 24 more hours
- Dashboard with accepted and blocked requests for 7, 14 or 30 days
- A log of every request made with a key, with filters
- Playground to try a key in the browser
- A sample API to protect: live weather, and saved reports

## Run it locally

You need Node.js 22.22 or newer, a MongoDB database and a Redis database.

1. Install both packages:

   ```sh
   cd backend
   npm install
   cd ../frontend
   npm install
   ```

2. Create `backend/.env`:

   ```ini
   NODE_ENV=development
   PORT=4000
   APP_ORIGIN=http://localhost:5173
   MONGODB_URI=mongodb://127.0.0.1:27017/apiledger
   REDIS_URL=redis://127.0.0.1:6379
   JWT_SECRET=replace-with-at-least-32-random-characters
   ```

   This command makes a good `JWT_SECRET`:

   ```sh
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. Start each one in its own terminal, then open <http://localhost:5173>:

   ```sh
   cd backend
   npm run dev
   ```

   ```sh
   cd frontend
   npm run dev
   ```

## Settings

| Variable | Needed | Meaning |
|---|---|---|
| `NODE_ENV` | no | `development` (default), `production` or `test` |
| `PORT` | no | Port of the backend, 3000 by default. Use 4000 locally: the frontend expects it |
| `APP_ORIGIN` | yes | The address people open in the browser, without a `/` at the end |
| `MONGODB_URI` | yes | MongoDB address, ending with the database name |
| `REDIS_URL` | yes | Redis address |
| `JWT_SECRET` | yes | At least 32 characters |
| `LOG_LEVEL` | no | `debug`, `info` (default), `warn`, `error` or `silent` |

## Use a key

Create a key in the app, then send it with each request:

```sh
curl "http://localhost:4000/v1/read/weather?lat=28.61&lon=77.21" \
  -H "Authorization: Bearer al_live_..."
```

| Route | Access | What it does |
|---|---|---|
| `GET /v1/read/weather?lat=&lon=` | read | Current weather, from Open-Meteo |
| `GET /v1/read/reports` | read | Your latest 20 reports |
| `POST /v1/write/reports` | write | Saves a report: `location`, `temperature` and an optional `note` |

A missing, wrong, revoked or expired key gets 401, a key without the right access
403, and a key over its limit 429 with `Retry-After`.

## Tests

```sh
cd backend
npm test
```

The backend tests need Docker Desktop to be running: they start their own Redis,
and a MongoDB in memory. Run them one at a time, because every run uses the same
Redis.

```sh
cd frontend
npm test
```

## Deploy on Render

In production the backend also serves the React build, so one web service is
enough. Leave the root directory empty and use:

| Setting | Value |
|---|---|
| Build command | `npm ci --include=dev --prefix frontend && npm run build --prefix frontend && npm ci --omit=dev --prefix backend` |
| Start command | `npm start --prefix backend` |
| Health check path | `/api/health` |

Set these variables: `NODE_ENV=production`, `NODE_VERSION=22.22.2`, `APP_ORIGIN`,
`MONGODB_URI`, `REDIS_URL` and `JWT_SECRET`. Render sets `PORT` itself.

- `APP_ORIGIN` must be exactly the public address, such as
  `https://your-app.onrender.com`. Otherwise every login is refused.
- In MongoDB Atlas, add the outbound addresses of the Render service to the IP
  access list.

## Good to know

- A key is shown only once. Only its SHA-256 hash is stored.
- Signing up with a username that is taken says so, so anyone can find out if a
  username is registered. A login error never says which part was wrong.
- There is no password reset, because accounts have no email address.
- If Redis is down, requests are allowed without a rate limit.
- Logs are deleted after 30 days.
