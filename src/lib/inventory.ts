
'use server';

import { initializeFirebase as initializeAdmin } from '@/firebase/server';
import type { DocumentReference, DocumentSnapshot, Firestore, Transaction } from 'firebase-admin/firestore';
import type { Product, ProductVariant } from './types';


type Adjustment = {
  productId: string;
  variantSku: string;
  quantity: number; // positive for increase (restock), negative for decrease (sale)
};

/**
 * Adjusts the stock for a specific product variant within a transaction.
 * All read operations are performed before any write operations to comply with
 * Firestore transaction constraints.
 * @param adjustments An array of stock adjustments to perform.
 * @returns A promise that resolves when the transaction is complete.
 */
export async function adjustStock(adjustments: Adjustment[]): Promise<void> {
  const { firestore } = initializeAdmin();

  try {
    await firestore.runTransaction(async (transaction) => {
      // 1. Create all document references
      const productRefs: { [productId: string]: DocumentReference } = {};
      for (const adj of adjustments) {
        if (!productRefs[adj.productId]) {
          productRefs[adj.productId] = firestore.doc(`products/${adj.productId}`);
        }
      }

      // 2. Perform all reads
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

      // 3. Process adjustments and prepare writes (without committing yet)
      const updates = new Map<DocumentReference, any>();

      for (const adj of adjustments) {
        const { productId, variantSku, quantity } = adj;
        const productInfo = productDataMap[productId];
        
        // If we've already prepared an update for this product, use the modified data
        const currentProductData = updates.get(productInfo.ref)?.variants ? 
            { ...productInfo.data, variants: updates.get(productInfo.ref).variants } : 
            productInfo.data;

        if (!currentProductData || !currentProductData.variants) {
          throw new Error(`Product with ID ${productId} has no variants.`);
        }

        const variantIndex = currentProductData.variants.findIndex((v: ProductVariant) => v.sku.trim() === variantSku.trim());


        if (variantIndex === -1) {
          throw new Error(`Variant with SKU ${variantSku} not found for product ${productId}.`);
        }

        const currentStock = currentProductData.variants[variantIndex].stock || 0;

        // Check for sufficient stock only when decrementing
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

      // 4. Perform all writes
      for (const [ref, data] of updates.entries()) {
        transaction.update(ref, data);
      }
    });
  } catch (e: any) {
    console.error("Stock adjustment transaction failed: ", e);
    // Re-throw the specific error message to be caught by the checkout page
    throw new Error(e.message);
  }
}
