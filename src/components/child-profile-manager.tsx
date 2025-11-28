'use client';

import { useState, useEffect } from 'react';
import { useUser, useFirestore } from '@/firebase';
import { collection, onSnapshot, deleteDoc, doc } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Child } from '@/lib/types';
import { ChildForm } from './child-form';
import { Plus, Trash2, Edit } from 'lucide-react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Skeleton } from './ui/skeleton';
import { format, differenceInYears, differenceInMonths } from 'date-fns';


function getAge(birthdate: string) {
    const now = new Date();
    const birthDate = new Date(birthdate);
    const years = differenceInYears(now, birthDate);
    if (years > 0) {
        return `${years} year${years > 1 ? 's' : ''} old`;
    }
    const months = differenceInMonths(now, birthDate);
    return `${months} month${months > 1 ? 's' : ''} old`;
}

export function ChildProfileManager() {
    const { user } = useUser();
    const firestore = useFirestore();
    const [children, setChildren] = useState<Child[]>([]);
    const [loading, setLoading] = useState(true);
    const [editingChild, setEditingChild] = useState<Child | null>(null);
    const [isFormOpen, setIsFormOpen] = useState(false);

    useEffect(() => {
        if (!user || !firestore) return;

        const childrenRef = collection(firestore, `users/${user.uid}/children`);
        const unsubscribe = onSnapshot(childrenRef, (snapshot) => {
            const childrenData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Child));
            setChildren(childrenData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching children:", error);
            const permissionError = new FirestorePermissionError({ path: `users/${user.uid}/children`, operation: 'list' });
            errorEmitter.emit('permission-error', permissionError);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user, firestore]);

    const handleAddNew = () => {
        setEditingChild(null);
        setIsFormOpen(true);
    };

    const handleEdit = (child: Child) => {
        setEditingChild(child);
        setIsFormOpen(true);
    };
    
    const handleDelete = async (childId: string) => {
        if (!user || !firestore) return;
        const childRef = doc(firestore, `users/${user.uid}/children`, childId);
        try {
            await deleteDoc(childRef);
        } catch (error) {
            console.error("Error deleting child:", error);
            const permissionError = new FirestorePermissionError({ path: childRef.path, operation: 'delete' });
            errorEmitter.emit('permission-error', permissionError);
        }
    };


    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>Child Profiles</CardTitle>
                <Button size="sm" onClick={handleAddNew}><Plus className="mr-2 h-4 w-4" /> Add New</Button>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="space-y-4">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                    </div>
                ) : children.length > 0 ? (
                    <div className="space-y-4">
                        {children.map(child => (
                            <div key={child.id} className="flex items-center justify-between p-2 rounded-md border">
                                <div>
                                    <p className="font-semibold">{child.name}</p>
                                    <p className="text-sm text-muted-foreground">{getAge(child.birthdate)}</p>
                                </div>
                                <div className="flex gap-2">
                                     <Button variant="ghost" size="icon" onClick={() => handleEdit(child)}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive">
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                          <AlertDialogDescription>
                                            This will permanently delete the profile for {child.name}.
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                                          <AlertDialogAction onClick={() => handleDelete(child.id)}>Delete</AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-4">
                        <p className="text-muted-foreground">No child profiles yet.</p>
                        <Button variant="link" onClick={handleAddNew}>Add one now</Button>
                    </div>
                )}
            </CardContent>
            <ChildForm isOpen={isFormOpen} setIsOpen={setIsFormOpen} editingChild={editingChild} />
        </Card>
    );
}
