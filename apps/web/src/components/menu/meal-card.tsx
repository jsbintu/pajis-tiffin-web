'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { Flame, Leaf, Clock, Star } from 'lucide-react';

interface MealCardProps {
  meal: {
    id: string;
    name: string;
    nameHindi?: string | null;
    description: string;
    category: string;
    dietType: string;
    spiceLevel: string;
    imageUrl?: string | null;
    emoji?: string | null;
    calories?: number | null;
    protein?: number | null;
    prepTimeMinutes: number;
    servingSize?: string | null;
    tags: string[];
    isPopular: boolean;
  };
  index?: number;
}

const spiceLevelConfig = {
  MILD: { label: 'Mild', color: 'bg-green-100 text-green-700', flames: 1 },
  MEDIUM: { label: 'Medium', color: 'bg-yellow-100 text-yellow-700', flames: 2 },
  SPICY: { label: 'Spicy', color: 'bg-orange-100 text-orange-700', flames: 3 },
  EXTRA_SPICY: { label: 'Extra Spicy', color: 'bg-red-100 text-red-700', flames: 4 },
};

export function MealCard({ meal, index = 0 }: MealCardProps) {
  const spiceConfig = spiceLevelConfig[meal.spiceLevel as keyof typeof spiceLevelConfig];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      whileHover={{ y: -8 }}
      className="h-full"
    >
      <Link href={`/menu/${meal.id}`}>
        <Card className="overflow-hidden h-full transition-shadow hover:shadow-xl group cursor-pointer border-border/50">
          {/* Image Section */}
          <div className="relative h-48 overflow-hidden bg-gradient-to-br from-accent via-white to-accent dark:from-accent dark:to-accent/20">
            {meal.emoji ? (
              <div className="w-full h-full flex items-center justify-center">
                <div className="text-8xl transition-transform duration-500 group-hover:scale-110">
                  {meal.emoji}
                </div>
              </div>
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                {/* Use dynamic import with ssr: false for Lucide icons to prevent hydration mismatch */}
                <span className="text-orange-300" suppressHydrationWarning>
                  <Leaf className="w-16 h-16" />
                </span>
              </div>
            )}
            
            {/* Badges Overlay */}
            <div className="absolute top-2 left-2 flex flex-col gap-1">
              {meal.isPopular && (
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  <Badge className="bg-yellow-500 text-white border-0 flex items-center gap-1">
                    <span suppressHydrationWarning>
                      <Star className="w-3 h-3 fill-current" />
                    </span>
                    Popular
                  </Badge>
                </motion.div>
              )}
              <Badge variant={meal.dietType === 'VEG' ? 'default' : 'destructive'} className="border-0">
                {meal.dietType === 'VEG' ? '🌱 Veg' : '🍗 Non-Veg'}
              </Badge>
            </div>

            {/* Spice Level */}
            <div className="absolute top-2 right-2">
              <Badge className={`${spiceConfig.color} border-0 flex items-center gap-1`}>
                {Array.from({ length: spiceConfig.flames }).map((_, i) => (
                  <span key={i} suppressHydrationWarning>
                    <Flame className="w-3 h-3 fill-current" />
                  </span>
                ))}
              </Badge>
            </div>
          </div>

          <CardContent className="p-4 space-y-2">
            {/* Title */}
            <div>
              <h3 className="font-semibold text-lg line-clamp-1 group-hover:text-primary transition-colors">
                {meal.name}
              </h3>
              {meal.nameHindi && (
                <p className="text-sm text-muted-foreground">{meal.nameHindi}</p>
              )}
            </div>

            {/* Description */}
            <p className="text-sm text-muted-foreground line-clamp-2">
              {meal.description}
            </p>

            {/* Stats */}
            <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2">
              <div className="flex items-center gap-1">
                <span suppressHydrationWarning>
                  <Clock className="w-4 h-4" />
                </span>
                <span>{meal.prepTimeMinutes} min</span>
              </div>
              {meal.calories && (
                <div className="flex items-center gap-1">
                  <span className="font-medium">{meal.calories}</span>
                  <span>cal</span>
                </div>
              )}
              {meal.protein && (
                <div className="flex items-center gap-1">
                  <span className="font-medium">{meal.protein}g</span>
                  <span>protein</span>
                </div>
              )}
            </div>
          </CardContent>

          <CardFooter className="p-4 pt-0">
            {/* Tags */}
            <div className="flex flex-wrap gap-1">
              {meal.tags.slice(0, 2).map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs">
                  {tag}
                </Badge>
              ))}
              {meal.tags.length > 2 && (
                <Badge variant="outline" className="text-xs">
                  +{meal.tags.length - 2}
                </Badge>
              )}
            </div>
          </CardFooter>
        </Card>
      </Link>
    </motion.div>
  );
}
