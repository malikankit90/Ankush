
'use client';

import { useUser } from '@/firebase';
import { ShieldAlert, LoaderCircle, Baby, LayoutDashboard, Package, Menu, Users, Tags, ShoppingBasket, Undo2, FlaskConical } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuItem, SidebarMenuButton } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';


function AdminMobileSidebar() {
    const pathname = usePathname();
    return (
        <Sheet>
            <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                    <Menu />
                    <span className="sr-only">Toggle Menu</span>
                </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-[300px] p-0 flex flex-col">
                <SheetHeader className="p-4 border-b">
                     <SheetTitle>
                         <div className="flex items-center gap-2">
                             <Baby className="h-6 w-6 text-primary" />
                             <span className="font-bold text-xl">Admin Menu</span>
                         </div>
                     </SheetTitle>
                </SheetHeader>
                <SidebarProvider>
                  <Sidebar>
                    <SidebarContent className="p-4">
                        <SidebarMenu>
                            <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname === '/admin'}>
                                    <Link href="/admin">
                                        <LayoutDashboard />
                                        <span>Dashboard</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname.startsWith('/admin/products')}>
                                    <Link href="/admin/products">
                                        <Package />
                                        <span>Products</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                             <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname.startsWith('/admin/attributes')}>
                                    <Link href="/admin/attributes">
                                        <Tags />
                                        <span>Attributes</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                             <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname.startsWith('/admin/orders')}>
                                    <Link href="/admin/orders">
                                        <ShoppingBasket />
                                        <span>Orders</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                            <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname.startsWith('/admin/returns')}>
                                    <Link href="/admin/returns">
                                        <Undo2 />
                                        <span>Returns</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                             <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname.startsWith('/admin/users')}>
                                    <Link href="/admin/users">
                                        <Users />
                                        <span>Users</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                             <SidebarMenuItem>
                                <SidebarMenuButton asChild isActive={pathname.startsWith('/admin/developer')}>
                                    <Link href="/admin/developer">
                                        <FlaskConical />
                                        <span>Developer</span>
                                    </Link>
                                </SidebarMenuButton>
                            </SidebarMenuItem>
                        </SidebarMenu>
                    </SidebarContent>
                  </Sidebar>
                </SidebarProvider>
            </SheetContent>
        </Sheet>
    )
}

function AdminDesktopSidebar() {
    const pathname = usePathname();

    return (
        <SidebarProvider>
            <Sidebar className='hidden md:flex'>
                <SidebarHeader>
                    <div className="flex items-center gap-2 p-2">
                        <Button variant="ghost" size="icon" className="flex-shrink-0" asChild>
                            <Link href="/">
                                <Baby className="text-primary" />
                            </Link>
                        </Button>
                        <div className="flex-1 overflow-hidden">
                            <h2 className="font-bold text-xl truncate">Admin Panel</h2>
                        </div>
                    </div>
                </SidebarHeader>
                <SidebarContent>
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton asChild isActive={pathname === '/admin'}>
                                <Link href="/admin">
                                    <LayoutDashboard />
                                    <span>Dashboard</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton asChild isActive={pathname.startsWith('/admin/products')}>
                                <Link href="/admin/products">
                                    <Package />
                                    <span>Products</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                         <SidebarMenuItem>
                            <SidebarMenuButton asChild isActive={pathname.startsWith('/admin/attributes')}>
                                <Link href="/admin/attributes">
                                    <Tags />
                                    <span>Attributes</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton asChild isActive={pathname.startsWith('/admin/orders')}>
                                <Link href="/admin/orders">
                                    <ShoppingBasket />
                                    <span>Orders</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton asChild isActive={pathname.startsWith('/admin/returns')}>
                                <Link href="/admin/returns">
                                    <Undo2 />
                                    <span>Returns</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                        <SidebarMenuItem>
                            <SidebarMenuButton asChild isActive={pathname.startsWith('/admin/users')}>
                                <Link href="/admin/users">
                                    <Users />
                                    <span>Users</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                         <SidebarMenuItem>
                            <SidebarMenuButton asChild isActive={pathname.startsWith('/admin/developer')}>
                                <Link href="/admin/developer">
                                    <FlaskConical />
                                    <span>Developer</span>
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarContent>
            </Sidebar>
        </SidebarProvider>
    );
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading } = useUser();
  const pathname = usePathname();

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <LoaderCircle className="animate-spin text-primary" size={32} />
      </div>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-background text-center p-4">
        <ShieldAlert className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-3xl font-bold">Access Denied</h1>
        <p className="mt-2 text-muted-foreground">
          You do not have permission to view this page.
        </p>
        <Button asChild className="mt-6">
          <Link href="/">Return to Homepage</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen">
        <AdminDesktopSidebar />
        <div className="flex flex-col flex-1">
            <header className="md:hidden sticky top-0 z-10 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
                 <AdminMobileSidebar />
                 <h1 className="font-semibold text-lg capitalize">{pathname.split('/').pop()?.replace('-', ' ') || 'Dashboard'}</h1>
            </header>
            <main className="flex-1">
                 <div className="p-6 mx-auto w-full max-w-7xl">
                    {children}
                </div>
            </main>
        </div>
    </div>
  );
}
