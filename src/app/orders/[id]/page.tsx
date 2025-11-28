
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getDoc, doc } from 'firebase/firestore';
import { initializeFirebase } from '@/firebase/server';
import { OrderTrackingSkeleton } from '@/components/order-tracking-client';
import OrderTrackingClient from '@/components/order-tracking-client';
import { getAuthenticatedUser } from '@/firebase/auth/get-authenticated-user';

/**
 * Server-side fetching of the order.
 * This runs in a server environment.
 */
async function fetchOrder(id: string) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return null;
  }
  
  const { firestore } = initializeFirebase();
  const orderRef = doc(firestore, `users/${user.uid}/orders`, id);
  
  try {
    const orderSnapshot = await getDoc(orderRef);
    if (!orderSnapshot.exists()) {
      return null;
    }
    // We need to convert Timestamp to a serializable format (string)
    const data = orderSnapshot.data();
    return JSON.parse(JSON.stringify({
      id: orderSnapshot.id,
      ...data,
      createdAt: data.createdAt.toDate().toISOString(),
    }));
  } catch (error) {
    console.error("Failed to fetch order on server:", error);
    return null;
  }
}

export default async function Page({ params }: { params: { id: string } }) {
  const initialOrder = await fetchOrder(params.id);

  // If the order doesn't exist, show a 404 page.
  // This is the correct place to call notFound().
  if (!initialOrder) {
    notFound();
  }

  return (
    <Suspense fallback={<OrderTrackingSkeleton />}>
      <OrderTrackingClient id={params.id} initialOrder={initialOrder} />
    </Suspense>
  );
}
