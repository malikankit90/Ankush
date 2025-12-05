'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Form, FormControl, FormField } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useFirestore } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import type { Order, OrderStatus } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

const orderStatusSchema = z.object({
  status: z.enum(['Confirmed', 'Processing', 'Packed', 'Shipped', 'In-Transit', 'Delivered', 'Cancelled']),
});

type OrderStatusFormValues = z.infer<typeof orderStatusSchema>;

interface OrderStatusFormProps {
  order: Order;
  userId: string;
}

export function OrderStatusForm({ order, userId }: OrderStatusFormProps) {
  const { toast } = useToast();
  const firestore = useFirestore();

  const form = useForm<OrderStatusFormValues>({
    resolver: zodResolver(orderStatusSchema),
    defaultValues: {
      status: order.status,
    },
  });

  const onSubmit = async (values: OrderStatusFormValues) => {
    if (!firestore || !userId) return;
    const orderRef = doc(firestore, `users/${userId}/orders`, order.id);
    try {
      await updateDoc(orderRef, { status: values.status });
      toast({ title: "Order status updated!" });
    } catch (e) {
      console.error("Failed to update order status:", e);
      const permissionError = new FirestorePermissionError({
        path: orderRef.path,
        operation: 'update',
        requestResourceData: { status: values.status },
      });
      errorEmitter.emit('permission-error', permissionError);
    }
  };
  
  const orderStatuses: OrderStatus[] = ['Confirmed', 'Processing', 'Packed', 'Shipped', 'In-Transit', 'Delivered', 'Cancelled'];

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-center gap-2">
         <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
                <Select onValueChange={(value) => {
                    field.onChange(value as OrderStatus);
                    form.handleSubmit(onSubmit)();
                }} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger className="w-[150px]">
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {orderStatuses.map(status => (
                       <SelectItem key={status} value={status}>{status}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
            )}
          />
      </form>
    </Form>
  )
}
