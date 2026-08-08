export const PRICING = {
  free: {
    price: 0,
    features: [
      '3 generate per bulan',
      'Watermark Cahmales',
      'Export PDF only',
      'Template dasar',
      'Akses semua modul'
    ]
  },
  pro: {
    price: 49000,
    priceAnnual: 399000,
    features: [
      'Unlimited generate',
      'Tanpa watermark',
      'Export PDF + DOCX',
      'Semua template premium',
      'Custom logo upload',
      'Priority AI processing',
      'Email support'
    ]
  },
  business: {
    price: 199000,
    features: [
      'Semua fitur Pro',
      'API access (1000 req/bulan)',
      'Bulk generate',
      'Custom branding penuh',
      'Webhook notifikasi',
      'Priority support 24/7'
    ]
  }
} as const;

export type PricingTier = keyof typeof PRICING;