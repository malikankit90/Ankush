
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useCart } from '@/hooks/use-cart';
import { formatCurrency } from '@/lib/utils';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { useUser, useFirestore } from '@/firebase';
import {
  addDoc,
  collection,
  doc,
  serverTimestamp,
  updateDoc,
  writeBatch,
  setDoc,
} from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import type { Order, OrderItem, Address } from '@/lib/types';
import { useEffect, useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog';
import { adjustStock } from '@/lib/inventory';
import { createShiprocketOrder } from '@/lib/shiprocket';
import { v4 as uuidv4 } from 'uuid';

const addressFormSchema = z.object({
  name: z.string().min(2, 'Name is too short'),
  street: z.string().min(5, 'Address is too short'),
  city: z.string().min(2, 'City is too short'),
  zip: z.string().min(5, 'ZIP code is invalid'),
  country: z.string().min(2, 'Country is too short'),
});

const checkoutFormSchema = z.object({
  paymentMethod: z.enum(['card', 'paypal', 'cod'], {
    required_error: 'You need to select a payment method.',
  }),
});

type AddressFormValues = z.infer<typeof addressFormSchema>;

export default function CheckoutPage() {
  const { cartItems, cartTotal, clearCart } = useCart();
  const { user, loading: userLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const [selectedAddress, setSelectedAddress] = useState<Address | null>(null);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [isAddressDialogOpen, setIsAddressDialogOpen] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState('');

  useEffect(() => {
    // Generate a unique key when the component mounts
    setIdempotencyKey(uuidv4());
  }, []);

  useEffect(() => {
    if (user?.shippingAddresses) {
      const defaultAddress =
        user.shippingAddresses.find((a) => a.isDefault) ||
        user.shippingAddresses[0];
      setSelectedAddress(defaultAddress || null);
    }
    if (
      !userLoading &&
      user &&
      (!user.shippingAddresses || user.shippingAddresses.length === 0)
    ) {
      setShowNewAddressForm(true);
    }
  }, [user, userLoading]);

  const addressForm = useForm<AddressFormValues>({
    resolver: zodResolver(addressFormSchema),
    defaultValues: { name: '', street: '', city: '', zip: '', country: '' },
  });

  const checkoutForm = useForm<z.infer<typeof checkoutFormSchema>>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: { paymentMethod: 'card' },
  });

  async function handleNewAddressSubmit(values: AddressFormValues) {
    if (!user || !firestore) return;

    const newAddress: Address = {
      id: Date.now().toString(),
      ...values,
      // If it's the first address, make it default
      isDefault: !user.shippingAddresses || user.shippingAddresses.length === 0,
    };

    const userRef = doc(firestore, 'users', user.uid);
    const updatedAddresses = [...(user.shippingAddresses || []), newAddress];

    updateDoc(userRef, { shippingAddresses: updatedAddresses })
      .then(() => {
        toast({ title: 'Address saved!' });
        setSelectedAddress(newAddress);
        setShowNewAddressForm(false);
        addressForm.reset();
        setIsAddressDialogOpen(false);
      })
      .catch((error) => {
        const permissionError = new FirestorePermissionError({
          path: userRef.path,
          operation: 'update',
          requestResourceData: { shippingAddresses: updatedAddresses },
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  }

  async function placeOrder({
    paymentMethod,
  }: z.infer<typeof checkoutFormSchema>) {
    if (!user || !firestore || !selectedAddress) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Please log in and select a shipping address.',
      });
      return;
    }
    if (!idempotencyKey) {
        toast({
            variant: 'destructive',
            title: 'Error',
            description: 'Could not generate a unique transaction key. Please refresh the page.',
        });
        return;
    }
    
    // Create a new order document reference with a unique ID
    const newOrderRef = doc(collection(firestore, `users/${user.uid}/orders`));

    const orderItems: OrderItem[] = cartItems.map((item) => {
      const lineItemTotal = item.price * item.quantity;
      return {
        id: item.id,
        name: item.name,
        sku: item.sku,
        variant: [item.color, item.ageGroup].filter(Boolean).join(' / '),
        quantity: item.quantity,
        price: item.price,
        image: item.image?.url,
        subtotal: lineItemTotal,
        tax: 0, // Assuming no tax for now
        discount: 0, // Assuming no discount for now
        total: lineItemTotal,
      };
    });

    // The address in the order should not have `id` or `isDefault`
    const { id, isDefault, ...shippingAddressForOrder } = selectedAddress;

    const orderData: Omit<Order, 'id'> = {
      userId: user.uid,
      idempotencyKey,
      createdAt: serverTimestamp(),
      items: orderItems,
      subtotal: cartTotal,
      total: cartTotal, // Assuming no shipping, taxes, etc. for now
      status: 'Processing' as const,
      paymentStatus: 'Paid' as const, // Assuming payment is successful for now
      fulfillmentStatus: 'Unfulfilled' as const,
      shippingAddress: {
        ...shippingAddressForOrder,
        address: shippingAddressForOrder.street, // Map `street` to `address` for order schema
      },
      paymentMethod: paymentMethod,
    };

    try {
       // Step 1: Set the initial order data in Firestore.
      // We do this first to get a stable order ID.
      await setDoc(newOrderRef, orderData);
      
      const fullOrderData = { id: newOrderRef.id, ...orderData };

      // Step 2: Adjust stock using the server-side function
      const stockAdjustments = cartItems.map(item => {
        const variantSku = item.sku; 
        if (!variantSku) {
          throw new Error(`Product ${item.name} has no variants.`);
        }
        return {
          productId: item.productId,
          variantSku: variantSku,
          quantity: -item.quantity, // Decrement stock
        };
      });
      await adjustStock(stockAdjustments);

      // Step 3: Create order in Shiprocket
      const shiprocketResponse = await createShiprocketOrder(fullOrderData as Order, user);
      
      // Step 4: Update the order with Shiprocket details
      if (shiprocketResponse && shiprocketResponse.payload) {
        await updateDoc(newOrderRef, {
            trackingNumber: shiprocketResponse.payload.awb_code,
            fulfillmentStatus: 'Packed', // Update status
        });
      }


      // Step 5: Clear cart and show success message
      clearCart();
      toast({
        title: 'Order Placed!',
        description: 'Thank you for your purchase.',
      });
      router.push(`/order-confirmation?orderId=${newOrderRef.id}`);

    } catch (error: any) {
      console.error('Error placing order:', error);

      // Re-enable the form by generating a new idempotency key for the next attempt
      setIdempotencyKey(uuidv4());

      // Handle specific stock error
      if (error.message.includes('Not enough stock')) {
        toast({
          variant: 'destructive',
          title: 'Out of Stock',
          description: "One of the items in your cart is no longer available. Please review your cart and try again.",
        });
        return;
      }

      // Handle permission errors for creating the order
      if (error instanceof FirestorePermissionError) {
        errorEmitter.emit('permission-error', error);
      } else {
         toast({
          variant: 'destructive',
          title: 'Uh oh! Something went wrong.',
          description: "There was a problem placing your order. Please try again.",
        });
      }
    }
  }

  if (cartItems.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8 text-center">
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <p className="text-muted-foreground mt-2">
          Add items to your cart to proceed to checkout.
        </p>
        <Button asChild className="mt-4">
          <Link href="/products">Go Shopping</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6 text-center">Checkout</h1>
      <div className="grid lg:grid-cols-2 gap-12">
        <div>
          <div className="space-y-8">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Shipping Address</CardTitle>
                <Dialog open={isAddressDialogOpen} onOpenChange={setIsAddressDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">Change</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Select or Add Address</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <RadioGroup value={selectedAddress?.id} onValueChange={(id) => {
                          const newSelectedAddress = user?.shippingAddresses?.find(a => a.id === id);
                          if (newSelectedAddress) {
                            setSelectedAddress(newSelectedAddress);
                            setIsAddressDialogOpen(false);
                            setShowNewAddressForm(false);
                          }
                        }}>
                          {user?.shippingAddresses?.map(address => (
                            <Label key={address.id} htmlFor={address.id} className={`flex items-start gap-4 p-4 border rounded-md cursor-pointer ${selectedAddress?.id === address.id ? 'border-primary bg-primary/5' : ''}`}>
                              <RadioGroupItem value={address.id} id={address.id} className="mt-1"/>
                              <div className="text-sm">
                                <p className="font-semibold">{address.name} {address.isDefault && <span className="text-xs font-normal text-muted-foreground">(Default)</span>}</p>
                                <p>{address.street}</p>
                                <p>{address.city}, {address.zip}</p>
                                <p>{address.country}</p>
                              </div>
                            </Label>
                          ))}
                        </RadioGroup>
                        
                        <Button variant="outline" onClick={() => setShowNewAddressForm(prev => !prev)} className="w-full mt-4">
                          <PlusCircle className="mr-2 h-4 w-4"/> {showNewAddressForm ? 'Cancel' : 'Add New Address'}
                        </Button>

                        {showNewAddressForm && (
                          <>
                            <Separator className="my-4" />
                            <h3 className="text-lg font-medium">Add a New Address</h3>
                            <Form {...addressForm}>
                              <form onSubmit={addressForm.handleSubmit(handleNewAddressSubmit)} className="space-y-4">
                                <FormField control={addressForm.control} name="name" render={({ field }) => (
                                    <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                                <FormField control={addressForm.control} name="street" render={({ field }) => (
                                    <FormItem><FormLabel>Street Address</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                                <div className="grid grid-cols-2 gap-4">
                                    <FormField control={addressForm.control} name="city" render={({ field }) => (
                                        <FormItem><FormLabel>City</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                    )}/>
                                    <FormField control={addressForm.control} name="zip" render={({ field }) => (
                                        <FormItem><FormLabel>ZIP Code</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                    )}/>
                                </div>
                                <FormField control={addressForm.control} name="country" render={({ field }) => (
                                    <FormItem><FormLabel>Country</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
                                )}/>
                                <Button type="submit" disabled={addressForm.formState.isSubmitting}>Save Address</Button>
                              </form>
                            </Form>
                          </>
                        )}
                    </div>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                {selectedAddress ? (
                  <div className="text-sm">
                    <p className="font-semibold">{selectedAddress.name} {selectedAddress.isDefault && <span className="text-xs font-normal text-muted-foreground">(Default)</span>}</p>
                    <p>{selectedAddress.street}</p>
                    <p>{selectedAddress.city}, {selectedAddress.zip}</p>
                    <p>{selectedAddress.country}</p>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Please select or add a shipping address.</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Payment Method</CardTitle>
              </CardHeader>
              <CardContent>
                <Form {...checkoutForm}>
                  <form
                    onSubmit={checkoutForm.handleSubmit(placeOrder)}
                    id="checkout-form"
                    className="space-y-4"
                  >
                    <FormField
                      control={checkoutForm.control}
                      name="paymentMethod"
                      render={({ field }) => (
                        <FormItem className="space-y-3">
                          <FormControl>
                            <RadioGroup
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                              className="flex flex-col space-y-1"
                            >
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="card" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  Credit Card
                                </FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="paypal" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  PayPal
                                </FormLabel>
                              </FormItem>
                              <FormItem className="flex items-center space-x-3 space-y-0">
                                <FormControl>
                                  <RadioGroupItem value="cod" />
                                </FormControl>
                                <FormLabel className="font-normal">
                                  Cash on Delivery
                                </FormLabel>
                              </FormItem>
                            </RadioGroup>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </form>
                </Form>
              </CardContent>
            </Card>
            <Button
              type="submit"
              form="checkout-form"
              className="w-full"
              size="lg"
              disabled={!selectedAddress || checkoutForm.formState.isSubmitting}
            >
              {checkoutForm.formState.isSubmitting ? 'Placing Order...' : 'Place Order'}
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-2xl font-semibold">Order Summary</h2>
          <Card>
            <CardContent className="p-4 space-y-4">
              {cartItems.map((item) => {
                const image = item.image;
                return (
                  <div key={item.id} className="flex items-center gap-4">
                    <div className="relative h-16 w-16 rounded-md overflow-hidden bg-muted">
                      {image && (
                        <Image
                          src={image.url}
                          alt={item.name}
                          fill
                          className="object-cover"
                        />
                      )}
                      <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs">
                        {item.quantity}
                      </span>
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{item.name}</p>
                    </div>
                    <p>{formatCurrency(item.price * item.quantity)}</p>
                  </div>
                );
              })}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 space-y-2">
              <div className="flex justify-between text-muted-foreground">
                <p>Subtotal</p>
                <p>{formatCurrency(cartTotal)}</p>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <p>Shipping</p>
                <p>Free</p>
              </div>
              <div className="flex justify-between font-bold text-lg">
                <p>Total</p>
                <p>{formatCurrency(cartTotal)}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
