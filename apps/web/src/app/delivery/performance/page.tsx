'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  TrendingUp,
  Package,
  CheckCircle2,
  AlertCircle,
  Star,
  Target,
} from 'lucide-react';
import { motion } from 'framer-motion';

interface PerformanceMetrics {
  totalDeliveries: number;
  delivered: number;
  failed: number;
  successRate: number;
  avgDeliveryTime?: number;
  onTimeRate?: number;
}

export default function DeliveryPerformancePage() {
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('week');

  const fetchMetrics = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/delivery/metrics/stats?timeRange=${timeRange}`);
      if (response.ok) {
        const data = await response.json();
        setMetrics(data);
      }
    } catch (error) {
      console.error('Failed to fetch metrics:', error);
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => {
    fetchMetrics();
  }, [timeRange, fetchMetrics]);

  const getPerformanceLevel = (successRate: number) => {
    if (successRate >= 95) return { label: 'Excellent', color: 'text-green-600', bgColor: 'bg-green-100' };
    if (successRate >= 85) return { label: 'Good', color: 'text-blue-600', bgColor: 'bg-blue-100' };
    if (successRate >= 75) return { label: 'Fair', color: 'text-yellow-600', bgColor: 'bg-yellow-100' };
    return { label: 'Needs Improvement', color: 'text-red-600', bgColor: 'bg-red-100' };
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            Performance Metrics
          </h1>
          <p className="text-muted-foreground mt-1">
            Track your delivery performance and statistics
          </p>
        </div>
      </div>

      <Tabs value={timeRange} onValueChange={setTimeRange}>
        <TabsList>
          <TabsTrigger value="today">Today</TabsTrigger>
          <TabsTrigger value="week">This Week</TabsTrigger>
          <TabsTrigger value="month">This Month</TabsTrigger>
        </TabsList>

        <TabsContent value={timeRange} className="space-y-6 mt-6">
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Card key={i}>
                  <CardHeader className="pb-3">
                    <Skeleton className="h-4 w-24" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-10 w-16" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : metrics ? (
            <>
              {/* Success Rate Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-white">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Star className="h-5 w-5 text-blue-600" />
                      Overall Performance
                    </CardTitle>
                    <CardDescription>
                      Your delivery success rate for this period
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-5xl font-bold text-blue-600">
                          {metrics.successRate}%
                        </p>
                        <Badge
                          className={`mt-2 ${getPerformanceLevel(metrics.successRate).bgColor} ${getPerformanceLevel(metrics.successRate).color}`}
                        >
                          {getPerformanceLevel(metrics.successRate).label}
                        </Badge>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-muted-foreground">
                          {metrics.delivered} of {metrics.totalDeliveries}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          deliveries completed
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>

              {/* Detailed Metrics */}
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Total Deliveries
                      </CardTitle>
                      <div className="p-2 rounded-full bg-blue-100">
                        <Package className="h-4 w-4 text-blue-600" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-blue-600">
                        {metrics.totalDeliveries}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        All deliveries assigned
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Successful
                      </CardTitle>
                      <div className="p-2 rounded-full bg-green-100">
                        <CheckCircle2 className="h-4 w-4 text-green-600" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-green-600">
                        {metrics.delivered}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Completed deliveries
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Failed
                      </CardTitle>
                      <div className="p-2 rounded-full bg-red-100">
                        <AlertCircle className="h-4 w-4 text-red-600" />
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="text-3xl font-bold text-red-600">
                        {metrics.failed}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Unsuccessful deliveries
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              </div>

              {/* Performance Insights */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="h-5 w-5 text-blue-600" />
                      Performance Insights
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {metrics.successRate >= 95 ? (
                        <div className="p-4 rounded-lg bg-green-50 border border-green-200">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-5 w-5 text-green-600" />
                            <p className="font-semibold text-green-900">
                              Outstanding Performance!
                            </p>
                          </div>
                          <p className="text-sm text-green-700 mt-2">
                            You&apos;re maintaining an excellent delivery success rate. Keep up the great work!
                          </p>
                        </div>
                      ) : metrics.successRate >= 85 ? (
                        <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                          <div className="flex items-center gap-2">
                            <TrendingUp className="h-5 w-5 text-blue-600" />
                            <p className="font-semibold text-blue-900">
                              Good Performance
                            </p>
                          </div>
                          <p className="text-sm text-blue-700 mt-2">
                            You&apos;re doing well! Focus on reducing failed deliveries to reach excellent performance.
                          </p>
                        </div>
                      ) : (
                        <div className="p-4 rounded-lg bg-yellow-50 border border-yellow-200">
                          <div className="flex items-center gap-2">
                            <AlertCircle className="h-5 w-5 text-yellow-600" />
                            <p className="font-semibold text-yellow-900">
                              Room for Improvement
                            </p>
                          </div>
                          <p className="text-sm text-yellow-700 mt-2">
                            Try to improve your success rate by planning better routes and managing time effectively.
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-4">
                        <div className="text-center p-4 rounded-lg bg-muted/50">
                          <p className="text-2xl font-bold text-blue-600">
                            {metrics.totalDeliveries > 0 
                              ? Math.round((metrics.delivered / metrics.totalDeliveries) * 100) 
                              : 0}%
                          </p>
                          <p className="text-sm text-muted-foreground mt-1">
                            Completion Rate
                          </p>
                        </div>
                        <div className="text-center p-4 rounded-lg bg-muted/50">
                          <p className="text-2xl font-bold text-indigo-600">
                            {Math.round((metrics.totalDeliveries / (timeRange === 'today' ? 1 : timeRange === 'week' ? 7 : 30)) * 10) / 10}
                          </p>
                          <p className="text-sm text-muted-foreground mt-1">
                            Avg Per Day
                          </p>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </>
          ) : (
            <Card className="p-12">
              <div className="text-center space-y-3">
                <Package className="h-12 w-12 mx-auto text-muted-foreground" />
                <h3 className="text-lg font-semibold">No data available</h3>
                <p className="text-sm text-muted-foreground">
                  Complete some deliveries to see your performance metrics
                </p>
              </div>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
