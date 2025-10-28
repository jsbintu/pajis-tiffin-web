import { redirect } from 'next/navigation';
import { auth } from '@/auth/config';
import { DeliveryHeader } from '@/components/layout/delivery-header';
import { DeliverySidebar } from '@/components/layout/delivery-sidebar';

export const dynamic = 'force-dynamic'
export const revalidate = 0

async function getDeliveryDriver() {
  const session = await auth();
  
  if (!session?.user) {
    redirect('/login');
  }
  
  // Check if user has DELIVERY or ADMIN role
  const userRole = (session.user as any).role;
  const isDeliveryDriver = userRole === 'DELIVERY' || userRole === 'ADMIN';
  
  if (!isDeliveryDriver) {
    redirect('/');
  }
  
  return session.user;
}

export default async function DeliveryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getDeliveryDriver();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-background to-indigo-50">
      <DeliveryHeader user={user} />
      <div className="flex">
        <DeliverySidebar />
        <main className="flex-1 p-4 md:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
