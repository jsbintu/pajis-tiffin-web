'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Clock,
  ChefHat,
  Package,
  CheckCircle2,
  User,
  MapPin,
  Mail,
  AlertCircle,
  ArrowLeft,
  Utensils,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface OrderDetail {
  id: string;
  status: string;
  customerName: string;
  customerEmail: string;
  dietType: string;
  familySize: string;
  servingSize: string;
  urgency: 'high' | 'medium' | 'low';
  estimatedPrepTime: number;
  createdAt: string;
  subscription: {
    deliveryAddress: {
      street: string;
      city: string;
      province: string;
      postalCode: string;
    };
  };
  addons: Array<{
    addonType: {
      key: string;
      description: string;
    };
    quantity: number;
  }>;
}

const statusConfig = {
  PENDING: {
    label: 'Pending',
    color: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    icon: Clock,
    iconColor: 'text-yellow-600',
    nextStatus: 'IN_PREPARATION',
    nextLabel: 'Start Preparation',
  },
  IN_PREPARATION: {
    label: 'In Preparation',
    color: 'bg-blue-100 text-blue-800 border-blue-300',
    icon: ChefHat,
    iconColor: 'text-blue-600',
    nextStatus: 'READY',
    nextLabel: 'Mark as Ready',
  },
  READY: {
    label: 'Ready for Pickup',
    color: 'bg-green-100 text-green-800 border-green-300',
    icon: Package,
    iconColor: 'text-green-600',
    nextStatus: 'PICKED_UP',
    nextLabel: 'Mark as Picked Up',
  },
  PICKED_UP: {
    label: 'Completed',
    color: 'bg-gray-100 text-gray-800 border-gray-300',
    icon: CheckCircle2,
    iconColor: 'text-gray-600',
    nextStatus: null,
    nextLabel: null,
  },
};

export default function KitchenOrderDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [notes, setNotes] = useState('');

  const fetchOrder = useCallback(async () => {
    try {
      const response = await fetch(`/api/kitchen/orders/${params.id}`);
      if (response.ok) {
        const data = await response.json();
        setOrder(data);
      }
    } catch (error) {
      console.error('Failed to fetch order:', error);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    fetchOrder();
  }, [params.id, fetchOrder]);

  const handleStatusUpdate = async (newStatus: string) => {
    setUpdating(true);
    try {
      const response = await fetch(`/api/kitchen/orders/${params.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, notes }),
      });
      if (response.ok) {
        await fetchOrder();
        setNotes('');
      }
    } catch (error) {
      console.error('Failed to update status:', error);
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-6 md:grid-cols-2">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <Card className="p-12">
        <div className="text-center space-y-3">
          <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground" />
          <h3 className="text-lg font-semibold">Order not found</h3>
          <Button onClick={() => router.push('/kitchen/orders')}>
            Back to Orders
          </Button>
        </div>
      </Card>
    );
  }

  const statusInfo = statusConfig[order.status as keyof typeof statusConfig];
  const StatusIcon = statusInfo?.icon || Clock;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/kitchen/orders')}
            className="mb-2"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Orders
          </Button>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
            Order #{order.id.slice(0, 8)}
          </h1>
          <div className="flex items-center gap-2 mt-2">
            <StatusIcon className={cn('h-5 w-5', statusInfo?.iconColor)} />
            <Badge className={cn('border', statusInfo?.color)}>
              {statusInfo?.label}
            </Badge>
            {order.urgency !== 'low' && (
              <Badge
                className={cn(
                  'border',
                  order.urgency === 'high'
                    ? 'bg-red-100 text-red-800 border-red-300'
                    : 'bg-orange-100 text-orange-800 border-orange-300'
                )}
              >
                {order.urgency === 'high' ? 'Urgent' : 'Medium Priority'}
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Customer Information */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-orange-600" />
                Customer Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="text-lg font-semibold">{order.customerName}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Email</p>
                <p className="text-sm flex items-center gap-2">
                  <Mail className="h-4 w-4" />
                  {order.customerEmail}
                </p>
              </div>
              <Separator />
              <div>
                <p className="text-sm text-muted-foreground mb-2">
                  <MapPin className="h-4 w-4 inline mr-1" />
                  Delivery Address
                </p>
                <p className="text-sm">
                  {order.subscription.deliveryAddress.street}<br />
                  {order.subscription.deliveryAddress.city}, {order.subscription.deliveryAddress.province}<br />
                  {order.subscription.deliveryAddress.postalCode}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Order Details */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Utensils className="h-5 w-5 text-orange-600" />
                Order Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Diet Type</p>
                  <Badge variant="outline" className="mt-1">
                    {order.dietType}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Family Size</p>
                  <Badge variant="outline" className="mt-1">
                    {order.familySize}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Serving Size</p>
                  <Badge variant="outline" className="mt-1">
                    {order.servingSize}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Prep Time</p>
                  <p className="text-sm font-semibold mt-1 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    ~{order.estimatedPrepTime} min
                  </p>
                </div>
              </div>

              {order.addons && order.addons.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Add-ons</p>
                    <div className="space-y-2">
                      {order.addons.map((addon, index) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.3 + index * 0.1 }}
                          className="flex items-center justify-between text-sm p-2 rounded-lg bg-muted/50"
                        >
                          <span>{addon.addonType.description}</span>
                          <Badge variant="secondary">x{addon.quantity}</Badge>
                        </motion.div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <Separator />
              <div>
                <p className="text-sm text-muted-foreground">Order Placed</p>
                <p className="text-sm mt-1">
                  {new Date(order.createdAt).toLocaleString()}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Status Update Section */}
      {statusInfo?.nextStatus && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Update Order Status</CardTitle>
              <CardDescription>
                Current status: <strong>{statusInfo.label}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="notes">Notes (optional)</Label>
                <Textarea
                  id="notes"
                  placeholder="Add any notes about the preparation..."
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className="mt-2"
                />
              </div>
              <Button
                onClick={() => handleStatusUpdate(statusInfo.nextStatus!)}
                disabled={updating}
                className="w-full h-12 text-lg bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600"
                size="lg"
              >
                {updating ? (
                  <>
                    <span className="animate-spin mr-2">⏳</span>
                    Updating...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-2 h-5 w-5" />
                    {statusInfo.nextLabel}
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      )}

      {/* Special Instructions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-orange-600" />
              Special Instructions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {order.dietType === 'VEG' && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-green-50 border border-green-200">
                  <div className="h-2 w-2 rounded-full bg-green-600" />
                  <span className="text-sm font-medium text-green-900">
                    Vegetarian - No meat products
                  </span>
                </div>
              )}
              {order.dietType === 'NON_VEG' && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-orange-50 border border-orange-200">
                  <div className="h-2 w-2 rounded-full bg-orange-600" />
                  <span className="text-sm font-medium text-orange-900">
                    Non-Vegetarian - Include meat products
                  </span>
                </div>
              )}
              {order.urgency === 'high' && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                  <span className="text-sm font-medium text-red-900">
                    High priority order - Prepare as soon as possible
                  </span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
