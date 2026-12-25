import { redirect } from 'next/navigation';
import { ExploreClient } from '@/components/explore/explore-client';
import { sessionToken } from '@/lib/server';

export default async function ExplorePage() {
  if (!(await sessionToken())) redirect('/login');
  return <ExploreClient />;
}
