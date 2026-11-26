// Staging: a production-like copy on the same server, deployed from the `staging` branch.
//   pm2 deploy ecosystem.staging.config.js staging          (first time: add `setup` before `staging`)
// Server-side .env.local (not in git) in /root/apps/plants-frontend-staging/source/.env.local:
//   NEXT_PUBLIC_API_URL=https://api.stage.plantsheep.com/api, NEXT_PUBLIC_SITE_URL=https://stage.plantsheep.com,
//   NEXT_PUBLIC_AUTH_COOKIE_PREFIX=stage_ (baked in at build time)
module.exports = {
  apps: [
    {
      name: 'plants-frontend-staging',
      script: 'bash',
      args: '-c "npm start"',
      instances: 1,
      env: {
        PORT: 3017,
        NODE_ENV: 'production'
      }
    }
  ],

  deploy: {
    staging: {
      user: 'root',
      host: '72.61.176.248',
      ref: 'origin/staging',
      repo: 'https://github.com/alesikivan/plants',
      path: '/root/apps/plants-frontend-staging',

      // `|| true`: the first deploy has no process to delete yet
      'post-deploy': `source ~/.nvm/nvm.sh && npm install && npm run build && (pm2 delete plants-frontend-staging || true) && pm2 start ecosystem.staging.config.js && pm2 save --force`
    }
  }
};
