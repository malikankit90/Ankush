

'use client';

import { useRef, useState, useEffect } from 'react';
import { collection, doc, writeBatch, getDocs, query, where, addDoc, updateDoc, getDoc, limit, orderBy, startAfter, DocumentData } from 'firebase/firestore';
import { useFirestore, useStorage } from '@/firebase';
import { ref as storageRef, deleteObject, getDownloadURL } from "firebase/storage";
import { products as localProducts } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import type { Product, ProductVariant, Image as ProductImage } from '@/lib/types';
import Image from 'next/image';
import { formatCurrency, slugify } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { PlusCircle, Star, Upload, Download, Trash2, Wrench } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import Papa from 'papaparse';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { productSchema } from '@/lib/schemas';

const PRODUCTS_PER_PAGE = 10;

function ProductTableSkeleton() {
    return Array.from({length: PRODUCTS_PER_PAGE}).map((_, i) => (
        <TableRow key={i}>
            <TableCell className="w-[80px]"><Skeleton className="h-12 w-12 rounded-md" /></TableCell>
            <TableCell><Skeleton className="h-4 w-3/4" /></TableCell>
            <TableCell><Skeleton className="h-4 w-1/2" /></TableCell>
            <TableCell><Skeleton className="h-4 w-1/4" /></TableCell>
            <TableCell><Skeleton className="h-8 w-16" /></TableCell>
            <TableCell className="text-right"><Skeleton className="h-8 w-16 ml-auto" /></TableCell>
        </TableRow>
    ));
}

function getPriceRange(variants: Product['variants']) {
  if (!variants || variants.length === 0) return formatCurrency(0);
  const prices = variants.map(v => v.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if (min === max) return formatCurrency(min);
  return `${formatCurrency(min)} - ${formatCurrency(max)}`;
}

function getTotalStock(variants: Product['variants']) {
    if (!variants || variants.length === 0) return 0;
    return variants.reduce((total, v) => total + v.stock, 0);
}

export default function AdminProductsPage() {
    const firestore = useFirestore();
    const storage = useStorage();
    const { toast } = useToast();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentPage, setCurrentPage] = useState(1);
    const [lastVisible, setLastVisible] = useState<DocumentData | null>(null);
    const [pageCursors, setPageCursors] = useState<{ [page: number]: DocumentData | null }>({ 1: null });
    const [isNextPageAvailable, setIsNextPageAvailable] = useState(true);

    const fetchProducts = async (page: number, direction: 'next' | 'prev' | 'stay' = 'stay') => {
        if (!firestore) return;
        setLoading(true);

        const productsRef = collection(firestore, 'products');
        let q;

        if (direction === 'next' && pageCursors[page]) {
            q = query(productsRef, orderBy('name'), startAfter(pageCursors[page]), limit(PRODUCTS_PER_PAGE + 1));
        } else {
             // For 'prev' or 'stay', we don't have a simple previous cursor, so we just refetch
             // from the start or from the known cursor for that page.
             // A more complex implementation would be needed for true bi-directional pagination.
             const startCursor = page > 1 ? pageCursors[page] : null;
             if (startCursor) {
                 q = query(productsRef, orderBy('name'), startAfter(startCursor), limit(PRODUCTS_PER_PAGE + 1));
             } else {
                 q = query(productsRef, orderBy('name'), limit(PRODUCTS_PER_PAGE + 1));
             }
        }

        try {
            const documentSnapshots = await getDocs(q);
            const newProducts = documentSnapshots.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));

            const hasNext = newProducts.length > PRODUCTS_PER_PAGE;
            setIsNextPageAvailable(hasNext);
            
            const currentPageProducts = newProducts.slice(0, PRODUCTS_PER_PAGE);
            setProducts(currentPageProducts);

            const lastDoc = documentSnapshots.docs[documentSnapshots.docs.length - (hasNext ? 2 : 1)];
            
            if (direction === 'next') {
                setPageCursors(prev => ({ ...prev, [page + 1]: lastDoc ?? null }));
                setCurrentPage(page + 1);
            } else if (direction === 'prev') {
                setCurrentPage(page - 1);
            }
        } catch (err) {
            console.error("Error fetching products:", err);
            toast({ variant: "destructive", title: "Error", description: "Could not fetch products." });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchProducts(1, 'stay');
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [firestore]);


    const handleNextPage = () => {
        if (!isNextPageAvailable) return;
        fetchProducts(currentPage, 'next');
    };

    const handlePreviousPage = () => {
        if (currentPage <= 1) return;
        // This is a simplified pagination, going "back" means we restart from the first page for simplicity
        // as Firestore cursors are forward-only. A real implementation would store a cursor for each page.
        setPageCursors({ 1: null });
        fetchProducts(1, 'stay');
        setCurrentPage(1);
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
                description: `${localProducts.length} products have been uploaded to Firestore.`,
            });
            fetchProducts(1, 'stay'); // Refresh view
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Upload failed',
                description: error.message,
            });
            console.error(error);
        }
    };
    
    const handleCsvUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !firestore || !storage) return;

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                const rows = results.data as any[];
                if (rows.length === 0) {
                    toast({ variant: 'destructive', title: 'Empty CSV', description: 'The selected file is empty or invalid.' });
                    return;
                }

                try {
                    // --- Get existing attributes ---
                    const categoriesSnapshot = await getDocs(collection(firestore, 'categories'));
                    const existingCategories = new Set(categoriesSnapshot.docs.map(doc => doc.data().name?.toLowerCase()));

                    const brandsSnapshot = await getDocs(collection(firestore, 'brands'));
                    const existingBrands = new Set(brandsSnapshot.docs.map(doc => doc.data().name?.toLowerCase()));

                    const ageGroupsSnapshot = await getDocs(collection(firestore, 'ageGroups'));
                    const existingAgeGroups = new Set(ageGroupsSnapshot.docs.map(doc => doc.data().name?.toLowerCase()));

                    // --- Identify and create new attributes ---
                    const csvCategories = new Set(rows.map(row => row.category).filter(Boolean));
                    const newCategoriesToCreate = [...csvCategories].filter(catName => !existingCategories.has(catName.toLowerCase()));

                    const csvBrands = new Set(rows.map(row => row.brand).filter(Boolean));
                    const newBrandsToCreate = [...csvBrands].filter(brandName => !existingBrands.has(brandName.toLowerCase()));

                    const csvAgeGroups = new Set(rows.map(row => row.ageGroup).filter(Boolean));
                    const newAgeGroupsToCreate = [...csvAgeGroups].filter(ageGroupName => !existingAgeGroups.has(ageGroupName.toLowerCase()));

                    if (newCategoriesToCreate.length > 0) {
                        const categoryBatch = writeBatch(firestore);
                        newCategoriesToCreate.forEach(catName => {
                            const newCategoryRef = doc(collection(firestore, 'categories'));
                            categoryBatch.set(newCategoryRef, { name: catName, slug: slugify(catName) });
                        });
                        await categoryBatch.commit();
                        toast({ title: 'Categories Created', description: `${newCategoriesToCreate.length} new categories were added.` });
                    }
                    if (newBrandsToCreate.length > 0) {
                        const brandBatch = writeBatch(firestore);
                        newBrandsToCreate.forEach(brandName => {
                            const newBrandRef = doc(collection(firestore, 'brands'));
                            brandBatch.set(newBrandRef, { name: brandName });
                        });
                        await brandBatch.commit();
                        toast({ title: 'Brands Created', description: `${newBrandsToCreate.length} new brands were added.` });
                    }
                    if (newAgeGroupsToCreate.length > 0) {
                        const ageGroupBatch = writeBatch(firestore);
                        newAgeGroupsToCreate.forEach(ageGroupName => {
                            const newAgeGroupRef = doc(collection(firestore, 'ageGroups'));
                            ageGroupBatch.set(newAgeGroupRef, { name: ageGroupName });
                        });
                        await ageGroupBatch.commit();
                        toast({ title: 'Age Groups Created', description: `${newAgeGroupsToCreate.length} new age groups were added.` });
                    }

                    // --- Group rows and prepare product data ---
                    const productsToUpload: { [id: string]: Partial<Product> } = {};

                    for (const row of rows) {
                        const variant: Partial<ProductVariant> = {
                            sku: row.sku,
                            price: parseFloat(row.price),
                            stock: parseInt(row.stock, 10),
                            color: row.color || undefined,
                            size: row.size || undefined,
                            ageGroup: row.ageGroup || undefined,
                        };

                        if (!productsToUpload[row.id]) {
                             const imageFilenames: string[] = row.images ? row.images.split('|') : [];
                             const imageObjects: Partial<ProductImage>[] = imageFilenames.map(name => ({ url: name, path: name }));
                             
                             let finalSlug = row.slug ? slugify(row.slug) : slugify(row.name);
                             finalSlug = `${finalSlug}-${row.id}`;

                            productsToUpload[row.id] = {
                                id: row.id,
                                slug: finalSlug,
                                name: row.name,
                                description: row.description || '',
                                features: row.features ? row.features.split('|') : [],
                                category: row.category,
                                brand: row.brand,
                                rating: Number(row.rating) || 0,
                                reviewCount: Number(row.reviewCount) || 0,
                                isFeatured: row.isFeatured ? row.isFeatured.toLowerCase() === 'true' : false,
                                images: imageObjects as ProductImage[],
                                variants: [],
                            };
                        }
                        productsToUpload[row.id].variants!.push(variant as ProductVariant);
                    };
                    
                    
                    const productBatch = writeBatch(firestore);
                    for (const [id, productData] of Object.entries(productsToUpload)) {
                      
                      const validation = productSchema.safeParse(productData);
                      if (!validation.success) {
                          const errorMessages = validation.error.issues.map(issue => `${issue.path.join('.')}: ${issue.message}`).join('; ');
                          toast({
                              variant: 'destructive',
                              title: `Validation Error for Product ID ${id}`,
                              description: errorMessages,
                              duration: 8000,
                          });
                          continue; // Skip this product
                      }

                      const validProductData = validation.data;
                      
                      const imagePromises = (validProductData.images || []).map(async (image) => {
                          const filename = image.url;
                          if (!filename) return null;
                          const path = `product-uploads/${filename.trim()}`;
                          try {
                              const imageRef = storageRef(storage, path);
                              const url = await getDownloadURL(imageRef);
                              return { url, path } as ProductImage;
                          } catch (error) {
                              console.warn(`Could not find image "${filename}" in Firebase Storage at path "${path}". Skipping.`);
                              return null; 
                          }
                      });
                      
                      const resolvedImages = (await Promise.all(imagePromises)).filter((img): img is ProductImage => !!img);

                      const finalProductData = { ...validProductData, images: resolvedImages };
                      const productRef = doc(firestore, 'products', id);
                      productBatch.set(productRef, finalProductData);
                    }


                    await productBatch.commit();
                    toast({
                        title: 'Upload Complete!',
                        description: `${Object.keys(productsToUpload).length} products have been processed from the CSV file.`,
                    });
                    fetchProducts(1, 'stay'); // Refresh view
                } catch (error: any) {
                    toast({
                        variant: 'destructive',
                        title: 'Upload Failed',
                        description: error.message,
                    });
                    console.error("Error during CSV processing or upload:", error);
                }
            },
            error: (error: any) => {
                toast({
                    variant: 'destructive',
                    title: 'Parsing Error',
                    description: error.message,
                });
            }
        });
        
        if (event.target) {
            event.target.value = '';
        }
    };
    
    const handlePatchData = async () => {
        if (!firestore) return;
        toast({ title: "Starting Data Patch", description: "Scanning products for missing fields..." });

        const productsQuery = query(collection(firestore, 'products'));
        const querySnapshot = await getDocs(productsQuery);
        
        const batch = writeBatch(firestore);
        let updatedCount = 0;

        querySnapshot.forEach(docSnap => {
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
            try {
                await batch.commit();
                toast({ title: "Patch Complete", description: `${updatedCount} products were updated.` });
                fetchProducts(currentPage, 'stay');
            } catch (error: any) {
                toast({ variant: "destructive", title: "Patch Failed", description: error.message });
            }
        } else {
            toast({ title: "All Good!", description: "No products needed patching." });
        }
    };

    const handleDeleteAllProducts = async () => {
        if (!firestore || !storage) return;
    
        try {
            const productsSnapshot = await getDocs(collection(firestore, 'products'));
            const batch = writeBatch(firestore);
            const storageDeletePromises: Promise<void>[] = [];
    
            productsSnapshot.forEach(docSnap => {
                batch.delete(docSnap.ref);
                const productData = docSnap.data() as Product;
                if (productData.images && productData.images.length > 0) {
                    productData.images.forEach(image => {
                        if (image.path) { 
                            try {
                                const imageRef = storageRef(storage, image.path);
                                storageDeletePromises.push(deleteObject(imageRef));
                            } catch (e) {
                                console.error(`Failed to create reference for image path: ${image.path}`, e);
                            }
                        }
                    });
                }
            });
    
            // Wait for all storage deletions to be initiated.
            await Promise.allSettled(storageDeletePromises);
    
            await batch.commit();
    
            toast({
                title: 'All Products Deleted',
                description: 'The product catalog has been cleared.',
            });
            fetchProducts(1, 'stay'); // Refresh view
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Deletion Failed',
                description: 'Could not delete all products. Check console for details.',
            });
            console.error("Error deleting all products:", error);
        }
    };

    const isValidImageUrl = (url: any): url is string => {
        return typeof url === 'string' && (url.startsWith('http') || url.startsWith('/'));
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                <div>
                    <h1 className="text-3xl font-bold">Products</h1>
                    <p className="text-muted-foreground">Manage your store's products.</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleCsvUpload}
                        accept=".csv"
                        className="hidden"
                    />
                    <Button onClick={() => fileInputRef.current?.click()} variant="outline">
                        <Upload className="mr-2 h-4 w-4" />
                        Upload CSV
                    </Button>
                    <Button asChild variant="outline">
                      <Link href="/sample-products.csv" download>
                        <Download className="mr-2 h-4 w-4" />
                        Sample CSV
                      </Link>
                    </Button>
                    <Button onClick={handleUploadProducts} variant="outline">Upload Seed</Button>
                    <Button onClick={handlePatchData} variant="outline">
                      <Wrench className="mr-2 h-4 w-4" />
                      Patch Data
                    </Button>
                    <Button asChild>
                        <Link href="/admin/products/new">
                            <PlusCircle className="mr-2 h-4 w-4" />
                            New Product
                        </Link>
                    </Button>
                     <AlertDialog>
                        <AlertDialogTrigger asChild>
                            <Button variant="destructive" disabled={products.length === 0 && !loading}>
                                <Trash2 className="mr-2 h-4 w-4" />
                                Delete All
                            </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                            <AlertDialogHeader>
                                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                <AlertDialogDescription>
                                    This action cannot be undone. This will permanently delete all products from your database.
                                </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction onClick={handleDeleteAllProducts}>
                                    Yes, delete all products
                                </AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Product List</CardTitle>
                    <CardDescription>{loading ? 'Loading products...' : `Showing page ${currentPage}.`}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[80px]">Image</TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead>Category</TableHead>
                                <TableHead>Price</TableHead>
                                <TableHead>Stock</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <ProductTableSkeleton />
                            ) : products.length > 0 ? (
                                products.map(product => {
                                    const image = product.images?.[0];
                                    const totalStock = getTotalStock(product.variants);
                                    return (
                                        <TableRow key={product.id}>
                                            <TableCell>
                                                <div className="relative h-12 w-12 rounded-md overflow-hidden bg-muted">
                                                    {image && isValidImageUrl(image.url) && <Image src={image.url} alt={product.name} fill className="object-cover" />}
                                                </div>
                                            </TableCell>
                                            <TableCell className="font-medium flex items-center gap-2">
                                                {product.isFeatured && (
                                                    <TooltipProvider>
                                                        <Tooltip>
                                                            <TooltipTrigger>
                                                                <Star className="h-4 w-4 text-amber-500 fill-amber-500" />
                                                            </TooltipTrigger>
                                                            <TooltipContent>
                                                                <p>Featured Product</p>
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </TooltipProvider>
                                                )}
                                                {product.name}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline">{product.category}</Badge>
                                            </TableCell>
                                            <TableCell>{getPriceRange(product.variants)}</TableCell>
                                            <TableCell>
                                                <Badge variant={totalStock > 10 ? "secondary" : "destructive"}>
                                                    {totalStock}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button asChild variant="ghost" size="sm">
                                                    <Link href={`/admin/products/${product.id}/edit`}>Edit</Link>
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    )
                                })
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={6} className="h-24 text-center">
                                        No products found. Use the button above to upload some.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
                 <CardContent>
                    <div className="flex justify-between items-center">
                        <Button
                            variant="outline"
                            onClick={handlePreviousPage}
                            disabled={currentPage === 1 || loading}
                        >
                            Previous
                        </Button>
                        <span className="text-sm text-muted-foreground">Page {currentPage}</span>
                        <Button
                            variant="outline"
                            onClick={handleNextPage}
                            disabled={!isNextPageAvailable || loading}
                        >
                            Next
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
