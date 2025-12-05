
'use client';

import { useEffect, useState } from 'react';
import { collectionGroup, query, orderBy, onSnapshot, getDocs, collection, limit, startAfter, endBefore, DocumentData } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { formatCurrency } from '@/lib/utils';
import type { Order, User, OrderStatus } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { OrderStatusForm } from '@/components/admin/order-status-form';
import { Button } from '@/components/ui/button';

const ORDERS_PER_PAGE = 10;

function OrderTableSkeleton() {
    return Array.from({ length: ORDERS_PER_PAGE }).map((_, i) => (
        <TableRow key={i}>
            <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
            <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
            <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
            <TableCell><Skeleton className="h-6 w-[80px] rounded-full" /></TableCell>
            <TableCell><Skeleton className="h-10 w-[150px]" /></TableCell>
            <TableCell className="text-right"><Skeleton className="h-4 w-[60px] ml-auto" /></TableCell>
        </TableRow>
    ));
}

export default function AdminOrdersPage() {
    const firestore = useFirestore();
    const [orders, setOrders] = useState<Order[]>([]);
    const [users, setUsers] = useState<Record<string, User>>({});
    const [loading, setLoading] = useState(true);
    
    const [currentPage, setCurrentPage] = useState(1);
    const [lastVisible, setLastVisible] = useState<DocumentData | null>(null);
    const [firstVisible, setFirstVisible] = useState<DocumentData | null>(null);
    const [isNextPageAvailable, setIsNextPageAvailable] = useState(true);


    useEffect(() => {
        if (!firestore) return;
        setLoading(true);

        const fetchUsers = async () => {
          const usersCollection = collection(firestore, 'users');
          const userSnapshot = await getDocs(usersCollection);
          const usersData: Record<string, User> = {};
          userSnapshot.forEach(doc => {
            usersData[doc.id] = { uid: doc.id, ...doc.data() } as User;
          });
          setUsers(usersData);
        };
        
        fetchUsers();

        const ordersQuery = query(
            collectionGroup(firestore, 'orders'), 
            orderBy('createdAt', 'desc'),
            limit(ORDERS_PER_PAGE + 1) // Fetch one extra to check if there's a next page
        );

        const unsubscribe = onSnapshot(ordersQuery, (querySnapshot) => {
            const allOrders = querySnapshot.docs.map(doc => {
                const data = doc.data();
                return { 
                    id: doc.id,
                    userId: data.userId,
                     ...data 
                } as Order;
            });

            const hasNext = allOrders.length > ORDERS_PER_PAGE;
            setIsNextPageAvailable(hasNext);
            
            setOrders(allOrders.slice(0, ORDERS_PER_PAGE));
            setLastVisible(querySnapshot.docs[querySnapshot.docs.length - (hasNext ? 2 : 1)] ?? null);
            setFirstVisible(querySnapshot.docs[0] ?? null);
            setLoading(false);
        }, (err) => {
            console.error("Error fetching all orders:", err);
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: 'orders (collectionGroup)',
                operation: 'list',
            }));
            setLoading(false);
        });
        
        return () => unsubscribe();
    }, [firestore]);
    
    const fetchPage = (direction: 'next' | 'prev') => {
        if (!firestore) return;
        setLoading(true);

        let q;
        if (direction === 'next' && lastVisible) {
            q = query(
                collectionGroup(firestore, 'orders'), 
                orderBy('createdAt', 'desc'),
                startAfter(lastVisible),
                limit(ORDERS_PER_PAGE + 1)
            );
        } else {
             // For 'prev', Firestore doesn't have a simple "previous" query.
             // This basic pagination doesn't support going back efficiently with dynamic data.
             // We will reset to the first page for simplicity.
             console.warn("Efficient previous page is not supported in this simple pagination. Resetting to page 1.");
             setCurrentPage(1);
             // Re-run the initial query
             q = query(
                collectionGroup(firestore, 'orders'), 
                orderBy('createdAt', 'desc'),
                limit(ORDERS_PER_PAGE + 1)
             );
        }

        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            const newOrders = querySnapshot.docs.map(doc => ({ id: doc.id, userId: doc.data().userId, ...doc.data() } as Order));
            
            if (newOrders.length > 0) {
                 const hasNext = newOrders.length > ORDERS_PER_PAGE;
                 setIsNextPageAvailable(hasNext);
                
                setOrders(newOrders.slice(0, ORDERS_PER_PAGE));
                setLastVisible(querySnapshot.docs[querySnapshot.docs.length - (hasNext ? 2 : 1)] ?? null);
                setFirstVisible(querySnapshot.docs[0] ?? null);

                if (direction === 'next') {
                    setCurrentPage(prev => prev + 1);
                }
            } else {
                setIsNextPageAvailable(false);
            }
            setLoading(false);
        }, (err) => {
            console.error("Error fetching next page of orders:", err);
            setLoading(false);
        });

        // We only need one snapshot
        setTimeout(() => unsubscribe(), 5000);
    }


    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">All Orders</h1>
                <p className="text-muted-foreground">A complete list of all orders from all customers.</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Order List</CardTitle>
                    <CardDescription>{loading ? 'Loading orders...' : `Showing page ${currentPage}.`}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Order ID</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Customer</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Update Status</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                               <OrderTableSkeleton />
                            ) : orders.length > 0 ? (
                                orders.map(order => {
                                    const customer = users[order.userId];
                                    const customerName = order.shippingAddress?.name || customer?.displayName || order.userId;
                                    const customerEmail = customer?.email || 'N/A';

                                    return (
                                    <TableRow key={order.id}>
                                        <TableCell className="font-medium">
                                             <Link href={`/admin/orders/${order.id}?userId=${order.userId}`} className="hover:underline">
                                                <span className="truncate">{order.id}</span>
                                            </Link>
                                        </TableCell>
                                        <TableCell>
                                            {order.createdAt?.toDate().toLocaleDateString()}
                                        </TableCell>
                                        <TableCell>
                                             <Link href={`/admin/users/${order.userId}`} className="hover:underline">
                                                {customerName} / {customerEmail}
                                            </Link>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={order.status === 'Delivered' ? 'default' : 'secondary'}>
                                                {order.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell>
                                            {order.userId && <OrderStatusForm order={order} userId={order.userId} />}
                                        </TableCell>
                                        <TableCell className="text-right">
                                            {formatCurrency(order.total)}
                                        </TableCell>
                                    </TableRow>
                                )})
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-24 text-center">
                                        No orders found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
                 <CardContent>
                    <div className="flex justify-between items-center">
                        <Button
                            variant="outline"
                            onClick={() => {
                                 setCurrentPage(1);
                                 fetchPage('prev');
                            }}
                            disabled={currentPage === 1 || loading}
                        >
                            Previous
                        </Button>
                        <span className="text-sm text-muted-foreground">Page {currentPage}</span>
                        <Button
                            variant="outline"
                            onClick={() => fetchPage('next')}
                            disabled={!isNextPageAvailable || loading}
                        >
                            Next
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
