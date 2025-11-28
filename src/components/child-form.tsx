'use client';

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { useUser, useFirestore } from "@/firebase";
import { collection, addDoc, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import { Child } from "@/lib/types";
import { useToast } from "@/hooks/use-toast";
import { errorEmitter } from "@/firebase/error-emitter";
import { FirestorePermissionError } from "@/firebase/errors";
import { useEffect } from "react";

const formSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters."),
  birthdate: z.date({
    required_error: "A date of birth is required.",
  }),
});

interface ChildFormProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    editingChild: Child | null;
}

export function ChildForm({ isOpen, setIsOpen, editingChild }: ChildFormProps) {
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            name: editingChild?.name || "",
            birthdate: editingChild ? new Date(editingChild.birthdate) : undefined,
        },
    });

    // Reset form when editingChild changes
    useEffect(() => {
        if (isOpen) {
            form.reset({
                name: editingChild?.name || "",
                birthdate: editingChild ? new Date(editingChild.birthdate) : undefined,
            });
        }
    }, [isOpen, editingChild, form]);


    async function onSubmit(values: z.infer<typeof formSchema>) {
        if (!user || !firestore) return;

        const formattedValues = {
            ...values,
            birthdate: format(values.birthdate, 'yyyy-MM-dd'),
        };

        try {
            if (editingChild) {
                const childRef = doc(firestore, `users/${user.uid}/children`, editingChild.id);
                await updateDoc(childRef, formattedValues);
                toast({ title: "Profile updated!", description: `${values.name}'s profile has been updated.` });
            } else {
                const childrenRef = collection(firestore, `users/${user.uid}/children`);
                await addDoc(childrenRef, formattedValues);
                toast({ title: "Profile added!", description: `${values.name} has been added.` });
            }
            setIsOpen(false);
        } catch (error) {
            console.error("Error saving child profile:", error);
            const path = editingChild ? `users/${user.uid}/children/${editingChild.id}` : `users/${user.uid}/children`;
            const operation = editingChild ? 'update' : 'create';
            const permissionError = new FirestorePermissionError({ path, operation, requestResourceData: formattedValues });
            errorEmitter.emit('permission-error', permissionError);
        }
    }

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{editingChild ? 'Edit Child Profile' : 'Add Child Profile'}</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                        <FormField
                            control={form.control}
                            name="name"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Name</FormLabel>
                                    <FormControl>
                                        <Input placeholder="E.g., Leo" {...field} />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="birthdate"
                            render={({ field }) => (
                                <FormItem className="flex flex-col">
                                    <FormLabel>Birthdate</FormLabel>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <FormControl>
                                                <Button
                                                    variant={"outline"}
                                                    className={cn(
                                                        "w-full pl-3 text-left font-normal",
                                                        !field.value && "text-muted-foreground"
                                                    )}
                                                >
                                                    {field.value ? (
                                                        format(field.value, "PPP")
                                                    ) : (
                                                        <span>Pick a date</span>
                                                    )}
                                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                                </Button>
                                            </FormControl>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0" align="start">
                                            <Calendar
                                                mode="single"
                                                selected={field.value}
                                                onSelect={field.onChange}
                                                disabled={(date) =>
                                                    date > new Date() || date < new Date("1900-01-01")
                                                }
                                                initialFocus
                                            />
                                        </PopoverContent>
                                    </Popover>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <Button type="submit">Save</Button>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
}
