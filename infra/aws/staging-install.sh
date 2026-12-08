#!/bin/bash
set -Eeuo pipefail
umask 077
export AWS_DEFAULT_REGION=eu-north-1
: "${RELEASE_BUCKET:?}" "${RELEASE_KEY:?}" "${DATABASE_HOST:?}" "${DATABASE_SECRET:?}" "${SITE_ORIGIN:?}" "${POOL:?}" "${CLIENT:?}"
dnf install -y nodejs22 nodejs22-npm postgresql16 tar gzip openssl >/dev/null
NODE=$(command -v node-22 || command -v node)
NPM=$(command -v npm-22 || command -v npm)
mkdir -p /opt/socasas/bin /opt/socasas/current /etc/socasas
ln -sf "$NODE" /opt/socasas/bin/node
ln -sf "$NPM" /opt/socasas/bin/npm
export PATH=/opt/socasas/bin:$PATH
id socasas >/dev/null 2>&1 || useradd --system --home-dir /opt/socasas --shell /sbin/nologin socasas
tmp=$(mktemp -d)
trap 'rm -f "$tmp/source.tgz"; rmdir "$tmp"' EXIT
aws s3 cp "s3://$RELEASE_BUCKET/$RELEASE_KEY" "$tmp/source.tgz" --only-show-errors
tar -xzf "$tmp/source.tgz" -C /opt/socasas/current
cd /opt/socasas/current/server
npm ci --no-audit --no-fund > /var/log/socasas-install.log 2>&1
node node_modules/prisma/build/index.js generate >/dev/null
npm run build >> /var/log/socasas-install.log 2>&1
curl -fsS https://truststore.pki.rds.amazonaws.com/eu-north-1/eu-north-1-bundle.pem -o /etc/socasas/rds-ca.pem
chmod 644 /etc/socasas/rds-ca.pem
export PGHOST="$DATABASE_HOST" PGUSER=pilotmaster PGDATABASE=socasas PGSSLMODE=verify-full PGSSLROOTCERT=/etc/socasas/rds-ca.pem
export PGPASSWORD=$(aws secretsmanager get-secret-value --secret-id "$DATABASE_SECRET" --query SecretString --output text | python3 -c 'import json,sys; print(json.load(sys.stdin)["password"])')
test -n "$PGPASSWORD"
# Prisma 6 reads one trust anchor. Select the RDS root that validates this instance.
ca_dir=$(mktemp -d)
awk -v d="$ca_dir" '/BEGIN CERTIFICATE/{n++} n{print > (d "/ca-" n ".pem")}' /etc/socasas/rds-ca.pem
verified=false
for ca in "$ca_dir"/*.pem; do
  if PGSSLROOTCERT="$ca" psql -XAtqc 'SELECT 1' >/dev/null 2>&1; then
    cp "$ca" /etc/socasas/rds-ca.pem
    verified=true
    break
  fi
done
rm -f "$ca_dir"/*.pem
rmdir "$ca_dir"
"$verified" || { echo "RDS trust anchor verification failed" >&2; exit 1; }
chmod 644 /etc/socasas/rds-ca.pem
mkurl(){ node -e 'let e=process.env; console.log("postgresql://"+encodeURIComponent(e.PGUSER)+":"+encodeURIComponent(e.PGPASSWORD)+"@"+e.PGHOST+":5432/socasas?schema=public&sslmode=require&sslaccept=strict&sslcert=/etc/socasas/rds-ca.pem")'; }
DATABASE_URL="$(mkurl)" node node_modules/prisma/build/index.js migrate deploy >/dev/null
if [ ! -s /etc/socasas/runtime-password ]; then openssl rand -hex 32 > /etc/socasas/runtime-password; fi
export APP_PASSWORD=$(cat /etc/socasas/runtime-password)
psql -X -q -v ON_ERROR_STOP=1 <<'SQL'
\getenv app_password APP_PASSWORD
SELECT 'CREATE ROLE socasas_api LOGIN' WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname='socasas_api') \gexec
ALTER ROLE socasas_api PASSWORD :'app_password';
GRANT CONNECT ON DATABASE socasas TO socasas_api;
GRANT USAGE ON SCHEMA public TO socasas_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON "Tenant","Manager","Property","Location","Application","Lease","Payment","ModerationEvent","_TenantFavorites","_TenantProperties" TO socasas_api;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public TO socasas_api;
SQL
export PGUSER=socasas_api PGPASSWORD="$APP_PASSWORD"
{
echo NODE_ENV=production
echo HOST=0.0.0.0
echo PORT=3002
echo "DATABASE_URL=$(mkurl)"
echo "CLIENT_ORIGIN=$SITE_ORIGIN"
echo "COGNITO_USER_POOL_ID=$POOL"
echo "COGNITO_CLIENT_ID=$CLIENT"
echo AWS_REGION=eu-north-1
echo "S3_BUCKET_NAME=$RELEASE_BUCKET"
echo "S3_PUBLIC_BASE_URL=$SITE_ORIGIN"
echo SOCASAS_SIGNED_PILOT=true
} > /etc/socasas/api.env
sed 's|ExecStart=/usr/bin/node|ExecStart=/opt/socasas/bin/node|' ../infra/aws/socasas-api.service > /etc/systemd/system/socasas-api.service
chmod -R a+rX /opt/socasas/current
chmod 755 /opt/socasas /opt/socasas/bin /etc/socasas
systemctl daemon-reload
systemctl enable --now socasas-api >/dev/null
systemctl restart socasas-api
curl --retry 10 --retry-delay 2 --retry-connrefused -fsS http://127.0.0.1:3002/ready
