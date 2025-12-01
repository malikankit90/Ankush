
'use client';

import { Suspense, useMemo, useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useFirestore, useUser } from '@/firebase';
import { doc, getDoc, updateDoc, runTransaction } from 'firebase/firestore';
import { useDocument } from 'react-firebase-hooks/firestore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import type { Order, User, Return } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { formatCurrency } from '@/lib/utils';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, CheckCircle, ExternalLink, User as UserIcon, XCircle } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';


function AdminReturnDetailSkeleton() {
    return (
        <div className="space-y-6">
            <Skeleton className="h-8 w-1/3" />
             <div className="flex flex-col lg:flex-row gap-8 items-start">
                <div className="flex-1 w-full space-y-8">
                    <Card>
                        <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
                        <CardContent><Skeleton className="h-40 w-full" /></CardContent>
                    </Card>
                </div>
                <div className="w-full lg:w-1/3 space-y-8">
                    <Card>
                        <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
                        <CardContent><Skeleton className="h-32 w-full" /></CardContent>
                    </Card>
                </div>
             </div>
        </div>
    );
}

function AdminReturnDetailContent() {
    const params = useParams();
    const returnId = params.id as string;
    
    const firestore = useFirestore();
    const router = useRouter();
    const { toast } = useToast();

    const returnRef = useMemo(() => {
        if (!returnId || !firestore) return undefined;
        return doc(firestore, `returns`, returnId);
    }, [returnId, firestore]);

    const [returnSnapshot, returnLoading, returnError] = useDocument(returnRef);
    const [customer, setCustomer] = useState<User | null>(null);
    const [order, setOrder] = useState<Order | null>(null);
    const [dataLoading, setDataLoading] = useState(true);

    const returnData = useMemo(() => {
        if (!returnSnapshot?.exists()) return null;
        return { id: returnSnapshot.id, ...returnSnapshot.data() } as Return;
    }, [returnSnapshot]);

    useEffect(() => {
        const fetchAssociatedData = async () => {
            if (!returnData || !firestore) return;
            
            setDataLoading(true);
            
            // Fetch Customer
            const userRef = doc(firestore, 'users', returnData.userId);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
                setCustomer({ uid: userSnap.id, ...userSnap.data() } as User);
            }

            // Fetch Order
            const orderRef = doc(firestore, `users/${returnData.userId}/orders`, returnData.orderId);
            const orderSnap = await getDoc(orderRef);
             if (orderSnap.exists()) {
                setOrder({ id: orderSnap.id, ...orderSnap.data() } as Order);
            }
            
            setDataLoading(false);
        };
        fetchAssociatedData();
    }, [returnData, firestore]);

    const handleUpdateStatus = async (newStatus: 'Approved' | 'Rejected') => {
        if (!returnRef || !firestore || !returnData) return;

        const orderRef = doc(firestore, `users/${returnData.userId}/orders`, returnData.orderId);

        try {
            await runTransaction(firestore, async (transaction) => {
                // 1. Update the return request status
                transaction.update(returnRef, { status: newStatus });

                // 2. If approved, update the corresponding order's return status
                if (newStatus === 'Approved') {
                    transaction.update(orderRef, { returnStatus: 'Approved' });
                } else if (newStatus === 'Rejected') {
                    // Optional: You could also revert the order status if needed,
                    // but for now, we'll just update the returnStatus.
                    transaction.update(orderRef, { returnStatus: 'Rejected' });
                }
            });

            toast({
                title: 'Return Status Updated',
                description: `The request has been ${newStatus.toLowerCase()}. The customer will see this change on their order.`,
            });
        } catch (e) {
            console.error('Failed to update return status transactionally', e);
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: returnRef.path, // or a more generic path
                operation: 'update',
                requestResourceData: { status: newStatus },
            }));
        }
    }
    
    const loading = returnLoading || dataLoading;

    if (loading) {
        return <AdminReturnDetailSkeleton />;
    }

    if (!returnData) {
        return (
             <div className="text-center py-10">
                <p>Return request not found.</p>
                <Button variant="link" asChild><Link href="/admin/returns">Go back to requests</Link></Button>
             </div>
        )
    }

    const requestedAtDate = returnData.requestedAt?.toDate ? returnData.requestedAt.toDate() : new Date();

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold">Return Request Details</h1>
                    <div className="flex items-center text-sm text-muted-foreground gap-2">
                        <span>ID: {returnData.id}</span>
                    </div>
                     <p className="text-sm text-muted-foreground">
                        Requested on {requestedAtDate.toLocaleString()}
                    </p>
                </div>
                 <Button variant="outline" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back to Requests
                </Button>
            </div>
            
             <div className="flex flex-col-reverse lg:flex-row gap-8 items-start">
                <div className="flex-1 w-full space-y-8">
                     <Card>
                        <CardHeader>
                            <CardTitle>Items to Return</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Product</TableHead>
                                        <TableHead>SKU</TableHead>
                                        <TableHead className="text-center">Qty to Return</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {returnData.items.map(returnItem => {
                                        const orderItem = order?.items.find(oi => oi.id === returnItem.orderItemId);
                                        return (
                                            <TableRow key={returnItem.orderItemId}>
                                                <TableCell>
                                                    <div className="font-medium">{orderItem?.name || 'N/A'}</div>
                                                    <div className="text-xs text-muted-foreground">{orderItem?.variant}</div>
                                                </TableCell>
                                                <TableCell>{orderItem?.sku || 'N/A'}</TableCell>
                                                <TableCell className="text-center font-bold">{returnItem.quantity}</TableCell>
                                            </TableRow>
                                        )
                                    })}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>

                <div className="w-full lg:w-1/3 space-y-8">
                     <Card>
                        <CardHeader>
                            <CardTitle>Request Status</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                           <Badge variant={returnData.status === 'Approved' ? 'default' : returnData.status === 'Rejected' ? 'destructive' : 'secondary'}>
                                {returnData.status}
                           </Badge>
                           <p className="text-sm text-muted-foreground">
                             Update the status of this return request. The customer will be notified.
                           </p>
                        </CardContent>
                        <CardFooter className="flex gap-2">
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button variant="destructive" disabled={returnData.status === 'Rejected'}>
                                        <XCircle className="mr-2 h-4 w-4"/> Reject
                                    </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader><AlertDialogTitle>Reject Return?</AlertDialogTitle></AlertDialogHeader>
                                    <AlertDialogDescription>Are you sure you want to reject this return request? This action cannot be undone.</AlertDialogDescription>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleUpdateStatus('Rejected')}>Confirm Rejection</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                    <Button disabled={returnData.status === 'Approved'}>
                                        <CheckCircle className="mr-2 h-4 w-4" /> Approve
                                    </Button>
                                </AlertDialogTrigger>
                                 <AlertDialogContent>
                                    <AlertDialogHeader><AlertDialogTitle>Approve Return?</AlertDialogTitle></AlertDialogHeader>
                                    <AlertDialogDescription>Approving this request will notify the customer to proceed with shipping the items back. Are you sure?</AlertDialogDescription>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => handleUpdateStatus('Approved')}>Confirm Approval</AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </CardFooter>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><UserIcon className="h-5 w-5" />Customer Details</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                           {customer ? (
                            <>
                                <p className="font-bold">{customer.displayName || 'N/A'}</p>
                                <p className="text-muted-foreground">{customer.email}</p>
                                <Button size="sm" variant="outline" asChild>
                                    <Link href={`/admin/users/${customer.uid}`} target="_blank">View Customer <ExternalLink className="ml-2 h-3 w-3"/></Link>
                                </Button>
                            </>
                           ) : <p>Customer not found</p>}
                        </CardContent>
                    </Card>

                     <Card>
                        <CardHeader>
                             <CardTitle>Original Order</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-sm text-muted-foreground">Order ID:</p>
                            <p className="font-mono text-sm mb-4">{returnData.orderId}</p>
                            <Button size="sm" variant="secondary" asChild>
                               <Link href={`/admin/orders/${returnData.orderId}?userId=${returnData.userId}`} target="_blank">View Order <ExternalLink className="ml-2 h-3 w-3"/></Link>
                            </Button>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}

export default function Page() {
    return (
        <Suspense fallback={<AdminReturnDetailSkeleton />}>
            <AdminReturnDetailContent />
        </Suspense>
    );
}
