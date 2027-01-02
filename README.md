# APILedger

An API key manager with a usage dashboard, built with MongoDB, Express, React
and Node.js, and Redis for rate limits.

When many apps use one API, its owner needs to know who is calling it, stop one
app from overusing it, and block a leaked key without affecting the others.
APILedger gives each app its own key and shows how much each one uses.

**Live site:** <https://keyledger-rv4z.onrender.com>. It is on a free plan that
sleeps when nobody uses it, so the first page can take about a minute.

## Features

- Create keys with read or write access and a limit of requests per minute
- Revoke a key at once, or rotate it: the old key works for 24 more hours
- Dashboard with accepted and blocked requests for 7, 14 or 30 days
- A log of every request made with a key, with filters
- Playground to try a key in the browser
- A sample API to protect: live weather, and saved reports

## Screenshots

The data is made up for the demo.

**Landing page:** a revoked key falls apart, and the other two keep working

![Landing page with three keys, one of them red and blocked](screenshots/landing.png)

**Dashboard:** requests per day, and the busiest keys

![Dashboard with requests per day and the busiest keys](screenshots/dashboard.png)

**API keys:** what each key can do, its limit, and if it still works

![API keys as paper tags, with one expired and one revoked key](screenshots/keys.png)

**Logs:** every request, with its result and how long it took

![Table of requests with filters](screenshots/logs.png)

**Playground:** try a key with a real request

![Form for a request, next to the place for the reply](screenshots/playground.png)

**Page not found**

![404 page with a keyhole as the zero](screenshots/not-found.png)

**On a phone**

<img src="screenshots/dashboard-phone.png" alt="Dashboard on a phone" width="260"> <img src="screenshots/keys-phone.png" alt="API keys on a phone" width="260">

## Architecture

The backend answers the dashboard on `/api` and client apps on `/v1`, and sends
the React app. MongoDB keeps the data, and Redis counts requests for the limits.
Diagrams and explanations are in [architecture.md](architecture.md).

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

## How I used Code0

I used the Code0 VS Code extension mainly for testing, because tests take a lot
of time and the project had a short deadline. I also used it to review code, find
bugs and write documentation.

### 1. Automated backend tests

- **Asked for:** tests with Jest and Supertest that never touch my real
  databases.
- **How it helped:** it wrote a plan first, then built the tests in 8 steps and
  ran all of them after each step. MongoDB runs in memory and Redis in Docker.
- **What I decided:** I asked for three changes to its plan before approving it,
  and had it show me the result after each step.
- **Outcome:** 112 tests for login, keys, limits, logs and usage, all passing.
  They found no bug in the app. One test failed at first because of the test
  itself, and was corrected.

### 2. Testing the signup API

- **Asked for:** a test of my signup route.
- **How it helped:** it followed a signup request through each file and found 8
  problems that stopped it from working. For example, the route was not
  registered, the session was saved with the wrong field names, and a username
  that was taken gave a 500 error instead of a 409.
- **What was verified:** the automated tests now cover signup, including a taken
  username.
- **Outcome:** all 8 were fixed. A failed signup also no longer leaves a
  half-made user behind.

### 3. Review of the settings file

- **Asked for:** a review of `config.js`, and later the cause of an error when it
  was loaded.
- **How it helped:** it found 8 problems. Two would have stopped the server: a
  wrong import from Zod, and a `PORT` rule that refused every value, because
  environment variables are always text.
- **What I verified:** I ran the file myself, and the error matched the import
  problem it had described.
- **Outcome:** I corrected the import, and `PORT` is now turned into a number.

### 4. Review of the logger and error handling

- **Asked for:** a review of both against my own API document.
- **How it helped:** it found 11 problems. For example, the crash log lost the
  details of the error, and some error codes were not in the document.
- **What was verified:** the automated tests now check the error answers, and that
  no password, cookie, token or key gets into the logs.
- **Outcome:** every error has the same form, with a request ID.

### 5. Documentation

- **Asked for:** documents for the project, its decisions and its API, and updates
  when I changed a decision, such as using usernames instead of email addresses.
- **How it helped:** it kept the reason and the cost of each decision, and marked
  the reasons it had suggested itself, so I could check them.
- **What I decided:** where the code and a document did not match, I chose which
  one to change. For example, I kept bcrypt and corrected the document.
- **Outcome:** the reviews and tests above could compare the code with a written
  plan.

Code0 was not the only AI tool I used. Claude Code also helped, including with
most of the frontend and with this README.

## Known limitations

- **Only the sample API is protected.** Owners cannot connect their own API yet.
- **A key's name, access and limit cannot be changed** after it is created.
- **The form offers only limits of 30, 60 or 120 a minute, and no end date.** The
  API accepts any limit from 1 to 1000, and an end date as `expiresAt`.
- **The login limit does not work on the live site yet.** Repeated wrong logins
  are not blocked there. It works locally, and tests cover it.
- **A lost key cannot be shown again**, because only its SHA-256 hash is stored.
  Rotate it to get a new one.
- **There is no password reset**, because accounts have no email address.
- **Signup shows if a username is taken**, so anyone can find out if it is
  registered. A login error never says which part was wrong.
- **If Redis is down, there are no limits** on requests or login attempts.
- **Logs are deleted after 30 days**, so there is no older history.
- **React pages have no automated tests.** The logic behind them is tested, and
  the pages were checked by hand in a browser.
