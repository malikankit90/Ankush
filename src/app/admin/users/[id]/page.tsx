'use client';

import { useFirestore } from "@/firebase";
import { doc, updateDoc } from "firebase/firestore";
import { useDocument } from "react-firebase-hooks/firestore";
import type { User } from "@/lib/types";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useParams, useRouter } from "next/navigation";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";
import { useEffect } from "react";

const userFormSchema = z.object({
  role: z.enum(["admin", "customer"]),
});

type UserFormValues = z.infer<typeof userFormSchema>;

function UserEditSkeleton() {
    return (
        <div className="space-y-6">
            <Skeleton className="h-8 w-1/4" />
            <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-1/2" />
                    <Skeleton className="h-4 w-1/4" />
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
                     <div className="flex justify-end">
                         <Skeleton className="h-10 w-32" />
                     </div>
                </CardContent>
            </Card>
        </div>
    );
}

export default function EditUserPage() {
    const params = useParams();
    const router = useRouter();
    const { toast } = useToast();
    const id = params.id as string;
    const firestore = useFirestore();
    const userRef = doc(firestore, 'users', id);
    const [userDoc, loading, error] = useDocument(userRef);
    
    const user = userDoc?.exists() ? { uid: userDoc.id, ...userDoc.data() } as User : null;

    const form = useForm<UserFormValues>({
        resolver: zodResolver(userFormSchema),
    });

    useEffect(() => {
        if (user) {
            form.reset({
                role: user.role,
            });
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user?.role, user?.uid, form.reset]);


    if (loading) {
        return <UserEditSkeleton />;
    }

    if (error) {
        return <p className="text-destructive">Error loading user: {error.message}</p>;
    }

    if (!user) {
        return <p>User not found.</p>;
    }
    
    const onSubmit = async (values: UserFormValues) => {
        try {
            await updateDoc(userRef, {
                role: values.role,
            });
            toast({ title: "User updated successfully!" });
            router.push('/admin/users');
        } catch (e) {
            console.error("Failed to update user role:", e);
             const permissionError = new FirestorePermissionError({
                path: userRef.path,
                operation: 'update',
                requestResourceData: values,
            });
            errorEmitter.emit('permission-error', permissionError);
        }
    }

    return (
        <div className="space-y-6">
            <h1 className="text-3xl font-bold">Edit User</h1>
            <Card>
                <CardHeader>
                    <div className="flex items-center gap-4">
                        <Avatar className="h-20 w-20">
                            <AvatarImage src={user.photoURL ?? undefined} alt={user.displayName ?? ''} />
                            <AvatarFallback>{user.email?.[0].toUpperCase()}</AvatarFallback>
                        </Avatar>
                        <div>
                            <CardTitle>{user.displayName || 'No Name Provided'}</CardTitle>
                            <CardDescription>{user.email}</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                             <div className="space-y-2">
                                <Label htmlFor="uid">User ID</Label>
                                <Input id="uid" value={user.uid} readOnly disabled />
                             </div>
                             <FormField
                                control={form.control}
                                name="role"
                                render={({ field }) => (
                                    <FormItem>
                                    <FormLabel>Role</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl>
                                        <SelectTrigger>
                                            <SelectValue placeholder="Select a role" />
                                        </SelectTrigger>
                                        </FormControl>
                                        <SelectContent>
                                            <SelectItem value="customer">Customer</SelectItem>
                                            <SelectItem value="admin">Admin</SelectItem>
                                        </SelectContent>
                                    </Select>
                                    <FormMessage />
                                    </FormItem>
                                )}
                            />
                            <div className="flex justify-end gap-2">
                               <Button type="button" variant="outline" onClick={() => router.back()}>
                                    Cancel
                                </Button>
                                <Button type="submit" disabled={form.formState.isSubmitting}>
                                    {form.formState.isSubmitting ? 'Saving...' : 'Save Changes'}
                                </Button>
                            </div>
                        </form>
                    </Form>
                </CardContent>
            </Card>
        </div>
    );
}
