'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ArrowLeft,
  Flame,
  Clock,
  UtensilsCrossed,
  Star,
  Leaf,
  AlertCircle,
  ChefHat,
} from 'lucide-react';

interface Meal {
  id: string;
  name: string;
  nameHindi?: string | null;
  description: string;
  category: string;
  dietType: string;
  spiceLevel: string;
  imageUrl?: string | null;
  emoji?: string | null;
  ingredients: string[];
  allergens: string[];
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
  prepTimeMinutes: number;
  servingSize?: string | null;
  tags: string[];
  isPopular: boolean;
  isSeasonal: boolean;
}

const spiceLevelConfig = {
  MILD: { label: 'Mild', color: 'bg-green-500', description: 'Gentle and aromatic' },
  MEDIUM: { label: 'Medium', color: 'bg-yellow-500', description: 'Balanced heat' },
  SPICY: { label: 'Spicy', color: 'bg-orange-500', description: 'Hot and flavorful' },
  EXTRA_SPICY: { label: 'Extra Spicy', color: 'bg-red-500', description: 'Very hot!' },
};

export default function MealDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [meal, setMeal] = useState<Meal | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMeal = useCallback(async () => {
    try {
      const response = await fetch('/api/menu', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: params.id }),
      });
      const data = await response.json();
      const m = data.meal || null;
      if (m) {
        const hasEmoji = m.emoji || (typeof m.imageUrl === 'string' && !m.imageUrl.startsWith('http') && !m.imageUrl.startsWith('/'));
        setMeal({
          ...m,
          emoji: m.emoji || (hasEmoji ? m.imageUrl : null),
        });
      } else {
        setMeal(null);
      }
    } catch (error) {
      console.error('Error fetching meal:', error);
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    fetchMeal();
  }, [params.id, fetchMeal]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container py-8">
          <Skeleton className="h-8 w-32 mb-8" />
          <div className="grid md:grid-cols-2 gap-8">
            <Skeleton className="h-96 w-full" />
            <div className="space-y-4">
              <Skeleton className="h-12 w-3/4" />
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!meal) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <UtensilsCrossed className="w-16 h-16 text-muted-foreground mx-auto" />
          <h2 className="text-2xl font-semibold">Meal not found</h2>
          <Button onClick={() => router.push('/menu')}>Back to Menu</Button>
        </div>
      </div>
    );
  }

  const spiceConfig = spiceLevelConfig[meal.spiceLevel as keyof typeof spiceLevelConfig];

  return (
    <div className="min-h-screen bg-background">
      {/* Back Button */}
      <div className="container pt-8">
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Menu
        </Button>
      </div>

      {/* Main Content */}
      <section className="container pb-16">
        <div className="grid md:grid-cols-2 gap-8 lg:gap-12">
          {/* Image Section */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="relative aspect-square rounded-xl overflow-hidden bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-950/30 dark:to-red-950/30">
              {meal.emoji ? (
                <div className="w-full h-full flex items-center justify-center">
                  <div className="text-[16rem]">
                    {meal.emoji}
                  </div>
                </div>
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Leaf className="w-32 h-32 text-orange-300" />
                </div>
              )}

              {/* Badges Overlay */}
              <div className="absolute top-4 left-4 flex flex-col gap-2">
                {meal.isPopular && (
                  <Badge className="bg-yellow-500 text-white border-0 flex items-center gap-1">
                    <Star className="w-3 h-3 fill-current" />
                    Popular
                  </Badge>
                )}
                {meal.isSeasonal && (
                  <Badge className="bg-blue-500 text-white border-0">Seasonal</Badge>
                )}
                <Badge
                  variant={meal.dietType === 'VEG' ? 'default' : 'destructive'}
                  className="border-0"
                >
                  {meal.dietType === 'VEG' ? '🌱 Vegetarian' : '🍗 Non-Vegetarian'}
                </Badge>
              </div>
            </div>
          </motion.div>

          {/* Details Section */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="space-y-6"
          >
            {/* Title */}
            <div>
              <Badge className="mb-3">{meal.category.replace('_', ' ')}</Badge>
              <h1 className="text-4xl md:text-5xl font-bold mb-2">{meal.name}</h1>
              {meal.nameHindi && (
                <p className="text-xl text-muted-foreground">{meal.nameHindi}</p>
              )}
            </div>

            {/* Description */}
            <p className="text-lg text-muted-foreground leading-relaxed">{meal.description}</p>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-4">
              <Card>
                <CardContent className="p-4 text-center">
                  <div className={`w-12 h-12 ${spiceConfig.color} rounded-full flex items-center justify-center mx-auto mb-2`}>
                    <Flame className="w-6 h-6 text-white" />
                  </div>
                  <div className="font-semibold">{spiceConfig.label}</div>
                  <div className="text-xs text-muted-foreground">{spiceConfig.description}</div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4 text-center">
                  <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center mx-auto mb-2">
                    <Clock className="w-6 h-6 text-white" />
                  </div>
                  <div className="font-semibold">{meal.prepTimeMinutes} min</div>
                  <div className="text-xs text-muted-foreground">Prep time</div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4 text-center">
                  <div className="w-12 h-12 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-2">
                    <UtensilsCrossed className="w-6 h-6 text-white" />
                  </div>
                  <div className="font-semibold text-sm">{meal.servingSize || '1 serving'}</div>
                  <div className="text-xs text-muted-foreground">Serving</div>
                </CardContent>
              </Card>
            </div>

            {/* Nutritional Information */}
            {(meal.calories || meal.protein || meal.carbs || meal.fat) && (
              <Card>
                <CardContent className="p-6">
                  <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                    <ChefHat className="w-5 h-5" />
                    Nutritional Information
                  </h3>
                  <div className="grid grid-cols-4 gap-4 text-center">
                    {meal.calories && (
                      <div>
                        <div className="text-3xl font-bold text-primary">{meal.calories}</div>
                        <div className="text-xs text-muted-foreground">Calories</div>
                      </div>
                    )}
                    {meal.protein && (
                      <div>
                        <div className="text-3xl font-bold text-primary">{meal.protein}g</div>
                        <div className="text-xs text-muted-foreground">Protein</div>
                      </div>
                    )}
                    {meal.carbs && (
                      <div>
                        <div className="text-3xl font-bold text-primary">{meal.carbs}g</div>
                        <div className="text-xs text-muted-foreground">Carbs</div>
                      </div>
                    )}
                    {meal.fat && (
                      <div>
                        <div className="text-3xl font-bold text-primary">{meal.fat}g</div>
                        <div className="text-xs text-muted-foreground">Fat</div>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* CTA */}
            <div className="flex gap-3">
              <Link href="/subscribe" className="flex-1">
                <Button size="lg" className="w-full">
                  Add to Subscription
                </Button>
              </Link>
              <Button size="lg" variant="outline">
                Share
              </Button>
            </div>
          </motion.div>
        </div>

        {/* Additional Details */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-12 grid md:grid-cols-2 gap-8"
        >
          {/* Ingredients */}
          {meal.ingredients.length > 0 && (
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-lg mb-4">Ingredients</h3>
                <div className="flex flex-wrap gap-2">
                  {meal.ingredients.map((ingredient) => (
                    <Badge key={ingredient} variant="secondary" className="text-sm">
                      {ingredient}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Allergens */}
          {meal.allergens.length > 0 && (
            <Card>
              <CardContent className="p-6">
                <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-orange-500" />
                  Allergens
                </h3>
                <div className="flex flex-wrap gap-2">
                  {meal.allergens.map((allergen) => (
                    <Badge key={allergen} variant="destructive" className="text-sm">
                      {allergen}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Tags */}
          {meal.tags.length > 0 && (
            <Card className="md:col-span-2">
              <CardContent className="p-6">
                <h3 className="font-semibold text-lg mb-4">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {meal.tags.map((tag) => (
                    <Badge key={tag} variant="outline" className="text-sm">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </motion.div>
      </section>
    </div>
  );
}
