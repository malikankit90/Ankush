
'use client';

import { useCollection } from 'react-firebase-hooks/firestore';
import { collection, collectionGroup, query, orderBy, limit } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Package, Users, ShoppingBasket, Undo2, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCurrency } from '@/lib/utils';
import type { Order, User } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';

function StatCard({ title, value, icon: Icon, description, link }: { title: string, value: string | number, icon: React.ElementType, description: string, link: string }) {
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{title}</CardTitle>
                <Icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{value}</div>
                <p className="text-xs text-muted-foreground">
                    <Link href={link} className="hover:underline">{description}</Link>
                </p>
            </CardContent>
        </Card>
    );
}

function RecentOrders() {
    const firestore = useFirestore();
    const [recentOrders, loading] = useCollection(
        query(collectionGroup(firestore, 'orders'), orderBy('createdAt', 'desc'), limit(5))
    );

    const orders = recentOrders?.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));

    return (
        <Card>
            <CardHeader>
                <CardTitle>Recent Orders</CardTitle>
                <CardDescription>The last 5 orders placed across the store.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Customer</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Total</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading && Array.from({ length: 5 }).map((_, i) => (
                            <TableRow key={i}>
                                <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                <TableCell className="text-right"><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                            </TableRow>
                        ))}
                        {!loading && orders?.map(order => (
                            <TableRow key={order.id}>
                                <TableCell>
                                    <div className="font-medium">{order.shippingAddress.name}</div>
                                    <div className="hidden text-sm text-muted-foreground md:inline">
                                        Order #{order.id.substring(0, 6)}...
                                    </div>
                                </TableCell>
                                <TableCell>
                                    <Badge variant={order.status === 'Delivered' ? 'default' : 'secondary'}>{order.status}</Badge>
                                </TableCell>
                                <TableCell className="text-right">{formatCurrency(order.total)}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    )
}

function RecentUsers() {
    const firestore = useFirestore();
    // Firestore doesn't have a built-in user creation timestamp, so we'll just get some users.
    const [recentUsers, loading] = useCollection(
        query(collection(firestore, 'users'), limit(5))
    );
     const users = recentUsers?.docs.map(doc => ({ uid: doc.id, ...doc.data() } as User));

    return (
        <Card>
            <CardHeader>
                <CardTitle>New Users</CardTitle>
                <CardDescription>A few of the latest users to sign up.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                 {loading && Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4">
                        <Skeleton className="h-10 w-10 rounded-full" />
                        <div className="space-y-1">
                            <Skeleton className="h-4 w-24" />
                            <Skeleton className="h-3 w-32" />
                        </div>
                    </div>
                ))}
                {!loading && users?.map(user => (
                    <div key={user.uid} className="flex items-center gap-4">
                        <Avatar className="h-10 w-10">
                            <AvatarImage src={user.photoURL || undefined} />
                            <AvatarFallback>{user.email?.[0].toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="text-sm font-medium leading-none">{user.displayName || 'Unnamed User'}</p>
                            <p className="text-sm text-muted-foreground">{user.email}</p>
                        </div>
                    </div>
                ))}
            </CardContent>
        </Card>
    );
}


export default function AdminDashboardPage() {
  const firestore = useFirestore();
  const [productsCollection] = useCollection(collection(firestore, 'products'));
  const [usersCollection] = useCollection(collection(firestore, 'users'));
  const [ordersCollection] = useCollection(query(collectionGroup(firestore, 'orders')));
  const [returnsCollection] = useCollection(collection(firestore, 'returns'));
  
  const totalRevenue = ordersCollection?.docs.reduce((sum, doc) => sum + (doc.data().total || 0), 0) || 0;

  const stats = {
    totalRevenue,
    totalProducts: productsCollection?.docs.length || 0,
    totalUsers: usersCollection?.docs.length || 0,
    totalOrders: ordersCollection?.docs.length || 0,
    totalReturns: returnsCollection?.docs.length || 0,
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Dashboard</h1>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Total Revenue" value={formatCurrency(stats.totalRevenue)} icon={ShoppingBasket} description="All-time order revenue" link="/admin/orders" />
        <StatCard title="Total Orders" value={stats.totalOrders} icon={ShoppingBasket} description="View all orders" link="/admin/orders" />
        <StatCard title="Total Products" value={stats.totalProducts} icon={Package} description="Manage products" link="/admin/products" />
        <StatCard title="Total Users" value={stats.totalUsers} icon={Users} description="Manage users" link="/admin/users" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
            <RecentOrders />
        </div>
        <div>
            <RecentUsers />
        </div>
      </div>
    </div>
  );
}
