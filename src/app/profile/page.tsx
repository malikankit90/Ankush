
'use client';

import { useUser } from '@/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { getAuth, signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useFirestore } from '@/firebase';
import { writeBatch, doc, setDoc } from 'firebase/firestore';
import { products as localProducts } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';
import type { User, Address } from '@/lib/types';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { ChildProfileManager } from '@/components/child-profile-manager';
import { Separator } from '@/components/ui/separator';

export default function ProfilePage() {
  const { user, loading } = useUser();
  const router = useRouter();
  const auth = getAuth();
  const firestore = useFirestore();
  const { toast } = useToast();

  // For simplicity, we'll just manage the first address on this page.
  // A real app might have a more complex address management UI.
  const [displayName, setDisplayName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [zip, setZip] = useState('');
  const [country, setCountry] = useState('');
  
  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
    }
    if (user) {
      setDisplayName(user.displayName || '');
      setPhoneNumber(user.phoneNumber || '');
      const primaryAddress = user.shippingAddresses?.find(a => a.isDefault) || user.shippingAddresses?.[0];
      if (primaryAddress) {
        setStreet(primaryAddress.street || '');
        setCity(primaryAddress.city || '');
        setZip(primaryAddress.zip || '');
        setCountry(primaryAddress.country || '');
      }
    }
  }, [user, loading, router]);
  
  const handleUpdateProfile = async () => {
    if (!user || !firestore) return;

    const userRef = doc(firestore, 'users', user.uid);
    
    // This is a simplified update. It updates the first address or creates one if none exist.
    const newAddresses: Address[] = user.shippingAddresses ? [...user.shippingAddresses] : [];
    let primaryAddress = newAddresses.find(a => a.isDefault) || newAddresses[0];

    if (primaryAddress) {
        primaryAddress.street = street;
        primaryAddress.city = city;
        primaryAddress.zip = zip;
        primaryAddress.country = country;
    } else {
        primaryAddress = { id: Date.now().toString(), name: displayName, street, city, zip, country, isDefault: true };
        newAddresses.push(primaryAddress);
    }
    
    const updatedData: Partial<User> = {
      displayName,
      phoneNumber,
      shippingAddresses: newAddresses,
    };
    
    setDoc(userRef, updatedData, { merge: true })
      .then(() => {
        toast({
          title: 'Profile Updated',
          description: 'Your information has been successfully updated.',
        });
      })
      .catch((error) => {
        console.error("Error updating profile:", error);
        const permissionError = new FirestorePermissionError({
          path: userRef.path,
          operation: 'update',
          requestResourceData: updatedData,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
  };


  const handleUploadProducts = async () => {
    if (!firestore) return;

    const batch = writeBatch(firestore);

    localProducts.forEach((product) => {
      const productRef = doc(firestore, 'products', product.id);
      batch.set(productRef, product);
    });

    try {
      await batch.commit();
      toast({
        title: 'Success!',
        description: 'Products have been uploaded to Firestore.',
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Upload failed',
        description: error.message,
      });
      console.error(error);
    }
  };

  const handleSignOut = () => {
    signOut(auth);
    router.push('/');
  };

  if (loading || !user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle>My Profile</CardTitle>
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
            <div className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-10 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid md:grid-cols-3 gap-8">
        <div className="md:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>My Profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center gap-4">
                <Avatar className="h-20 w-20">
                  <AvatarImage src={user.photoURL ?? undefined} />
                  <AvatarFallback>{user.email?.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div>
                  <h2 className="text-2xl font-semibold">{user.displayName || 'Welcome!'}</h2>
                  <p className="text-muted-foreground">{user.email}</p>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="displayName">Display Name</Label>
                <Input id="displayName" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={user.email || ''} readOnly disabled />
              </div>

              <div className="space-y-2">
                <Label htmlFor="phoneNumber">Phone Number</Label>
                <Input id="phoneNumber" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
              </div>

              <div className="space-y-4 border-t pt-6">
                <h3 className="text-lg font-medium">Default Shipping Address</h3>
                 <p className="text-sm text-muted-foreground">To manage all addresses, please use the checkout page.</p>
                <div className="space-y-2">
                  <Label htmlFor="street">Street</Label>
                  <Input id="street" value={street} onChange={(e) => setStreet(e.target.value)} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="city">City</Label>
                      <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="zip">ZIP Code</Label>
                      <Input id="zip" value={zip} onChange={(e) => setZip(e.target.value)} />
                    </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="country">Country</Label>
                  <Input id="country" value={country} onChange={(e) => setCountry(e.target.value)} />
                </div>
              </div>

              <div className="flex justify-between items-center">
                <Button onClick={handleUpdateProfile}>Update Profile</Button>
                <Button variant="destructive" onClick={handleSignOut}>Log Out</Button>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-8">
          <ChildProfileManager />
          
          <Card>
            <CardHeader>
              <CardTitle>Admin Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                This only needs to be done once to populate the products.
              </p>
              <Button onClick={handleUploadProducts}>Upload Products to Firestore</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
