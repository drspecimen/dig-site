# Moving DIG off Vercel (when the pilot is funded)

Everything was built so the move is a configuration change, not a rewrite.

| Today | After the move | What changes in the code |
|---|---|---|
| Vercel runs EtoMi and DIG Admin | A cloud VM (recommended: one server in Lagos/Johannesburg region, or AWS `af-south-1`) running Docker | Nothing. Each repo has a `Dockerfile` |
| Upstash Redis | Your own Redis 7 (on the same VM, or a managed Redis) | Nothing. Set `REDIS_URL=redis://…` and the apps use it instead of Upstash |
| Vercel Cron | `cron` on the server calling the same URLs | Nothing |
| drspecimen.online on Vercel (static) | Any web server (Nginx/Caddy) or object storage + CDN | Nothing. It is plain HTML |
| GitHub Codespaces | A PC with Python 3.12, Node 20, Git, Docker Desktop, VS Code | Nothing |

Keep Resend (email), Paystack (payments), Termii (SMS, calls), Meta (WhatsApp), Spitch (voices) and Anthropic (AI): they work the same from any server.

## Recommended setup

1. **One VM to start** (4 vCPU, 8 GB RAM, Ubuntu 24.04), with:
   - Docker
   - Caddy (gives HTTPS automatically)
   - Redis 7 with persistence (`appendonly yes`) and a password
   - daily backups to object storage
2. **Later, for the CBN licence (PSSP):**
   - two servers in separate zones, plus a managed Redis with replicas
   - a web application firewall
   - central logs kept for at least 5 years
   - access only through a VPN or bastion server
   - ISO 27001 controls, which are listed in the investor prospectus

## Commands (on the new server)

```bash
# 1. Install Docker, Redis and Caddy
sudo apt update && sudo apt install -y docker.io redis-server caddy
sudo sed -i 's/^# requirepass .*/requirepass CHANGE-ME-LONG-PASSWORD/; s/^appendonly no/appendonly yes/' /etc/redis/redis.conf
sudo systemctl restart redis-server

# 2. Get the code
git clone https://github.com/drspecimen/etomi.git && git clone https://github.com/drspecimen/dig-admin.git

# 3. Settings: copy every Environment Variable from Vercel into a .env file in each folder (never commit .env), then add:
#    REDIS_URL=redis://:CHANGE-ME-LONG-PASSWORD@172.17.0.1:6379/0
# 4. Build and run
cd etomi && sudo docker build -t etomi . && sudo docker run -d --name etomi --env-file .env -p 8000:8000 --restart unless-stopped etomi && cd ..
cd dig-admin && sudo docker build -t dig-admin . && sudo docker run -d --name dig-admin --env-file .env -p 8001:8000 --restart unless-stopped dig-admin && cd ..
```

**/etc/caddy/Caddyfile**:

```
etomi.drspecimen.online { reverse_proxy 127.0.0.1:8000 }
admin.drspecimen.online { reverse_proxy 127.0.0.1:8001 }
drspecimen.online, www.drspecimen.online {
  root * /var/www/dig-site
  try_files {path} {path}.html {path}/index.html
  file_server
  header X-Content-Type-Options nosniff
  header X-Frame-Options SAMEORIGIN
  header Referrer-Policy strict-origin-when-cross-origin
}
```

Then:

```bash
sudo systemctl reload caddy
```

**Daily jobs** (`crontab -e`). Use the same CRON_SECRET as in .env:

```
0 8 * * *  curl -fsS -H "Authorization: Bearer YOUR_CRON_SECRET" https://etomi.drspecimen.online/api/cron/daily
30 6 * * * curl -fsS -H "Authorization: Bearer YOUR_CRON_SECRET" https://admin.drspecimen.online/api/cron/daily
```

## Moving the data from Upstash

1. In DIG Admin › Settings & backup, download a backup first.
2. For everything, including EtoMi accounts and wallets, run on the new server:

```bash
pip install redis upstash-redis
python - <<'PY'
from upstash_redis import Redis as U
import redis
src = U(url="UPSTASH_URL", token="UPSTASH_TOKEN")
dst = redis.Redis.from_url("redis://:PASSWORD@127.0.0.1:6379/0")
cursor = 0
while True:
    cursor, keys = src.scan(cursor, count=500)
    for k in keys:
        t = src.type(k); ttl = src.ttl(k)
        if t == "string": dst.set(k, src.get(k))
        elif t == "set": m = src.smembers(k); m and dst.sadd(k, *m)
        elif t == "list": v = src.lrange(k, 0, -1); v and dst.rpush(k, *v)
        elif t == "hash": h = src.hgetall(k); h and dst.hset(k, mapping=h)
        if ttl and ttl > 0: dst.expire(k, ttl)
    if cursor == 0: break
print("done")
PY
```

3. Point the DNS records (at Hostinger) to the new server's IP.
4. Keep Vercel running for one week, then remove it.

**Never change `ETOMI_DATA_KEY`** during the move. Saved cases can only be opened with it.
