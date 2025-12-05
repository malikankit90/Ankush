
'use server';

import { initializeFirebase as initializeAdmin } from '@/firebase/server';
import type { DocumentReference } from 'firebase-admin/firestore';
import type { Order, Product, ProductVariant, User } from '@/lib/types';
import axios from 'axios';

// --- Stock Adjustment Logic (from inventory.ts) ---

type Adjustment = {
  productId: string;
  variantSku: string;
  quantity: number; // positive for increase (restock), negative for decrease (sale)
};

/**
 * Adjusts the stock for a specific product variant within a transaction.
 */
export async function adjustStock(adjustments: Adjustment[]): Promise<void> {
  const { firestore } = initializeAdmin();

  try {
    await firestore.runTransaction(async (transaction) => {
      const productRefs: { [productId: string]: DocumentReference } = {};
      for (const adj of adjustments) {
        if (!productRefs[adj.productId]) {
          productRefs[adj.productId] = firestore.doc(`products/${adj.productId}`);
        }
      }

      const productSnapshots = await transaction.getAll(...Object.values(productRefs));
      const productDataMap: { [productId: string]: { data: Product, ref: DocumentReference } } = {};

      for (const docSnap of productSnapshots) {
        if (!docSnap.exists) {
          throw new Error(`Product with ID ${docSnap.id} not found.`);
        }
        productDataMap[docSnap.id] = {
          data: docSnap.data() as Product,
          ref: docSnap.ref,
        };
      }

      const updates = new Map<DocumentReference, any>();

      for (const adj of adjustments) {
        const { productId, variantSku, quantity } = adj;
        const productInfo = productDataMap[productId];
        
        const currentProductData = updates.get(productInfo.ref)?.variants ? 
            { ...productInfo.data, variants: updates.get(productInfo.ref).variants } : 
            productInfo.data;

        if (!currentProductData || !currentProductData.variants) {
          throw new Error(`Product with ID ${productId} has no variants.`);
        }

        const variantIndex = currentProductData.variants.findIndex((v: ProductVariant) => v.sku?.trim() === variantSku?.trim());


        if (variantIndex === -1) {
          throw new Error(`Variant with SKU ${variantSku} not found for product ${productId}.`);
        }

        const currentStock = currentProductData.variants[variantIndex].stock || 0;

        if (quantity < 0 && currentStock + quantity < 0) {
          throw new Error(`Not enough stock for product ${currentProductData.name} (SKU: ${variantSku}). Only ${currentStock} available.`);
        }

        const newVariants = [...currentProductData.variants];
        newVariants[variantIndex] = {
          ...newVariants[variantIndex],
          stock: currentStock + quantity,
        };
        
        updates.set(productInfo.ref, { variants: newVariants });
      }

      for (const [ref, data] of updates.entries()) {
        transaction.update(ref, data);
      }
    });
  } catch (e: any) {
    console.error("Stock adjustment transaction failed: ", e);
    throw new Error(e.message);
  }
}


// --- Shiprocket Logic (from shiprocket.ts) ---

const SHIPROCKET_API_URL = 'https://apiv2.shiprocket.in/v1/external';
const SHIPROCKET_TIMEOUT = 10000; // 10 seconds
const SHIPROCKET_RETRIES = 2;

async function getAuthToken(): Promise<string> {
    if (!process.env.SHIPROCKET_EMAIL || !process.env.SHIPROCKET_PASSWORD) {
        throw new Error('Shiprocket credentials are not set in environment variables.');
    }
    try {
        const response = await axios.post(`${SHIPROCKET_API_URL}/auth/login`, {
            email: process.env.SHIPROCKET_EMAIL,
            password: process.env.SHIPROCKET_PASSWORD
        }, { timeout: SHIPROCKET_TIMEOUT });
        if (response.data && response.data.token) {
            return response.data.token;
        } else {
            throw new Error('Failed to get Shiprocket auth token.');
        }
    } catch (error: any) {
        console.error('Shiprocket auth error:', error.response?.data || error.message);
        throw new Error(`Shiprocket auth failed: ${error.response?.data?.message || error.message}`);
    }
}

/**
 * Creates an order in Shiprocket from an application order.
 */
export async function createShiprocketOrder(order: Order, customer: User) {
    if (!process.env.SHIPROCKET_EMAIL || !process.env.SHIPROCKET_PASSWORD) {
        console.warn('Shiprocket credentials not found. Skipping shipment creation.');
        return null;
    }
    
    let lastError: any = null;

    for (let i = 0; i <= SHIPROCKET_RETRIES; i++) {
        try {
            const token = await getAuthToken();

            const shiprocketOrder = {
                order_id: order.id,
                order_date: order.createdAt.toDate().toISOString().split('T')[0],
                pickup_location: 'Primary',
                billing_customer_name: order.shippingAddress.name,
                billing_last_name: '',
                billing_address: order.shippingAddress.address,
                billing_city: order.shippingAddress.city,
                billing_pincode: order.shippingAddress.zip,
                billing_state: 'Maharashtra',
                billing_country: order.shippingAddress.country,
                billing_email: customer.email || 'customer@example.com',
                billing_phone: customer.phoneNumber || '9999999999',
                shipping_is_billing: true,
                order_items: order.items.map(item => ({
                    name: item.name,
                    sku: item.sku,
                    units: item.quantity,
                    selling_price: item.price,
                    hsn: ''
                })),
                payment_method: order.paymentMethod === 'cod' ? 'COD' : 'Prepaid',
                sub_total: order.total,
                length: 10,
                breadth: 10,
                height: 10,
                weight: 0.5
            };

            const response = await axios.post(
                `${SHIPROCKET_API_URL}/orders/create/adhoc`,
                shiprocketOrder,
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${token}`
                    },
                    timeout: SHIPROCKET_TIMEOUT
                }
            );
            
            if (response.status !== 200 || (response.data && response.data.status_code !== 200)) {
                 const errorMessage = response.data?.message || 'Unknown Shiprocket API error';
                 throw new Error(`Shiprocket Error: ${errorMessage}`);
            }

            return response.data; // Success, exit loop

        } catch (error: any) {
            lastError = error;
            console.error(`Failed to create Shiprocket order (attempt ${i + 1}):`, error.response?.data || error.message);
            if (i < SHIPROCKET_RETRIES) {
                await new Promise(res => setTimeout(res, 1000 * (i + 1))); // Exponential backoff
            }
        }
    }

    // If all retries fail, throw the final error
    const apiErrors = lastError.response?.data?.errors;
    let errorMessage = 'Failed to process shipment.';
    if (apiErrors && Object.keys(apiErrors).length > 0) {
       errorMessage = Object.values(apiErrors).flat().join(' ');
    } else {
       errorMessage = lastError.response?.data?.message || lastError.message;
    }
    throw new Error(`Shiprocket Error: ${errorMessage}`);
}
