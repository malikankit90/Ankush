
'use client';

import { Suspense, useMemo, useState, useEffect } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useFirestore, useUser } from '@/firebase';
import { collectionGroup, query, where, getDocs, doc, updateDoc, collection, getDoc } from 'firebase/firestore';
import { useDocument } from 'react-firebase-hooks/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import type { Order, User } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { formatCurrency } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Copy, CreditCard, Edit, Home, Mail, Package, Phone, Truck, User as UserIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

function AdminOrderDetailSkeleton() {
    return (
        <div className="space-y-6">
            <Skeleton className="h-8 w-1/3" />
             <div className="grid lg:grid-cols-3 gap-8 items-start">
                <div className="lg:col-span-2 space-y-8">
                    <Card>
                        <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
                        <CardContent><Skeleton className="h-40 w-full" /></CardContent>
                    </Card>
                     <Card>
                        <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
                        <CardContent><Skeleton className="h-24 w-full" /></CardContent>
                    </Card>
                </div>
                <div className="space-y-8">
                    <Card>
                        <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
                        <CardContent><Skeleton className="h-32 w-full" /></CardContent>
                    </Card>
                     <Card>
                        <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
                        <CardContent><Skeleton className="h-32 w-full" /></CardContent>
                    </Card>
                </div>
             </div>
        </div>
    );
}


function AdminOrderDetailContent() {
    const params = useParams();
    const searchParams = useSearchParams();
    const orderId = params.id as string;
    const userId = searchParams.get('userId'); // We need userId to construct the doc path
    
    const firestore = useFirestore();
    const router = useRouter();
    const { toast } = useToast();

    // The ref is now stable and only created once.
    const orderRef = useMemo(() => {
        if (!userId || !firestore) return undefined;
        return doc(firestore, `users/${userId}/orders`, orderId);
    }, [userId, orderId, firestore]);

    const [orderSnapshot, orderLoading, orderError] = useDocument(orderRef);
    const [customer, setCustomer] = useState<User | null>(null);
    const [customerLoading, setCustomerLoading] = useState(true);

    const order = useMemo(() => {
        if (!orderSnapshot?.exists()) return null;
        return { id: orderSnapshot.id, ...orderSnapshot.data() } as Order;
    }, [orderSnapshot]);

    useEffect(() => {
        const fetchCustomer = async () => {
            if (!userId || !firestore) return;
            setCustomerLoading(true);
            const userRef = doc(firestore, 'users', userId);
            try {
                const userSnap = await getDoc(userRef);
                if (userSnap.exists()) {
                     setCustomer({ uid: userSnap.id, ...userSnap.data() } as User);
                }
            } catch (e) {
                 console.error("Failed to fetch customer", e);
            } finally {
                setCustomerLoading(false);
            }
        };
        fetchCustomer();
    }, [userId, firestore]);
    
    if (orderLoading || customerLoading) {
        return <AdminOrderDetailSkeleton />;
    }

    if (!order) {
        return (
             <div className="text-center py-10">
                <p>Order not found.</p>
                <Button variant="link" asChild><Link href="/admin/orders">Go back to orders</Link></Button>
             </div>
        )
    }

     const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text);
        toast({ title: 'Copied to clipboard!' });
    };
    
    const createdAtDate = order.createdAt?.toDate ? order.createdAt.toDate() : new Date();

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Order Details</h1>
                    <div className="flex items-center text-sm text-muted-foreground gap-2">
                        <span>Order ID: {order.id}</span>
                        <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => copyToClipboard(order.id)}>
                            <Copy className="h-3 w-3" />
                        </Button>
                    </div>
                     <p className="text-sm text-muted-foreground">
                        Placed on {createdAtDate.toLocaleString()}
                    </p>
                </div>
                 <Button variant="outline" onClick={() => router.back()}>
                    Back to Orders
                </Button>
            </div>
            
            <div className="grid lg:grid-cols-3 gap-8 items-start">
                <div className="lg:col-span-2 space-y-8">
                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Package className="h-5 w-5" />Order Items</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Product</TableHead>
                                        <TableHead>SKU</TableHead>
                                        <TableHead className="text-center">Qty</TableHead>
                                        <TableHead className="text-right">Total</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {order.items.map(item => (
                                        <TableRow key={item.id}>
                                            <TableCell>
                                                <div className="font-medium">{item.name}</div>
                                                <div className="text-xs text-muted-foreground">{item.variant}</div>
                                            </TableCell>
                                            <TableCell>{item.sku}</TableCell>
                                            <TableCell className="text-center">{item.quantity}</TableCell>
                                            <TableCell className="text-right">{formatCurrency(item.price * item.quantity)}</TableCell>
                                        </TableRow>
                                    ))}
                                    <TableRow>
                                        <TableCell colSpan={3} className="text-right font-medium">Subtotal</TableCell>
                                        <TableCell className="text-right">{formatCurrency(order.subtotal)}</TableCell>
                                    </TableRow>
                                    <TableRow>
                                        <TableCell colSpan={3} className="text-right font-medium">Discount ({order.couponCode || 'N/A'})</TableCell>
                                        <TableCell className="text-right text-destructive">-{formatCurrency(order.discountAmount || 0)}</TableCell>
                                    </TableRow>
                                     <TableRow>
                                        <TableCell colSpan={3} className="text-right font-medium">Shipping</TableCell>
                                        <TableCell className="text-right">{formatCurrency(order.shippingCharge || 0)}</TableCell>
                                    </TableRow>
                                    <TableRow className="font-bold text-base">
                                        <TableCell colSpan={3} className="text-right">Grand Total</TableCell>
                                        <TableCell className="text-right">{formatCurrency(order.total)}</TableCell>
                                    </TableRow>
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><CreditCard className="h-5 w-5" />Payment Details</CardTitle>
                        </CardHeader>
                         <CardContent className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                            <div>
                                <p className="text-muted-foreground">Payment Status</p>
                                <Badge variant={order.paymentStatus === 'Paid' ? 'default' : 'secondary'}>{order.paymentStatus}</Badge>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Payment Method</p>
                                <p className="font-medium">{order.paymentMethod}</p>
                            </div>
                             <div>
                                <p className="text-muted-foreground">Transaction ID</p>
                                <div className="flex items-center gap-1">
                                    <p className="font-mono text-xs truncate" title={order.transactionId}>{order.transactionId}</p>
                                     {order.transactionId && <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => copyToClipboard(order.transactionId!)}><Copy className="h-3 w-3" /></Button>}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Truck className="h-5 w-5" />Fulfillment</CardTitle>
                        </CardHeader>
                        <CardContent className="grid sm:grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                            <div>
                                <p className="text-muted-foreground">Fulfillment Status</p>
                                <Badge variant="outline">{order.fulfillmentStatus}</Badge>
                            </div>
                            <div>
                                <p className="text-muted-foreground">Shipping Method</p>
                                <p className="font-medium">{order.shippingMethod || 'Standard'}</p>
                            </div>
                             <div>
                                <p className="text-muted-foreground">Tracking Number</p>
                                <p className="font-mono text-xs">{order.trackingNumber || 'Not available'}</p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
                <div className="space-y-8">
                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><UserIcon className="h-5 w-5" />Customer</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm">
                           {customerLoading ? <Skeleton className="h-20 w-full" /> : customer ? (
                            <>
                                <Link href={`/admin/users/${customer.uid}`} className="font-bold hover:underline">{customer.displayName || 'N/A'}</Link>
                                <div className="flex items-center gap-2 text-muted-foreground">
                                    <Mail className="h-4 w-4" />
                                    <a href={`mailto:${customer.email}`} className="hover:underline">{customer.email}</a>
                                </div>
                                 <div className="flex items-center gap-2 text-muted-foreground">
                                    <Phone className="h-4 w-4" />
                                    <a href={`tel:${customer.phoneNumber}`} className="hover:underline">{customer.phoneNumber || 'N/A'}</a>
                                </div>
                            </>
                           ) : <p>Customer not found</p>}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                             <CardTitle className="flex items-center gap-2"><Home className="h-5 w-5" />Shipping Address</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <address className="not-italic text-sm text-muted-foreground space-y-1">
                              <div className="font-semibold text-foreground">{order.shippingAddress.name}</div>
                              <span>{order.shippingAddress.address}</span><br />
                              <span>{order.shippingAddress.city}, {order.shippingAddress.zip}</span><br />
                              <span>{order.shippingAddress.country}</span>
                           </address>
                        </CardContent>
                    </Card>
                     <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Edit className="h-5 w-5" />Internal Notes</CardTitle>
                        </CardHeader>
                        <CardContent>
                           <p className="text-sm text-muted-foreground italic">Internal notes functionality is not yet implemented.</p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}


export default function Page() {
    return (
        <Suspense fallback={<AdminOrderDetailSkeleton />}>
            <AdminOrderDetailContent />
        </Suspense>
    );
}
