import { redirect } from 'next/navigation';
import { RestaurantMenuClient } from '@/components/explore/restaurant-menu-client';
import { sessionToken } from '@/lib/server';

export default async function RestaurantPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await sessionToken())) redirect('/login');
  const { id } = await params;
  return <RestaurantMenuClient restaurantId={id} />;
}
