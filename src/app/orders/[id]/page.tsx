

import { Suspense } from 'react';
import OrderTrackingClient from '@/components/order-tracking-client';
import { OrderTrackingSkeleton } from '@/components/order-tracking-client';

export default function Page({ params }: { params: { id: string } }) {
  return (
    <Suspense fallback={<OrderTrackingSkeleton />}>
      <OrderTrackingClient id={params.id} />
    </Suspense>
  );
}
