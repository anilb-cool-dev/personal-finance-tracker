# 💰 Personal Finance Tracker

A self-hosted personal finance web app. Import bank and credit card transactions via CSV or OFX/QFX, auto-categorize with AI, and analyze your spending with interactive dashboards.

---

## ✨ Features

- **Import** — CSV and OFX/QFX file upload with column mapping UI
- **Auto-categorization** — keyword rules + Claude AI fallback
- **Dashboard** — spending by category (pie chart), monthly trends (bar chart)
- **Budget tracking** — set monthly budgets per category, track progress
- **Transactions** — searchable, filterable table with inline category editing
- **Accounts** — manage multiple bank/credit card accounts
- **Duplicate detection** — re-importing the same file skips existing transactions

---

## 🗂 Project Structure

```
personal-finance-tracker/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── pages/           # Dashboard, Transactions, Import, Budgets, Accounts, Categories
│       ├── components/      # Layout, UI components
│       ├── context/         # Auth context
│       └── utils/           # API client, formatters
├── server/                  # Node.js + Express backend
│   ├── src/
│   │   ├── routes/          # auth, accounts, transactions, categories, import, budgets, analytics
│   │   ├── services/        # categorization (AI + rules), file parser (CSV/OFX)
│   │   ├── middleware/      # JWT auth
│   │   ├── utils/           # logger
│   │   └── prisma/          # seed.js
│   └── prisma/
│       └── schema.prisma    # Database schema
├── deploy/
│   ├── nginx.conf           # Nginx reverse proxy config
│   └── setup-ec2.sh         # One-time EC2 setup script
├── .github/workflows/
│   └── deploy.yml           # GitHub Actions CI/CD
├── ecosystem.config.js      # PM2 config
└── Dockerfile               # Docker build (optional)
```

---

## 🚀 Local Development

### Prerequisites

- Node.js 20+
- PostgreSQL 14+ running locally

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/personal-finance-tracker.git
cd personal-finance-tracker
```

### 2. Set up the server

```bash
cd server
cp .env.example .env
# Edit .env — set DATABASE_URL, JWT_SECRET, ANTHROPIC_API_KEY
npm install
```

### 3. Set up the database

```bash
# Create DB (adjust credentials to match your .env)
createdb financedb

# Run migrations
npx prisma migrate dev --name init

# Seed default categories
node src/prisma/seed.js
```

### 4. Set up the client

```bash
cd ../client
npm install
```

### 5. Run both servers

From the project root:

```bash
npm install          # installs concurrently
npm run dev          # starts server (:3001) + client (:5173)
```

Open [http://localhost:5173](http://localhost:5173) — register an account and you're in.

---

## ☁️ AWS Deployment

### Architecture

```
Internet → ALB (HTTPS 443) → EC2 t3.small
                               ├── Nginx (reverse proxy)
                               └── Node.js app (PM2, port 3001)
                                       └── RDS PostgreSQL (private subnet)
```

### Step 1 — Launch EC2

1. Go to AWS Console → EC2 → Launch Instance
2. **AMI:** Ubuntu 22.04 LTS
3. **Instance type:** t3.small (or t3.micro for free tier)
4. **Security group inbound rules:**
   - Port 22 (SSH) — your IP only
   - Port 80 (HTTP) — anywhere
   - Port 443 (HTTPS) — anywhere
5. Create or select a key pair — download the `.pem` file

### Step 2 — Launch RDS (optional — you can use local Postgres on EC2)

1. AWS Console → RDS → Create Database
2. **Engine:** PostgreSQL 15
3. **Template:** Free tier
4. **DB identifier:** `financedb`
5. **Master username:** `financeuser`  — set a strong password
6. **VPC:** Same VPC as EC2; **not** publicly accessible
7. Add EC2's security group to RDS inbound rules on port 5432

### Step 3 — Run the setup script

```bash
# SSH into your EC2 instance
ssh -i your-key.pem ubuntu@YOUR_EC2_IP

# Download and run setup script
curl -O https://raw.githubusercontent.com/YOUR_USERNAME/personal-finance-tracker/main/deploy/setup-ec2.sh
bash setup-ec2.sh
```

Then edit `/home/ubuntu/personal-finance-tracker/server/.env` with your real values:

```env
DATABASE_URL="postgresql://financeuser:YOUR_PASSWORD@YOUR_RDS_ENDPOINT:5432/financedb"
JWT_SECRET="your-random-64-char-string"
ANTHROPIC_API_KEY="sk-ant-..."
NODE_ENV=production
CLIENT_URL="https://your-domain.com"
```

Restart after editing:
```bash
pm2 restart finance-tracker
```

### Step 4 — Set up SSL with Let's Encrypt

```bash
sudo apt install certbot python3-certbot-nginx -y
sudo certbot --nginx -d your-domain.com
```

### Step 5 — Set up GitHub Actions CI/CD

Add these secrets in your GitHub repo → Settings → Secrets → Actions:

| Secret | Value |
|--------|-------|
| `EC2_HOST` | Your EC2 public IP or domain |
| `EC2_USER` | `ubuntu` |
| `EC2_SSH_KEY` | Contents of your `.pem` key file |

Every push to `main` will now auto-deploy. 🎉

---

## 🔧 Environment Variables

### Server (`server/.env`)

| Variable | Description | Required |
|----------|-------------|----------|
| `DATABASE_URL` | PostgreSQL connection string | ✅ |
| `JWT_SECRET` | Secret for signing JWT tokens (use a long random string) | ✅ |
| `JWT_EXPIRES_IN` | Token expiry (default: `7d`) | |
| `ANTHROPIC_API_KEY` | Claude API key for AI categorization | ✅ |
| `PORT` | Server port (default: `3001`) | |
| `NODE_ENV` | `development` or `production` | |
| `CLIENT_URL` | Frontend URL for CORS (e.g. `http://localhost:5173`) | ✅ |

---

## 📥 Importing Transactions

### CSV
1. Download a CSV from your bank's website
2. Go to **Import** in the app
3. Drop your file — you'll see a column mapping UI
4. Map the **Date**, **Description**, and **Amount** columns
5. Select which account to import into
6. Click **Import transactions**

### OFX / QFX
Same flow — OFX files are auto-parsed with no column mapping needed.

**Tip:** Re-importing the same file is safe — duplicates are detected by hash and skipped automatically.

---

## 🤖 AI Categorization

Transactions are categorized in this order:
1. **User rules** — regex/keyword rules you define (highest priority)
2. **Built-in keyword rules** — catches common merchants (Starbucks, Netflix, etc.)
3. **Claude AI** — falls back to the Anthropic API for anything unrecognized
4. **"Other"** — catch-all if all else fails

To teach the app your preferences, set a rule: any future transaction matching that pattern will auto-categorize correctly.

---

## 💸 Estimated AWS Cost

| Resource | Size | Est. Monthly |
|----------|------|-------------|
| EC2 | t3.small | ~$15 |
| RDS PostgreSQL | db.t3.micro | ~$13 |
| Data transfer | <1 GB | ~$0 |
| **Total** | | **~$28/month** |

Use t3.micro for both to stay within AWS Free Tier (first 12 months).

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Charts | Recharts |
| Backend | Node.js + Express |
| Database | PostgreSQL + Prisma ORM |
| Auth | JWT + bcrypt |
| AI | Anthropic Claude API |
| File parsing | csv-parse + custom OFX parser |
| Hosting | AWS EC2 + RDS |
| Process manager | PM2 |
| Reverse proxy | Nginx |
| CI/CD | GitHub Actions |

---

## 📄 License

MIT
