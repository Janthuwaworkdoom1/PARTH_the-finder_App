#!/usr/bin/env bash
# Runs on Lightsail, not the GitHub runner. No app secrets are transferred here.
set -euo pipefail

revision=${1:?Usage: lightsail.sh GIT_SHA}
[[ "$revision" =~ ^[a-f0-9]{40}$ ]] || { echo 'Invalid Git revision'; exit 1; }
image="parth-backend:$revision"
archive="$HOME/parth-deploy/backend-$revision.tar.gz"
env_file=/opt/parth/backend.env
container=parth-backend
backup=parth-backend-previous

# Prevent overlapping SSH/manual deployments on this host.
exec 9> "$HOME/parth-deploy/deployment.lock"
flock -n 9 || { echo 'Another backend deployment is running'; exit 1; }

sudo -n test -s "$env_file" || { echo "Create $env_file before deploying"; exit 1; }
sudo -n docker info > /dev/null
if sudo -n docker container inspect "$backup" > /dev/null 2>&1; then
  echo "Existing $backup requires inspection before another deployment."
  exit 1
fi

gunzip -c "$archive" | sudo -n docker load
sudo -n docker image inspect "$image" > /dev/null
rm -f "$archive"

previous_image=''
has_previous=false
replacement_started=false
cleanup() {
  status=$?
  trap - EXIT
  if (( status != 0 )) && [[ "$replacement_started" == true ]]; then
    echo 'Deployment failed; removing the new container.'
    sudo -n docker rm -f "$container" > /dev/null 2>&1 || true
    if [[ "$has_previous" == true ]]; then
      echo 'Restoring the previous container.'
      if sudo -n docker rename "$backup" "$container" && sudo -n docker start "$container"; then
        echo 'Previous container restarted. Check its health and logs.'
      else
        echo 'ROLLBACK FAILED: inspect the server containers immediately.' >&2
      fi
    fi
  fi
  rm -f "$archive" "$HOME/parth-deploy/deploy-$revision.sh"
  exit "$status"
}
trap cleanup EXIT

if sudo -n docker container inspect "$container" > /dev/null 2>&1; then
  previous_image=$(sudo -n docker inspect --format '{{.Config.Image}}' "$container")
  sudo -n docker rename "$container" "$backup"
  has_previous=true
  replacement_started=true
  sudo -n docker stop -t 30 "$backup" > /dev/null
else
  replacement_started=true
fi

sudo -n docker run -d \
  --name "$container" \
  --restart unless-stopped \
  --env-file "$env_file" \
  -e PORT=8082 \
  -e TCP_PORT=5000 \
  -e DATABASE_SSL_CA_PATH=/app/certs/supabase-ca.crt \
  --log-opt max-size=10m \
  --log-opt max-file=3 \
  -p 8082:8082 \
  -p 5000:5000 \
  "$image"

healthy=false
for attempt in $(seq 1 30); do
  if sudo -n docker exec "$container" node -e \
    'fetch("http://127.0.0.1:8082/", {signal: AbortSignal.timeout(3000)}).then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))' \
    > /dev/null 2>&1; then
    healthy=true
    break
  fi
  sleep 2
done

if [[ "$healthy" != true ]]; then
  echo 'Backend did not become healthy within the startup window.' >&2
  # Do not dump app logs into CI: they can include private telemetry.
  exit 1
fi

# New service is healthy. Keep it even if old-image cleanup fails.
replacement_started=false
if [[ "$has_previous" == true ]]; then
  sudo -n docker rm "$backup" > /dev/null
  if [[ "$previous_image" == parth-backend:* && "$previous_image" != "$image" ]]; then
    sudo -n docker image rm "$previous_image" > /dev/null 2>&1 || true
  fi
fi
echo "Deployed $image successfully."
