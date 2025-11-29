
'use client';

import { useCollection } from 'react-firebase-hooks/firestore';
import { collection, doc, writeBatch } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { products as localProducts } from '@/lib/data';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import type { Product } from '@/lib/types';
import Image from 'next/image';
import { formatCurrency } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { PlusCircle, Star } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

function ProductTableSkeleton() {
    return (
        <div className="space-y-4">
            {Array.from({length: 5}).map((_, i) => (
                <div key={i} className="flex items-center space-x-4 p-2">
                    <Skeleton className="h-12 w-12 rounded-md" />
                    <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                    </div>
                    <Skeleton className="h-8 w-24" />
                </div>
            ))}
        </div>
    )
}

export default function AdminProductsPage() {
    const firestore = useFirestore();
    const { toast } = useToast();
    const [productsCollection, loading] = useCollection(
        collection(firestore, 'products')
    );

    const products = productsCollection?.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product)) || [];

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
        } catch (error: any) {
            toast({
                variant: 'destructive',
                title: 'Upload failed',
                description: error.message,
            });
            console.error(error);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                <div>
                    <h1 className="text-3xl font-bold">Products</h1>
                    <p className="text-muted-foreground">Manage your store's products.</p>
                </div>
                <div className="flex gap-2">
                    <Button onClick={handleUploadProducts} variant="outline">Upload Seed Products</Button>
                    <Button asChild>
                        <Link href="/admin/products/new">
                            <PlusCircle className="mr-2 h-4 w-4" />
                            New Product
                        </Link>
                    </Button>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Product List</CardTitle>
                    <CardDescription>{loading ? 'Loading products...' : `Showing ${products.length} products.`}</CardDescription>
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
                                <TableRow>
                                    <TableCell colSpan={6}>
                                        <ProductTableSkeleton />
                                    </TableCell>
                                </TableRow>
                            ) : products.length > 0 ? (
                                products.map(product => {
                                    const image = product.images?.[0];
                                    return (
                                        <TableRow key={product.id}>
                                            <TableCell>
                                                <div className="relative h-12 w-12 rounded-md overflow-hidden bg-muted">
                                                    {image && image.url && <Image src={image.url} alt={product.name} fill className="object-cover" />}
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
                                            <TableCell>{formatCurrency(product.price)}</TableCell>
                                            <TableCell>
                                                <Badge variant={product.stock > 10 ? "secondary" : "destructive"}>
                                                    {product.stock}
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
            </Card>
        </div>
    )
}
