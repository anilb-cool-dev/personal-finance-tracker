#!/bin/bash
# setup-ec2.sh — run once on a fresh Ubuntu 22.04 EC2 instance
# Usage: bash setup-ec2.sh
set -e

echo "=== Updating system ==="
sudo apt-get update && sudo apt-get upgrade -y

echo "=== Installing Node.js 20 ==="
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

echo "=== Installing Nginx ==="
sudo apt-get install -y nginx

echo "=== Installing PM2 (process manager) ==="
sudo npm install -g pm2

echo "=== Installing PostgreSQL ==="
sudo apt-get install -y postgresql postgresql-contrib

echo "=== Creating database and user ==="
sudo -u postgres psql <<SQL
CREATE USER financeuser WITH PASSWORD 'changeme_strong_password';
CREATE DATABASE financedb OWNER financeuser;
GRANT ALL PRIVILEGES ON DATABASE financedb TO financeuser;
SQL

echo "=== Cloning repo ==="
cd /home/ubuntu
git clone https://github.com/YOUR_GITHUB_USERNAME/personal-finance-tracker.git
cd personal-finance-tracker

echo "=== Installing dependencies ==="
cd server && npm install
npx prisma generate
cd ../client && npm install && npm run build
cd ..

echo "=== Configuring environment ==="
cat > server/.env <<ENV
DATABASE_URL="postgresql://financeuser:changeme_strong_password@localhost:5432/financedb"
JWT_SECRET="$(openssl rand -hex 32)"
JWT_EXPIRES_IN="7d"
ANTHROPIC_API_KEY="sk-ant-your-key-here"
PORT=3001
NODE_ENV=production
CLIENT_URL="https://your-domain.com"
ENV

echo "=== Running migrations and seed ==="
cd server
npx prisma migrate deploy
node src/prisma/seed.js
cd ..

echo "=== Configuring Nginx ==="
sudo cp deploy/nginx.conf /etc/nginx/sites-available/finance-tracker
sudo ln -sf /etc/nginx/sites-available/finance-tracker /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl reload nginx

echo "=== Starting app with PM2 ==="
pm2 start server/src/index.js --name finance-tracker
pm2 startup systemd -u ubuntu --hp /home/ubuntu
pm2 save

echo ""
echo "✅ Setup complete! App running on port 3001 behind Nginx."
echo "   Edit server/.env to set your ANTHROPIC_API_KEY and domain."
echo "   Set up SSL with: sudo apt install certbot python3-certbot-nginx && sudo certbot --nginx"
