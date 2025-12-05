
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useFirestore } from '@/firebase';
import { collection, doc, getDocs, writeBatch, query } from 'firebase/firestore';
import type { Product } from '@/lib/types';
import { slugify } from '@/lib/utils';
import { Wrench } from 'lucide-react';

export function DataMigration() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isPatching, setIsPatching] = useState(false);

  const handlePatchData = async () => {
    if (!firestore) return;
    setIsPatching(true);
    toast({ title: 'Starting Data Patch', description: 'Scanning products for missing fields...' });

    const productsQuery = query(collection(firestore, 'products'));
    
    try {
      const querySnapshot = await getDocs(productsQuery);
      const batch = writeBatch(firestore);
      let updatedCount = 0;

      querySnapshot.forEach((docSnap) => {
        const product = docSnap.data() as Product;
        const docId = docSnap.id;
        let needsUpdate = false;
        const updatePayload: Partial<Product> = {};

        // 1. Check and patch slug
        const expectedSlugSuffix = `-${docId}`;
        if (!product.slug || !product.slug.endsWith(expectedSlugSuffix)) {
          let newSlug = slugify(product.name || '');
          newSlug = newSlug ? `${newSlug}-${docId}` : `product-${docId}`;
          updatePayload.slug = newSlug;
          needsUpdate = true;
        }

        // 2. Check and patch rating
        if (product.rating === undefined || product.rating === null || isNaN(product.rating)) {
          updatePayload.rating = 0;
          needsUpdate = true;
        }

        // 3. Check and patch reviewCount
        if (product.reviewCount === undefined || product.reviewCount === null || isNaN(product.reviewCount)) {
          updatePayload.reviewCount = 0;
          needsUpdate = true;
        }

        if (needsUpdate) {
          const productRef = doc(firestore, 'products', docId);
          batch.update(productRef, updatePayload);
          updatedCount++;
        }
      });

      if (updatedCount > 0) {
        await batch.commit();
        toast({ title: 'Patch Complete', description: `${updatedCount} products were updated.` });
      } else {
        toast({ title: 'All Good!', description: 'No products needed patching.' });
      }
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Patch Failed', description: error.message });
      console.error(error);
    } finally {
      setIsPatching(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Data Migration</CardTitle>
        <CardDescription>Run scripts to update your existing data to the latest schema.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h3 className="font-semibold">Patch Product Data</h3>
          <p className="text-sm text-muted-foreground mb-2">
            Ensures all products have a valid slug, rating, and review count.
          </p>
          <Button onClick={handlePatchData} disabled={isPatching}>
            <Wrench className="mr-2 h-4 w-4" />
            {isPatching ? 'Patching...' : 'Patch Products'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
