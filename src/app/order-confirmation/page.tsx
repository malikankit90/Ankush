
'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle } from "lucide-react";
import Link from "next/link";
import { Skeleton } from '@/components/ui/skeleton';

function OrderConfirmationContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');

  return (
    <div className="container mx-auto px-4 py-12 flex justify-center">
      <Card className="w-full max-w-lg text-center">
        <CardHeader>
          <div className="mx-auto bg-green-100 rounded-full h-16 w-16 flex items-center justify-center">
            <CheckCircle className="h-10 w-10 text-green-600" />
          </div>
          <CardTitle className="mt-4 text-2xl">Thank you for your order!</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground">
            We've received your order and will start processing it right away. An email confirmation has been sent to you.
          </p>
          {orderId ? (
            <p className="font-semibold text-lg">
              Order ID: <span className="font-mono text-base bg-muted px-2 py-1 rounded-md">{orderId}</span>
            </p>
          ) : (
             <div className="flex justify-center">
                <Skeleton className="h-8 w-60" />
             </div>
          )}
          <div className="flex gap-4 justify-center pt-4">
            <Button asChild disabled={!orderId}>
              <Link href={orderId ? `/orders/${orderId}` : '#'}>Track Your Order</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/products">Continue Shopping</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function OrderConfirmationPage() {
  return (
    <Suspense fallback={<OrderConfirmationContent />}>
      <OrderConfirmationContent />
    </Suspense>
  )
}
