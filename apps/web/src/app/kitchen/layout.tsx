import { redirect } from 'next/navigation';
import { auth } from '@/auth/config';
import { KitchenHeader } from '@/components/layout/kitchen-header';
import { KitchenSidebar } from '@/components/layout/kitchen-sidebar';

export const dynamic = 'force-dynamic'
export const revalidate = 0

async function getKitchenStaff() {
  const session = await auth();
  
  if (!session?.user) {
    redirect('/login');
  }
  
  // Check if user has KITCHEN_STAFF or ADMIN role
  const userRole = (session.user as any).role;
  const isKitchenStaff = userRole === 'KITCHEN_STAFF' || userRole === 'ADMIN';
  
  if (!isKitchenStaff) {
    redirect('/');
  }
  
  return session.user;
}

export default async function KitchenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getKitchenStaff();

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-background to-red-50">
      <KitchenHeader user={user} />
      <div className="flex">
        <KitchenSidebar />
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
