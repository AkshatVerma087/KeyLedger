# APILedger architecture

How the parts of APILedger fit together, and why. What the app does and how to
run it is in the [README](README.md).

1. [The whole system](#1-the-whole-system)
2. [Backend layers](#2-backend-layers)
3. [The path of a request](#3-the-path-of-a-request)
4. [Database](#4-database)
5. [Login and sessions](#5-login-and-sessions)
6. [Using an API key](#6-using-an-api-key)
7. [Rate limit](#7-rate-limit)
8. [The life of a key](#8-the-life-of-a-key)
9. [Frontend](#9-frontend)
10. [Errors](#10-errors)
11. [Deployment](#11-deployment)
12. [Main decisions and their cost](#12-main-decisions-and-their-cost)

## 1. The whole system

```mermaid
flowchart LR
    owner["API owner<br/>in a browser"]
    client["Client app<br/>with an API key"]

    subgraph server["One Node.js service"]
        pages["React build<br/>HTML, CSS, JavaScript"]
        api["/api<br/>login, keys, usage, logs"]
        gateway["/v1<br/>weather and reports"]
    end

    mongo[("MongoDB Atlas<br/>users, sessions, keys,<br/>logs, reports")]
    redis[("Redis on Upstash<br/>rate limits,<br/>login attempts")]
    meteo["Open-Meteo<br/>live weather"]

    owner -->|"opens a page"| pages
    owner -->|"login cookies"| api
    client -->|"Authorization: Bearer key"| gateway
    api --> mongo
    api --> redis
    gateway --> mongo
    gateway --> redis
    gateway --> meteo
```

Two kinds of users talk to the same service:

- **The API owner** uses the React app. It calls the `/api` routes and proves
  who the owner is with login cookies.
- **A client app** calls the `/v1` routes and sends its API key. It never logs
  in.

`/v1` is a small sample API: live weather, and saved reports. It gives the keys
something real to protect.

Data that must be kept is in MongoDB. Redis holds only short counters, because
they change on every request and are worthless after a few minutes.

## 2. Backend layers

```mermaid
flowchart TD
    routes["Routes<br/>which address does what"]
    middleware["Middleware<br/>login, origin, limits, validation"]
    controllers["Controllers<br/>read the request, send the answer"]
    services["Services<br/>the rules of the app"]
    repositories["Repositories<br/>database queries"]
    models["Models<br/>Mongoose schemas and indexes"]
    dto["DTOs<br/>choose the fields to send"]
    mongo[("MongoDB")]
    redis[("Redis")]

    routes --> middleware --> controllers --> services --> repositories --> models --> mongo
    controllers --> dto
    services -->|"limits only"| redis
```

Each layer has one job. Middleware that needs a rule, such as the login check,
also asks a service:

| Folder | Job | Example |
|---|---|---|
| `routes/` | Connects an address to its steps | `POST /api/keys` needs a login and a valid body |
| `middleware/` | Checks that run before the controller | `requireAuth`, `rateLimit`, `validate` |
| `validators/` | Zod rules for input | A limit must be from 1 to 1000 |
| `controllers/` | Reads the request and sends the answer | Sets the cookies after a login |
| `services/` | The rules of the app | Only an active key can be rotated |
| `repositories/` | The only place with database queries | Find the keys of one user |
| `models/` | Shape of the data and its indexes | A username is unique |
| `dto/` | Chooses what leaves the server | A key's hash is never sent |

A rule can be read and changed without knowing about HTTP or MongoDB, and a
query can change without touching a rule.

The sample API is in its own folder, `sample/`. It is simpler: its routes call
their service directly.

## 3. The path of a request

```mermaid
flowchart TD
    start(["Request"]) --> id["Request ID"]
    id --> log["Request logger"]
    log --> helmet["Helmet: security headers"]
    helmet --> body["JSON body, 10 kB at most, and cookies"]
    body --> which{"Which address?"}

    which -->|"/api"| origin["Origin check"]
    origin --> auth["Login check, where needed"]
    auth --> apiRoute["Validation and controller"]

    which -->|"/v1"| usage["Usage logger"]
    usage --> key["API key and scope check"]
    key --> limit["Rate limit"]
    limit --> v1Route["Validation and sample API"]

    which -->|"anything else"| react["React build"]

    apiRoute --> answer(["Answer"])
    v1Route --> answer
    react --> answer

    origin -.->|"error"| errors["Error handler"]
    auth -.->|"error"| errors
    apiRoute -.->|"error"| errors
    key -.->|"error"| errors
    limit -.->|"error"| errors
    v1Route -.->|"error"| errors
    errors --> answer
```

- **Every request gets an ID.** It is in the `X-Request-Id` header, in the
  server log and in every error, so a user's report can be matched to one log
  line.
- **The origin check** refuses a change to `/api` that comes from another
  website. Together with `SameSite=Strict` cookies, this stops another site from
  using the owner's login.
- **The order on `/v1` matters.** The key is checked before the limit, so a
  revoked key does not use up the limit. The limit comes before validation, so
  sending bad input over and over is limited too.
- **The React build comes last**, so an unknown `/api` or `/v1` address gets a
  JSON 404 and not a web page.

## 4. Database

```mermaid
erDiagram
    USER ||--o{ SESSION : "is logged in with"
    USER ||--o{ API_KEY : owns
    USER ||--o{ REQUEST_LOG : "can see"
    USER ||--o{ REPORT : owns
    API_KEY ||--o{ REQUEST_LOG : "was used for"

    USER {
        ObjectId _id
        string username "unique"
        string password "bcrypt hash"
    }
    SESSION {
        ObjectId _id
        ObjectId userId
        string refreshHash "unique"
        array usedHashes "older refresh tokens"
        date lastRotatedAt
        date expiresAt "deleted after this"
    }
    API_KEY {
        ObjectId _id
        ObjectId userId
        string name
        string prefix "first 12 characters"
        string keyHash "unique"
        string previousHash "old key after rotating"
        date previousExpiresAt
        array scopes "read, write"
        number limitPerMinute
        string status "active or revoked"
        date expiresAt "optional"
        date lastUsedAt
    }
    REQUEST_LOG {
        ObjectId _id
        ObjectId userId
        ObjectId keyId
        string method
        string path
        number status
        number latencyMs
        date createdAt "deleted after 30 days"
    }
    REPORT {
        ObjectId _id
        ObjectId userId
        string location
        number temperature
        string note "optional"
        date createdAt
    }
```

- **Everything belongs to a user.** Every query for an owner's data includes the
  `userId`. Someone else's key gives a 404, the same as a key that does not
  exist.
- **No secret is stored as it is.** Passwords are hashed with bcrypt, which is
  slow on purpose. API keys and refresh tokens are long and random, so a fast
  SHA-256 hash is enough, and the hash can be looked up with an index.
- **MongoDB cleans up by itself.** Sessions are deleted when they expire, and
  request logs after 30 days, which is also the longest range of the dashboard.
- **A log has the `userId` too**, not only the `keyId`. The dashboard can then
  read one index on `userId` and `createdAt`, without joining collections.

## 5. Login and sessions

After a login the browser has two cookies that JavaScript cannot read:

| Cookie | Lives for | Used for |
|---|---|---|
| `access_token` (JWT) | 10 minutes | Every `/api` request |
| `refresh_token` (random) | 7 days from the login | Only to get new cookies |

```mermaid
sequenceDiagram
    actor Owner
    participant App as React app
    participant API as Backend
    participant DB as MongoDB

    Owner->>App: Username and password
    App->>API: POST /api/auth/login
    API->>API: Count the attempt in Redis
    API->>DB: Find the user
    API->>API: Compare the password with bcrypt
    API->>DB: Save a session with the hash of the refresh token
    API-->>App: The user, and two cookies

    Note over App,API: 10 minutes later
    App->>API: GET /api/keys
    API-->>App: 401, the access token has ended
    App->>API: POST /api/auth/refresh
    API->>DB: Replace the refresh hash, keep the old one as used
    API-->>App: Two new cookies
    App->>API: GET /api/keys again
    API->>DB: Is the session still there?
    API-->>App: The keys
```

- **The owner does not notice a refresh.** `lib/api.js` does it and repeats the
  request. If several requests fail together, they all wait for one refresh.
- **Logout works at once.** Every request also checks that the session still
  exists, so a deleted session ends the login even if the JWT is still valid.

A refresh token works only once. What happens with a used one:

```mermaid
flowchart TD
    token["A refresh token arrives"] --> current{"Is it the current one?"}
    current -->|"yes"| renew["New cookies, and this one is now used"]
    current -->|"no"| used{"Was it used before?"}
    used -->|"no"| refuse["401, log in again"]
    used -->|"yes"| recent{"Is it the last one,<br/>used under 10 seconds ago?"}
    recent -->|"yes"| retry["409, another tab was faster, try again"]
    recent -->|"no"| stolen["Maybe stolen: end the session, 401"]
```

If someone steals a refresh token, then either the thief or the owner will send
a used one, and the session ends for both. The 10 seconds are for an honest
case: two open tabs that refresh at the same moment.

**Login attempts are limited**: 5 for one username from one IP address, and 30
for one IP address, in 15 minutes. This slows down guessing, and also protects
the server, because bcrypt uses a lot of CPU. A successful login resets the
first counter.

## 6. Using an API key

```mermaid
sequenceDiagram
    participant C as Client app
    participant G as Backend, /v1
    participant DB as MongoDB
    participant R as Redis
    participant W as Open-Meteo

    C->>G: GET /v1/read/weather with the key
    G->>G: Hash the key with SHA-256
    G->>DB: Find the key by its hash
    alt Unknown, revoked, expired or without this scope
        G-->>C: 401 or 403
    else The key is fine
        G->>R: Count this request
        alt Over the limit
            G-->>C: 429 with Retry-After
        else Within the limit
            opt No weather saved in the last 10 minutes
                G->>W: Current weather, 5 seconds at most
            end
            G-->>C: 200 with the weather
        end
    end
    G->>DB: After the answer: save a request log
```

- **The log is saved after the answer**, so the client does not wait for it. If
  saving fails, the client still has its answer and the error is logged.
- **Blocked requests are logged too**, so the owner can see that a revoked key
  is still being tried. A request with an unknown key cannot be logged, because
  it belongs to nobody.
- **The key itself is never logged.** The path is saved without its query.

## 7. Rate limit

Each key has its own limit, for example 30 requests a minute. The limit uses a
**sliding window**: what counts is the last 60 seconds, not the clock minute.

```mermaid
flowchart TD
    request["A request at time T"] --> remove["Remove entries older than T minus 60 seconds"]
    remove --> add["Add an entry for this request"]
    add --> count["Count the entries"]
    count --> check{"More than the limit?"}
    check -->|"no"| allow["Allow it"]
    check -->|"yes"| undo["Remove its entry again"]
    undo --> block["429, with the seconds to wait"]
```

- **Why not count per clock minute?** With a limit of 30, an app could send 30
  requests at 10:00:59 and 30 more at 10:01:00: 60 in two seconds.
- **Why Redis?** Removing, adding and counting run as one transaction. When 100
  requests arrive together, no two of them can read the same count. Every copy
  of the server would also share the same count.
- **A blocked request does not count.** Otherwise an app that keeps trying would
  never be let in again.
- **If Redis is down, requests are allowed.** The owner's API keeps working, but
  without a limit during that time.

## 8. The life of a key

```mermaid
stateDiagram-v2
    [*] --> Active: Create
    Active --> Rotated: Rotate
    Rotated --> Active: Old key ends
    Active --> Expired: The end date passes
    Rotated --> Expired: The end date passes
    Active --> Revoked: Revoke
    Rotated --> Revoked: Revoke, both keys stop
    Expired --> Revoked: Revoke
    Revoked --> [*]

    note right of Rotated
        The new key and the old key both work
    end note
```

- **A full key is shown only once**, right after creating or rotating. Later the
  app shows only its first 12 characters.
- **Rotating gives the app time to switch.** The old key works for 24 more hours,
  or until the owner clicks "End it now". Both keys are in one document, so they
  share one limit, one name and one history.
- **Two rotations at the same moment cannot both win.** The update works only if
  the key still has the hash that was read before. The second one gets a 409.
- **Revoking is for a leaked key.** It stops at once and cannot be undone. The
  other keys keep working.
- Only `active` and `revoked` are stored. Rotated and expired follow from the
  dates, so no job has to change them on time.

## 9. Frontend

```mermaid
flowchart TD
    router["app/<br/>routes and providers"] --> check["Login check<br/>before a page opens"]
    check --> pages["pages/<br/>one file per page, loaded when opened"]
    pages --> features["features/<br/>auth, keys, usage, logs, playground, landing"]
    pages --> ui["components/<br/>buttons, dialogs, layout"]
    features --> ui
    features --> query["TanStack Query<br/>loads, saves and refreshes data"]
    query --> client["lib/api.js<br/>timeouts, errors, session refresh"]
    client --> backend["/api"]
    features -->|"Playground only,<br/>without cookies"| gateway["/v1"]
```

- **A feature has everything about one subject**: its parts, its requests and
  its texts. Shared parts that know nothing about keys or logs are in
  `components/`.
- **Data from the server is in TanStack Query**, so there is no separate store.
  After a change, the affected lists load again.
- **All `/api` calls go through `lib/api.js`.** Timeouts, error texts and the
  session refresh are in one place.
- **A change is never repeated automatically.** If creating a key gets no answer,
  the key may still exist, so the app tells the owner to check the list.
- **The Playground does not use the login cookies.** It works like a real client
  app, and a 401 there is about the key, not about the login.

## 10. Errors

Every error has the same form:

```json
{
  "error": {
    "code": "RATE_LIMITED",
    "message": "Limit of 30 requests per minute exceeded. Retry after 42 seconds.",
    "retryAfter": 42,
    "requestId": "9f1c2e4a-..."
  }
}
```

```mermaid
flowchart LR
    known["Our own errors<br/>401, 403, 404, 409, 429, 502"] --> handler["One error handler"]
    zod["Input that breaks a rule"] --> handler
    json["Body that is not JSON or is too large"] --> handler
    unknown["Anything unexpected"] --> handler
    handler --> answer["Status, code, message, request ID"]
    handler -->|"500 and up"| log["Full details in the server log"]
```

The code is for programs, and the message is for people. Validation errors also
name the field, so the form can show each message in the right place. An
unexpected error says only "Something went wrong": the details go to the server
log and never to the user.

## 11. Deployment

```mermaid
flowchart LR
    github["GitHub<br/>branch main"] -->|"build"| render
    browser["Browser or client app"] -->|"HTTPS"| render

    subgraph render["Render web service"]
        node["Node.js and Express<br/>with the React build"]
    end

    node --> atlas[("MongoDB Atlas")]
    node --> upstash[("Redis on Upstash")]
    node --> meteo["Open-Meteo"]
```

One service sends the React files and answers the API. The browser sees one
address, so no CORS setup is needed and the cookies can be `SameSite=Strict`.

Locally, Vite serves the React app on port 5173 and passes `/api` and `/v1` on to
Express on port 4000, so the browser sees one address there too.

Secrets are environment variables. They are checked when the server starts, and
it stops if one is missing. All of them are in the
[README](README.md#settings).

## 12. Main decisions and their cost

| Decision | Why | Cost |
|---|---|---|
| Hash API keys, and show them once | A leaked database has no usable keys | A lost key must be rotated |
| Check the session on every request | Logout works at once | One more query per request |
| Refresh tokens that work once | A stolen token is noticed | The frontend must handle two tabs |
| Sliding window in Redis | An exact limit, also at the same moment | One more service, and one entry per request |
| Allow requests when Redis is down | The owner's API keeps working | No limits during that time |
| Delete logs after 30 days | The database stays small | No older history |
| One service for the frontend and the API | One address, no CORS | They are deployed together |
| A sample API instead of forwarding | Small enough to finish and test well | Owners cannot connect their own API yet |
