
'use client';

import { useState, useEffect } from 'react';
import { useCollection } from 'react-firebase-hooks/firestore';
import { collection, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { PlusCircle, Edit, Trash2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

interface Attribute {
  id: string;
  name: string;
  slug?: string;
}

interface AttributeManagerProps {
  collectionName: string;
  attributeName: string;
  attributeNamePlural: string;
}

const formSchema = z.object({
  name: z.string().min(2, 'Name is required.'),
  slug: z.string().optional(),
});

type FormValues = z.infer<typeof formSchema>;


function AttributeForm({
  collectionName,
  attributeName,
  editingAttribute,
  onSave,
  isSubmitting,
}: {
  collectionName: string;
  attributeName: string;
  editingAttribute: Attribute | null;
  onSave: (values: FormValues) => Promise<void>;
  isSubmitting: boolean;
}) {
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: '',
      slug: '',
    },
  });

  useEffect(() => {
    if (editingAttribute) {
      form.reset({
        name: editingAttribute.name,
        slug: editingAttribute.slug || '',
      });
    } else {
      form.reset({
        name: '',
        slug: '',
      });
    }
  }, [editingAttribute, form]);

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSave)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {collectionName === 'categories' && (
          <FormField
            control={form.control}
            name="slug"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Slug (URL)</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="auto-generated-from-name" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Saving...' : 'Save'}
        </Button>
      </form>
    </Form>
  );
}


export function AttributeManager({ collectionName, attributeName, attributeNamePlural }: AttributeManagerProps) {
  const firestore = useFirestore();
  const { toast } = useToast();
  const [attributesCollection, loading] = useCollection(collection(firestore, collectionName));
  const attributes = attributesCollection?.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attribute)) || [];

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAttribute, setEditingAttribute] = useState<Attribute | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleOpenDialog = (attribute: Attribute | null = null) => {
    setEditingAttribute(attribute);
    setIsDialogOpen(true);
  };

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!firestore) return;
    setIsSubmitting(true);
    const data: any = { name: values.name };
    if (collectionName === 'categories') {
      data.slug = values.slug || values.name.toLowerCase().replace(/\s+/g, '-');
    }

    try {
      if (editingAttribute) {
        await updateDoc(doc(firestore, collectionName, editingAttribute.id), data);
        toast({ title: `${attributeName} updated.` });
      } else {
        await addDoc(collection(firestore, collectionName), data);
        toast({ title: `${attributeName} added.` });
      }
      setIsDialogOpen(false);
    } catch (error) {
        console.error(`Error saving ${attributeName}:`, error);
        const path = editingAttribute ? `${collectionName}/${editingAttribute.id}` : collectionName;
        const permissionError = new FirestorePermissionError({
          path,
          operation: editingAttribute ? 'update' : 'create',
          requestResourceData: data,
        });
        errorEmitter.emit('permission-error', permissionError);
    } finally {
        setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!firestore) return;
    try {
        await deleteDoc(doc(firestore, collectionName, id));
        toast({ title: `${attributeName} deleted.` });
    } catch (error) {
        console.error(`Error deleting ${attributeName}:`, error);
        const permissionError = new FirestorePermissionError({
            path: `${collectionName}/${id}`,
            operation: 'delete',
        });
        errorEmitter.emit('permission-error', permissionError);
    }
  };
  
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
            <CardTitle>{attributeNamePlural}</CardTitle>
            <CardDescription>Add, edit, or remove {attributeNamePlural.toLowerCase()}.</CardDescription>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) setEditingAttribute(null);
        }}>
          <DialogTrigger asChild>
            <Button onClick={() => handleOpenDialog()}>
              <PlusCircle className="mr-2 h-4 w-4" /> Add New
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
                <DialogTitle>{editingAttribute ? 'Edit' : 'Add'} {attributeName}</DialogTitle>
            </DialogHeader>
            <AttributeForm
                collectionName={collectionName}
                attributeName={attributeName}
                editingAttribute={editingAttribute}
                onSave={onSubmit}
                isSubmitting={isSubmitting}
            />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              {collectionName === 'categories' && <TableHead>Slug</TableHead>}
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={collectionName === 'categories' ? 3 : 2}>
                    <Skeleton className="h-6 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : attributes.map((attr) => (
              <TableRow key={attr.id}>
                <TableCell className="font-medium">{attr.name}</TableCell>
                {collectionName === 'categories' && <TableCell>{attr.slug}</TableCell>}
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(attr)}>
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
                            This will permanently delete the {attributeName.toLowerCase()} &quot;{attr.name}&quot;.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(attr.id)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
