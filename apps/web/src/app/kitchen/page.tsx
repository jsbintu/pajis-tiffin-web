'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Clock,
  ChefHat,
  CheckCircle2,
  Package,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';
import Link from 'next/link';
import { motion } from 'framer-motion';

interface KitchenSummary {
  date: string;
  pending: number;
  inPreparation: number;
  ready: number;
  completed: number;
  total: number;
}

export default function KitchenDashboard() {
  const [summary, setSummary] = useState<KitchenSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchSummary = async () => {
    try {
      const response = await fetch('/api/kitchen/summary');
      if (response.ok) {
        const data = await response.json();
        setSummary(data);
      }
    } catch (error) {
      console.error('Failed to fetch kitchen summary:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchSummary();
    // Refresh every 30 seconds
    const interval = setInterval(fetchSummary, 30000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchSummary();
  };

  const stats = [
    {
      title: 'Pending Orders',
      value: summary?.pending || 0,
      icon: Clock,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-100',
      href: '/kitchen/orders?status=PENDING',
    },
    {
      title: 'In Preparation',
      value: summary?.inPreparation || 0,
      icon: ChefHat,
      color: 'text-blue-600',
      bgColor: 'bg-blue-100',
      href: '/kitchen/orders?status=IN_PREPARATION',
    },
    {
      title: 'Ready for Pickup',
      value: summary?.ready || 0,
      icon: Package,
      color: 'text-green-600',
      bgColor: 'bg-green-100',
      href: '/kitchen/orders?status=READY',
    },
    {
      title: 'Completed Today',
      value: summary?.completed || 0,
      icon: CheckCircle2,
      color: 'text-emerald-600',
      bgColor: 'bg-emerald-100',
      href: '/kitchen/orders?status=PICKED_UP',
    },
  ];

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-orange-600 to-red-600 bg-clip-text text-transparent">
            Kitchen Dashboard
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
          <CardDescription>Common kitchen operations</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <Link href="/kitchen/orders">
            <Button className="w-full h-20 text-lg" size="lg">
              <Clock className="mr-2 h-5 w-5" />
              View Order Queue
            </Button>
          </Link>
          <Link href="/kitchen/orders?status=IN_PREPARATION">
            <Button
              className="w-full h-20 text-lg"
              variant="outline"
              size="lg"
            >
              <ChefHat className="mr-2 h-5 w-5" />
              Active Preparations
            </Button>
          </Link>
          <Link href="/kitchen/metrics">
            <Button
              className="w-full h-20 text-lg"
              variant="outline"
              size="lg"
            >
              <TrendingUp className="mr-2 h-5 w-5" />
              View Metrics
            </Button>
          </Link>
        </CardContent>
      </Card>

      {/* Today's Progress */}
      {summary && (
        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s Progress</CardTitle>
            <CardDescription>Order completion status</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Completion Rate</span>
                <span className="text-2xl font-bold text-green-600">
                  {summary.total > 0
                    ? Math.round((summary.completed / summary.total) * 100)
                    : 0}
                  %
                </span>
              </div>
              <div className="w-full bg-muted rounded-full h-4 overflow-hidden">
                <motion.div
                  className="h-full bg-gradient-to-r from-green-500 to-emerald-600"
                  initial={{ width: 0 }}
                  animate={{
                    width:
                      summary.total > 0
                        ? `${(summary.completed / summary.total) * 100}%`
                        : '0%',
                  }}
                  transition={{ duration: 1, ease: 'easeOut' }}
                />
              </div>
              <div className="flex items-center justify-between text-sm text-muted-foreground">
                <span>{summary.completed} completed</span>
                <span>{summary.total} total orders</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
