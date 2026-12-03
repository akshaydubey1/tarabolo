#!/usr/bin/env bash
# Deploys Tara Bolo (website + web app + API) as containers on Google Cloud Run.
#
# Cost while testing: $0 within free tiers. Instances scale to zero when idle and up to MAX_INSTANCES under load.
#   Cloud Run free tier: 2M requests, 180k vCPU-seconds and 360k GiB-seconds a month.
#   Database: Neon Postgres free plan (create a project in AWS Singapore, copy the POOLED connection string).
#
# Usage:
#   PROJECT=my-gcp-project DATABASE_URL='postgresql://…-pooler…/neondb?sslmode=require' DOMAIN=tarabolo.com ./scripts/deploy-cloudrun.sh
# Optional: REGION (default asia-southeast1, next to Neon Singapore), MAX_INSTANCES (default 5),
#           BILLING_ACCOUNT + BUDGET (e.g. 5) to get an email alert before any spend,
#           RAZORPAY_KEY_ID/RAZORPAY_KEY_SECRET/RAZORPAY_WEBHOOK_SECRET, STRIPE_SECRET_KEY/STRIPE_WEBHOOK_SECRET,
#           REVENUECAT_WEBHOOK_AUTH, STORE_PRODUCTS (JSON), ANTHROPIC_API_KEY, IOS_URL.
# Re-running updates the service; secrets you already stored are kept unless you pass new values.
set -euo pipefail
: "${PROJECT:?set PROJECT}"
REGION="${REGION:-asia-southeast1}"; SERVICE="${SERVICE:-tarabolo}"; DOMAIN="${DOMAIN:-tarabolo.com}"; MAX_INSTANCES="${MAX_INSTANCES:-5}"
IMAGE="$REGION-docker.pkg.dev/$PROJECT/tarabolo/$SERVICE:$(date +%Y%m%d-%H%M%S)"

gcloud config set project "$PROJECT" >/dev/null
gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com secretmanager.googleapis.com
gcloud artifacts repositories describe tarabolo --location "$REGION" >/dev/null 2>&1 \
  || gcloud artifacts repositories create tarabolo --repository-format docker --location "$REGION"
# Keep only the 3 newest images so storage stays inside the free allowance
cat > /tmp/tb-cleanup.json <<'JSON'
[{"name":"keep-recent","action":{"type":"Keep"},"mostRecentVersions":{"keepCount":3}},
 {"name":"delete-old","action":{"type":"Delete"},"condition":{"tagState":"any","olderThan":"1d"}}]
JSON
gcloud artifacts repositories set-cleanup-policies tarabolo --location "$REGION" --policy /tmp/tb-cleanup.json --no-dry-run >/dev/null || true

# ---- secrets (Secret Manager; the service account reads them at start-up, nothing secret is baked into the image)
put_secret() { # name value
  local name="$1" value="$2"
  [ -z "$value" ] && return 0
  if gcloud secrets describe "$name" >/dev/null 2>&1; then printf %s "$value" | gcloud secrets versions add "$name" --data-file=- >/dev/null
  else printf %s "$value" | gcloud secrets create "$name" --data-file=- --replication-policy=automatic >/dev/null; fi
  echo "  secret $name stored"
}
if ! gcloud secrets describe DATA_KEY >/dev/null 2>&1; then
  put_secret DATA_KEY "$(openssl rand -hex 32)"
  echo "  DATA_KEY encrypts everyone's personal data. Never delete it. Back it up somewhere offline."
fi
put_secret DATABASE_URL "${DATABASE_URL:-}"
gcloud secrets describe DATABASE_URL >/dev/null 2>&1 || { echo "DATABASE_URL is required the first time (Neon pooled connection string)."; exit 1; }
for s in ANTHROPIC_API_KEY RAZORPAY_KEY_ID RAZORPAY_KEY_SECRET RAZORPAY_WEBHOOK_SECRET STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET REVENUECAT_WEBHOOK_AUTH STORE_PRODUCTS RESEND_API_KEY; do
  put_secret "$s" "${!s:-}"
done
SECRETS=""
for s in DATA_KEY DATABASE_URL ANTHROPIC_API_KEY RAZORPAY_KEY_ID RAZORPAY_KEY_SECRET RAZORPAY_WEBHOOK_SECRET STRIPE_SECRET_KEY STRIPE_WEBHOOK_SECRET REVENUECAT_WEBHOOK_AUTH STORE_PRODUCTS RESEND_API_KEY; do
  gcloud secrets describe "$s" >/dev/null 2>&1 && SECRETS="${SECRETS:+$SECRETS,}$s=$s:latest"
done
# Let the runtime service account read them
SA="$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')-compute@developer.gserviceaccount.com"
for s in ${SECRETS//,/ }; do gcloud secrets add-iam-policy-binding "${s%%=*}" --member "serviceAccount:$SA" --role roles/secretmanager.secretAccessor >/dev/null; done

# ---- build the container (website + web app + API in one image)
gcloud builds submit --config /dev/stdin . <<YAML
steps:
- name: gcr.io/cloud-builders/docker
  args: [build, -f, apps/api/Dockerfile, --build-arg, SITE_URL=https://$DOMAIN, --build-arg, IOS_URL=${IOS_URL:-}, -t, $IMAGE, .]
images: [$IMAGE]
timeout: 1800s
YAML

# ---- run it: scale to zero when idle, up to MAX_INSTANCES under load, CPU only while handling requests (cheapest)
gcloud run deploy "$SERVICE" --image "$IMAGE" --region "$REGION" --allow-unauthenticated \
  --min-instances 0 --max-instances "$MAX_INSTANCES" --concurrency 80 --cpu 1 --memory 512Mi --cpu-boost \
  --port 8787 --timeout 60 --execution-environment gen2 \
  --set-secrets "$SECRETS" \
  --set-env-vars "^@^NODE_ENV=production@PUBLIC_URL=https://$DOMAIN@CORS_ORIGINS=https://$DOMAIN,https://www.$DOMAIN@DB_POOL=5"

URL=$(gcloud run services describe "$SERVICE" --region "$REGION" --format 'value(status.url)')
echo "Live at $URL  (check: curl $URL/health)"

# ---- optional budget alert (emails billing admins at 50/90/100% of BUDGET)
if [ -n "${BILLING_ACCOUNT:-}" ] && [ -n "${BUDGET:-}" ]; then
  gcloud services enable billingbudgets.googleapis.com
  gcloud billing budgets create --billing-account "$BILLING_ACCOUNT" --display-name "tarabolo-$PROJECT" \
    --budget-amount "${BUDGET}USD" --threshold-rule percent=0.5 --threshold-rule percent=0.9 --threshold-rule percent=1.0 \
    --filter-projects "projects/$PROJECT" >/dev/null && echo "Budget alert set at \$$BUDGET/month."
fi

# ---- custom domain through Firebase Hosting (free certificate; Cloud Run domain mapping isn't available in every region)
sed -i "s/\"region\": \"[a-z0-9-]*\"/\"region\": \"$REGION\"/; s/\"serviceId\": \"[a-z0-9-]*\"/\"serviceId\": \"$SERVICE\"/" firebase.json
npx -y firebase-tools@latest projects:addfirebase "$PROJECT" >/dev/null 2>&1 || true
npx -y firebase-tools@latest deploy --only hosting --project "$PROJECT"
cat <<EOF

Next, once:
  1. Firebase console → Hosting → Add custom domain → $DOMAIN, then www.$DOMAIN (redirect to $DOMAIN).
  2. Add the TXT and A records it shows at your domain registrar. HTTPS is issued automatically.
  3. Webhook URLs to paste into the providers (test mode first):
       Razorpay:   https://$DOMAIN/api/pay/razorpay/webhook   (event: order.paid)
       Stripe:     https://$DOMAIN/api/pay/stripe/webhook     (event: checkout.session.completed)
       RevenueCat: https://$DOMAIN/api/pay/revenuecat/webhook (Authorization header = REVENUECAT_WEBHOOK_AUTH)
EOF
