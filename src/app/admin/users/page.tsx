
'use client';

import { useState, useEffect } from 'react';
import { useCollection } from 'react-firebase-hooks/firestore';
import { collection, query, orderBy, limit, startAfter, getDocs, DocumentData } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { User } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Edit } from 'lucide-react';

const USERS_PER_PAGE = 10;

function UserTableSkeleton() {
    return Array.from({ length: USERS_PER_PAGE }).map((_, i) => (
        <TableRow key={i}>
            <TableCell><Skeleton className="h-10 w-10 rounded-full" /></TableCell>
            <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
            <TableCell><Skeleton className="h-4 w-[200px]" /></TableCell>
            <TableCell><Skeleton className="h-6 w-20" /></TableCell>
            <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
        </TableRow>
    ));
}

export default function AdminUsersPage() {
    const firestore = useFirestore();
    const [users, setUsers] = useState<User[]>([]);
    const [loading, setLoading] = useState(true);
    
    const [currentPage, setCurrentPage] = useState(1);
    const [lastVisible, setLastVisible] = useState<DocumentData | null>(null);
    const [pageCursors, setPageCursors] = useState<{ [page: number]: DocumentData | null }>({ 1: null });
    const [isNextPageAvailable, setIsNextPageAvailable] = useState(true);


    const fetchUsers = async (page: number, direction: 'next' | 'prev' | 'stay' = 'stay') => {
        if (!firestore) return;
        setLoading(true);

        const usersRef = collection(firestore, 'users');
        let q;

        const startAfterCursor = direction === 'next' ? lastVisible : pageCursors[page];

        if (startAfterCursor) {
            q = query(usersRef, orderBy('email'), startAfter(startAfterCursor), limit(USERS_PER_PAGE + 1));
        } else {
            q = query(usersRef, orderBy('email'), limit(USERS_PER_PAGE + 1));
        }

        try {
            const documentSnapshots = await getDocs(q);
            const newUsers = documentSnapshots.docs.map(doc => ({ uid: doc.id, ...doc.data() } as User));

            const hasNext = newUsers.length > USERS_PER_PAGE;
            setIsNextPageAvailable(hasNext);
            
            const currentPageUsers = newUsers.slice(0, USERS_PER_PAGE);
            setUsers(currentPageUsers);

            const lastDoc = documentSnapshots.docs[currentPageUsers.length -1];
            
            if (direction === 'next') {
                const nextPage = page + 1;
                setPageCursors(prev => ({ ...prev, [nextPage]: lastDoc ?? null }));
                setCurrentPage(nextPage);
            } else if (direction === 'prev') {
                const prevPage = Math.max(1, page - 1);
                setCurrentPage(prevPage);
            }

            setLastVisible(lastDoc);

        } catch (err) {
            console.error("Error fetching users:", err);
            // Optionally, set an error state and display a message to the user
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers(1, 'stay');
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [firestore]);


    const handleNextPage = () => {
        if (!isNextPageAvailable) return;
        fetchUsers(currentPage, 'next');
    };

    const handlePreviousPage = () => {
        if (currentPage <= 1) return;
        fetchUsers(currentPage - 1, 'prev');
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold">Users</h1>
                <p className="text-muted-foreground">Manage all registered users.</p>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>User List</CardTitle>
                    <CardDescription>{loading ? 'Loading users...' : `Showing page ${currentPage}.`}</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[64px]">Avatar</TableHead>
                                <TableHead>Name</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <UserTableSkeleton />
                            ) : users.length > 0 ? (
                                users.map(user => (
                                    <TableRow key={user.uid}>
                                        <TableCell>
                                            <Avatar>
                                                <AvatarImage src={user.photoURL ?? undefined} alt={user.displayName ?? ''} />
                                                <AvatarFallback>{user.email?.[0].toUpperCase()}</AvatarFallback>
                                            </Avatar>
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            {user.displayName || 'N/A'}
                                        </TableCell>
                                        <TableCell>
                                            {user.email}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                                                {user.role}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button asChild variant="ghost" size="icon">
                                                <Link href={`/admin/users/${user.uid}`}>
                                                    <Edit className="h-4 w-4" />
                                                </Link>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        No users found.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter>
                     <div className="flex justify-between items-center w-full">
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
                </CardFooter>
            </Card>
        </div>
    )
}
