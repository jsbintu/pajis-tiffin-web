'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { ShieldAlert, Home, ArrowLeft } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { roleRedirects } from '@/lib/auth/types'

export default function UnauthorizedPage() {
  const router = useRouter()
  const { user } = useAuth()

  const handleGoBack = () => {
    if (user) {
      router.push(roleRedirects[user.role])
    } else {
      router.push('/')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-orange-50 p-4">
      <div className="text-center max-w-md">
        <div className="mb-6 inline-block p-4 bg-red-100 rounded-full">
          <ShieldAlert className="h-16 w-16 text-red-600" />
        </div>

        <h1 className="text-4xl font-bold text-gray-800 mb-4">Access Denied</h1>
        <p className="text-lg text-gray-600 mb-8">
          You don&apos;t have permission to access this page. Please contact your administrator if you
          believe this is a mistake.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Button
            onClick={handleGoBack}
            variant="default"
            className="bg-gradient-to-r from-orange-500 to-red-500"
          >
            <ArrowLeft className="mr-2 h-5 w-5" />
            Go to Dashboard
          </Button>
          <Button asChild variant="outline">
            <Link href="/">
              <Home className="mr-2 h-5 w-5" />
              Go Home
            </Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
