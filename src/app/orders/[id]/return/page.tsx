
'use client';

import { Suspense } from 'react';
import { useParams } from 'next/navigation';
import { useFirestore, useUser } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useDocument } from 'react-firebase-hooks/firestore';
import { OrderTrackingSkeleton } from '@/components/order-tracking-client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';

function ReturnPageContent() {
    const params = useParams();
    const id = params.id as string;
    const { user, loading: userLoading } = useUser();
    const firestore = useFirestore();

    const orderRef = user && firestore ? doc(firestore, `users/${user.uid}/orders`, id) : null;
    const [orderSnapshot, orderLoading, orderError] = useDocument(orderRef);

    if (userLoading || orderLoading) {
        return <OrderTrackingSkeleton />;
    }

    if (!user) {
        return (
            <div className="container mx-auto px-4 py-8 text-center">
                <p>Please log in to view this page.</p>
                <Button asChild className="mt-4"><Link href="/login">Login</Link></Button>
            </div>
        );
    }

    if (orderError || !orderSnapshot?.exists()) {
        return <p className="text-center py-10">Could not load order details.</p>;
    }

    const order = { id: orderSnapshot.id, ...orderSnapshot.data() };

    if (order.status !== 'Delivered') {
        return (
            <div className="container mx-auto px-4 py-8 text-center">
                <Card className="max-w-md mx-auto">
                    <CardHeader>
                        <CardTitle>Return Not Available</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p>This order is not eligible for returns yet. Items can only be returned after they have been delivered.</p>
                        <Button asChild className="mt-4"><Link href={`/orders/${id}`}>Back to Order Details</Link></Button>
                    </CardContent>
                </Card>
            </div>
        )
    }

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="max-w-2xl mx-auto">
                 <Card>
                    <CardHeader>
                        <CardTitle>Request a Return</CardTitle>
                        <CardDescription>Select items from order #{order.id} to return.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <p className="text-center text-muted-foreground py-8">
                            Return item selection functionality is not yet implemented.
                        </p>
                        <div className="flex justify-end gap-2">
                             <Button variant="outline" asChild><Link href={`/orders/${id}`}>Cancel</Link></Button>
                             <Button disabled>Submit Return Request</Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

export default function ReturnOrderPage() {
    return (
        <Suspense fallback={<OrderTrackingSkeleton />}>
            <ReturnPageContent />
        </Suspense>
    );
}
