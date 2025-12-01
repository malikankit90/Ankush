
'use client';

import { useEffect } from 'react';
import { doc } from 'firebase/firestore';
import { useDocument } from 'react-firebase-hooks/firestore';
import { useFirestore, useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { formatCurrency } from "@/lib/utils";
import Image from "next/image";
import { Package, Rocket, House, CreditCard, Undo2, Info } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Order } from '@/lib/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from './ui/button';
import Link from 'next/link';
import { Badge } from './ui/badge';

const statusSteps = [
  { name: "Processing", icon: Package },
  { name: "Shipped", icon: Rocket },
  { name: "Delivered", icon: House },
];

export function OrderTrackingSkeleton() {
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


export default function OrderTrackingClient({ id }: { id: string }) {
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  
  // Conditionally create the reference ONLY when user and firestore are available.
  const orderRef = user && firestore ? doc(firestore, `users/${user.uid}/orders`, id) : null;
  const [orderSnapshot, loading, error] = useDocument(orderRef);
  
  useEffect(() => {
    // Redirect if authentication check is complete and there's no user.
    if (!userLoading && !user) {
        router.push('/login');
    }
  }, [user, userLoading, router]);

  // The main loading state depends on both user authentication and the document fetch.
  const isLoading = userLoading || (loading && orderRef);

  if (isLoading) {
    return <OrderTrackingSkeleton />;
  }

  // Handle document fetching errors.
  if (error) {
    console.error("Error fetching order:", error);
    return <p className="text-center text-destructive py-10">Error loading order details.</p>;
  }
  
  // Handle the case where the user is authenticated, loading is finished, but the document doesn't exist.
  if (!isLoading && !orderSnapshot?.exists()) {
    return <p className="text-center text-muted-foreground py-10">Order not found.</p>;
  }
  
  const order = orderSnapshot?.exists() ? { id: orderSnapshot.id, ...orderSnapshot.data() } as Order : null;

  // This should not be hit if the above checks are correct, but serves as a final fallback.
  if (!order) {
    return <OrderTrackingSkeleton />;
  }

  const createdAtDate = order.createdAt?.toDate ? order.createdAt.toDate() : new Date();
  const currentStatusIndex = statusSteps.findIndex(s => s.name === order.status);

  const getReturnStatusDescription = (status: Order['returnStatus']) => {
    switch (status) {
      case 'Requested':
        return 'We have received your return request and are reviewing it.';
      case 'Approved':
        return 'Your return has been approved. Please follow the instructions sent to your email to ship the items back.';
      case 'Rejected':
        return 'Your return request has been rejected. Please check your email for more details.';
      case 'Processing':
        return 'We have received your returned items and are processing your refund.';
      case 'Completed':
        return 'Your return is complete and the refund has been issued.';
      default:
        return 'There is an active return request for this order.';
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold mb-2">Order #{order.id}</h1>
          <p className="text-muted-foreground">
            Placed on {createdAtDate.toLocaleString()}
          </p>
        </div>
        {order.status === 'Delivered' && (
          <Button asChild>
              <Link href={`/orders/${order.id}/return`}>
                  <Undo2 className="mr-2 h-4 w-4" />
                  Return Items
              </Link>
          </Button>
        )}
      </div>

      <Card className="my-8">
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
              <div className="h-1 bg-primary transition-all duration-500" style={{ width: `${(currentStatusIndex / (statusSteps.length - 1)) * 100}%` }} />
            </div>
          </div>
        </CardContent>
      </Card>

      {order.returnStatus && order.returnStatus !== 'None' && (
        <Card className="my-8 bg-amber-50 border-amber-200">
           <CardHeader>
            <CardTitle className="flex items-center gap-2 text-amber-800">
              <Info className="h-5 w-5" />
              Return Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
             <Badge variant={order.returnStatus === 'Approved' ? 'default' : 'secondary'}>{order.returnStatus}</Badge>
             <p className="text-sm text-amber-700">{getReturnStatusDescription(order.returnStatus)}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Items in your order</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {order.items.map(item => (
                <div key={item.id} className="flex items-center gap-4">
                  <div className="relative h-16 w-16 rounded-md overflow-hidden bg-muted">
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
              <div className='grid grid-cols-1 gap-4'>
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
              <div className="flex justify-between text-sm">
                <span>Subtotal</span>
                <span>{formatCurrency(order.total)}</span>
              </div>
              <div className="flex justify-between text-sm">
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
