
'use client';

import { useCollection } from 'react-firebase-hooks/firestore';
import { collection, collectionGroup, query } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, Users, DollarSign, Tags, ShoppingBasket, Undo2 } from 'lucide-react';
import Link from 'next/link';

export default function AdminDashboardPage() {
  const firestore = useFirestore();
  const [productsCollection] = useCollection(collection(firestore, 'products'));
  const [usersCollection] = useCollection(collection(firestore, 'users'));
  const [ordersCollection] = useCollection(query(collectionGroup(firestore, 'orders')));
  const [returnsCollection] = useCollection(query(collectionGroup(firestore, 'returns')));
  const [categoriesCollection] = useCollection(collection(firestore, 'categories'));

  const stats = {
    totalProducts: productsCollection?.docs.length || 0,
    totalUsers: usersCollection?.docs.length || 0,
    totalOrders: ordersCollection?.docs.length || 0,
    totalReturns: returnsCollection?.docs.length || 0,
    totalAttributes: categoriesCollection?.docs.length || 0,
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Admin Dashboard</h1>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalProducts}</div>
            <p className="text-xs text-muted-foreground">
              <Link href="/admin/products" className="hover:underline">View products</Link>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Product Attributes</CardTitle>
            <Tags className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalAttributes}</div>
            <p className="text-xs text-muted-foreground">
              <Link href="/admin/attributes" className="hover:underline">Manage attributes</Link>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalUsers}</div>
            <p className="text-xs text-muted-foreground">
               <Link href="/admin/users" className="hover:underline">Manage users</Link>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingBasket className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalOrders}</div>
             <p className="text-xs text-muted-foreground">
              <Link href="/admin/orders" className="hover:underline">View all orders</Link>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Return Requests</CardTitle>
            <Undo2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalReturns}</div>
            <p className="text-xs text-muted-foreground">
              <Link href="/admin/returns" className="hover:underline">Manage returns</Link>
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Welcome to your Admin Panel</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            This is the starting point for managing your e-commerce store. You can use the sidebar to navigate between different admin sections.
            Currently, you can manage your products, users, and orders. More features like analytics are planned for the future.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
