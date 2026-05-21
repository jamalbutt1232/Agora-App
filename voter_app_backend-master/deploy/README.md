# Deploy assets

Used with [docs/DEPLOYMENT.md](../../docs/DEPLOYMENT.md).

| File | Install to |
|------|------------|
| `gunicorn.conf.py` | Keep in app tree (`/var/www/voterapp/deploy/`) |
| `voterapp-api.service` | `/etc/systemd/system/` |
| `voterapp-worker.service` | `/etc/systemd/system/` (Stripe only) |
| `nginx-api.conf.example` | `/etc/nginx/sites-available/` |

Adjust `User`, `WorkingDirectory`, and paths if not using `/var/www/voterapp`.
