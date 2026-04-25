import { redirect } from 'next/navigation';
import { getUser } from '@/lib/auth';
import TopBar from './TopBar';

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect('/');
  return (
    <div className="min-h-dvh">
      <TopBar username={user.username} />
      <main className="max-w-2xl mx-auto px-3 pb-24 pt-3">{children}</main>
    </div>
  );
}
