# TEMA NEXUS backend: database settings and manual deployment

## 1. Database connection (`.env`)

All database details go in one line of `.env`, which is never committed:

```
DATABASE_URL=postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=tema_nexus
```

| Part | Example | Notes |
|---|---|---|
| USER | `tms` | the PostgreSQL login |
| PASSWORD | `S3cret%40Pass` | **URL-encode special characters** (`@`→`%40`, `#`→`%23`, `:`→`%3A`, `/`→`%2F`, `%`→`%25`). Get the encoded form with `node -e "console.log(encodeURIComponent('your password'))"` |
| HOST:PORT | `db.yourco.com:49370` | |
| DATABASE | `postgres` | the database that contains the `tema_nexus` schema |
| `?schema=tema_nexus` | | required; the app only reads and writes this schema |

Add `&sslmode=require` at the end if the server only accepts SSL (most managed databases), for example `...?schema=tema_nexus&sslmode=require`.

After changing it:

```
npm run db:check        # read-only: confirms the connection, the tables and the login tables
```

Then restart the API (`pm2 restart all`, or `docker compose ... up -d`) so it picks up the new value.

**One-time database steps** (run as a user that may create tables in `tema_nexus`, for example in DBeaver):

1. `db/001_app_auth.sql`: adds the login tables. Required.
2. `db/002_roles_and_teams.sql`: adds the roles and teams. A database that already has roles needs `db/009_roles_and_teams.sql` too. Optional; additive.
3. `npm run admin:create -- --email you@yourco.com --name "Your Name"`: first Super Admin login.

The app never runs migrations and never changes existing tables.

## 2. Production `.env`

Copy `.env.example` to `.env` on the server and change at least:

| Variable | Production value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | as above |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | two different random values: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `PUBLIC_URL` | the public API address, e.g. `https://tmsemx3.tema-systems.com:8012` |
| `CORS_ORIGINS` | the frontend address(es), e.g. `https://nexus.yourco.com` |
| `TRUST_PROXY` | `1` when behind nginx |
| `UPLOAD_DIR` | an absolute path that survives redeploys, e.g. `/var/lib/tema-nexus/uploads` |
| `DOCS_ENABLED` | `false` if `/api/docs` should not be public |
| `EMAIL_*`, `WHATSAPP_*`, `INBOUND_EMAIL_SECRET` | only if those integrations are used |

## 3. Option A: Linux server with Node and PM2

Tested on Ubuntu 22.04/24.04. Run as a normal user with sudo.

```bash
# 1. Node 22 LTS, git, nginx
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs git nginx
sudo npm install -g pm2

# 2. Code (git clone, or copy the folder up with scp/WinSCP, without node_modules and .env)
sudo mkdir -p /opt/tema-nexus /var/lib/tema-nexus/uploads
sudo chown -R $USER /opt/tema-nexus /var/lib/tema-nexus
cd /opt/tema-nexus
git clone https://github.com/Ashok2701/Task_Management_BE.git .

# 3. Settings
cp .env.example .env
nano .env                     # see section 2
chmod 600 .env

# 4. Install (also generates the Prisma client) and check the database
npm ci --omit=dev
npm run db:check

# 5. Start the API and the job worker, and start them again after a reboot
pm2 start ecosystem.config.js --env production
pm2 save
pm2 startup                   # run the command it prints
curl http://127.0.0.1:4000/health
```

`ecosystem.config.js` runs two processes: `tema-nexus-api` (HTTP, jobs off) and `tema-nexus-worker` (overdue reminders). Keep exactly one worker.

Useful commands: `pm2 status`, `pm2 logs tema-nexus-api`, `pm2 restart all`.

## 4. Option B: Docker

Uses your existing PostgreSQL; no database container.

```bash
sudo apt-get install -y docker.io docker-compose-v2 nginx
cd /opt/tema-nexus            # code + .env as in Option A, steps 2–3
docker compose -f deploy/docker-compose.prod.yml up -d --build
docker compose -f deploy/docker-compose.prod.yml logs -f api
curl http://127.0.0.1:4000/health
```

Uploads are kept in the `uploads` Docker volume. If the database runs on the same machine, use the host's address (not `localhost`) in `DATABASE_URL`.

## 5. Reverse proxy and HTTPS (nginx)

```bash
sudo cp deploy/nginx.conf /etc/nginx/sites-available/tema-nexus
sudo nano /etc/nginx/sites-available/tema-nexus      # set server_name
sudo ln -s /etc/nginx/sites-available/tema-nexus /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d api.yourco.com
```

Open only ports 80 and 443 in the firewall (`sudo ufw allow 'Nginx Full'`); port 4000 stays local.

The frontend then calls `https://api.yourco.com/api/v1/...`. Add its address to `CORS_ORIGINS`.

### Your server: https://tmsemx3.tema-systems.com:8012/

Node stays on `PORT=4000` (local only) and nginx serves HTTPS on 8012, using `deploy/nginx-8012.conf` instead of `deploy/nginx.conf`:

```bash
sudo cp deploy/nginx-8012.conf /etc/nginx/sites-available/tema-nexus
sudo ln -sf /etc/nginx/sites-available/tema-nexus /etc/nginx/sites-enabled/tema-nexus
sudo nginx -t && sudo systemctl reload nginx
sudo ufw allow 8012/tcp
```

- Point `ssl_certificate` and `ssl_certificate_key` at the host's certificate. If it has none yet, get one with `sudo certbot certonly --nginx -d tmsemx3.tema-systems.com` (needs port 80 open once for the check).
- In the server's `.env`: `PUBLIC_URL=https://tmsemx3.tema-systems.com:8012`, `TRUST_PROXY=1`, and `CORS_ORIGINS` set to the **frontend's** address (not this one).
- Check: `https://tmsemx3.tema-systems.com:8012/health` returns `{"status":"ok"}`, and Swagger is at `/api/docs`. The frontend calls `https://tmsemx3.tema-systems.com:8012/api/v1/...`.
- If something else (IIS, another app) already listens on 8012, nginx can't take it: pick another port or let that server forward to 127.0.0.1:4000.

## 6. Updating to a new version

```bash
cd /opt/tema-nexus
git pull                       # or copy the new files over, keeping .env
npm ci --omit=dev
pm2 restart all                # Docker: docker compose -f deploy/docker-compose.prod.yml up -d --build
```

If a release adds a new `db/00X_*.sql` file, run it once on the database first.

## 7. Windows server (no Linux available)

Install Node 22 LTS, copy the folder, create `.env`, then in the folder: `npm ci --omit=dev`, `npm install -g pm2 pm2-windows-startup`, `pm2 start ecosystem.config.js --env production`, `pm2 save`, `pm2-startup install`. Put IIS (with URL Rewrite + ARR) or nginx for Windows in front for HTTPS.
