export const APP = {
  name: process.env.NEXT_PUBLIC_APP_NAME || 'Cahmales',
  url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3010',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@cahmales.com',
  isProd: process.env.NODE_ENV === 'production',
  cronSecret: process.env.CRON_SECRET || '',
  contentEngine: {
    dailyLimit: parseInt(process.env.CONTENT_ENGINE_DAILY_LIMIT || '5'),
    autoPublish: process.env.CONTENT_ENGINE_AUTO_PUBLISH === 'true',
    qualityThreshold: parseInt(process.env.CONTENT_ENGINE_QUALITY_THRESHOLD || '70')
  }
} as const;

export type AppConfig = typeof APP;