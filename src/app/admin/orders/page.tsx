
'use client';

import { useEffect, useState } from 'react';
import { collectionGroup, query, orderBy, onSnapshot, doc, updateDoc, getDocs, collection } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { formatCurrency } from '@/lib/utils';
import type { Order, User } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Button } from '@/components/ui/button';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormControl, FormField } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';

const orderStatusSchema = z.object({
  status: z.enum(['Processing', 'Shipped', 'Delivered', 'Cancelled', 'Partially Returned']),
});

type OrderStatusFormValues = z.infer<typeof orderStatusSchema>;

function OrderStatusForm({ order }: { order: Order }) {
  const { toast } = useToast();
  const firestore = useFirestore();

  const form = useForm<OrderStatusFormValues>({
    resolver: zodResolver(orderStatusSchema),
    defaultValues: {
      status: order.status,
    },
  });

  const onSubmit = async (values: OrderStatusFormValues) => {
    if (!firestore || !order.userId) return;
    const orderRef = doc(firestore, `users/${order.userId}/orders`, order.id);
    try {
      await updateDoc(orderRef, { status: values.status });
      toast({ title: "Order status updated!" });
    } catch (e) {
      console.error("Failed to update order status:", e);
      const permissionError = new FirestorePermissionError({
        path: orderRef.path,
        operation: 'update',
        requestResourceData: values,
      });
      errorEmitter.emit('permission-error', permissionError);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-center gap-2">
         <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
                <Select onValueChange={(value) => {
                    field.onChange(value);
                    form.handleSubmit(onSubmit)();
                }} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="w-[150px]">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="Processing">Processing</SelectItem>
                    <SelectItem value="Shipped">Shipped</SelectItem>
                    <SelectItem value="Delivered">Delivered</SelectItem>
                    <SelectItem value="Cancelled">Cancelled</SelectItem>
                    <SelectItem value="Partially Returned">Partially Returned</SelectItem>
                  </SelectContent>
                </Select>
            )}
          />
      </form>
    </Form>
  )
}

function OrderTableSkeleton() {
    return Array.from({ length: 10 }).map((_, i) => (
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

    useEffect(() => {
        if (!firestore) return;
        setLoading(true);

        // Fetch all users to map their emails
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

        const ordersQuery = query(collectionGroup(firestore, 'orders'), orderBy('createdAt', 'desc'));

        const unsubscribe = onSnapshot(ordersQuery, (querySnapshot) => {
            const allOrders = querySnapshot.docs.map(doc => {
                const data = doc.data();
                return { 
                    id: doc.id,
                    userId: data.userId,
                     ...data 
                } as Order;
            });
            setOrders(allOrders);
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


    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">All Orders</h1>
                <p className="text-muted-foreground">A complete list of all orders from all customers.</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Order List</CardTitle>
                    <CardDescription>{loading ? 'Loading orders...' : `Showing ${orders.length} total orders.`}</CardDescription>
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
                                            {order.userId && <OrderStatusForm order={order} />}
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
            </Card>
        </div>
    )
}
