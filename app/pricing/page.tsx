export const dynamic = 'force-dynamic';
import { Suspense } from 'react';
import PricingContent from './PricingContent';

export default function PricingPage() {
  return (
    <Suspense fallback={
      <div className="section container max-w-5xl text-center">
        <div className="skeleton h-10 w-64 mx-auto mb-4 rounded-xl" />
        <div className="skeleton h-4 w-96 mx-auto mb-12 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="card p-8">
              <div className="skeleton h-6 w-24 mb-4 rounded" />
              <div className="skeleton h-10 w-32 mb-6 rounded" />
              <div className="space-y-3">
                {[1, 2, 3, 4].map((j) => (
                  <div key={j} className="skeleton h-4 w-full rounded" />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    }>
      <PricingContent />
    </Suspense>
  );
}
