import { notFound, redirect } from 'next/navigation';
import { JoinOrder } from '@/components/group/join-order';
import { sessionToken } from '@/lib/server';

export default async function JoinPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!/^[\w-]{16,64}$/.test(code)) notFound();
  if (!(await sessionToken())) redirect(`/login?next=/join/${code}`);
  return <JoinOrder code={code} />;
}
