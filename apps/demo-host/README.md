# Acme Notes (demo host)

A fake SaaS that embeds the Roadly widget the way a customer would: it loads the hosted `widget.js`
and signs each user's identity on its own server. Switch between Alice, Bob and Carol in the header
to send requests and votes as different users.

## Setup

1. In the Roadly dashboard, open **Install**:
   - **1. Connect**: copy the widget key.
   - **2. Secure**: generate a secret and copy it.
2. Copy `.env.example` to `.env.local` and fill it in:
   - `NEXT_PUBLIC_ROADLY_WIDGET_URL`: URL of the hosted `widget.js`
   - `NEXT_PUBLIC_ROADLY_WIDGET_KEY`: the widget key
   - `ROADLY_HOST_SECRET`: the secret. Server only, never expose it to the browser.
   - `DEMO_DASHBOARD_URL`, `DEMO_DASHBOARD_EMAIL`, `DEMO_DASHBOARD_PASSWORD` (optional): show the dashboard
     link and sign-in details in the demo box.
3. From the repo root: `pnpm install`, then `pnpm --filter @roadly/demo-host dev`.
4. Open http://localhost:3000. You're signed in as Alice.

## How it works

- `app/api/roadly-token/route.ts` signs an HS256 JWT `{ user_id, name, email }` for the current user,
  valid for 5 minutes, and returns it as plain text.
- `components/RoadlyWidget.tsx` loads the script and calls
  `Roadly.init({ container, widgetKey, getToken })`. The widget calls `getToken` again whenever its
  session expires.
- Switching user sets the `acme_user` cookie and restarts the widget with `Roadly.shutdown()` and
  `init`, as a real app would on sign-out.

## Deploy (AWS)

Live at https://d2szsppmfbziil.cloudfront.net, set up like `roadly-api`, in `eu-north-1`:
CloudFront → HTTP API Gateway `roadly-demo-host` → Lambda `roadly-demo-host` (Docker image from ECR
`roadly-demo-host`, arm64). Inside the image, the
[Lambda Web Adapter](https://github.com/awslabs/aws-lambda-web-adapter) runs the Next.js standalone
server.

- `NEXT_PUBLIC_*` values are built into the browser code, so they're passed as build args.
- `ROADLY_HOST_SECRET` and `DEMO_DASHBOARD_*` are env vars on the Lambda. No `.env` file goes into
  the image.
- CloudFront doesn't cache anything and sends `X-Forwarded-Host: d2szsppmfbziil.cloudfront.net` to
  the origin. Without it, Next.js rejects the user switcher's server action, because API Gateway's
  host doesn't match the browser's origin.

To redeploy, from the repo root:

```bash
set -a && . apps/demo-host/.env.local && set +a
REPO=087339356862.dkr.ecr.eu-north-1.amazonaws.com/roadly-demo-host
docker build --platform linux/arm64 --provenance=false -f apps/demo-host/Dockerfile \
  --build-arg NEXT_PUBLIC_ROADLY_WIDGET_URL --build-arg NEXT_PUBLIC_ROADLY_WIDGET_KEY \
  -t "${REPO}:latest" .
aws ecr get-login-password | docker login --username AWS --password-stdin "${REPO%%/*}"
docker push "${REPO}:latest"
aws lambda update-function-code --function-name roadly-demo-host --image-uri "${REPO}:latest"
```

Server-only env vars change with `aws lambda update-function-configuration --environment`.

## Demo agent

Anyone can sign in with `DEMO_DASHBOARD_EMAIL`, so that Agent is marked `isDemo` in the API database. A demo
agent can't rotate the identity secret (that would break `ROADLY_HOST_SECRET` here) or save a language
(the next visitor would get it). After deploying an API version with `isDemo`, run once against prod:

```sql
UPDATE "Agent" SET "isDemo" = true, "language" = NULL WHERE email = '<DEMO_DASHBOARD_EMAIL>';
```

It applies from the next request, open sessions included.

## Demo data reset

The Lambda `roadly-demo-reset` replaces the requests, contacts and votes in the `acme-notes` Workspace with
the data in `apps/api/src/demo-seed/demo-data.ts`. Alice, Bob and Carol keep their contacts, so open widget
sessions keep working. It refuses a Workspace without an `isDemo` member.

It uses the `roadly-api` image with the command `dist/demo-seed/lambda.handler`, in the same VPC subnets and
security group, with `DATABASE_URL`, `NODE_EXTRA_CA_CERTS` and `SEED_WORKSPACE_SLUG=acme-notes`. It isn't
scheduled yet. To run it:

```bash
aws lambda invoke --function-name roadly-demo-reset --cli-read-timeout 150 /dev/stdout
```

After changing the demo data, build and push the API image (see `roadly-api`), then point the function at it:

```bash
aws lambda update-function-code --function-name roadly-demo-reset \
  --image-uri 087339356862.dkr.ecr.eu-north-1.amazonaws.com/roadly-api:<tag>
```

To try it locally: `SEED_WORKSPACE_SLUG=<slug> pnpm --filter @roadly/api seed:demo`.
