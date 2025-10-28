"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Link from "next/link"
import { Check, ChevronRight, Info, Star, Calendar, Users, Utensils, ChefHat, Plus, Minus, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { useSubscriptionPlans, useAddOns } from "@/hooks/use-subscriptions"
import { cn } from "@/lib/utils"

function formatCurrency(amount: string | number) {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount
  return `$${num.toFixed(0)} CAD`
}

export default function SubscribeNewPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data: plans, isLoading: isLoadingPlans } = useSubscriptionPlans()
  const { data: addOns, isLoading: isLoadingAddOns } = useAddOns()
  
  const [mounted, setMounted] = useState(false)
  const [currentStep, setCurrentStep] = useState(1)
  const [selectedPlan, setSelectedPlan] = useState<string>("") 
  const [billingCycle, setBillingCycle] = useState<"weekly" | "monthly">("monthly")
  const [dietSelection, setDietSelection] = useState<Record<string, 'VEG' | 'NON_VEG'>>({})
  const [selectedAddOns, setSelectedAddOns] = useState<Record<string, number>>({})
  const [menuItems, setMenuItems] = useState<Record<string, number>>({})
  const [menuItemsDays, setMenuItemsDays] = useState<Record<string, number[]>>({})
  
  useEffect(() => { setMounted(true) }, [])
  
  const steps = [
    { number: 1, title: "Choose Plan", description: "Select your meal plan" },
    { number: 2, title: "Menu Items", description: "Add extra dishes" },
    { number: 3, title: "Review & Subscribe", description: "Complete your order" },
  ]

  // Auto-select first plan
  useEffect(() => {
    if (!selectedPlan && Array.isArray(plans) && plans.length > 0) {
      setSelectedPlan(plans[0].id)
    }
  }, [plans, selectedPlan])

  // Apply URL params for plan, billing and non-veg selection to keep deep-links consistent with homepage
  useEffect(() => {
    const urlPlan = searchParams.get('plan')
    const urlBilling = searchParams.get('billing')
    const urlNonVeg = searchParams.get('nonveg') === 'true'
    if (urlPlan && (!selectedPlan || selectedPlan !== urlPlan)) {
      setSelectedPlan(urlPlan)
    }
    if (urlBilling === 'weekly' || urlBilling === 'monthly') {
      setBillingCycle(urlBilling as 'weekly' | 'monthly')
    }
    if (urlPlan && urlNonVeg) {
      setDietSelection(prev => ({ ...prev, [urlPlan]: 'NON_VEG' }))
    }
  }, [searchParams, selectedPlan])

  const selectedPlanData = plans?.find(p => p.id === selectedPlan)
  
  // Non-veg premium mapping (monthly/weekly)
  const nonVegPremiumMonthly: Record<string, number> = {
    'basic-plan': 20,
    'regular-plan': 25,
    'family-dinner-plan': 40,
    'weekend-treat-plan': 15,
  }
  const nonVegPremiumWeekly: Record<string, number> = {
    'basic-plan': 5,
    'regular-plan': 6,
    'family-dinner-plan': 10,
    'weekend-treat-plan': 4,
  }

  const isPlanNonVeg = (planId: string) => dietSelection[planId] === 'NON_VEG'
  const getPlanPriceWithDiet = (planId: string) => {
    const plan = plans?.find(p => p.id === planId)
    if (!plan) return 0
    const base = parseFloat(billingCycle === 'weekly' ? plan.weeklyPrice : plan.monthlyPrice)
    const premium = billingCycle === 'weekly' ? (nonVegPremiumWeekly[planId] || 0) : (nonVegPremiumMonthly[planId] || 0)
    return base + (isPlanNonVeg(planId) ? premium : 0)
  }
  
  // Subscription extras menu items (no main courses, discounted prices in USD)
  const mockMenuItems = [
    // Appetizers (20% discount for subscription)
    { id: 'paneer-tikka', name: 'Paneer Tikka', price: 2.2, originalPrice: 2.8, emoji: '🧆', category: 'Appetizer' },
    { id: 'chicken-tikka', name: 'Chicken Tikka', price: 2.4, originalPrice: 3.0, emoji: '🍗', category: 'Appetizer' },
    { id: 'seekh-kebab', name: 'Seekh Kebab', price: 2.6, originalPrice: 3.2, emoji: '🍢', category: 'Appetizer' },
    { id: 'samosa', name: 'Samosa (2 pcs)', price: 0.6, originalPrice: 0.8, emoji: '🥟', category: 'Appetizer' },
    { id: 'pakora', name: 'Mixed Pakora', price: 0.8, originalPrice: 1.0, emoji: '🧄', category: 'Appetizer' },
    
    // Breads (20% discount for subscription)
    { id: 'butter-naan', name: 'Butter Naan', price: 0.4, originalPrice: 0.5, emoji: '🥖', category: 'Bread' },
    { id: 'garlic-naan', name: 'Garlic Naan', price: 0.5, originalPrice: 0.6, emoji: '🧄', category: 'Bread' },
    { id: 'tandoori-roti', name: 'Tandoori Roti', price: 0.3, originalPrice: 0.4, emoji: '🫓', category: 'Bread' },
    { id: 'kulcha', name: 'Kulcha', price: 0.45, originalPrice: 0.55, emoji: '🥖', category: 'Bread' },
    { id: 'paratha', name: 'Paratha', price: 0.35, originalPrice: 0.45, emoji: '🥞', category: 'Bread' },
    { id: 'cheese-naan', name: 'Cheese Naan', price: 0.6, originalPrice: 0.75, emoji: '🧀', category: 'Bread' },
    { id: 'plain-naan', name: 'Plain Naan', price: 0.3, originalPrice: 0.4, emoji: '🥖', category: 'Bread' },
    
    // Rice (20% discount for subscription)
    { id: 'steamed-rice', name: 'Steamed Rice', price: 0.8, originalPrice: 1.0, emoji: '🍚', category: 'Rice' },
    { id: 'jeera-rice', name: 'Jeera Rice', price: 1.0, originalPrice: 1.25, emoji: '🍚', category: 'Rice' },
    { id: 'pulao', name: 'Veg Pulao', price: 1.4, originalPrice: 1.75, emoji: '🍚', category: 'Rice' },
    { id: 'lemon-rice', name: 'Lemon Rice', price: 0.9, originalPrice: 1.1, emoji: '🍋', category: 'Rice' },
    
    // Desserts (20% discount for subscription)
    { id: 'gulab-jamun', name: 'Gulab Jamun (2 pcs)', price: 1.2, originalPrice: 1.5, emoji: '🍡', category: 'Dessert' },
    { id: 'kheer', name: 'Rice Kheer', price: 1.0, originalPrice: 1.25, emoji: '🍮', category: 'Dessert' },
    { id: 'rasmalai', name: 'Rasmalai (2 pcs)', price: 1.4, originalPrice: 1.75, emoji: '🧈', category: 'Dessert' },
    { id: 'kulfi', name: 'Kulfi', price: 0.8, originalPrice: 1.0, emoji: '🍦', category: 'Dessert' },
    { id: 'gajar-halwa', name: 'Gajar Halwa', price: 1.1, originalPrice: 1.4, emoji: '🥕', category: 'Dessert' },
    
    // Beverages (20% discount for subscription)
    { id: 'masala-chai', name: 'Masala Chai', price: 0.3, originalPrice: 0.4, emoji: '☕', category: 'Beverage' },
    { id: 'mango-lassi', name: 'Mango Lassi', price: 0.6, originalPrice: 0.75, emoji: '🥭', category: 'Beverage' },
    { id: 'sweet-lassi', name: 'Sweet Lassi', price: 0.5, originalPrice: 0.6, emoji: '🥛', category: 'Beverage' },
    { id: 'fresh-lime', name: 'Fresh Lime Water', price: 0.4, originalPrice: 0.5, emoji: '🍋', category: 'Beverage' },
    { id: 'buttermilk', name: 'Buttermilk', price: 0.35, originalPrice: 0.45, emoji: '🥛', category: 'Beverage' },
  ]
  
  const calculateTotal = () => {
    let total = 0
    if (selectedPlanData) {
      total += getPlanPriceWithDiet(selectedPlanData.id)
    }
    // Add-ons
    Object.entries(selectedAddOns).forEach(([addOnId, quantity]) => {
      const addOn = addOns?.find(a => a.id === addOnId)
      if (addOn && quantity > 0) {
        total += parseFloat(billingCycle === "weekly" ? addOn.weeklyPrice : addOn.monthlyPrice) * quantity
      }
    })
    // Menu items (added daily to subscription)
    Object.entries(menuItems).forEach(([itemId, quantity]) => {
      const item = mockMenuItems.find(i => i.id === itemId)
      if (item && quantity > 0) {
        const selectedDays = menuItemsDays[itemId]
        const dailyCost = item.price * quantity
        // If specific days are selected, calculate for those days only, otherwise for all days
        const numDays = selectedDays && selectedDays.length > 0 
          ? selectedDays.length 
          : (billingCycle === 'weekly' ? 7 : 30)
        const periodCost = dailyCost * numDays
        total += periodCost
      }
    })
    return total.toFixed(2)
  }

  const handleAddOnChange = (addOnId: string, delta: number) => {
    setSelectedAddOns(prev => {
      const current = prev[addOnId] || 0
      const newValue = Math.max(0, Math.min(10, current + delta))
      if (newValue === 0) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { [addOnId]: _, ...rest } = prev
        return rest
      }
      return { ...prev, [addOnId]: newValue }
    })
  }
  
  const handleMenuItemChange = (itemId: string, delta: number) => {
    setMenuItems(prev => {
      const current = prev[itemId] || 0
      const newValue = Math.max(0, Math.min(10, current + delta))
      if (newValue === 0) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { [itemId]: _, ...rest } = prev
        // Also clear day selections
        setMenuItemsDays(prevDays => {
          // eslint-disable-next-line @typescript-eslint/no-unused-vars
          const { [itemId]: _, ...restDays } = prevDays
          return restDays
        })
        return rest
      }
      return { ...prev, [itemId]: newValue }
    })
  }
  
  const toggleItemDay = (itemId: string, day: number) => {
    setMenuItemsDays(prev => {
      const currentDays = prev[itemId] || []
      const newDays = currentDays.includes(day) 
        ? currentDays.filter(d => d !== day)
        : [...currentDays, day].sort()
      if (newDays.length === 0) {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { [itemId]: _, ...rest } = prev
        return rest
      }
      return { ...prev, [itemId]: newDays }
    })
  }

  const handleContinue = () => {
    if (currentStep < steps.length) {
      setCurrentStep(currentStep + 1)
    } else {
      // Final step - create subscription
      router.push('/manage-subscription?new=true')
    }
  }
  
  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    } else {
      router.push('/')
    }
  }
  
  const canContinue = () => {
    if (currentStep === 1) return selectedPlan !== ""
    return true // Allow continuing from other steps
  }
  
  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return renderPlanSelection()
      case 2:
        return renderMenuSelection()
      case 3:
        return renderReviewAndSubscribe()
      default:
        return renderPlanSelection()
    }
  }
  
  const renderPlanSelection = () => (
    <div className="space-y-8">
      {/* Hero Section */}
      <div className="text-center mb-12">
        <Badge className="mb-4 bg-green-100 text-green-800 hover:bg-green-100">
          <Star className="mr-1 h-3 w-3 fill-current" />
          Join 10,000+ Happy Customers
        </Badge>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mb-4">
          Choose Your Perfect
          <span className="block text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-orange-600">
            Meal Plan
          </span>
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Authentic home-style Indian meals delivered fresh daily. No cooking, no hassle!
        </p>
      </div>

      {/* Billing Cycle Toggle */}
      <div className="flex justify-center mb-6">
        <div className="inline-flex items-center gap-2 p-1 bg-muted rounded-full">
          <Button
            variant={billingCycle === "weekly" ? "default" : "ghost"}
            size="sm"
            className={cn("rounded-full px-6", billingCycle === "weekly" && "shadow-sm")}
            onClick={() => setBillingCycle("weekly")}
          >
            Weekly
          </Button>
          <Button
            variant={billingCycle === "monthly" ? "default" : "ghost"}
            size="sm"
            className={cn("rounded-full px-6 relative", billingCycle === "monthly" && "shadow-sm")}
            onClick={() => setBillingCycle("monthly")}
          >
            Monthly
            <Badge className="ml-2 bg-green-600 text-white hover:bg-green-600 text-xs px-2 py-0">
              Save 15%
            </Badge>
          </Button>
        </div>
      </div>

      {/* Plan Selection */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-12">
        {plans?.map((plan) => {
          const isSelected = selectedPlan === plan.id
          const priceWithDiet = getPlanPriceWithDiet(plan.id)
          const isPremium = plan.name.toLowerCase().includes("family") || plan.name.toLowerCase().includes("regular")

          return (
            <Card
              key={plan.id}
              className={cn(
                "relative cursor-pointer rounded-xl border bg-card/60 backdrop-blur transition-all duration-300 group shadow-sm",
                "hover:shadow-xl hover:-translate-y-1",
                isSelected
                  ? "border-primary ring-2 ring-primary/30"
                  : "hover:border-primary/40",
                isPremium && "border-primary/50"
              )}
              onClick={() => setSelectedPlan(plan.id)}
            >
              {isPremium && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white shadow-lg">
                    ⭐ Most Popular
                  </Badge>
                </div>
              )}
              
              <CardHeader className="text-center pb-4">
                <div className={cn(
                  "mx-auto mb-4 h-14 w-14 rounded-full flex items-center justify-center transition-colors duration-300 shadow",
                  isSelected 
                    ? "bg-gradient-to-br from-green-600 to-green-700" 
                    : "bg-gradient-to-br from-green-500 to-green-600 group-hover:from-green-600 group-hover:to-green-700"
                )}>
                  <Utensils className="h-7 w-7 text-white" />
                </div>
                <CardTitle className="text-xl font-bold">{plan.name}</CardTitle>
                <CardDescription className="text-sm text-muted-foreground">{plan.description}</CardDescription>
                {isPlanNonVeg(plan.id) && (
                  <div className="mt-2">
                    <Badge variant="secondary" className="bg-orange-100 text-orange-800">🍗 Non-Veg selected</Badge>
                  </div>
                )}
                {/* Veg / Non-Veg Toggle */}
                <div className="mt-3 inline-flex items-center gap-2 p-1 bg-muted rounded-full">
                  <Button
                    variant={isPlanNonVeg(plan.id) ? "ghost" : "default"}
                    size="sm"
                    className={cn("rounded-full px-4", !isPlanNonVeg(plan.id) && "shadow-sm")}
                    onClick={(e) => { e.stopPropagation(); setDietSelection(prev => ({ ...prev, [plan.id]: 'VEG' })) }}
                  >
                    🌱 Veg
                  </Button>
                  <Button
                    variant={isPlanNonVeg(plan.id) ? "default" : "ghost"}
                    size="sm"
                    className={cn("rounded-full px-4", isPlanNonVeg(plan.id) && "shadow-sm")}
                    onClick={(e) => { e.stopPropagation(); setDietSelection(prev => ({ ...prev, [plan.id]: 'NON_VEG' })) }}
                  >
                    🍖 Non-Veg
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                <div className="text-center">
                  <div className="text-4xl font-bold text-primary mb-1">
                    {formatCurrency(priceWithDiet.toFixed(2))}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    per {billingCycle === "weekly" ? "week" : "month"}
                  </p>
                  <div className="mt-2 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>{plan.mealsPerWeek} meals/week</span>
                  </div>
                  {isPlanNonVeg(plan.id) && (
                    <div className="mt-2 text-xs text-orange-700 dark:text-orange-400">
                      Includes non-veg swap (chicken curry replaces one veg curry)
                    </div>
                  )}
                </div>

                <ul className="space-y-3">
                  {plan.features?.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="h-5 w-5 text-green-600 shrink-0 mt-0.5" />
                      <span className="text-sm">{feature}</span>
                    </li>
                  ))}
                </ul>

                <Button
                  className={cn(
                    "w-full rounded-lg",
                    isSelected
                      ? "bg-gradient-to-r from-green-600 to-green-700 shadow"
                      : "bg-muted hover:bg-muted/80"
                  )}
                  variant={isSelected ? "default" : "outline"}
                >
                  {isSelected ? (
                    <>
                      <Check className="mr-2 h-4 w-4" />
                      Selected
                    </>
                  ) : (
                    "Select Plan"
                  )}
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>
      
      {/* Add-ons Section - Keep with plan selection */}
      {addOns && addOns.length > 0 && (
        <Card className="hover:shadow-lg transition-shadow duration-300">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 text-yellow-500" />
              Popular Add-ons
            </CardTitle>
            <CardDescription>
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 text-blue-500 mt-0.5 flex-shrink-0" />
                <span>These add-ons are included with <strong>every meal delivery</strong> in your subscription. The price shown is for the entire {billingCycle === "weekly" ? "week" : "month"}.</span>
              </div>
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {addOns.map((addOn) => {
              const quantity = selectedAddOns[addOn.id] || 0
              const price = billingCycle === "weekly" ? addOn.weeklyPrice : addOn.monthlyPrice

              return (
                <div
                  key={addOn.id}
                  className="flex items-center justify-between p-3 rounded-lg border hover:border-primary/50 transition-all duration-200 hover:shadow-sm"
                >
                  <div className="flex-1">
                    <h4 className="font-medium">{addOn.name}</h4>
                    <p className="text-xs text-muted-foreground">{addOn.description}</p>
                    <p className="mt-1 text-sm font-semibold text-primary">
                      {formatCurrency(price)}
                      <span className="text-xs font-normal text-muted-foreground">
                        {" "}/ {billingCycle === "weekly" ? "week" : "month"}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() => handleAddOnChange(addOn.id, -1)}
                      disabled={quantity === 0}
                    >
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="w-6 text-center text-sm font-semibold">{quantity}</span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={() => handleAddOnChange(addOn.id, 1)}
                      disabled={quantity >= 10}
                    >
                      <Plus className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>
      )}
    </div>
  )
  
  const renderMenuSelection = () => {
    const categories = ['Appetizer', 'Bread', 'Rice', 'Dessert', 'Beverage']
    
    return (
      <div className="space-y-8">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold tracking-tight mb-4">
            Add Subscription Extras
          </h2>
          <div className="max-w-3xl mx-auto space-y-3">
            <p className="text-lg text-muted-foreground">
              Add sides, beverages, and extras to your meals at special subscription pricing (20% off regular menu prices)
            </p>
            <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg">
              <Info className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-blue-900 dark:text-blue-100">
                <p className="font-semibold mb-1">💡 How pricing works:</p>
                <p>When you add items below, by default they&apos;re included with <strong>every meal delivery</strong>. The total cost = (item price × quantity × number of days).</p>
                <p className="mt-2">You can also select <strong>specific days</strong> to receive items - perfect for occasional treats!</p>
              </div>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCurrentStep(1)}
            className="mt-4"
          >
            Change Plan
          </Button>
        </div>
        
        {categories.map(category => {
          const categoryItems = mockMenuItems.filter(item => item.category === category)
          return (
            <Card key={category} className="hover:shadow-lg transition-shadow duration-300">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Utensils className="h-5 w-5 text-green-500" />
                  {category}
                </CardTitle>
                <CardDescription>
                  {categoryItems.length} items available
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {categoryItems.map((item) => {
                    const quantity = menuItems[item.id] || 0

                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between p-3 rounded-lg border hover:border-primary/50 transition-all duration-200 hover:shadow-sm"
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <div className="text-2xl">{item.emoji}</div>
                          <div className="flex-1">
                            <h4 className="font-medium text-sm">{item.name}</h4>
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-primary">
                                ${item.price.toFixed(2)} CAD
                              </p>
                              <p className="text-xs text-muted-foreground line-through">
                                ${item.originalPrice.toFixed(2)}
                              </p>
                            </div>
                            {quantity > 0 && (
                              <div className="mt-1">
                                {menuItemsDays[item.id] && menuItemsDays[item.id].length > 0 ? (
                                  <p className="text-xs text-green-600">
                                    Selected for {menuItemsDays[item.id].length} day{menuItemsDays[item.id].length > 1 ? 's' : ''}
                                  </p>
                                ) : (
                                  <p className="text-xs text-green-600">
                                    Included with every meal
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => handleMenuItemChange(item.id, -1)}
                              disabled={quantity === 0}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <span className="w-6 text-center text-sm font-semibold">{quantity}</span>
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => handleMenuItemChange(item.id, 1)}
                              disabled={quantity >= 10}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                          </div>
                          {quantity > 0 && (
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                                const isSelected = menuItemsDays[item.id]?.includes(day) || false
                                const isAllDays = !menuItemsDays[item.id] || menuItemsDays[item.id].length === 0
                                return (
                                  <button
                                    key={day}
                                    onClick={() => toggleItemDay(item.id, day)}
                                    className={cn(
                                      "h-6 w-6 rounded-full text-xs font-medium transition-all duration-200",
                                      isSelected || isAllDays
                                        ? "bg-green-600 text-white shadow-sm hover:bg-green-700"
                                        : "bg-gray-200 text-gray-600 hover:bg-gray-300"
                                    )}
                                    title={`Day ${day}`}
                                  >
                                    {day}
                                  </button>
                                )
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    )
  }
  
  const renderReviewAndSubscribe = () => (
    <div className="space-y-8">
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold tracking-tight mb-4">
          Review Your Subscription
        </h2>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Review your selections before creating your subscription
        </p>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setCurrentStep(1)}
          className="mt-4"
        >
          Change Plan
        </Button>
      </div>
      
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Plan Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Selected Plan</CardTitle>
          </CardHeader>
          <CardContent>
            {selectedPlanData && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">{selectedPlanData.name}</h3>
                    <p className="text-sm text-muted-foreground">
                      {billingCycle === "weekly" ? "Weekly" : "Monthly"} Plan • {selectedPlanData.mealsPerWeek} meals/week
                    </p>
                  </div>
                  <p className="text-lg font-bold text-primary">
                    {formatCurrency(billingCycle === "weekly" ? selectedPlanData.weeklyPrice : selectedPlanData.monthlyPrice)}
                  </p>
                </div>
                
                {Object.keys(selectedAddOns).length > 0 && (
                  <div className="border-t pt-4">
                    <h4 className="font-medium mb-2">Add-ons:</h4>
                    <div className="space-y-2">
                      {Object.entries(selectedAddOns).map(([addOnId, quantity]) => {
                        const addOn = addOns?.find(a => a.id === addOnId)
                        return addOn ? (
                          <div key={addOnId} className="flex justify-between text-sm">
                            <span>{addOn.name} × {quantity}</span>
                            <span className="font-medium">
                              {formatCurrency(
                                (parseFloat(billingCycle === "weekly" ? addOn.weeklyPrice : addOn.monthlyPrice) * quantity).toFixed(2)
                              )}
                            </span>
                          </div>
                        ) : null
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
        
        {/* Menu Items Summary */}
        <Card>
          <CardHeader>
            <CardTitle>Extra Menu Items</CardTitle>
          </CardHeader>
          <CardContent>
            {Object.keys(menuItems).length === 0 ? (
              <p className="text-muted-foreground text-sm">No extra menu items selected</p>
            ) : (
              <div className="space-y-3">
                {Object.entries(menuItems).map(([itemId, quantity]) => {
                  const item = mockMenuItems.find(i => i.id === itemId)
                  return item ? (
                    <div key={itemId} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{item.emoji}</span>
                        <div>
                          <p className="text-sm font-medium">{item.name} × {quantity}</p>
                          <p className="text-xs text-muted-foreground">
                            {menuItemsDays[itemId] && menuItemsDays[itemId].length > 0
                              ? `For ${menuItemsDays[itemId].length} day${menuItemsDays[itemId].length > 1 ? 's' : ''}: ${menuItemsDays[itemId].map(d => `Day ${d}`).join(', ')}`
                              : 'Included with every meal delivery'}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm font-semibold">
                        ${(item.price * quantity * (billingCycle === 'weekly' ? 7 : 30)).toFixed(2)} CAD
                      </p>
                    </div>
                  ) : null
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
      
      {/* Final Summary */}
      <Card className="border-primary bg-gradient-to-r from-green-50 to-emerald-50 dark:from-green-950 dark:to-emerald-950">
        <CardContent className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-lg font-semibold">Total Subscription Cost</h3>
              <p className="text-sm text-muted-foreground">
                Billed {billingCycle === "weekly" ? "weekly" : "monthly"}
              </p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-primary">
                {formatCurrency(calculateTotal())}
              </div>
              <p className="text-sm text-muted-foreground">
                per {billingCycle === "weekly" ? "week" : "month"}
              </p>
            </div>
          </div>
          
          <div className="text-center">
            <p className="text-sm text-muted-foreground mb-2">
              ✨ Use code <span className="font-semibold text-primary">WELCOME25</span> for 25% off your first order
            </p>
            <p className="text-xs text-muted-foreground">
              Cancel anytime • No commitment • Free delivery
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )

  if (!mounted || isLoadingPlans || isLoadingAddOns) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-orange-50 dark:from-background dark:via-background dark:to-background">
        <div className="container mx-auto px-4 py-8">
          <Skeleton className="h-12 w-64 mx-auto mb-8" />
          <Skeleton className="h-96" />
        </div>
      </div>
    )
  }

  return (
    <div
      data-mounted={mounted}
      className={cn(
        "min-h-screen bg-gradient-to-br from-green-50 via-white to-orange-50 dark:from-background dark:via-background dark:to-background",
        mounted ? "opacity-100 transition-opacity duration-300" : "opacity-0"
      )}
    >
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4">
          <Link href="/" className="flex items-center gap-2 text-2xl font-bold text-primary">
            <ChefHat className="h-6 w-6" />
            Pajis Kitchen
          </Link>
          <Link href="/">
            <Button variant="ghost" size="sm">Back to Home</Button>
          </Link>
        </div>
      </header>

      <div className="container mx-auto px-4 py-12 max-w-7xl">
        {/* Progress Indicator */}
        <div className="mb-12">
          <div className="flex items-center justify-center mb-8">
            {steps.map((step, index) => (
              <div key={step.number} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold transition-colors duration-300",
                    currentStep > step.number
                      ? "bg-green-600 text-white"
                      : currentStep === step.number
                      ? "bg-primary text-white"
                      : "bg-muted text-muted-foreground"
                  )}>
                    {currentStep > step.number ? (
                      <Check className="h-5 w-5" />
                    ) : (
                      step.number
                    )}
                  </div>
                  <div className="mt-2 text-center">
                    <p className="text-sm font-medium">{step.title}</p>
                    <p className="text-xs text-muted-foreground hidden sm:block">{step.description}</p>
                  </div>
                </div>
                {index < steps.length - 1 && (
                  <div className={cn(
                    "w-16 h-0.5 mx-4 transition-colors duration-300",
                    currentStep > step.number ? "bg-green-600" : "bg-muted"
                  )} />
                )}
              </div>
            ))}
          </div>
        </div>
        
        {/* Step Content */}
        {renderStepContent()}
        
        {/* Navigation Footer */}
        <div className="mt-12 flex items-center justify-between">
          <Button
            variant="outline"
            onClick={handleBack}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            {currentStep === 1 ? "Back to Home" : "Previous"}
          </Button>
          
          <div className="flex-1 flex justify-center">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">
                {formatCurrency(calculateTotal())}
              </p>
              <p className="text-sm text-muted-foreground">
                per {billingCycle === "weekly" ? "week" : "month"}
              </p>
            </div>
          </div>
          
          <Button
            onClick={handleContinue}
            disabled={!canContinue()}
            className="bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
          >
            {currentStep === steps.length ? "Create Subscription" : "Continue"}
            <ChevronRight className="ml-2 h-4 w-4" />
          </Button>
        </div>


        {/* Trust Badges */}
        <div className="mt-12 grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
          <div className="flex flex-col items-center gap-2">
            <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
              <Check className="h-6 w-6 text-green-600" />
            </div>
            <p className="text-sm font-medium">Fresh Daily</p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
              <Users className="h-6 w-6 text-green-600" />
            </div>
            <p className="text-sm font-medium">10,000+ Customers</p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
              <Star className="h-6 w-6 text-green-600 fill-current" />
            </div>
            <p className="text-sm font-medium">4.9/5 Rating</p>
          </div>
          <div className="flex flex-col items-center gap-2">
            <div className="h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
              <Calendar className="h-6 w-6 text-green-600" />
            </div>
            <p className="text-sm font-medium">Cancel Anytime</p>
          </div>
        </div>
      </div>
    </div>
  )
}
