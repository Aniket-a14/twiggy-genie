import { redirect } from 'next/navigation';
import { OrdersClient } from '@/components/orders/orders-client';
import { sessionToken } from '@/lib/server';

export default async function OrdersPage() {
  if (!(await sessionToken())) redirect('/login');
  return <OrdersClient />;
}
