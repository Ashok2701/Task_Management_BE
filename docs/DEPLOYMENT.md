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
3. `db/007_task_planning.sql`, `db/008_work_management.sql`, `db/010_roles_calendar_corrections.sql` and `db/011_daily_reporting_required.sql`: required, additive. `npm run db:check` shows which ones are missing.
4. `npm run admin:create -- --email you@yourco.com --name "Your Name"`: first Super Admin login.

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
| `TRUST_PROXY` | `1` when behind nginx; not needed with iisnode |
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

### nginx on port 8012

The server `tmsemx3.tema-systems.com` runs IIS, so use section 7 there. This part is only for a Linux server.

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

If a release adds a new `db/0XX_*.sql` file, run it once on the database **before** the new code starts.

## 7. Windows server with IIS and iisnode

This is how the API runs on `tmsemx3.tema-systems.com:8012`, from `D:\TMS\TASK_MGMT\Backend`.

**What has to be there:** Node 20 or newer, iisnode, and the IIS URL Rewrite module.

**Set up once**

1. Copy the code to the folder, create `.env` next to `package.json` (section 2) and add `APP_TIMEZONE=Asia/Kolkata`.
2. In the folder, with the new Node first in the path:
   ```bat
   set PATH=C:\Program Files\nodejs_new;%PATH%
   npm ci --omit=dev
   npm run db:check
   ```
3. Copy `deploy\web.config` to the folder. If there is a `web.config` already, keep a copy of it and compare the two.
4. Check `nodeProcessCommandLine` in it. It must point to the Node you ran `npm ci` with, here `C:\Program Files\nodejs_new\node.exe`. The default Node on this server is 16, which is too old.
5. The account of the application pool (`IIS AppPool\<pool name>`) needs read access to the folder and write access to `uploads` and `src\iisnode` (logs).
6. Application pool, Advanced Settings: **Idle Time-out** `0` and **Start Mode** `AlwaysRunning`. Otherwise IIS stops the API when nobody uses it, and scheduled reminders stop too.
7. Open `/health`. It returns `{"status":"ok","db":"up"}`.

**Good to know**

- `APP_TIMEZONE` also sets the time zone of the database sessions. `npm run db:check` tests this and shows the zone and today's date.
- iisnode starts the API from `src` and passes a named pipe instead of a port. The API handles both: `.env` and a relative `UPLOAD_DIR` are looked up in the backend folder, and `PORT` in `.env` is not used.
- iisnode starts Node with the first request. After a restart of the server or the pool, open `/health` once, so that the reminders run.
- Reminders run inside the API (`JOBS_ENABLED=true`), and only those switched on in the settings `reminders.dailyUpdate`, `reminders.escalation` and `reminders.overdue`. All are off by default. Keep `nodeProcessCountPerApplication="1"` and **Maximum Worker Processes** `1`, or they are sent more than once.
- With `enableXFF="true"` the API knows the caller's address. Without it, everybody shares one login limit. `TRUST_PROXY` can stay `false`; only if another proxy stands in front of IIS, set it to `2`.
- `<httpErrors existingResponse="PassThrough" />` lets the API's error messages through. Without it IIS answers with its own HTML page. To check, open `/api/v1/nope`: it must show JSON with `ROUTE_NOT_FOUND`.
- If only `PUT` and `DELETE` calls fail with 405, WebDAV is taking them. Remove the WebDAV Publishing feature from IIS, or the WebDAVModule from this site.
- Limits are per address and 15 minutes, each with its own counter: 20 failed sign-ins or password changes (`AUTH_RATE_LIMIT_MAX`), 1000 session renewals (`REFRESH_RATE_LIMIT_MAX`) and 500 other calls (`RATE_LIMIT_MAX`). If your people reach the server through one shared office address, raise the last one in `.env`, for example `RATE_LIMIT_MAX=20000`. An account is still locked after 5 wrong passwords.

**If it does not start:** read the newest file in `src\iisnode`, or set `devErrorsEnabled="true"` for a moment and open `/health`. "Invalid environment configuration" also names the `.env` file it looked for. Set it back to `false` afterwards, because the message is visible to everybody.

**New version** (the exact steps for the present one are in `REPORTING-UAT-REPORT.md`): run new `db\0XX_*.sql` files on the database first. Stop the application pool, copy the new files over, keeping `.env`, `web.config`, `uploads` and `node_modules`, run `npm ci --omit=dev` as above (it also regenerates the Prisma client, which a changed `prisma\schema.prisma` needs), then start the pool and open `/health`.

**Without iisnode:** run it with PM2 instead (`npm install -g pm2 pm2-windows-startup`, `pm2 start ecosystem.config.js --env production`, `pm2 save`, `pm2-startup install`) and let IIS forward to it with URL Rewrite and ARR.
