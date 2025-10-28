'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Clock, 
  ChefHat, 
  Package, 
  CheckCircle2,
  RefreshCw,
  User,
} from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from '@/lib/utils';

interface Order {
  id: string;
  status: string;
  customerName: string;
  dietType: string;
  familySize: string;
  servingSize: string;
  urgency: 'high' | 'medium' | 'low';
  estimatedPrepTime: number;
  createdAt: string;
  addons: any[];
}

const statusConfig = {
  PENDING: {
    label: 'Pending',
    color: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    icon: Clock,
    iconColor: 'text-yellow-600',
  },
  IN_PREPARATION: {
    label: 'In Preparation',
    color: 'bg-blue-100 text-blue-800 border-blue-300',
    icon: ChefHat,
    iconColor: 'text-blue-600',
  },
  READY: {
    label: 'Ready',
    color: 'bg-green-100 text-green-800 border-green-300',
    icon: Package,
    iconColor: 'text-green-600',
  },
  PICKED_UP: {
    label: 'Completed',
    color: 'bg-gray-100 text-gray-800 border-gray-300',
    icon: CheckCircle2,
    iconColor: 'text-gray-600',
  },
};

const urgencyConfig = {
  high: { label: 'Urgent', color: 'bg-red-100 text-red-800 border-red-300' },
  medium: { label: 'Medium', color: 'bg-orange-100 text-orange-800 border-orange-300' },
  low: { label: 'Normal', color: 'bg-gray-100 text-gray-800 border-gray-300' },
};

function OrderCard({ order }: { order: Order }) {
  const [updating, setUpdating] = useState(false);
  const status = statusConfig[order.status as keyof typeof statusConfig];
  const urgency = urgencyConfig[order.urgency];
  const StatusIcon = status?.icon || Clock;

  const handleStatusUpdate = async (newStatus: string) => {
    setUpdating(true);
    try {
      const response = await fetch(`/api/kitchen/orders/${order.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (response.ok) {
        window.location.reload(); // Refresh the page
      }
    } catch (error) {
      console.error('Failed to update status:', error);
    } finally {
      setUpdating(false);
    }
  };

  const getNextStatus = () => {
    switch (order.status) {
      case 'PENDING':
        return 'IN_PREPARATION';
      case 'IN_PREPARATION':
        return 'READY';
      case 'READY':
        return 'PICKED_UP';
      default:
        return null;
    }
  };

  const getActionLabel = () => {
    switch (order.status) {
      case 'PENDING':
        return 'Start Preparation';
      case 'IN_PREPARATION':
        return 'Mark as Ready';
      case 'READY':
        return 'Mark as Picked Up';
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
      <Link href={`/kitchen/orders/${order.id}`}>
        <Card className="hover:shadow-lg transition-all duration-200 hover:-translate-y-1 cursor-pointer border-2">
          <CardHeader className="pb-3">
            <div className="flex items-start justify-between">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <StatusIcon className={cn('h-5 w-5', status?.iconColor)} />
                  <Badge className={cn('border', status?.color)}>
                    {status?.label}
                  </Badge>
                  {order.urgency !== 'low' && (
                    <Badge className={cn('border', urgency.color)}>
                      {urgency.label}
                    </Badge>
                  )}
                </div>
                <CardTitle className="text-lg">Order #{order.id.slice(0, 8)}</CardTitle>
              </div>
              <div className="text-right text-sm text-muted-foreground">
                {new Date(order.createdAt).toLocaleTimeString()}
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">{order.customerName}</span>
            </div>

            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className="text-xs">
                {order.dietType}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {order.familySize}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {order.servingSize}
              </Badge>
            </div>

            {order.addons && order.addons.length > 0 && (
              <div className="text-xs text-muted-foreground">
                + {order.addons.length} addon(s)
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t">
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                ~{order.estimatedPrepTime} min
              </div>
              {nextStatus && actionLabel && (
                <Button
                  size="sm"
                  onClick={(e) => {
                    e.preventDefault();
                    handleStatusUpdate(nextStatus);
                  }}
                  disabled={updating}
                  className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600"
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

export default function KitchenOrdersPage() {
  const searchParams = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState(searchParams.get('status') || 'all');

  const fetchOrders = useCallback(async () => {
    try {
      const status = activeTab === 'all' ? '' : activeTab;
      const response = await fetch(`/api/kitchen/orders?status=${status}`);
      if (response.ok) {
        const data = await response.json();
        setOrders(data);
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activeTab]);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 30000);
    return () => clearInterval(interval);
  }, [activeTab, fetchOrders]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchOrders();
  };

  const filterOrders = (status: string) => {
    if (status === 'all') return orders;
    return orders.filter((order) => order.status === status);
  };

  const counts = {
    all: orders.length,
    PENDING: orders.filter((o) => o.status === 'PENDING').length,
    IN_PREPARATION: orders.filter((o) => o.status === 'IN_PREPARATION').length,
    READY: orders.filter((o) => o.status === 'READY').length,
    PICKED_UP: orders.filter((o) => o.status === 'PICKED_UP').length,
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
            Order Queue
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage incoming orders and preparation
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
          <TabsTrigger value="PENDING" className="gap-2">
            Pending <Badge variant="secondary">{counts.PENDING}</Badge>
          </TabsTrigger>
          <TabsTrigger value="IN_PREPARATION" className="gap-2">
            In Prep <Badge variant="secondary">{counts.IN_PREPARATION}</Badge>
          </TabsTrigger>
          <TabsTrigger value="READY" className="gap-2">
            Ready <Badge variant="secondary">{counts.READY}</Badge>
          </TabsTrigger>
          <TabsTrigger value="PICKED_UP" className="gap-2">
            Completed <Badge variant="secondary">{counts.PICKED_UP}</Badge>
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
          ) : filterOrders(activeTab).length === 0 ? (
            <Card className="p-12">
              <div className="text-center space-y-3">
                <Package className="h-12 w-12 mx-auto text-muted-foreground" />
                <h3 className="text-lg font-semibold">No orders found</h3>
                <p className="text-sm text-muted-foreground">
                  {activeTab === 'all'
                    ? 'No orders in the queue'
                    : `No orders with status: ${statusConfig[activeTab as keyof typeof statusConfig]?.label}`}
                </p>
              </div>
            </Card>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence mode="popLayout">
                {filterOrders(activeTab).map((order) => (
                  <OrderCard key={order.id} order={order} />
                ))}
              </AnimatePresence>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
