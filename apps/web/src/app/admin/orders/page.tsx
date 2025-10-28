'use client'

import { useState } from 'react'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ArrowLeft, Clock, User, Package } from 'lucide-react'
import Link from 'next/link'

interface Order {
  id: string
  customerName: string
  type: 'Subscription' | 'Takeout'
  items: number
  time: string
  status: 'new' | 'kitchen' | 'delivery' | 'completed'
}

const mockOrders: Order[] = [
  { id: 'ORD-001', customerName: 'John Doe', type: 'Subscription', items: 3, time: '10:30 AM', status: 'new' },
  { id: 'ORD-002', customerName: 'Jane Smith', type: 'Takeout', items: 2, time: '11:00 AM', status: 'new' },
  { id: 'ORD-003', customerName: 'Bob Johnson', type: 'Subscription', items: 4, time: '09:45 AM', status: 'kitchen' },
  { id: 'ORD-004', customerName: 'Alice Brown', type: 'Takeout', items: 1, time: '10:15 AM', status: 'kitchen' },
  { id: 'ORD-005', customerName: 'Charlie Wilson', type: 'Subscription', items: 3, time: '08:30 AM', status: 'delivery' },
  { id: 'ORD-006', customerName: 'Diana Davis', type: 'Takeout', items: 2, time: '09:00 AM', status: 'delivery' },
  { id: 'ORD-007', customerName: 'Eve Martinez', type: 'Subscription', items: 5, time: 'Yesterday', status: 'completed' },
]

export default function AdminOrdersPage() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <OrderKanbanBoard />
    </ProtectedRoute>
  )
}

function OrderKanbanBoard() {
  const [orders, setOrders] = useState<Order[]>(mockOrders)

  const columns = [
    { id: 'new', title: 'New Orders', color: 'border-blue-500', bgColor: 'bg-blue-50' },
    { id: 'kitchen', title: 'In Kitchen', color: 'border-orange-500', bgColor: 'bg-orange-50' },
    { id: 'delivery', title: 'Out for Delivery', color: 'border-green-500', bgColor: 'bg-green-50' },
    { id: 'completed', title: 'Completed', color: 'border-gray-500', bgColor: 'bg-gray-50' },
  ]

  const getOrdersByStatus = (status: string) => {
    return orders.filter((order) => order.status === status)
  }

  const moveOrder = (orderId: string, newStatus: Order['status']) => {
    setOrders((prevOrders) =>
      prevOrders.map((order) => (order.id === orderId ? { ...order, status: newStatus } : order))
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/admin">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="h-5 w-5" />
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Order Management</h1>
                <p className="text-sm text-gray-600">Kanban Board</p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Kanban Board */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {columns.map((column) => (
            <div key={column.id} className="flex flex-col">
              {/* Column Header */}
              <div className={`${column.bgColor} border-t-4 ${column.color} rounded-t-lg p-4`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-gray-800">{column.title}</h3>
                  <Badge variant="secondary">{getOrdersByStatus(column.id).length}</Badge>
                </div>
              </div>

              {/* Column Content */}
              <div className="flex-1 bg-white border border-t-0 rounded-b-lg p-4 space-y-3 min-h-[500px]">
                {getOrdersByStatus(column.id).map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    onMove={moveOrder}
                    canMoveNext={column.id !== 'completed'}
                  />
                ))}
                {getOrdersByStatus(column.id).length === 0 && (
                  <div className="text-center text-gray-400 py-8">No orders</div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

interface OrderCardProps {
  order: Order
  onMove: (orderId: string, newStatus: Order['status']) => void
  canMoveNext: boolean
}

function OrderCard({ order, onMove, canMoveNext }: OrderCardProps) {
  const getNextStatus = (currentStatus: Order['status']): Order['status'] | null => {
    const statusFlow: Record<Order['status'], Order['status'] | null> = {
      new: 'kitchen',
      kitchen: 'delivery',
      delivery: 'completed',
      completed: null,
    }
    return statusFlow[currentStatus]
  }

  const nextStatus = getNextStatus(order.status)

  return (
    <Card className="hover:shadow-lg transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="font-bold text-gray-800">{order.id}</p>
            <p className="text-sm text-gray-600 flex items-center gap-1 mt-1">
              <User className="h-3 w-3" />
              {order.customerName}
            </p>
          </div>
          <Badge variant={order.type === 'Subscription' ? 'default' : 'secondary'}>
            {order.type}
          </Badge>
        </div>

        <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
          <div className="flex items-center gap-1">
            <Package className="h-4 w-4" />
            {order.items} items
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {order.time}
          </div>
        </div>

        {canMoveNext && nextStatus && (
          <Button size="sm" className="w-full" onClick={() => onMove(order.id, nextStatus)}>
            Move to{' '}
            {nextStatus === 'kitchen'
              ? 'Kitchen'
              : nextStatus === 'delivery'
                ? 'Delivery'
                : 'Complete'}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
