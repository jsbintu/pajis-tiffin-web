'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Package,
  Truck,
  CheckCircle2,
  Clock,
  RefreshCw,
  User,
  MapPin,
  Phone,
  Navigation,
} from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface Delivery {
  id: string;
  status: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: {
    street: string;
    city: string;
    province: string;
    postalCode: string;
  };
  estimatedDeliveryTime: string;
  priority: 'high' | 'medium' | 'low';
  createdAt: string;
}

const statusConfig = {
  READY: {
    label: 'Ready for Pickup',
    color: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    icon: Package,
    iconColor: 'text-yellow-600',
  },
  PICKED_UP: {
    label: 'Picked Up',
    color: 'bg-blue-100 text-blue-800 border-blue-300',
    icon: Truck,
    iconColor: 'text-blue-600',
  },
  IN_TRANSIT: {
    label: 'In Transit',
    color: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    icon: Navigation,
    iconColor: 'text-indigo-600',
  },
  DELIVERED: {
    label: 'Delivered',
    color: 'bg-green-100 text-green-800 border-green-300',
    icon: CheckCircle2,
    iconColor: 'text-green-600',
  },
};

const priorityConfig = {
  high: { label: 'Urgent', color: 'bg-red-100 text-red-800 border-red-300' },
  medium: { label: 'Medium', color: 'bg-orange-100 text-orange-800 border-orange-300' },
  low: { label: 'Normal', color: 'bg-gray-100 text-gray-800 border-gray-300' },
};

function DeliveryCard({ delivery }: { delivery: Delivery }) {
  const [updating, setUpdating] = useState(false);
  const status = statusConfig[delivery.status as keyof typeof statusConfig];
  const priority = priorityConfig[delivery.priority];
  const StatusIcon = status?.icon || Package;

  const handleStatusUpdate = async (newStatus: string) => {
    setUpdating(true);
    try {
      const response = await fetch(`/api/delivery/${delivery.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: newStatus,
          proofOfDelivery: {
            timestamp: new Date().toISOString(),
          },
        }),
      });
      if (response.ok) {
        window.location.reload();
      }
    } catch (error) {
      console.error('Failed to update status:', error);
    } finally {
      setUpdating(false);
    }
  };

  const getNextStatus = () => {
    switch (delivery.status) {
      case 'READY':
        return 'PICKED_UP';
      case 'PICKED_UP':
        return 'IN_TRANSIT';
      case 'IN_TRANSIT':
        return 'DELIVERED';
      default:
        return null;
    }
  };

  const getActionLabel = () => {
    switch (delivery.status) {
      case 'READY':
        return 'Mark as Picked Up';
      case 'PICKED_UP':
        return 'Start Delivery';
      case 'IN_TRANSIT':
        return 'Mark as Delivered';
      default:
        return null;
    }
  };

  const nextStatus = getNextStatus();
  const actionLabel = getActionLabel();

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2 }}
    >
      <Link href={`/delivery/${delivery.id}`}>
        <Card className="hover:shadow-lg transition-all duration-200 hover:-translate-y-1 cursor-pointer border-2">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <StatusIcon className={cn('h-5 w-5', status?.iconColor)} />
                  <Badge className={cn('border', status?.color)}>
                    {status?.label}
                  </Badge>
                  {delivery.priority !== 'low' && (
                    <Badge className={cn('border', priority.color)}>
                      {priority.label}
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-lg">
                  Delivery #{delivery.id.slice(0, 8)}
                </CardTitle>
              </div>
              <div className="text-right text-sm text-muted-foreground">
                {new Date(delivery.createdAt).toLocaleTimeString()}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">{delivery.customerName}</span>
            </div>

            {delivery.customerPhone && (
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>{delivery.customerPhone}</span>
              </div>
            )}

            <div className="flex items-start gap-2 text-sm">
              <MapPin className="h-4 w-4 text-muted-foreground mt-0.5" />
              <div>
                <p className="font-medium">{delivery.deliveryAddress.street}</p>
                <p className="text-muted-foreground">
                  {delivery.deliveryAddress.city}, {delivery.deliveryAddress.province}{' '}
                  {delivery.deliveryAddress.postalCode}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t">
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                ETA: {new Date(delivery.estimatedDeliveryTime).toLocaleTimeString()}
              </div>
              {nextStatus && actionLabel && (
                <Button
                  size="sm"
                  onClick={(e) => {
                    e.preventDefault();
                    handleStatusUpdate(nextStatus);
                  }}
                  disabled={updating}
                  className="bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600"
                >
                  {updating ? 'Updating...' : actionLabel}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  );
}

export default function MyDeliveriesPage() {
  const searchParams = useSearchParams();
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState(searchParams.get('status') || 'all');

  const fetchDeliveries = useCallback(async () => {
    try {
      const status = activeTab === 'all' ? '' : activeTab;
      const response = await fetch(`/api/delivery/my-deliveries?status=${status}`);
      if (response.ok) {
        const data = await response.json();
        setDeliveries(data);
      }
    } catch (error) {
      console.error('Failed to fetch deliveries:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchDeliveries();
    const interval = setInterval(fetchDeliveries, 30000);
    return () => clearInterval(interval);
  }, [activeTab, fetchDeliveries]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDeliveries();
  };

  const filterDeliveries = (status: string) => {
    if (status === 'all') return deliveries;
    return deliveries.filter((delivery) => delivery.status === status);
  };

  const counts = {
    all: deliveries.length,
    READY: deliveries.filter((d) => d.status === 'READY').length,
    PICKED_UP: deliveries.filter((d) => d.status === 'PICKED_UP').length,
    IN_TRANSIT: deliveries.filter((d) => d.status === 'IN_TRANSIT').length,
    DELIVERED: deliveries.filter((d) => d.status === 'DELIVERED').length,
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            My Deliveries
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your assigned deliveries
          </p>
        </div>
        <Button
          onClick={handleRefresh}
          disabled={refreshing}
          variant="outline"
          size="sm"
          className="gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="all" className="gap-2">
            All <Badge variant="secondary">{counts.all}</Badge>
          </TabsTrigger>
          <TabsTrigger value="READY" className="gap-2">
            Ready <Badge variant="secondary">{counts.READY}</Badge>
          </TabsTrigger>
          <TabsTrigger value="PICKED_UP" className="gap-2">
            Picked Up <Badge variant="secondary">{counts.PICKED_UP}</Badge>
          </TabsTrigger>
          <TabsTrigger value="IN_TRANSIT" className="gap-2">
            In Transit <Badge variant="secondary">{counts.IN_TRANSIT}</Badge>
          </TabsTrigger>
          <TabsTrigger value="DELIVERED" className="gap-2">
            Delivered <Badge variant="secondary">{counts.DELIVERED}</Badge>
          </TabsTrigger>
        </TabsList>

        <TabsContent value={activeTab} className="space-y-4">
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="h-6 w-32" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-20 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : filterDeliveries(activeTab).length === 0 ? (
            <Card className="p-12">
              <div className="text-center space-y-3">
                <Package className="h-12 w-12 mx-auto text-muted-foreground" />
                <h3 className="text-lg font-semibold">No deliveries found</h3>
                <p className="text-sm text-muted-foreground">
                  {activeTab === 'all'
                    ? 'No deliveries assigned'
                    : `No deliveries with status: ${statusConfig[activeTab as keyof typeof statusConfig]?.label}`}
                </p>
              </div>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {filterDeliveries(activeTab).map((delivery) => (
                  <DeliveryCard key={delivery.id} delivery={delivery} />
                ))}
              </AnimatePresence>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
