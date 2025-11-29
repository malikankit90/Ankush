
'use client';

import { useFirestore } from "@/firebase";
import { doc } from "firebase/firestore";
import { useDocument } from "react-firebase-hooks/firestore";
import type { Product } from "@/lib/types";
import { ProductForm } from "@/components/admin/product-form";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useParams } from "next/navigation";

function ProductEditSkeleton() {
    return (
        <Card>
            <CardHeader>
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-4 w-1/4" />
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-10 w-full" />
                </div>
                <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-24 w-full" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                </div>
                 <div className="flex justify-end">
                     <Skeleton className="h-10 w-32" />
                 </div>
            </CardContent>
        </Card>
    );
}

export default function EditProductPage() {
    const params = useParams();
    const id = params.id as string;
    const firestore = useFirestore();
    const productRef = doc(firestore, 'products', id);
    const [productDoc, loading, error] = useDocument(productRef);

    if (loading) {
        return <ProductEditSkeleton />;
    }

    if (error) {
        return <p className="text-destructive">Error loading product: {error.message}</p>;
    }

    if (!productDoc?.exists()) {
        return <p>Product not found.</p>;
    }

    const product = { id: productDoc.id, ...productDoc.data() } as Product;

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold">Edit Product</h1>
            <ProductForm product={product} />
        </div>
    );
}
