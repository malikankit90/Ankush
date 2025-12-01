
'use client';

import { useEffect, useState } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { collection, query, onSnapshot, orderBy } from 'firebase/firestore';
import type { Order, ReturnStatus } from '@/lib/types';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { formatCurrency } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { ShoppingBasket, Undo2 } from 'lucide-react';
import Image from 'next/image';

function getStatusVariant(status: Order['status'] | ReturnStatus | undefined) {
    switch (status) {
        case 'Delivered':
        case 'Return Approved':
        case 'Return Completed':
        case 'Refund Issued':
            return 'default';
        case 'Cancelled':
        case 'Return Rejected':
            return 'destructive';
        default:
            return 'secondary';
    }
}

export default function OrdersPage() {
    const { user, loading: userLoading } = useUser();
    const firestore = useFirestore();
    const router = useRouter();
    const [orders, setOrders] = useState<Order[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (userLoading) {
            return;
        }
        if (!user) {
            router.push('/login');
            return;
        }

        if (firestore) {
            const ordersRef = collection(firestore, `users/${user.uid}/orders`);
            const q = query(ordersRef, orderBy('createdAt', 'desc'));

            const unsubscribe = onSnapshot(q, (snapshot) => {
                const ordersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
                setOrders(ordersData);
                setLoading(false);
            }, (error) => {
                console.error("Error fetching orders:", error);
                setLoading(false);
            });

            return () => unsubscribe();
        }
    }, [user, userLoading, firestore, router]);

    if (userLoading || loading) {
        return (
            <div className="container mx-auto px-4 py-8">
                <h1 className="text-3xl font-bold mb-6">My Orders</h1>
                <div className="space-y-6">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <Card key={i}>
                            <CardHeader>
                                <Skeleton className="h-6 w-1/2" />
                                <Skeleton className="h-4 w-1/4" />
                            </CardHeader>
                            <CardContent>
                                <Skeleton className="h-20 w-full" />
                            </CardContent>
                            <CardFooter>
                                <Skeleton className="h-10 w-24" />
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            </div>
        );
    }
    
    if (orders.length === 0) {
        return (
            <div className="container mx-auto px-4 py-8 text-center">
                 <ShoppingBasket className="mx-auto h-16 w-16 text-muted-foreground" />
                <h1 className="text-2xl font-bold mt-6">No orders yet</h1>
                <p className="text-muted-foreground mt-2">You haven't placed any orders with us. Let's change that!</p>
                <Button asChild className="mt-4">
                    <Link href="/products">Start Shopping</Link>
                </Button>
            </div>
        )
    }

    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-3xl font-bold mb-6">My Orders</h1>
            <div className="space-y-6">
                {orders.map(order => {
                    // Determine the most relevant status to show
                    const displayStatus = order.returnStatus && order.returnStatus !== 'None' ? order.returnStatus : order.status;

                    return (
                        <Card key={order.id}>
                            <CardHeader className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                <div>
                                    <CardDescription>Order Placed</CardDescription>
                                    <CardTitle className="text-sm font-medium">{new Date(order.createdAt?.toDate()).toLocaleDateString()}</CardTitle>
                                </div>
                                <div>
                                    <CardDescription>Total</CardDescription>
                                    <CardTitle className="text-sm font-medium">{formatCurrency(order.total)}</CardTitle>
                                </div>
                                <div>
                                    <CardDescription>Status</CardDescription>
                                    <Badge variant={getStatusVariant(displayStatus)}>{displayStatus}</Badge>
                                </div>
                                <div className="text-right">
                                    <CardDescription>Order #</CardDescription>
                                    <CardTitle className="text-sm font-medium truncate">{order.id}</CardTitle>
                                </div>
                            </CardHeader>
                            <Separator />
                            <CardContent className="p-6">
                               <div className="space-y-4">
                                    {order.items.map(item => (
                                        <div key={item.id} className="flex items-center gap-4">
                                            <div className="relative h-16 w-16 rounded-md overflow-hidden bg-muted">
                                                {item.image && <Image src={item.image} alt={item.name} fill className="object-cover" />}
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-medium">{item.name}</p>
                                                <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                                            </div>
                                            <p className="text-sm font-medium">{formatCurrency(item.price * item.quantity)}</p>
                                        </div>
                                    ))}
                               </div>
                            </CardContent>
                            <CardFooter className="flex gap-2">
                                <Button asChild variant="outline">
                                    <Link href={`/orders/${order.id}`}>View Details</Link>
                                </Button>
                                {order.status === 'Delivered' && !order.returnStatus && (
                                    <Button asChild>
                                        <Link href={`/orders/${order.id}/return`}>
                                            <Undo2 className="mr-2 h-4 w-4" />
                                            Return Items
                                        </Link>
                                    </Button>
                                )}
                            </CardFooter>
                        </Card>
                    );
                })}
            </div>
        </div>
    );
}
