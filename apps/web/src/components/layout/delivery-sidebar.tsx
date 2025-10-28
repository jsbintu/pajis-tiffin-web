'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import {
  LayoutDashboard,
  Truck,
  History,
  BarChart3,
  Menu,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';

const navigation = [
  {
    name: 'Dashboard',
    href: '/delivery',
    icon: LayoutDashboard,
  },
  {
    name: 'My Deliveries',
    href: '/delivery/my-deliveries',
    icon: Truck,
  },
  {
    name: 'History',
    href: '/delivery/history',
    icon: History,
  },
  {
    name: 'Performance',
    href: '/delivery/performance',
    icon: BarChart3,
  },
];

function NavLinks() {
  const pathname = usePathname();

  return (
    <>
      {navigation.map((item) => {
        const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
        return (
          <Link
            key={item.name}
            href={item.href}
            className={cn(
              'flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all',
              isActive
                ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-lg shadow-blue-500/30'
                : 'text-muted-foreground hover:bg-blue-100 hover:text-blue-900'
            )}
          >
            <item.icon className="h-5 w-5" />
            {item.name}
          </Link>
        );
      })}
    </>
  );
}

export function DeliverySidebar() {
  return (
    <>
      {/* Mobile Navigation */}
      <Sheet>
        <SheetTrigger asChild className="lg:hidden">
          <Button variant="ghost" size="sm" className="mr-2">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle navigation</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 bg-gradient-to-b from-blue-50 to-white">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2">
              <Truck className="h-6 w-6 text-blue-600" />
              Delivery
            </SheetTitle>
          </SheetHeader>
          <nav className="mt-6 space-y-1">
            <NavLinks />
          </nav>
        </SheetContent>
      </Sheet>

      {/* Desktop Navigation */}
      <aside className="hidden lg:block w-64 border-r bg-gradient-to-b from-blue-50/50 to-white min-h-[calc(100vh-4rem)]">
        <div className="p-4">
          <div className="flex items-center gap-2 px-3 py-2 mb-4">
            <Truck className="h-6 w-6 text-blue-600" />
            <span className="font-semibold text-lg bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
              Delivery
            </span>
          </div>
          <nav className="space-y-1">
            <NavLinks />
          </nav>
        </div>
      </aside>
    </>
  );
}
