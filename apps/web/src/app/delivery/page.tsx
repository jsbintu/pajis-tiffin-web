'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Package,
  Truck,
  CheckCircle2,
  Clock,
  TrendingUp,
  RefreshCw,
  MapPin,
} from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';

interface DeliverySummary {
  date: string;
  scheduled: number;
  pickedUp: number;
  inTransit: number;
  delivered: number;
  total: number;
  remaining: number;
}

export default function DeliveryDashboard() {
  const [summary, setSummary] = useState<DeliverySummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSummary = async () => {
    try {
      const response = await fetch('/api/delivery/summary');
      if (response.ok) {
        const data = await response.json();
        setSummary(data);
      }
    } catch (error) {
      console.error('Failed to fetch delivery summary:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSummary();
    const interval = setInterval(fetchSummary, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchSummary();
  };

  const stats = [
    {
      title: 'Pending Pickup',
      value: summary?.scheduled || 0,
      icon: Clock,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100',
      href: '/delivery/my-deliveries?status=READY',
    },
    {
      title: 'In Transit',
      value: summary?.inTransit || 0,
      icon: Truck,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      href: '/delivery/my-deliveries?status=IN_TRANSIT',
    },
    {
      title: 'Delivered Today',
      value: summary?.delivered || 0,
      icon: CheckCircle2,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      href: '/delivery/history',
    },
    {
      title: 'Remaining',
      value: summary?.remaining || 0,
      icon: Package,
      color: 'text-orange-600',
      bgColor: 'bg-orange-100',
      href: '/delivery/my-deliveries',
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Delivery Dashboard
          </h1>
          <p className="text-muted-foreground mt-1">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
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

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardHeader className="pb-3">
                  <Skeleton className="h-4 w-24" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-10 w-16" />
                </CardContent>
              </Card>
            ))
          : stats.map((stat, index) => (
              <motion.div
                key={stat.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Link href={stat.href}>
                  <Card className="hover:shadow-lg transition-all duration-200 hover:-translate-y-1 cursor-pointer border-2 hover:border-primary/50">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        {stat.title}
                      </CardTitle>
                      <div className={`p-2 rounded-full ${stat.bgColor}`}>
                        <stat.icon className={`h-4 w-4 ${stat.color}`} />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className={`text-3xl font-bold ${stat.color}`}>
                        {stat.value}
                      </div>
                      {stat.value > 0 && (
                        <p className="text-xs text-muted-foreground mt-1">
                          Click to view →
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </Link>
              </motion.div>
            ))}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Manage your deliveries</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Link href="/delivery/my-deliveries">
            <Button className="w-full h-20 text-lg bg-gradient-to-r from-blue-500 to-indigo-500 hover:from-blue-600 hover:to-indigo-600" size="lg">
              <Truck className="mr-2 h-5 w-5" />
              My Deliveries
            </Button>
          </Link>
          <Link href="/delivery/my-deliveries?status=IN_TRANSIT">
            <Button
              className="w-full h-20 text-lg"
              variant="outline"
              size="lg"
            >
              <MapPin className="mr-2 h-5 w-5" />
              Active Routes
            </Button>
          </Link>
          <Link href="/delivery/history">
            <Button
              className="w-full h-20 text-lg"
              variant="outline"
              size="lg"
            >
              <TrendingUp className="mr-2 h-5 w-5" />
              View History
            </Button>
          </Link>
        </CardContent>
      </Card>

      {/* Today's Progress */}
      {summary && summary.total > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s Progress</CardTitle>
            <CardDescription>Delivery completion status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Completion Rate</span>
                <span className="text-2xl font-bold text-green-600">
                  {Math.round((summary.delivered / summary.total) * 100)}%
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-4 overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-blue-500 to-indigo-600"
                  initial={{ width: 0 }}
                  animate={{
                    width: `${(summary.delivered / summary.total) * 100}%`,
                  }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                />
              </div>
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>{summary.delivered} delivered</span>
                <span>{summary.total} total deliveries</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
