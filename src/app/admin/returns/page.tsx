
'use client';

import { useEffect, useState } from 'react';
import { collectionGroup, query, orderBy, onSnapshot } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import type { Return } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

function ReturnTableSkeleton() {
    return Array.from({ length: 10 }).map((_, i) => (
        <TableRow key={i}>
            <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
            <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
            <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
            <TableCell><Skeleton className="h-6 w-[80px] rounded-full" /></TableCell>
            <TableCell><Skeleton className="h-4 w-[60px] ml-auto" /></TableCell>
        </TableRow>
    ));
}

export default function AdminReturnsPage() {
    const firestore = useFirestore();
    const [returns, setReturns] = useState<Return[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!firestore) return;
        setLoading(true);

        const returnsQuery = query(collectionGroup(firestore, 'returns'), orderBy('requestedAt', 'desc'));

        const unsubscribe = onSnapshot(returnsQuery, (querySnapshot) => {
            const allReturns = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Return));
            setReturns(allReturns);
            setLoading(false);
        }, (err) => {
            console.error("Error fetching all returns:", err);
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: 'returns (collectionGroup)',
                operation: 'list',
            }));
            setLoading(false);
        });
        
        return () => unsubscribe();
    }, [firestore]);


    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">Return Requests</h1>
                <p className="text-muted-foreground">Manage all customer return requests.</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Return List</CardTitle>
                    <CardDescription>{loading ? 'Loading returns...' : `Showing ${returns.length} total return requests.`}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Request ID</TableHead>
                                <TableHead>Order ID</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Items</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                               <ReturnTableSkeleton />
                            ) : returns.length > 0 ? (
                                returns.map(ret => (
                                    <TableRow key={ret.id}>
                                        <TableCell className="font-medium">
                                            {/* Link to a future return detail page */}
                                            <span className="truncate">{ret.id}</span>
                                        </TableCell>
                                        <TableCell>
                                             <Link href={`/admin/orders/${ret.orderId}?userId=${ret.userId}`} className="hover:underline">
                                                <span className="truncate">{ret.orderId}</span>
                                            </Link>
                                        </TableCell>
                                        <TableCell>
                                            {ret.requestedAt?.toDate().toLocaleDateString()}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={ret.status === 'Approved' ? 'default' : 'secondary'}>
                                                {ret.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {ret.items.reduce((acc, item) => acc + item.quantity, 0)}
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        No return requests found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
