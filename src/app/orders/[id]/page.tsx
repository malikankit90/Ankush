

'use client';

import { Suspense, useEffect } from 'react';
import { doc } from 'firebase/firestore';
import { useDocument } from 'react-firebase-hooks/firestore';
import { useFirestore, useUser } from '@/firebase';
import { notFound, useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";
import Image from "next/image";
import { Package, Rocket, House, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Order } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';

const statusSteps = [
  { name: "Processing", icon: Package },
  { name: "Shipped", icon: Rocket },
  { name: "Delivered", icon: House },
];

function OrderTrackingPage({ id }: { id: string }) {
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  
  const orderRef = user && firestore ? doc(firestore, `users/${user.uid}/orders`, id) : null;
  const [orderSnapshot, loading, error] = useDocument(orderRef);
  
  useEffect(() => {
    if (!userLoading && !user) {
        router.push('/login');
    }
  }, [user, userLoading, router]);

  if (userLoading || loading) {
    return <OrderTrackingSkeleton />;
  }

  if (error) {
    console.error(error);
    return <p className="text-center text-destructive">Error loading order details.</p>;
  }

  if (!orderSnapshot?.exists()) {
    // This check ensures we only show "not found" after loading is complete and the doc doesn't exist.
    if (!loading) {
      notFound();
    }
    // Render skeleton while initial checks are happening.
    return <OrderTrackingSkeleton />;
  }
  
  const order = { id: orderSnapshot.id, ...orderSnapshot.data() } as Order;
  const currentStatusIndex = statusSteps.findIndex(s => s.name === order.status);

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-2">Order #{order.id}</h1>
      <p className="text-muted-foreground mb-6">
        Placed on {order.createdAt ? new Date(order.createdAt.toDate()).toLocaleString() : 'N/A'}
      </p>

      <Card className="mb-8">
        <CardHeader>
          <CardTitle>Order Status</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative flex justify-between items-center">
            {statusSteps.map((step, index) => (
              <div key={step.name} className="z-10 flex flex-col items-center">
                <div className={cn(
                  "h-12 w-12 rounded-full flex items-center justify-center border-2",
                  index <= currentStatusIndex ? "bg-primary border-primary text-primary-foreground" : "bg-muted border-border text-muted-foreground"
                )}>
                  <step.icon className="h-6 w-6" />
                </div>
                <p className={cn("mt-2 text-sm font-medium", index <= currentStatusIndex ? "text-foreground" : "text-muted-foreground")}>{step.name}</p>
              </div>
            ))}
            <div className="absolute top-6 left-0 right-0 h-1 bg-border">
              <div className="h-1 bg-primary" style={{ width: `${(currentStatusIndex / (statusSteps.length - 1)) * 100}%` }} />
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Items in your order</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {order.items.map(item => (
                <div key={item.id} className="flex items-center gap-4">
                  <div className="relative h-16 w-16 rounded-md overflow-hidden">
                    {item.image && <Image src={item.image} alt={item.name} fill className="object-cover" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                  </div>
                  <p>{formatCurrency(item.price * item.quantity)}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className='grid grid-cols-2 gap-4'>
                 <div>
                    <h3 className="font-semibold">Shipping Address</h3>
                    <address className="not-italic text-sm text-muted-foreground">
                      {order.shippingAddress.name}<br />
                      {order.shippingAddress.address}<br />
                      {order.shippingAddress.city}, {order.shippingAddress.zip}<br />
                      {order.shippingAddress.country}
                    </address>
                 </div>
                  <div>
                    <h3 className="font-semibold">Payment Method</h3>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CreditCard className="h-4 w-4" />
                        <span>{order.paymentMethod.charAt(0).toUpperCase() + order.paymentMethod.slice(1)}</span>
                    </div>
                  </div>
              </div>
              <Separator />
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>Free</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold text-lg">
                <span>Total</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}


function OrderTrackingSkeleton() {
  return (
    <div className="container mx-auto px-4 py-8">
      <Skeleton className="h-10 w-1/3 mb-2" />
      <Skeleton className="h-4 w-1/4 mb-6" />

      <Card className="mb-8">
        <CardHeader>
          <CardTitle><Skeleton className="h-6 w-1/4" /></CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center">
            <Skeleton className="h-20 w-20 rounded-full" />
            <Skeleton className="h-20 w-20 rounded-full" />
            <Skeleton className="h-20 w-20 rounded-full" />
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle><Skeleton className="h-6 w-1/3" /></CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-4"><Skeleton className="h-16 w-16" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-1/4" /></div><Skeleton className="h-6 w-1/4" /></div>
              <div className="flex items-center gap-4"><Skeleton className="h-16 w-16" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-1/4" /></div><Skeleton className="h-6 w-1/4" /></div>
            </CardContent>
          </Card>
        </div>
        <div>
          <Card>
            <CardHeader>
              <CardTitle><Skeleton className="h-6 w-1/2" /></CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-5 w-1/3 mb-2" />
              <div className="space-y-1"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-3/4" /></div>
              <Separator />
              <div className="flex justify-between"><Skeleton className="h-4 w-1/4" /><Skeleton className="h-4 w-1/4" /></div>
              <div className="flex justify-between"><Skeleton className="h-4 w-1/4" /><Skeleton className="h-4 w-1/4" /></div>
              <Separator />
              <div className="flex justify-between"><Skeleton className="h-6 w-1/3" /><Skeleton className="h-6 w-1/3" /></div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// Default export with Suspense
export default function Page({ params }: { params: { id: string } }) {
  return (
    <Suspense fallback={<OrderTrackingSkeleton />}>
      <OrderTrackingPage id={params.id} />
    </Suspense>
  )
}
