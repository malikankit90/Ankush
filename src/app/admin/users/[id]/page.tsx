
'use client';

import { useFirestore, useUser as useAuthUser } from "@/firebase";
import { collection, doc, updateDoc } from "firebase/firestore";
import { useDocument, useCollection } from "react-firebase-hooks/firestore";
import type { User, Order, Address } from "@/lib/types";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { useParams, useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";
import { useEffect } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatCurrency } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Separator } from "@/components/ui/separator";

const userFormSchema = z.object({
  displayName: z.string().min(2, "Display name is required."),
  phoneNumber: z.string().optional(),
  loyalty_points: z.coerce.number().min(0).optional(),
  role: z.enum(["admin", "customer"]),
});

const orderStatusSchema = z.object({
  status: z.enum(['Processing', 'Shipped', 'Delivered', 'Cancelled', 'Partially Returned']),
});

type UserFormValues = z.infer<typeof userFormSchema>;
type OrderStatusFormValues = z.infer<typeof orderStatusSchema>;

function UserEditSkeleton() {
    return (
        <div className="space-y-6">
            <Skeleton className="h-8 w-1/4" />
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                  <Card>
                      <CardHeader>
                          <Skeleton className="h-8 w-1/2" />
                          <Skeleton className="h-4 w-1/4" />
                      </CardHeader>
                      <CardContent className="space-y-6">
                          <div className="flex items-center gap-4">
                              <Skeleton className="h-20 w-20 rounded-full" />
                              <div className="space-y-2">
                                 <Skeleton className="h-6 w-48" />
                                 <Skeleton className="h-4 w-64" />
                              </div>
                          </div>
                          <div className="space-y-2">
                              <Skeleton className="h-4 w-24" />
                              <Skeleton className="h-10 w-full" />
                          </div>
                           <div className="flex justify-end">
                               <Skeleton className="h-10 w-32" />
                           </div>
                      </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                       <Skeleton className="h-8 w-1/3" />
                    </CardHeader>
                    <CardContent>
                        <Skeleton className="h-40 w-full" />
                    </CardContent>
                  </Card>
              </div>
              <div className="space-y-6">
                  <Card>
                      <CardHeader>
                          <Skeleton className="h-8 w-1/3" />
                      </CardHeader>
                      <CardContent>
                          <Skeleton className="h-24 w-full" />
                      </CardContent>
                  </Card>
              </div>
            </div>
        </div>
    );
}

function OrderStatusForm({ order, userId }: { order: Order, userId: string }) {
  const { toast } = useToast();
  const firestore = useFirestore();

  const form = useForm<OrderStatusFormValues>({
    resolver: zodResolver(orderStatusSchema),
    defaultValues: {
      status: order.status,
    },
  });

  const onSubmit = async (values: OrderStatusFormValues) => {
    if (!firestore) return;
    const orderRef = doc(firestore, `users/${userId}/orders`, order.id);
    try {
      await updateDoc(orderRef, { status: values.status });
      toast({ title: "Order status updated!" });
    } catch (e) {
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
                <Select onValueChange={field.onChange} defaultValue={field.value}>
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
        <Button type="submit" size="sm" disabled={form.formState.isSubmitting}>Save</Button>
      </form>
    </Form>
  )
}


export default function EditUserPage() {
    const params = useParams();
    const router = useRouter();
    const { toast } = useToast();
    const id = params.id as string;
    const firestore = useFirestore();
    const userRef = doc(firestore, 'users', id);
    
    const [userDoc, loading, error] = useDocument(userRef);
    const [ordersCollection, ordersLoading] = useCollection(collection(firestore, 'users', id, 'orders'));
    
    const user = userDoc?.exists() ? { uid: userDoc.id, ...userDoc.data() } as User : null;
    const orders = ordersCollection?.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order)) || [];

    const form = useForm<UserFormValues>({
        resolver: zodResolver(userFormSchema),
        defaultValues: {
          displayName: '',
          phoneNumber: '',
          loyalty_points: 0,
          role: 'customer'
        }
    });

     useEffect(() => {
        if (user) {
            form.reset({
                displayName: user.displayName ?? '',
                phoneNumber: user.phoneNumber ?? '',
                loyalty_points: user.loyalty_points ?? 0,
                role: user.role,
            });
        }
    }, [user?.uid, user?.displayName, user?.phoneNumber, user?.loyalty_points, user?.role, form]);


    if (loading) {
        return <UserEditSkeleton />;
    }

    if (error) {
        return <p className="text-destructive">Error loading user: {error.message}</p>;
    }

    if (!user) {
        return <p>User not found.</p>;
    }
    
    const onSubmit = async (values: UserFormValues) => {
        try {
            await updateDoc(userRef, {
                ...values,
            });
            toast({ title: "User updated successfully!" });
        } catch (e) {
            console.error("Failed to update user:", e);
             const permissionError = new FirestorePermissionError({
                path: userRef.path,
                operation: 'update',
                requestResourceData: values,
            });
            errorEmitter.emit('permission-error', permissionError);
        }
    }

    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">User Details</h1>
            <p className="text-muted-foreground">{user.email}</p>
          </div>
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Back to Users
          </Button>
        </div>

        <div className="grid lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2 space-y-8">
            <Card>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)}>
                  <CardHeader>
                    <div className="flex items-center gap-4">
                      <Avatar className="h-20 w-20">
                        <AvatarImage src={user.photoURL ?? undefined} alt={user.displayName ?? ''} />
                        <AvatarFallback>{user.email?.[0].toUpperCase()}</AvatarFallback>
                      </Avatar>
                      <div>
                        <CardTitle>Edit Profile</CardTitle>
                        <CardDescription>Update user information and role.</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="grid md:grid-cols-2 gap-6">
                       <FormField
                          control={form.control}
                          name="displayName"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Display Name</FormLabel>
                              <FormControl><Input {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                         <FormField
                          control={form.control}
                          name="phoneNumber"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Phone Number</FormLabel>
                              <FormControl><Input {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                    </div>
                     <div className="grid md:grid-cols-2 gap-6">
                        <FormField
                          control={form.control}
                          name="loyalty_points"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Loyalty Points</FormLabel>
                              <FormControl><Input type="number" {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="role"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Role</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select a role" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="customer">Customer</SelectItem>
                                  <SelectItem value="admin">Admin</SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                     </div>
                      <div className="space-y-2">
                          <Label htmlFor="uid">User ID</Label>
                          <Input id="uid" value={user.uid} readOnly disabled />
                      </div>
                  </CardContent>
                  <CardFooter className="justify-end">
                     <Button type="submit" disabled={form.formState.isSubmitting}>
                        {form.formState.isSubmitting ? 'Saving...' : 'Save Changes'}
                      </Button>
                  </CardFooter>
                </form>
              </Form>
            </Card>

            <Card>
                <CardHeader>
                    <CardTitle>Order History</CardTitle>
                    <CardDescription>A list of all orders placed by this user.</CardDescription>
                </CardHeader>
                <CardContent>
                   <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Order ID</TableHead>
                                <TableHead>Date</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Update Status</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {ordersLoading ? (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">Loading orders...</TableCell>
                                </TableRow>
                            ) : orders.length > 0 ? (
                                orders.map(order => (
                                    <TableRow key={order.id}>
                                        <TableCell className="font-medium">
                                          <Link href={`/orders/${order.id}`} className="hover:underline">
                                            <span className="truncate">{order.id}</span>
                                          </Link>
                                        </TableCell>
                                        <TableCell>{order.createdAt?.toDate().toLocaleDateString()}</TableCell>
                                        <TableCell><Badge variant={order.status === 'Delivered' ? 'default' : 'secondary'}>{order.status}</Badge></TableCell>
                                        <TableCell>
                                          <OrderStatusForm order={order} userId={user.uid} />
                                        </TableCell>
                                        <TableCell className="text-right">{formatCurrency(order.total)}</TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">No orders found for this user.</TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
          </div>
          <div className="space-y-8">
            <Card>
              <CardHeader>
                <CardTitle>Shipping Addresses</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {user.shippingAddresses && user.shippingAddresses.length > 0 ? (
                  user.shippingAddresses.map((address, index) => (
                    <div key={address.id || index}>
                       {index > 0 && <Separator className="my-4" />}
                       <address className="not-italic text-sm text-muted-foreground space-y-1">
                          <div className="font-semibold text-foreground flex items-center justify-between">
                            {address.name}
                            {address.isDefault && <Badge variant="outline">Default</Badge>}
                          </div>
                          <span>{address.street}</span><br />
                          <span>{address.city}, {address.zip}</span><br />
                          <span>{address.country}</span>
                       </address>
                    </div>
                  ))
                ) : (
                  <p className="text-sm text-muted-foreground">No shipping addresses on file.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    );
}
