# GitHub Actions → Lightsail Docker deployment

The workflow builds on a GitHub-hosted Ubuntu runner and sends a compressed
Docker image over SSH. The 1 GB Lightsail server loads and runs the image;
it does not build it. No Docker registry account or AWS keys in GitHub are
needed for this workflow. Use an **x86/amd64 Ubuntu** Lightsail instance and
attach a static public IPv4 address.

## One-time server setup

Connect using Lightsail's browser SSH as `ubuntu`, then install Docker:

```bash
sudo apt update
sudo apt install -y docker.io
sudo systemctl enable --now docker
sudo install -d -m 0750 -o ubuntu -g ubuntu /opt/parth
install -m 600 /dev/null /opt/parth/backend.env
nano /opt/parth/backend.env
```

Run the `install` command only when creating the env file: it truncates an
existing file. Populate it with the values from your local backend `.env`,
including DATABASE_URL, JWT_SECRET, SMTP settings and Cloudinary settings.
Use container paths and your server's reachable URL:

```dotenv
PORT=8082
TCP_PORT=5000
DATABASE_SSL_CA_PATH=/app/certs/supabase-ca.crt
PUBLIC_BASE_URL=http://YOUR_STATIC_IP:8082
```

The workflow enforces the two ports and certificate path at container startup.
It reads PUBLIC_BASE_URL from this private server env file. No application
secrets are stored in the image or transferred by the workflow. When using the
explicit CA, omit DATABASE_URL `sslmode`/`sslrootcert` parameters to avoid
node-postgres overriding the configured certificate.

For a new 1 GB instance without swap, a 2 GB swap file provides headroom:

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h
```

Do this only once and first check `swapon --show` for existing swap. Swap does
not replace RAM; monitor `sudo docker stats --no-stream` during testing.

The workflow expects `sudo -n docker` and `sudo -n test` to work for the SSH
user. The standard Lightsail Ubuntu login normally has passwordless sudo.
This SSH key therefore grants administrator access; use a dedicated key.

## Dedicated deployment SSH key

On your local machine:

```bash
ssh-keygen -t ed25519 -f ~/.ssh/parth-actions -C github-actions-parth -N ''
cat ~/.ssh/parth-actions.pub
```

In the server's browser SSH session, append that public key as a single new
line in `~/.ssh/authorized_keys`. Do not replace existing keys:

```bash
mkdir -p ~/.ssh
chmod 700 ~/.ssh
nano ~/.ssh/authorized_keys
chmod 600 ~/.ssh/authorized_keys
```

Test from your machine:

```bash
ssh -i ~/.ssh/parth-actions ubuntu@YOUR_STATIC_IP
```

Obtain the server's public host key directly from the trusted Lightsail browser
SSH session, replacing `YOUR_STATIC_IP` in this command:

```bash
awk '{print "YOUR_STATIC_IP " $1 " " $2}' /etc/ssh/ssh_host_ed25519_key.pub
```

The output is a public known-hosts entry. Keep host verification enabled;
do not substitute an unverified `ssh-keyscan` result.

## GitHub repository secrets

Repository → Settings → Secrets and variables → Actions → New repository secret:

| Secret | Value |
| --- | --- |
| `LIGHTSAIL_HOST` | Static IPv4 address, with no scheme, path or port |
| `LIGHTSAIL_USER` | `ubuntu` |
| `LIGHTSAIL_SSH_KEY` | Full contents of local `~/.ssh/parth-actions`, including BEGIN/END lines |
| `LIGHTSAIL_KNOWN_HOSTS` | The host-key output obtained through the browser SSH session |

Add the private key only to GitHub Secrets. Do not paste it into commits,
issues, workflow YAML, logs or chat. Restrict repository write access because
main-branch workflow code can deploy as the server's administrator.

## Lightsail firewall

- TCP **22** must accept connections from the GitHub runner. Standard GitHub
  hosted runners have changing public source IPs, so a rule restricted to your
  home IP alone will not work. Public SSH with key authentication is the simple
  test setup; keep password authentication disabled. To restrict SSH sources,
  use a runner with a fixed egress IP and allow that IP instead.
- TCP **8082**: allow your phone/test network's public IP range for HTTP and
  Socket.IO. Mobile data can use a different IP from your home Wi-Fi.
- TCP **5000**: allow the simulator or GPS tracker network's source IP ranges.
- Browser SSH access has its own Lightsail option; preserve it for recovery.

For the initial restricted test, use the HTTP URL above. Before using real
credentials over public networks, add a domain/HTTPS reverse proxy and update
PUBLIC_BASE_URL and the frontend URL. Changing to HTTPS also requires appropriate
proxy/firewall settings; this workflow does not install that proxy.

## Run the deployment

Commit and push these files and the backend to `main`. Pushes affecting the
backend, deployment script, or workflow trigger deployment automatically. You
can also use **Actions → Deploy backend to Lightsail → Run workflow** on `main`.
Other branches are not deployed. This file setup does not itself push or deploy.

On the server, a successful workflow creates `parth-backend`, mapping HTTP 8082
and tracker TCP 5000. Docker restarts it automatically after reboot. Logs rotate
at 10 MB with three files. Replacements have a short downtime and disconnect
GPS/Socket.IO clients, which must reconnect.

The script loads the image before stopping the old container, waits for the
new HTTP endpoint to succeed, then removes the old container/image. On startup
failure it removes the candidate and restarts the previous container. On a first
deployment there is no previous container to restore. Rollback keeps the same
server env file and does not undo database changes; no migrations run here.
The startup endpoint proves HTTP readiness after initial database connection;
it does not test email delivery or actual tracker traffic.

Inspect after deployment:

```bash
sudo docker ps
sudo docker logs --tail 100 parth-backend
curl http://localhost:8082/
```

Set frontend `EXPO_PUBLIC_SERVER_URL` to the reachable base URL and restart
Expo with `npx expo start --go --clear`. Update EAS profile overrides before
building installed apps. Test password-reset delivery and live tracking too:

```bash
node test/live-tracker.simulator.js --plate PNC-1266 --host YOUR_STATIC_IP
```

This local simulator must use the same Supabase database as the server.

## Verification

```bash
bash -n scripts/deploy/lightsail.sh
python3 scripts/deploy/test_lightsail.py
```

These tests cover first deployment, replacement, health-check failure and failed
container startup using mocked Docker commands. Live SSH, firewall rules,
credentials, image transfer and server health are verified on the first actual
workflow run, after the server and secrets are configured.
