#!/usr/bin/env bash
# One-time Google Cloud setup for Tara Bolo. Run it in Google Cloud Shell (shell.cloud.google.com), which is
# already signed in to your account:
#
#   git clone https://github.com/akshaydubey1/tarabolo && cd tarabolo
#   npx neon@latest login && npx neon@latest env pull    # writes DATABASE_URL to .env.local
#   npm ci && npm run db:check                           # proves the database works
#   PROJECT=your-project-id REGION=us-east4 ./scripts/gcp-bootstrap.sh
#
# It creates: the container registry, two service accounts (one runs the app, one deploys it), keyless
# GitHub → Google sign-in limited to this repo's main branch, the secrets, and Firebase on the project.
# It never prints a secret. Safe to run again.
set -euo pipefail
PROJECT="${PROJECT:-$(gcloud config get-value project 2>/dev/null)}"
: "${PROJECT:?set PROJECT=your-project-id}"
REGION="${REGION:-asia-south1}"
REPO="${GITHUB_REPO:-akshaydubey1/tarabolo}"
RUN_SA="tarabolo-run@$PROJECT.iam.gserviceaccount.com"
DEPLOY_SA="tarabolo-deploy@$PROJECT.iam.gserviceaccount.com"
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }

gcloud config set project "$PROJECT" >/dev/null
NUM="$(gcloud projects describe "$PROJECT" --format='value(projectNumber)')"
gcloud billing projects describe "$PROJECT" --format='value(billingEnabled)' 2>/dev/null | grep -qi true \
  || { echo "Billing is not enabled on $PROJECT. Link a billing account (free tier still applies), then run again."; exit 1; }

say "Turning on the services"
gcloud services enable run.googleapis.com artifactregistry.googleapis.com secretmanager.googleapis.com \
  iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com cloudresourcemanager.googleapis.com \
  firebase.googleapis.com firebasehosting.googleapis.com

say "Container registry ($REGION), keeping the 3 newest images"
gcloud artifacts repositories describe tarabolo --location "$REGION" >/dev/null 2>&1 \
  || gcloud artifacts repositories create tarabolo --repository-format docker --location "$REGION"
cat > /tmp/tb-cleanup.json <<'JSON'
[{"name":"keep-recent","action":{"type":"Keep"},"mostRecentVersions":{"keepCount":3}},
 {"name":"delete-old","action":{"type":"Delete"},"condition":{"tagState":"any","olderThan":"1d"}}]
JSON
gcloud artifacts repositories set-cleanup-policies tarabolo --location "$REGION" --policy /tmp/tb-cleanup.json --no-dry-run >/dev/null

say "Service accounts"
for sa in tarabolo-run tarabolo-deploy; do
  gcloud iam service-accounts describe "$sa@$PROJECT.iam.gserviceaccount.com" >/dev/null 2>&1 \
    || gcloud iam service-accounts create "$sa" --display-name "Tara Bolo ${sa#tarabolo-}"
done
bind() { gcloud projects add-iam-policy-binding "$PROJECT" --member "serviceAccount:$1" --role "$2" --condition=None >/dev/null; }
# The running app can only read secrets.
bind "$RUN_SA" roles/secretmanager.secretAccessor
# The deployer can push images, update Cloud Run and Hosting, and see (not read) secret names.
for r in roles/run.admin roles/artifactregistry.writer roles/secretmanager.viewer roles/firebasehosting.admin roles/serviceusage.serviceUsageConsumer; do bind "$DEPLOY_SA" "$r"; done
gcloud iam service-accounts add-iam-policy-binding "$RUN_SA" --member "serviceAccount:$DEPLOY_SA" --role roles/iam.serviceAccountUser >/dev/null

say "Keyless sign-in for GitHub Actions (only $REPO, only the main branch)"
gcloud iam workload-identity-pools describe github --location global >/dev/null 2>&1 \
  || gcloud iam workload-identity-pools create github --location global --display-name "GitHub Actions"
gcloud iam workload-identity-pools providers describe github --location global --workload-identity-pool github >/dev/null 2>&1 \
  || gcloud iam workload-identity-pools providers create-oidc github --location global --workload-identity-pool github \
       --issuer-uri https://token.actions.githubusercontent.com \
       --attribute-mapping "google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.ref=assertion.ref" \
       --attribute-condition "assertion.repository == '$REPO' && assertion.ref == 'refs/heads/main'"
gcloud iam service-accounts add-iam-policy-binding "$DEPLOY_SA" --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/$NUM/locations/global/workloadIdentityPools/github/attribute.repository/$REPO" >/dev/null
PROVIDER="projects/$NUM/locations/global/workloadIdentityPools/github/providers/github"

say "Secrets"
new_secret() { printf %s "$2" | gcloud secrets create "$1" --data-file=- --replication-policy=automatic >/dev/null; echo "  $1 stored"; }
if ! gcloud secrets describe DATA_KEY >/dev/null 2>&1; then
  new_secret DATA_KEY "$(openssl rand -hex 32)"
  echo "  DATA_KEY encrypts personal data. Never delete it. Copy it somewhere offline:"
  echo "    gcloud secrets versions access latest --secret DATA_KEY"
fi
# `neon env pull` writes DATABASE_URL to .env.local: use it when present, so nothing has to be pasted.
if [ -z "${DATABASE_URL:-}" ] && [ -f .env.local ]; then
  DATABASE_URL="$(grep -E '^DATABASE_URL=' .env.local | head -1 | cut -d= -f2- | sed -e 's/^["'"'"']//' -e 's/["'"'"']$//')"
  [ -n "$DATABASE_URL" ] && echo "  using DATABASE_URL from .env.local"
fi
ask_secret() { # name prompt required
  gcloud secrets describe "$1" >/dev/null 2>&1 && { echo "  $1 already stored"; return; }
  local v="${!1:-}"; [ -z "$v" ] && { read -rsp "  $2: " v; echo; }
  if [ -n "$v" ]; then new_secret "$1" "$v"; elif [ "$3" = required ]; then echo "  $1 is required."; exit 1; fi
}
ask_secret DATABASE_URL "Neon POOLED connection string (input hidden)" required
ask_secret ANTHROPIC_API_KEY "Anthropic API key (Enter to skip; readings work offline)" optional

say "Firebase (serves tarabolo.com with a free certificate)"
if command -v firebase >/dev/null; then firebase projects:addfirebase "$PROJECT" >/dev/null 2>&1 || true
else npx -y firebase-tools@latest projects:addfirebase "$PROJECT" >/dev/null 2>&1 || true; fi

say "Done. Add these as GitHub repository VARIABLES (Settings → Secrets and variables → Actions → Variables):"
cat <<EOF
  GCP_PROJECT   = $PROJECT
  GCP_REGION    = $REGION
  WIF_PROVIDER  = $PROVIDER
  DEPLOY_SA     = $DEPLOY_SA
  RUN_SA        = $RUN_SA

Or, with the GitHub CLI:
  gh variable set GCP_PROJECT -R $REPO -b "$PROJECT"
  gh variable set GCP_REGION -R $REPO -b "$REGION"
  gh variable set WIF_PROVIDER -R $REPO -b "$PROVIDER"
  gh variable set DEPLOY_SA -R $REPO -b "$DEPLOY_SA"
  gh variable set RUN_SA -R $REPO -b "$RUN_SA"

These are identifiers, not secrets. Then run the "Deploy" workflow (Actions tab) or push to main.
EOF
