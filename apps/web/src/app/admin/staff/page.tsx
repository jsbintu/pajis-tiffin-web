'use client'

import { useState } from 'react'
import { ProtectedRoute } from '@/components/auth/ProtectedRoute'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { ArrowLeft, UserPlus, Trash2, ChefHat, Truck } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

interface StaffMember {
  id: string
  name: string
  email: string
  phone?: string
  role: 'kitchen' | 'delivery'
  createdAt: string
  status: 'active' | 'inactive'
}

const mockStaff: StaffMember[] = [
  {
    id: '1',
    name: 'John Smith',
    email: 'john@pajis.com',
    phone: '+1-555-0101',
    role: 'kitchen',
    createdAt: '2024-01-15',
    status: 'active',
  },
  {
    id: '2',
    name: 'Sarah Johnson',
    email: 'sarah@pajis.com',
    phone: '+1-555-0102',
    role: 'kitchen',
    createdAt: '2024-01-20',
    status: 'active',
  },
  {
    id: '3',
    name: 'Mike Wilson',
    email: 'mike@pajis.com',
    phone: '+1-555-0103',
    role: 'delivery',
    createdAt: '2024-02-01',
    status: 'active',
  },
  {
    id: '4',
    name: 'Emma Davis',
    email: 'emma@pajis.com',
    phone: '+1-555-0104',
    role: 'delivery',
    createdAt: '2024-02-10',
    status: 'active',
  },
]

export default function StaffManagementPage() {
  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <StaffManagementContent />
    </ProtectedRoute>
  )
}

function StaffManagementContent() {
  const [staff, setStaff] = useState<StaffMember[]>(mockStaff)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [deleteStaffId, setDeleteStaffId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    role: 'kitchen' as 'kitchen' | 'delivery',
  })

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsCreating(true)

    try {
      // In production, this would call the register function with role
      // await register({ ...formData, role: formData.role })

      // Mock creation
      const newStaff: StaffMember = {
        id: (staff.length + 1).toString(),
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        role: formData.role,
        createdAt: new Date().toISOString().split('T')[0],
        status: 'active',
      }

      setStaff([...staff, newStaff])
      toast.success(`${formData.role === 'kitchen' ? 'Kitchen' : 'Delivery'} staff created successfully!`)

      // Reset form
      setFormData({
        name: '',
        email: '',
        phone: '',
        password: '',
        role: 'kitchen',
      })
      setIsCreateDialogOpen(false)
    } catch {
      toast.error('Failed to create staff member')
    } finally {
      setIsCreating(false)
    }
  }

  const handleDeleteStaff = () => {
    if (deleteStaffId) {
      setStaff(staff.filter((s) => s.id !== deleteStaffId))
      toast.success('Staff member deleted successfully')
      setDeleteStaffId(null)
    }
  }

  const kitchenStaff = staff.filter((s) => s.role === 'kitchen')
  const deliveryStaff = staff.filter((s) => s.role === 'delivery')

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
                <h1 className="text-2xl font-bold text-gray-800">Staff Management</h1>
                <p className="text-sm text-gray-600">
                  {staff.length} total staff • {kitchenStaff.length} kitchen • {deliveryStaff.length} delivery
                </p>
              </div>
            </div>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="bg-gradient-to-r from-purple-600 to-purple-700">
                  <UserPlus className="mr-2 h-4 w-4" />
                  Add Staff Member
                </Button>
              </DialogTrigger>
              <DialogContent>
                <form onSubmit={handleCreateStaff}>
                  <DialogHeader>
                    <DialogTitle>Create New Staff Member</DialogTitle>
                    <DialogDescription>
                      Add a new kitchen or delivery staff member to the team
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div>
                      <Label htmlFor="name">Full Name *</Label>
                      <Input
                        id="name"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="John Doe"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">Email *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="john@pajis.com"
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="+1-555-0100"
                      />
                    </div>
                    <div>
                      <Label htmlFor="password">Password *</Label>
                      <Input
                        id="password"
                        type="password"
                        value={formData.password}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        placeholder="Min. 8 characters"
                        required
                        minLength={8}
                      />
                    </div>
                    <div>
                      <Label htmlFor="role">Role *</Label>
                      <Select
                        value={formData.role}
                        onValueChange={(value: 'kitchen' | 'delivery') =>
                          setFormData({ ...formData, role: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="kitchen">Kitchen Staff</SelectItem>
                          <SelectItem value="delivery">Delivery Staff</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsCreateDialogOpen(false)}
                      disabled={isCreating}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={isCreating}>
                      {isCreating ? 'Creating...' : 'Create Staff Member'}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Kitchen Staff */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ChefHat className="h-5 w-5 text-orange-600" />
              Kitchen Staff
              <Badge variant="secondary">{kitchenStaff.length}</Badge>
            </CardTitle>
            <CardDescription>Manage kitchen staff members</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {kitchenStaff.length === 0 ? (
                <p className="text-center py-8 text-gray-500">No kitchen staff members</p>
              ) : (
                kitchenStaff.map((member) => (
                  <StaffCard
                    key={member.id}
                    member={member}
                    onDelete={() => setDeleteStaffId(member.id)}
                  />
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Delivery Staff */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-green-600" />
              Delivery Staff
              <Badge variant="secondary">{deliveryStaff.length}</Badge>
            </CardTitle>
            <CardDescription>Manage delivery staff members</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {deliveryStaff.length === 0 ? (
                <p className="text-center py-8 text-gray-500">No delivery staff members</p>
              ) : (
                deliveryStaff.map((member) => (
                  <StaffCard
                    key={member.id}
                    member={member}
                    onDelete={() => setDeleteStaffId(member.id)}
                  />
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteStaffId} onOpenChange={() => setDeleteStaffId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Staff Member?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The staff member will lose access to the system.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteStaff}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

interface StaffCardProps {
  member: StaffMember
  onDelete: () => void
}

function StaffCard({ member, onDelete }: StaffCardProps) {
  return (
    <div className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
      <div className="flex-1">
        <div className="flex items-center gap-3 mb-1">
          <h3 className="font-semibold text-gray-800">{member.name}</h3>
          <Badge
            className={
              member.role === 'kitchen'
                ? 'bg-orange-100 text-orange-800'
                : 'bg-green-100 text-green-800'
            }
          >
            {member.role === 'kitchen' ? 'Kitchen' : 'Delivery'}
          </Badge>
          <Badge variant={member.status === 'active' ? 'default' : 'secondary'}>
            {member.status}
          </Badge>
        </div>
        <div className="text-sm text-gray-600">
          <p>{member.email}</p>
          {member.phone && <p>{member.phone}</p>}
          <p className="text-xs mt-1">Joined: {new Date(member.createdAt).toLocaleDateString()}</p>
        </div>
      </div>
      <Button variant="ghost" size="icon" onClick={onDelete} className="text-red-600 hover:text-red-700 hover:bg-red-50">
        <Trash2 className="h-5 w-5" />
      </Button>
    </div>
  )
}
