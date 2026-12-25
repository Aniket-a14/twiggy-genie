import { redirect } from 'next/navigation';
import { Genie } from '@/components/genie/genie';
import { sessionToken } from '@/lib/server';

export default async function Home({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  if (!(await sessionToken())) redirect('/login');
  const { c } = await searchParams;
  return <Genie key={c ?? 'new'} conversationId={c} />;
}
