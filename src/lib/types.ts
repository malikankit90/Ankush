

import type { placeHolderImages } from "./placeholder-images";

export type Image = {
  id?: string; // for placeholder images
  url: string; // for all images
  path?: string; // for uploaded images, to delete from storage
};

export type ProductVariant = {
  sku: string;
  color?: string;
  size?: string;
  price: number;
  stock: number;
  ageGroup: string;
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  description: string;
  features: string[];
  category: string;
  brand: string;
  rating: number;
  reviewCount: number;
  images: Image[];
  variants: ProductVariant[];
  isFeatured?: boolean;
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  image?: Image;
};

export type Brand = {
  id: string;
  name: string;
};

export type AgeGroup = {
  id: string;
  name: string;
};

export type Review = {
  id: string;
  productId: string;
  author: string;
  rating: number;
  title: string;
  comment: string;
  date: string;
};

export type CartItem = {
    // This is the unique ID for the item in the cart, combining product and variant
    id: string; 
    productId: string;
    name: string;
    quantity: number;
    price: number;
    image?: Image;
    // Add variant details to the cart item
    sku: string;
    color?: string;
    ageGroup: string;
};

export type OrderItem = {
  id: string;
  name: string;
  sku: string;
  variant: string;
  quantity: number;
  price: number;
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  image?: string;
  returnedQuantity?: number;
};

export type OrderStatus = 'Placed' | 'Confirmed' | 'Processing' | 'Packed' | 'Shipped' | 'In-Transit' | 'Delivered' | 'Cancelled' | 'Partially Returned';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';
export type FulfillmentStatus = 'Unfulfilled' | 'Packed' | 'Shipped';
export type ReturnStatus = 'None' | 'Return Requested' | 'Return Approved' | 'Return Picked Up' | 'Return Completed' | 'Return Rejected' | 'Refund Issued';
export type PaymentMethod = 'card' | 'paypal' | 'cod' | 'upi' | 'wallet';

export type Order = {
  id: string;
  userId: string;
  idempotencyKey?: string;
  createdAt: any; // Firestore Timestamp
  updatedAt?: any; // Firestore Timestamp
  items: OrderItem[];
  subtotal: number;
  discountAmount?: number;
  couponCode?: string;
  taxAmount?: number;
  shippingCharge?: number;
  total: number;
  status: OrderStatus;
  shippingAddress: {
    name: string;
    address: string;
    city: string;
    zip: string;
    country: string;
  };
   billingAddress?: {
    name: string;
    address: string;
    city: string;
    zip: string;
    country: string;
  };
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  transactionId?: string;
  fulfillmentStatus: FulfillmentStatus;
  shippingMethod?: string;
  trackingNumber?: string;
  dispatchDate?: any; // Firestore Timestamp
  deliveryDate?: any; // Firestore Timestamp
  returnStatus?: ReturnStatus;
  internalNotes?: string;
  platform?: string;
};

export type Address = {
  id: string;
  name: string;
  street: string;
  city: string;
  zip: string;
  country: string;
  isDefault?: boolean;
};

export type User = {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  loyalty_points?: number;
  phoneNumber?: string;
  shippingAddresses?: Address[];
  children?: Child[];
  role?: 'admin' | 'customer';
};

export type WishlistItem = {
  id: string;
  productId: string;
  addedAt: Date;
};

export type Child = {
  id: string;
  name: string;
  birthdate: string; // YYYY-MM-DD
};

export type ReturnItem = {
    orderItemId: string;
    quantity: number;
};

export type ReturnRequestStatus = 'Return Requested' | 'Return Approved' | 'Return Picked Up' | 'Return Completed' | 'Return Rejected' | 'Refund Issued';


export type Return = {
    id: string;
    orderId: string;
    userId: string;
    requestedAt: any; // Firestore Timestamp
    status: ReturnRequestStatus;
    items: ReturnItem[];
};
