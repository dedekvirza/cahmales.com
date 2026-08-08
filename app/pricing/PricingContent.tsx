import { Suspense } from 'react';
import PricingContent from './PricingContent';

export default function PricingPage() {
  return (
    <Suspense fallback={
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '3rem 1.5rem', textAlign: 'center' }}>
        <p>Memuat...</p>
      </div>
    }>
      <PricingContent />
    </Suspense>
  );
}
