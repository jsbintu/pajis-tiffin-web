'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  Package,
  Truck,
  CheckCircle2,
  User,
  MapPin,
  Mail,
  AlertCircle,
  ArrowLeft,
  Navigation,
  Clock,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

interface DeliveryDetail {
  id: string;
  status: string;
  customerName: string;
  customerEmail: string;
  deliveryAddress: {
    street: string;
    city: string;
    province: string;
    postalCode: string;
  };
  orderDetails: {
    dietType: string;
    familySize: string;
    servingSize: string;
    addons: any[];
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
    nextStatus: 'PICKED_UP',
    nextLabel: 'Mark as Picked Up',
  },
  PICKED_UP: {
    label: 'Picked Up',
    color: 'bg-blue-100 text-blue-800 border-blue-300',
    icon: Truck,
    iconColor: 'text-blue-600',
    nextStatus: 'IN_TRANSIT',
    nextLabel: 'Start Delivery',
  },
  IN_TRANSIT: {
    label: 'In Transit',
    color: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    icon: Navigation,
    iconColor: 'text-indigo-600',
    nextStatus: 'DELIVERED',
    nextLabel: 'Mark as Delivered',
  },
  DELIVERED: {
    label: 'Delivered',
    color: 'bg-green-100 text-green-800 border-green-300',
    icon: CheckCircle2,
    iconColor: 'text-green-600',
    nextStatus: null,
    nextLabel: null,
  },
};

export default function DeliveryDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const router = useRouter();
  const [delivery, setDelivery] = useState<DeliveryDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const fetchDelivery = useCallback(async () => {
    try {
      const response = await fetch(`/api/delivery/${params.id}`);
      if (response.ok) {
        const data = await response.json();
        setDelivery(data);
      }
    } catch (error) {
      console.error('Failed to fetch delivery:', error);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    fetchDelivery();
  }, [params.id, fetchDelivery]);

  const handleStatusUpdate = async (newStatus: string) => {
    setUpdating(true);
    try {
      const response = await fetch(`/api/delivery/${params.id}/status`, {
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
        await fetchDelivery();
      }
    } catch (error) {
      console.error('Failed to update status:', error);
    } finally {
      setUpdating(false);
    }
  };

  const openMap = () => {
    if (delivery) {
      const address = `${delivery.deliveryAddress.street}, ${delivery.deliveryAddress.city}, ${delivery.deliveryAddress.province} ${delivery.deliveryAddress.postalCode}`;
      const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
      window.open(url, '_blank');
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

  if (!delivery) {
    return (
      <Card className="p-12">
        <div className="text-center space-y-3">
          <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground" />
          <h3 className="text-lg font-semibold">Delivery not found</h3>
          <Button onClick={() => router.push('/delivery/my-deliveries')}>
            Back to Deliveries
          </Button>
        </div>
      </Card>
    );
  }

  const statusInfo = statusConfig[delivery.status as keyof typeof statusConfig];
  const StatusIcon = statusInfo?.icon || Package;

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
            onClick={() => router.push('/delivery/my-deliveries')}
            className="mb-2"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Deliveries
          </Button>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Delivery #{delivery.id.slice(0, 8)}
          </h1>
          <div className="flex items-center gap-2 mt-2">
            <StatusIcon className={cn('h-5 w-5', statusInfo?.iconColor)} />
            <Badge className={cn('border', statusInfo?.color)}>
              {statusInfo?.label}
            </Badge>
            {delivery.priority !== 'low' && (
              <Badge
                className={cn(
                  'border',
                  delivery.priority === 'high'
                    ? 'bg-red-100 text-red-800 border-red-300'
                    : 'bg-orange-100 text-orange-800 border-orange-300'
                )}
              >
                {delivery.priority === 'high' ? 'Urgent' : 'Medium Priority'}
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Customer & Delivery Information */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5 text-blue-600" />
                Customer Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="text-lg font-semibold">{delivery.customerName}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Contact</p>
                <div className="space-y-2 mt-2">
                  <a
                    href={`mailto:${delivery.customerEmail}`}
                    className="flex items-center gap-2 text-sm text-blue-600 hover:underline"
                  >
                    <Mail className="h-4 w-4" />
                    {delivery.customerEmail}
                  </a>
                </div>
              </div>
              <Separator />
              <div>
                <p className="text-sm text-muted-foreground mb-2 flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  Delivery Address
                </p>
                <div className="p-3 rounded-lg bg-muted/50 space-y-1">
                  <p className="font-medium">{delivery.deliveryAddress.street}</p>
                  <p className="text-sm text-muted-foreground">
                    {delivery.deliveryAddress.city}, {delivery.deliveryAddress.province}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {delivery.deliveryAddress.postalCode}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={openMap}
                  className="w-full mt-3"
                >
                  <Navigation className="h-4 w-4 mr-2" />
                  Open in Maps
                </Button>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">ETA</p>
                <p className="text-sm font-medium flex items-center gap-1 mt-1">
                  <Clock className="h-4 w-4" />
                  {new Date(delivery.estimatedDeliveryTime).toLocaleTimeString()}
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
                <Package className="h-5 w-5 text-blue-600" />
                Order Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Diet Type</p>
                  <Badge variant="outline" className="mt-1">
                    {delivery.orderDetails.dietType}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Family Size</p>
                  <Badge variant="outline" className="mt-1">
                    {delivery.orderDetails.familySize}
                  </Badge>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Serving Size</p>
                  <Badge variant="outline" className="mt-1">
                    {delivery.orderDetails.servingSize}
                  </Badge>
                </div>
              </div>

              {delivery.orderDetails.addons && delivery.orderDetails.addons.length > 0 && (
                <>
                  <Separator />
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">Add-ons</p>
                    <div className="space-y-2">
                      {delivery.orderDetails.addons.map((addon: any, index: number) => (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.3 + index * 0.1 }}
                          className="flex items-center justify-between text-sm p-2 rounded-lg bg-muted/50"
                        >
                          <span>{addon.addonType?.description || 'Extra item'}</span>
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
                  {new Date(delivery.createdAt).toLocaleString()}
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Status Update Actions */}
      {statusInfo?.nextStatus && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card>
            <CardHeader>
              <CardTitle>Update Delivery Status</CardTitle>
              <CardDescription>
                Current status: <strong>{statusInfo.label}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button
                onClick={() => handleStatusUpdate(statusInfo.nextStatus!)}
                disabled={updating}
                className="w-full h-12 text-lg bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600"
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

      {/* Delivery Instructions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
      >
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-blue-600" />
              Delivery Notes
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {delivery.priority === 'high' && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                  <span className="text-sm font-medium text-red-900">
                    High priority delivery - Deliver as soon as possible
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2 p-3 rounded-lg bg-blue-50 border border-blue-200">
                <Package className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-900">
                  Handle with care - Fresh food delivery
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
