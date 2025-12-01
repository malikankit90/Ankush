
'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useFirestore, useUser } from '@/firebase';
import { doc, updateDoc, collection, addDoc, serverTimestamp, onSnapshot } from 'firebase/firestore';
import { OrderTrackingSkeleton } from '@/components/order-tracking-client';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import type { Order, Return } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { formatCurrency } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Image from 'next/image';
import { isEqual } from 'lodash';


const OrderItemRow = React.memo(function OrderItemRow({
  item,
  value,
  onChange,
}: {
  item: any;
  value: number;
  onChange: (v: string) => void;
}) {
  const maxReturnable = item.quantity - (item.returnedQuantity || 0);
  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 rounded-md overflow-hidden bg-muted flex items-center justify-center">
            {item.image ? (
              <Image
                src={item.image}
                alt={item.name}
                width={64}
                height={64}
                className="object-cover"
              />
            ) : (
              <div className="text-xs text-muted-foreground">No image</div>
            )}
          </div>
          <div>
            <p className="font-medium">{item.name}</p>
            <p className="text-sm text-muted-foreground">{formatCurrency(item.price)}</p>
          </div>
        </div>
      </TableCell>
      <TableCell className="text-center">{item.quantity}</TableCell>
      <TableCell className="text-center">{item.returnedQuantity || 0}</TableCell>
      <TableCell className="text-center">
        <Input
          type="number"
          min={0}
          max={maxReturnable}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="text-center"
          disabled={maxReturnable <= 0}
          placeholder="0"
        />
        {maxReturnable <= 0 && <span className="text-xs text-muted-foreground">None to return</span>}
      </TableCell>
    </TableRow>
  );
});
OrderItemRow.displayName = 'OrderItemRow';


function ReturnPageContent() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const id = params.id as string;
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();

  const [order, setOrder] = useState<Order | null>(null);
  const [orderLoading, setOrderLoading] = useState(true);
  const [orderError, setOrderError] = useState<Error | null>(null);

  const stableOrderRef = useMemo(() => {
    if (user?.uid && id && firestore) {
      return doc(firestore, `users/${user.uid}/orders`, id);
    }
    return null;
  }, [user?.uid, id, firestore]);

  useEffect(() => {
    if (!stableOrderRef) {
      if (!userLoading) {
        setOrderLoading(false);
      }
      return;
    }

    setOrderLoading(true);
    const unsubscribe = onSnapshot(
      stableOrderRef,
      (docSnap) => {
        const newOrderData = docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } as Order : null;
        
        // Deep compare to prevent re-renders on identical data
        setOrder(currentOrder => {
            if (!isEqual(currentOrder, newOrderData)) {
                return newOrderData;
            }
            return currentOrder;
        });

        setOrderLoading(false);
      },
      (err) => {
        console.error("Error fetching order:", err);
        setOrderError(err);
        setOrderLoading(false);
      }
    );

    return () => unsubscribe();
  }, [stableOrderRef, userLoading]);
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [returnQuantities, setReturnQuantities] = useState<Record<string, number>>({});

  const handleQuantityChange = useCallback((itemId: string, maxReturnable: number, value: string) => {
    const newQuantity = parseInt(value, 10) || 0;
    setReturnQuantities(prev => ({
      ...prev,
      [itemId]: Math.max(0, Math.min(newQuantity, maxReturnable))
    }));
  }, []);

  const handleSubmitReturn = async () => {
    if (!order || !user || !firestore || !stableOrderRef) return;

    setIsSubmitting(true);
    const hasItemsToReturn = Object.values(returnQuantities).some(qty => qty > 0);

    if (!hasItemsToReturn) {
      toast({
        variant: 'destructive',
        title: 'No items selected',
        description: 'Please specify a quantity for at least one item to return.',
      });
      setIsSubmitting(false);
      return;
    }

    const itemsToReturn = order.items
      .map(item => ({
        orderItemId: item.id,
        quantity: returnQuantities[item.id] || 0,
      }))
      .filter(item => item.quantity > 0);

    const returnRequestData: Omit<Return, 'id'> = {
      orderId: order.id,
      userId: user.uid,
      requestedAt: serverTimestamp(),
      status: 'Return Requested',
      items: itemsToReturn,
    };

    try {
      // For a real app, this should be a transaction.
      // 1. Create return request
      const returnsCollectionRef = collection(firestore, 'returns');
      await addDoc(returnsCollectionRef, returnRequestData);

      // 2. Update the order status and returned quantities
      const updatedItems = order.items.map(item => {
        const returnedItem = itemsToReturn.find(r => r.orderItemId === item.id);
        if (returnedItem) {
          return {
            ...item,
            returnedQuantity: (item.returnedQuantity || 0) + returnedItem.quantity,
          };
        }
        return item;
      });

      await updateDoc(stableOrderRef, { returnStatus: 'Return Requested', items: updatedItems });

      toast({
        title: 'Return Request Submitted',
        description: 'Your request has been sent for processing.',
      });
      router.push(`/orders/${id}`);
    } catch (e: any) {
      console.error('Error submitting return:', e);
      if (e instanceof FirestorePermissionError) {
        errorEmitter.emit('permission-error', e);
      } else {
        const permissionError = new FirestorePermissionError({
          path: 'returns',
          operation: 'create',
          requestResourceData: returnRequestData,
        });
        errorEmitter.emit('permission-error', permissionError);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (userLoading || orderLoading) {
    return <OrderTrackingSkeleton />;
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <p>Please log in to view this page.</p>
        <Button asChild className="mt-4"><Link href="/login">Login</Link></Button>
      </div>
    );
  }

  if (orderError || !order) {
    return <p className="text-center py-10">Could not load order details.</p>;
  }

  if (order.status !== 'Delivered' && order.returnStatus !== 'Return Requested') {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle>Return Not Available</CardTitle>
          </CardHeader>
          <CardContent>
            <p>This order is not eligible for returns. Items can only be returned after they have been delivered.</p>
            <Button asChild className="mt-4"><Link href={`/orders/${id}`}>Back to Order Details</Link></Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Request a Return</CardTitle>
            <CardDescription>Select items from order #{order.id} to return.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead className="text-center">Quantity Ordered</TableHead>
                  <TableHead className="text-center">Quantity Returned</TableHead>
                  <TableHead className="text-center w-[120px]">Return Quantity</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {order.items.map(item => (
                  <OrderItemRow
                    key={item.id}
                    item={item}
                    value={returnQuantities[item.id] || 0}
                    onChange={(v) => handleQuantityChange(item.id, item.quantity - (item.returnedQuantity || 0), v)}
                  />
                ))}
              </TableBody>
            </Table>
          </CardContent>
          <CardFooter className="flex justify-end gap-2">
            <Button variant="outline" asChild><Link href={`/orders/${id}`}>Cancel</Link></Button>
            <Button onClick={handleSubmitReturn} disabled={isSubmitting}>
              {isSubmitting ? 'Submitting...' : 'Submit Return Request'}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}


export default function ReturnOrderPage() {
    return (
        <Suspense fallback={<OrderTrackingSkeleton />}>
            <ReturnPageContent />
        </Suspense>
    );
}
