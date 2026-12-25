import { redirect } from 'next/navigation';
import { ProfileClient } from '@/components/profile/profile-client';
import { sessionToken } from '@/lib/server';

export default async function ProfilePage() {
  if (!(await sessionToken())) redirect('/login');
  return <ProfileClient />;
}
