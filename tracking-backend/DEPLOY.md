# Backend Docker deployment

The image runs `node server.js` as a non-root user. It installs production
dependencies and includes the public Supabase CA certificate. Environment files,
credentials, local uploads and node_modules are excluded from the image.

## Local Docker verification

From the repository root:

```bash
docker build -t parth-backend ./tracking-backend
docker run --rm --name parth-backend --env-file tracking-backend/.env \
  -e DATABASE_SSL_CA_PATH=/app/certs/supabase-ca.crt \
  -p 8082:8082 -p 5000:5000 parth-backend
```

Stop the local Node backend before running this container on the same ports.
If your environment sets a different PORT or TCP_PORT, adjust the port mappings.
Open `http://localhost:8082/` to verify startup. Startup checks the database
connection; it does not create or migrate tables.

## Render Web Service

1. Push the deployment files to your connected Git repository.
2. Create a **Web Service** from that repository.
3. Set **Root Directory** to `tracking-backend`, **Language** to `Docker`,
   **Dockerfile Path** to `./Dockerfile`, and **Docker Build Context** to `.`.
   Leave the Docker Command unset to use the image CMD.
4. Set the health check path to `/`. Use one service instance: live tracker
   connections and Socket.IO rooms are held in memory, without a shared adapter.
5. Add environment variables in Render, using your backend `.env` as the source
   for secret values. Do not commit or include `.env` in the Docker image:

   | Variable | Value |
   | --- | --- |
   | `NODE_ENV` | `production` (already the image default) |
   | `PORT` | Let Render provide its HTTP port |
   | `DATABASE_URL` | Existing Supabase session pooler URI |
   | `DATABASE_SSL_CA_PATH` | `/app/certs/supabase-ca.crt` |
   | `JWT_SECRET` | Existing backend signing secret |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Existing SMTP settings |
   | `MAIL_FROM`, `MAIL_FROM_NAME` | Existing verified sender settings |
   | `PUBLIC_BASE_URL` | Your Render URL, e.g. `https://parth-backend.onrender.com` |
   | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Existing Cloudinary settings |
   | `CLOUDINARY_FOLDER` | `parth/profiles` |
   | `EXPO_ACCESS_TOKEN` | Only if Expo enhanced push security is enabled |

   If DATABASE_URL contains `sslmode`/`sslrootcert` parameters, remove those
   parameters when using the explicit CA above so node-postgres uses that CA.
   Do not copy the local machine's certificate file path into Render.
6. Deploy, then check `/`, login, profile photos, and password reset delivery.
7. Set frontend `EXPO_PUBLIC_SERVER_URL` to your Render HTTPS URL (without `/api`).
   Restart Expo with a cleared cache; rebuild installed app binaries to include
   the new public environment value. Update any EAS build profile that overrides
   this variable as well.

## Render limitations affecting this application

- Public inbound traffic supports HTTP/HTTPS and WebSockets on one HTTP port.
  The tracker and simulator use **raw TCP on port 5000**. Publishing a Docker
  EXPOSE port does not make that TCP listener publicly reachable on Render.
  The app/API can run here, but real GPS devices and the local TCP simulator
  cannot directly connect to the Render URL. Full live tracking needs a public
  TCP-capable host or a separately designed gateway and shared event delivery.
  See https://render.com/docs/web-services#binding-to-multiple-ports.
- Free services block outbound SMTP ports 25, 465 and 587. The current email
  implementation needs a paid service for SMTP 587/465, or a code change to an
  HTTPS email API for free hosting. Paid Render still does not add public raw TCP.
  Free instances also sleep after idle periods. See https://render.com/docs/free.
- Cloudinary stores new photos outside the container. Old local `/uploads`
  files are not included or persisted by this image; migrate any legacy photos
  before relying on them in deployment.

For the entire backend including physical GPS trackers, use this same Docker
image on a host that accepts public HTTP and TCP 5000. A Render API-only deploy
does not finish the live tracker deployment.

## Automated Lightsail deployment

For GitHub Actions builds and SSH deployments to a 1 GB Lightsail instance,
see [LIGHTSAIL.md](LIGHTSAIL.md). The workflow is
[deploy-backend.yml](../.github/workflows/deploy-backend.yml); builds run on
GitHub rather than on the small server.
