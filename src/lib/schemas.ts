
import * as z from 'zod';

export const imageSchema = z.object({
  id: z.string().optional(),
  url: z.string().url(),
  path: z.string().optional(),
});

export const productVariantSchema = z.object({
  sku: z.string().min(1, 'SKU is required.'),
  color: z.string().optional(),
  size: z.string().optional(),
  price: z.coerce.number().positive('Price must be a positive number.'),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative.'),
  ageGroup: z.string().min(1, 'Age group is required.'),
});

export const productSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  slug: z.string().min(2, 'Slug must be at least 2 characters.'),
  description: z.string().min(10, 'Description must be at least 10 characters.'),
  features: z.array(z.string()).min(1, 'At least one feature is required.'),
  category: z.string().min(1, 'Category is required.'),
  brand: z.string().min(1, 'Brand is required.'),
  rating: z.coerce.number().min(0).max(5).optional(),
  reviewCount: z.coerce.number().int().min(0).optional(),
  images: z.array(imageSchema).min(1, 'At least one image is required.'),
  isFeatured: z.boolean().optional(),
  variants: z.array(productVariantSchema).min(1, 'At least one product variant is required.'),
});

export const cartItemSchema = z.object({
  id: z.string(),
  productId: z.string(),
  name: z.string(),
  quantity: z.number().int().min(1),
  price: z.number(),
  image: imageSchema.optional(),
  sku: z.string(),
  color: z.string().optional(),
  ageGroup: z.string(),
});

export const orderItemSchema = z.object({
    id: z.string(),
    name: z.string(),
    sku: z.string(),
    variant: z.string(),
    quantity: z.number().int().positive(),
    price: z.number(),
    subtotal: z.number(),
    tax: z.number(),
    discount: z.number(),
    total: z.number(),
    image: z.string().optional(),
    returnedQuantity: z.number().int().min(0).optional(),
});

export const shippingAddressSchema = z.object({
  name: z.string(),
  address: z.string(),
  city: z.string(),
  zip: z.string(),
  country: z.string(),
});

export const orderSchema = z.object({
  userId: z.string(),
  idempotencyKey: z.string().uuid().optional(),
  createdAt: z.any(),
  items: z.array(orderItemSchema).min(1),
  subtotal: z.number(),
  total: z.number(),
  status: z.enum(['Placed', 'Confirmed', 'Processing', 'Packed', 'Shipped', 'In-Transit', 'Delivered', 'Cancelled', 'Partially Returned']),
  paymentStatus: z.enum(['Pending', 'Paid', 'Failed', 'Refunded']),
  fulfillmentStatus: z.enum(['Unfulfilled', 'Packed', 'Shipped']),
  shippingAddress: shippingAddressSchema,
  paymentMethod: z.enum(['card', 'paypal', 'cod', 'upi', 'wallet']),
  // Optional fields
  updatedAt: z.any().optional(),
  discountAmount: z.number().optional(),
  couponCode: z.string().optional(),
  taxAmount: z.number().optional(),
  shippingCharge: z.number().optional(),
  billingAddress: shippingAddressSchema.optional(),
  transactionId: z.string().optional(),
  shippingMethod: z.string().optional(),
  trackingNumber: z.string().optional(),
  dispatchDate: z.any().optional(),
  deliveryDate: z.any().optional(),
  returnStatus: z.enum(['None', 'Return Requested', 'Return Approved', 'Return Picked Up', 'Return Completed', 'Return Rejected', 'Refund Issued']).optional(),
  internalNotes: z.string().optional(),
  platform: z.string().optional(),
});

export const userAddressSchema = z.object({
  id: z.string(),
  name: z.string(),
  street: z.string(),
  city: z.string(),
  zip: z.string(),
  country: z.string(),
  isDefault: z.boolean().optional(),
});

export const userSchema = z.object({
  uid: z.string(),
  email: z.string().email().nullable(),
  displayName: z.string().nullable(),
  photoURL: z.string().url().nullable(),
  loyalty_points: z.number().optional(),
  phoneNumber: z.string().optional(),
  shippingAddresses: z.array(userAddressSchema).optional(),
  role: z.enum(['admin', 'customer']).optional(),
});
