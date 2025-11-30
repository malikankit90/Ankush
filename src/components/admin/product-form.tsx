'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useFieldArray, useForm } from 'react-hook-form';
import * as z from 'zod';
import React, { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { useFirestore, useStorage } from '@/firebase';
import { doc, updateDoc, collection, addDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { ref as storageRef, uploadBytesResumable, getDownloadURL, deleteObject } from "firebase/storage";
import type { Product, Image as ProductImage } from '@/lib/types';
import { useCollection } from 'react-firebase-hooks/firestore';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Separator } from '@/components/ui/separator';
import Image from 'next/image';
import { Trash2, GripVertical, PlusCircle } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../ui/table';

const variantSchema = z.object({
  sku: z.string().min(1, 'SKU is required.'),
  color: z.string().optional(),
  size: z.string().optional(),
  price: z.coerce.number().positive('Price must be a positive number.'),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative.'),
  ageGroup: z.string().min(1, 'Age group is required.'),
});

const imageSchema = z.object({
  id: z.string().optional(),
  url: z.string().url(),
  path: z.string().optional(),
});

const formSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  slug: z.string().min(2, 'Slug must be at least 2 characters.'),
  description: z.string().min(10, 'Description must be at least 10 characters.'),
  category: z.string().min(1, 'Category is required.'),
  brand: z.string().min(1, 'Brand is required.'),
  features: z.array(z.string()).min(1, 'At least one feature is required.'),
  images: z.array(imageSchema).min(1, 'At least one image is required.'),
  isFeatured: z.boolean().optional(),
  variants: z.array(variantSchema).min(1, 'At least one product variant is required.'),
});

type ProductFormValues = z.infer<typeof formSchema>;

interface ProductFormProps {
  product?: Product;
}

function slugify(str = '') {
  return str
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\-]/g, '')
    .replace(/\-+/g, '-');
}

export function ProductForm({ product }: ProductFormProps) {
  const { toast } = useToast();
  const router = useRouter();
  const firestore = useFirestore();
  const storage = useStorage();
  const isEditMode = !!product;

  const [uploadsInFlight, setUploadsInFlight] = useState(0);
  const [currentUploadProgress, setCurrentUploadProgress] = useState(0);
  const tempUploadsRef = useRef<Record<string, File>>({});

  const [categoriesCollection] = useCollection(collection(firestore, 'categories'));
  const categories = categoriesCollection?.docs.map(doc => ({ id: doc.id, ...doc.data() })) || [];

  const [brandsCollection] = useCollection(collection(firestore, 'brands'));
  const brands = brandsCollection?.docs.map(doc => ({ id: doc.id, ...doc.data() })) || [];

  const [ageGroupsCollection] = useCollection(collection(firestore, 'ageGroups'));
  const ageGroups = ageGroupsCollection?.docs.map(doc => ({ id: doc.id, ...doc.data() })) || [];

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: product
      ? {
          ...product,
          features: product.features || [],
          images: product.images || [],
          isFeatured: product.isFeatured ?? false,
          variants: product.variants || [],
        }
      : {
          name: '',
          slug: '',
          description: '',
          category: '',
          brand: '',
          features: [''],
          images: [],
          isFeatured: false,
          variants: [{ sku: '', color: '', size: '', price: 0, stock: 0, ageGroup: '' }],
        },
  });

  const { fields: imageFields, append: appendImage, remove: removeImage } = useFieldArray({
    control: form.control,
    name: "images"
  });

  const { fields: variantFields, append: appendVariant, remove: removeVariant } = useFieldArray({
    control: form.control,
    name: "variants"
  });
  
  useEffect(() => {
    if (!isEditMode) {
      const subscription = form.watch((value, { name }) => {
        if (name === 'name') {
          form.setValue('slug', slugify(value.name));
        }
      });
      return () => subscription.unsubscribe();
    }
  }, [form, isEditMode]);

  useEffect(() => {
    // ComponentWillUnmount cleanup
    return () => {
      imageFields.forEach(img => {
        if (img && img.url && img.url.startsWith('blob:')) {
          URL.revokeObjectURL(img.url);
        }
      });
    };
  }, [imageFields]);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (isEditMode && product) {
        // In Edit Mode, upload immediately
        const filePath = `products/${product.id}/${Date.now()}_${file.name}`;
        const fileRef = storageRef(storage, filePath);
        const uploadTask = uploadBytesResumable(fileRef, file);

        setUploadsInFlight(n => n + 1);
        setCurrentUploadProgress(0);

        uploadTask.on('state_changed',
            (snapshot) => {
                const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                setCurrentUploadProgress(progress);
            },
            (error) => {
                console.error("Upload failed:", error);
                toast({ variant: 'destructive', title: 'Upload failed', description: error.message });
                setUploadsInFlight(n => n - 1);
            },
            () => {
                getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
                    appendImage({ url: downloadURL, path: filePath });
                    toast({ title: 'Image uploaded!' });
                }).finally(() => {
                    setUploadsInFlight(n => n - 1);
                });
            }
        );
    } else {
        // In Create Mode, stage the file locally
        const tempPath = `temp/${Date.now()}_${file.name}`;
        const previewUrl = URL.createObjectURL(file);
        
        tempUploadsRef.current[tempPath] = file;
        appendImage({ url: previewUrl, path: tempPath });
    }
    event.target.value = ""; // Reset input
  };

  const handleRemoveImage = async (index: number) => {
    const image = imageFields[index];

    // If it's a staged file (create mode), just remove it from state
    if (image.path?.startsWith('temp/')) {
        URL.revokeObjectURL(image.url);
        delete tempUploadsRef.current[image.path];
        removeImage(index);
        return;
    }
    
    // If it's a real file (edit mode), delete from storage
    if (image.path && storage) {
      try {
        await deleteObject(storageRef(storage, image.path));
      } catch (error: any) {
        if (error.code !== 'storage/object-not-found') {
          console.error("Failed to delete image from storage", error);
          toast({ variant: 'destructive', title: 'Deletion failed', description: 'Could not remove image from storage.'});
          return;
        }
      }
    }
    removeImage(index);
  };
  
  const uploadStagedFiles = async (productId: string, stagedImages: ProductImage[]): Promise<ProductImage[]> => {
      const uploadPromises = stagedImages
        .filter(img => img.path?.startsWith('temp/'))
        .map(async (img) => {
            const file = tempUploadsRef.current[img.path!];
            if (!file) return null;

            const filePath = `products/${productId}/${Date.now()}_${file.name}`;
            const fileRef = storageRef(storage, filePath);
            
            await uploadBytesResumable(fileRef, file);
            const downloadURL = await getDownloadURL(fileRef);
            
            URL.revokeObjectURL(img.url);
            delete tempUploadsRef.current[img.path!];

            return { url: downloadURL, path: filePath };
        });

      const uploadedImages = (await Promise.all(uploadPromises)).filter((img): img is ProductImage => !!img);
      const existingImages = stagedImages.filter(img => !img.path?.startsWith('temp/'));
      
      return [...existingImages, ...uploadedImages];
  };

  const onSubmit = async (values: ProductFormValues) => {
    if (!firestore) return;
    if (uploadsInFlight > 0) {
      toast({
        variant: 'destructive',
        title: 'Please wait',
        description: 'An image is still uploading.',
      });
      return;
    }

    try {
      if (isEditMode && product) {
        const productRef = doc(firestore, 'products', product.id);
        await updateDoc(productRef, {
            ...values,
            updatedAt: serverTimestamp(),
        });
        toast({ title: 'Product Updated', description: `${values.name} has been updated.` });
        router.push('/admin/products');
        router.refresh();
      } else {
        const nonImagePayload = { ...values, images: [], createdAt: serverTimestamp() };
        const docRef = await addDoc(collection(firestore, 'products'), nonImagePayload);

        const finalImages = await uploadStagedFiles(docRef.id, values.images);
        
        await updateDoc(docRef, { ...values, images: finalImages });

        toast({ title: 'Product Created', description: `${values.name} has been created.` });
        router.push('/admin/products');
      }
    } catch (error: any) {
      console.error('Failed to save product', error);
      const path = isEditMode && product ? `products/${product.id}` : `products`;
      const permissionError = new FirestorePermissionError({
        path,
        operation: isEditMode ? 'update' : 'create',
        requestResourceData: values,
      });
      errorEmitter.emit('permission-error', permissionError);
    }
  };

  const handleDeleteProduct = async () => {
    if (!firestore || !product || !storage) return;

    try {
      const deletePromises = product.images.map(image => {
        if (image.path) {
          return deleteObject(storageRef(storage, image.path)).catch(err => {
             if (err.code !== 'storage/object-not-found') throw err;
          });
        }
        return Promise.resolve();
      });
      await Promise.all(deletePromises);
      
      await deleteDoc(doc(firestore, 'products', product.id));
      
      toast({ title: 'Product Deleted', description: `${product.name} has been permanently deleted.` });
      router.push('/admin/products');
    } catch (error) {
      console.error('Failed to delete product', error);
      const permissionError = new FirestorePermissionError({
        path: `products/${product.id}`,
        operation: 'delete',
      });
      errorEmitter.emit('permission-error', permissionError);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>{isEditMode ? 'Edit Product Details' : 'Create New Product'}</CardTitle>
                <CardDescription>
                  {isEditMode ? 'Make changes to the existing product.' : 'Fill out the form to add a new product.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Product Name</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="slug"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Slug</FormLabel>
                      <FormControl>
                        <Input {...field} />
                      </FormControl>
                       <FormDescription>This is the URL-friendly version of the name.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="description"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Description</FormLabel>
                      <FormControl>
                        <Textarea rows={5} {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                 <FormField
                  control={form.control}
                  name="features"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Features</FormLabel>
                      <FormControl>
                        <Textarea 
                          rows={4} 
                          placeholder="Enter one feature per line"
                          value={Array.isArray(field.value) ? field.value.join('\n') : ''}
                          onChange={(e) => field.onChange(e.target.value.split('\n'))}
                        />
                      </FormControl>
                      <FormDescription>Enter each feature on a new line.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Variants</CardTitle>
                <CardDescription>Manage product variants, price, and stock.</CardDescription>
                <FormMessage>{form.formState.errors.variants?.root?.message || form.formState.errors.variants?.message}</FormMessage>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-[120px]">SKU</TableHead>
                      <TableHead className="min-w-[120px]">Color</TableHead>
                      <TableHead className="min-w-[120px]">Size</TableHead>
                      <TableHead className="min-w-[150px]">Age Group</TableHead>
                      <TableHead className="min-w-[100px]">Price</TableHead>
                      <TableHead className="min-w-[100px]">Stock</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {variantFields.map((field, index) => (
                      <TableRow key={field.id}>
                        <TableCell>
                           <FormField control={form.control} name={`variants.${index}.sku`} render={({ field }) => (<Input {...field} placeholder="SKU-001" />)} />
                        </TableCell>
                         <TableCell>
                           <FormField control={form.control} name={`variants.${index}.color`} render={({ field }) => (<Input {...field} placeholder="e.g., Red" />)} />
                        </TableCell>
                        <TableCell>
                           <FormField control={form.control} name={`variants.${index}.size`} render={({ field }) => (<Input {...field} placeholder="e.g., Medium" />)} />
                        </TableCell>
                        <TableCell>
                            <FormField
                                control={form.control}
                                name={`variants.${index}.ageGroup`}
                                render={({ field }) => (
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                            <SelectTrigger>
                                                <SelectValue placeholder="Select..." />
                                            </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            {ageGroups.map((ag: any) => <SelectItem key={ag.id} value={ag.name}>{ag.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                )}
                            />
                        </TableCell>
                        <TableCell>
                           <FormField control={form.control} name={`variants.${index}.price`} render={({ field }) => (<Input type="number" step="0.01" {...field} />)} />
                        </TableCell>
                        <TableCell>
                           <FormField control={form.control} name={`variants.${index}.stock`} render={({ field }) => (<Input type="number" {...field} />)} />
                        </TableCell>
                        <TableCell className="text-right">
                          <Button type="button" variant="ghost" size="icon" onClick={() => removeVariant(index)} disabled={variantFields.length <= 1}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                </div>
                 <Button type="button" variant="outline" size="sm" className="mt-4" onClick={() => appendVariant({ sku: '', color: '', size: '', price: 0, stock: 0, ageGroup: '' })}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Variant
                </Button>
              </CardContent>
            </Card>

          </div>
          <div className="space-y-6">
             <Card>
                <CardHeader>
                    <CardTitle>Organization</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                     <FormField
                        control={form.control}
                        name="category"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Category</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a category" />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                {categories.map((c: any) => <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                     <FormField
                        control={form.control}
                        name="brand"
                        render={({ field }) => (
                            <FormItem>
                            <FormLabel>Brand</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select a brand" />
                                </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                {brands.map((b: any) => <SelectItem key={b.id} value={b.name}>{b.name}</SelectItem>)}
                                </SelectContent>
                            </Select>
                            <FormMessage />
                            </FormItem>
                        )}
                    />
                     <FormField
                        control={form.control}
                        name="isFeatured"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                            <div className="space-y-0.5">
                              <FormLabel>Featured Product</FormLabel>
                              <FormDescription>
                                Show this product on the homepage.
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                </CardContent>
            </Card>
            <Card>
                <CardHeader>
                    <CardTitle>Images</CardTitle>
                    <FormMessage>{form.formState.errors.images?.root?.message || form.formState.errors.images?.message}</FormMessage>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                      <Label>Product Images</Label>
                       <div className="space-y-2 mt-2">
                          {imageFields.map((field, index) => (
                          <div key={field.id} className="flex items-center gap-2 p-2 border rounded-md bg-muted/50">
                              <GripVertical className="h-5 w-5 text-muted-foreground cursor-grab" />
                              <div className="relative h-12 w-12 rounded-md overflow-hidden">
                                {field.url && <Image src={field.url} alt={`Product image ${index + 1}`} fill className="object-cover" />}
                              </div>
                              <p className="text-sm flex-1 truncate">{field.path ? field.path.split('/').pop() : 'Placeholder Image'}</p>
                              <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveImage(index)}>
                                  <Trash2 className="h-4 w-4 text-destructive" />
                              </Button>
                          </div>
                          ))}
                      </div>
                  </div>
                  <Separator />
                   <div>
                    <Label htmlFor="image-upload">Upload New Image</Label>
                    <div className="mt-2">
                        <Input 
                          id="image-upload" 
                          type="file" 
                          accept="image/*" 
                          onChange={handleImageUpload} 
                          className="text-sm"
                          disabled={uploadsInFlight > 0}
                        />
                    </div>
                    {uploadsInFlight > 0 && (
                      <div className="mt-2 space-y-1">
                        <p className="text-sm">Uploading... ({currentUploadProgress.toFixed(0)}%)</p>
                        <Progress value={currentUploadProgress} />
                      </div>
                    )}
                   </div>
                </CardContent>
            </Card>
          </div>
        </div>
        <div className="flex justify-end gap-2 lg:col-span-3 mt-6">
          {isEditMode && (
             <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="destructive">Delete Product</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently delete the product and all its images from storage.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteProduct}>Delete</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          <div className="flex-grow"></div>
          <Button type="button" variant="outline" onClick={() => router.back()}>Cancel</Button>
          <Button type="submit" disabled={form.formState.isSubmitting || uploadsInFlight > 0}>
              {form.formState.isSubmitting ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </Form>
  );
}
