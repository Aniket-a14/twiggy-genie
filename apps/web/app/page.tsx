import { Genie } from '@/components/genie/genie';
import { LandingPage } from '@/components/landing/landing-page';
import { sessionToken } from '@/lib/server';

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ c?: string; checkout?: string }>;
}) {
  if (!(await sessionToken())) {
    return <LandingPage />;
  }
  const { c, checkout } = await searchParams;
  return <Genie key={c ?? 'new'} conversationId={c} autoCheckout={checkout === '1'} />;
}
