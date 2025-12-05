
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useFirestore } from '@/firebase';
import { collection, getDocs } from 'firebase/firestore';
import { productSchema, userSchema } from '@/lib/schemas';
import { Check, ShieldCheck } from 'lucide-react';

export function DataValidation() {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isValidating, setIsValidating] = useState(false);

  const validateCollection = async (collectionName: string, schema: any) => {
    if (!firestore) return;
    setIsValidating(true);
    toast({ title: `Validating ${collectionName}...` });

    try {
      const collectionRef = collection(firestore, collectionName);
      const snapshot = await getDocs(collectionRef);
      const totalDocs = snapshot.size;
      let invalidCount = 0;
      const errorDetails: string[] = [];

      snapshot.forEach((doc) => {
        const data = { id: doc.id, ...doc.data() };
        const result = schema.safeParse(data);
        if (!result.success) {
          invalidCount++;
          const errorMessage = `Doc ID ${doc.id}: Invalid fields - ${result.error.issues.map(i => i.path.join('.')).join(', ')}`;
          if (errorDetails.length < 3) { // Limit details to avoid huge toasts
            errorDetails.push(errorMessage);
          }
          console.warn(`Invalid document in ${collectionName}:`, { id: doc.id, errors: result.error.issues });
        }
      });

      if (invalidCount > 0) {
        toast({
          variant: 'destructive',
          title: `Validation Failed for ${collectionName}`,
          description: `${invalidCount} of ${totalDocs} documents are invalid. Details: ${errorDetails.join('; ')}`,
          duration: 15000,
        });
      } else {
        toast({
          title: `Validation Successful for ${collectionName}`,
          description: `All ${totalDocs} documents are valid.`,
        });
      }
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Validation Error', description: error.message });
      console.error(`Error validating ${collectionName}:`, error);
    } finally {
      setIsValidating(false);
    }
  };
  
  const handleValidateProducts = () => validateCollection('products', productSchema);
  const handleValidateUsers = () => validateCollection('users', userSchema);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Data Validation</CardTitle>
        <CardDescription>Check your Firestore collections against their Zod schemas.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h3 className="font-semibold">Validate Products</h3>
          <p className="text-sm text-muted-foreground mb-2">
            Checks all documents in the `products` collection.
          </p>
          <Button onClick={handleValidateProducts} disabled={isValidating}>
            <Check className="mr-2 h-4 w-4" />
            {isValidating ? 'Validating...' : 'Validate Products'}
          </Button>
        </div>
        <div>
          <h3 className="font-semibold">Validate Users</h3>
          <p className="text-sm text-muted-foreground mb-2">
            Checks all documents in the `users` collection.
          </p>
          <Button onClick={handleValidateUsers} disabled={isValidating}>
            <ShieldCheck className="mr-2 h-4 w-4" />
            {isValidating ? 'Validating...' : 'Validate Users'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
