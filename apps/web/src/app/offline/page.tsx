'use client';

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { WifiOff, RefreshCw, Home } from "lucide-react"


export default function OfflinePage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-orange-50 dark:from-background dark:via-background dark:to-background flex items-center justify-center px-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 h-20 w-20 rounded-full bg-orange-100 dark:bg-orange-900 flex items-center justify-center">
            <WifiOff className="h-10 w-10 text-orange-600 dark:text-orange-400" />
          </div>
          <CardTitle className="text-2xl">You&apos;re Offline</CardTitle>
          <CardDescription className="text-base">
            It looks like you&apos;ve lost your internet connection. Don&apos;t worry, we&apos;ve saved some content for you to browse!
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-sm text-muted-foreground space-y-2">
            <p>While offline, you can:</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Browse previously visited pages</li>
              <li>View cached menu items</li>
              <li>Review your subscription details</li>
            </ul>
          </div>
          
          <div className="space-y-2 pt-4">
            <Button 
              className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
              onClick={() => window.location.reload()}
            >
              <RefreshCw className="mr-2 h-4 w-4" />
              Try Again
            </Button>
            
            <Button 
              asChild
              variant="outline" 
              className="w-full"
            >
              <Link href="/">
                <Home className="mr-2 h-4 w-4" />
                Go to Home
              </Link>
            </Button>
          </div>

          <div className="pt-4 border-t">
            <p className="text-xs text-center text-muted-foreground">
              Once you&apos;re back online, everything will work normally again.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
