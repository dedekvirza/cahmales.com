import { redirect } from 'next/navigation';
import { auth } from '@/lib/auth/config';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // Temporary disable login check for development/design flexibility
  /*
  const session = await auth();
  if (!session?.user) redirect('/auth/signin');

  if (!(session.user as any).isAdmin) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center' }}>
        <h1>Akses Ditolak</h1>
        <p>Anda bukan admin.</p>
      </div>
    );
  }
  */

  return <>{children}</>;
}