// Allow indexing all routes except admin/dashboard
import type { MetadataRoute } from 'next';
import { APP } from '@/lib/config';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: ['/api/', '/admin/', '/dashboard/'] }
    ],
    sitemap: `${APP.url}/sitemap.xml`
  };
}
