module.exports = {
  apps: [
    {
      name: 'finance-tracker',
      script: './server/src/index.js',
      cwd: '/home/ubuntu/personal-finance-tracker',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env_production: {
        NODE_ENV: 'production',
        PORT: 3001,
      },
      error_file: '/home/ubuntu/.pm2/logs/finance-tracker-error.log',
      out_file:   '/home/ubuntu/.pm2/logs/finance-tracker-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
    },
  ],
}
