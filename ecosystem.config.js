// ecosystem.config.js — PM2 config for cahmales-web
// Usage: pm2 start ecosystem.config.js
// DO NOT restart — Next.js already running on port 3003
module.exports = {
  apps: [{
    name: 'cahmales-web',
    script: './node_modules/.bin/next',
    args: 'start -p 3003',
    instances: 'max',
    exec_mode: 'cluster',
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production',
      PORT: 3003,
    },
    // Logging
    out_file: '/var/log/cahmales/out.log',
    error_file: '/var/log/cahmales/error.log',
    log_file: '/var/log/cahmales/combined.log',
    time: true,
    // Auto restart on crash
    max_restarts: 10,
    min_uptime: '10s',
    // Graceful reload
    kill_timeout: 5000,
    listen_timeout: 8000,
    // Source
    cwd: '/opt/cahmales',
    // Watch disabled (production)
    watch: false,
  }],
};
