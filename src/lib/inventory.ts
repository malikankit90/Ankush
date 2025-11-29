
'use server';

import { FieldValue } from 'firebase-admin/firestore';
import { initializeFirebase as initializeAdmin } from '@/firebase/server';

type Adjustment = {
  productId: string;
  variantSku: string;
  quantity: number; // positive for increase, negative for decrease
};

/**
 * Adjusts the stock for a specific product variant within a transaction.
 * @param adjustments An array of stock adjustments to perform.
 * @returns A promise that resolves when the transaction is complete.
 */
export async function adjustStock(adjustments: Adjustment[]): Promise<void> {
  const { firestore } = initializeAdmin();

  try {
    await firestore.runTransaction(async (transaction) => {
      for (const adj of adjustments) {
        const { productId, variantSku, quantity } = adj;
        const productRef = firestore.doc(`products/${productId}`);
        const productSnapshot = await transaction.get(productRef);

        if (!productSnapshot.exists) {
          throw new Error(`Product with ID ${productId} not found.`);
        }

        const productData = productSnapshot.data();
        if (!productData || !productData.variants) {
           throw new Error(`Product with ID ${productId} has no variants.`);
        }

        const variantIndex = productData.variants.findIndex((v: any) => v.sku === variantSku);

        if (variantIndex === -1) {
            throw new Error(`Variant with SKU ${variantSku} not found for product ${productId}.`);
        }

        const currentStock = productData.variants[variantIndex].stock || 0;

        if (quantity < 0 && currentStock + quantity < 0) {
          throw new Error(`Not enough stock for product ${productData.name} (SKU: ${variantSku}). Only ${currentStock} available.`);
        }
        
        const newVariants = [...productData.variants];
        newVariants[variantIndex] = {
            ...newVariants[variantIndex],
            stock: currentStock + quantity,
        };

        transaction.update(productRef, { variants: newVariants });
      }
    });
  } catch (e: any) {
    console.error("Stock adjustment transaction failed: ", e);
    throw e;
  }
}
