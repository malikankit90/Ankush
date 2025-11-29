'use server';

import { getFirestore, runTransaction, doc, increment, serverTimestamp } from 'firebase/firestore';
import { initializeFirebase as initializeAdmin } from '@/firebase/server';

type Adjustment = {
  productId: string;
  quantity: number; // positive for increase, negative for decrease
};

/**
 * Adjusts the stock for one or more products within a transaction.
 * @param adjustments An array of stock adjustments to perform.
 * @returns A promise that resolves when the transaction is complete.
 */
export async function adjustStock(adjustments: Adjustment[]): Promise<void> {
  const { firestore } = initializeAdmin();

  try {
    await runTransaction(firestore, async (transaction) => {
      const productRefs = adjustments.map(adj => doc(firestore, 'products', adj.productId));
      const productSnapshots = await Promise.all(productRefs.map(ref => transaction.get(ref)));

      for (let i = 0; i < adjustments.length; i++) {
        const productRef = productRefs[i];
        const productSnapshot = productSnapshots[i];
        const { quantity, productId } = adjustments[i];

        if (!productSnapshot.exists()) {
          throw new Error(`Product with ID ${productId} not found.`);
        }

        const currentStock = productSnapshot.data().stock;
        
        // If we are decrementing stock, check if there is enough
        if (quantity < 0 && currentStock + quantity < 0) {
          throw new Error(`Not enough stock for product ${productSnapshot.data().name}. Only ${currentStock} available.`);
        }
        
        transaction.update(productRef, {
          stock: increment(quantity)
        });
      }
    });
  } catch (e: any) {
    console.error("Stock adjustment transaction failed: ", e);
    // Re-throw the error to be handled by the caller
    throw e;
  }
}
