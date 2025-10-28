'use client';

import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Search, Flame, Star, Leaf, Drumstick, Cake, Coffee, Utensils } from 'lucide-react';

interface MenuFiltersProps {
  filters: {
    category: string;
    dietType: string;
    spiceLevel: string;
    isPopular: boolean;
    search: string;
  };
  onFilterChange: (key: string, value: any) => void;
  resultCount: number;
}

const categories = [
  { value: 'ALL', label: 'All Items', icon: Utensils },
  { value: 'VEGETARIAN', label: 'Vegetarian', icon: Leaf },
  { value: 'NON_VEGETARIAN', label: 'Non-Veg', icon: Drumstick },
  { value: 'DESSERT', label: 'Desserts', icon: Cake },
  { value: 'SNACK', label: 'Snacks', icon: Coffee },
  { value: 'BEVERAGE', label: 'Beverages', icon: Coffee },
];

const spiceLevels = [
  { value: '', label: 'All', color: 'default' },
  { value: 'MILD', label: 'Mild', color: 'bg-green-100 text-green-700 hover:bg-green-200' },
  { value: 'MEDIUM', label: 'Medium', color: 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200' },
  { value: 'SPICY', label: 'Spicy', color: 'bg-orange-100 text-orange-700 hover:bg-orange-200' },
  { value: 'EXTRA_SPICY', label: 'Extra', color: 'bg-red-100 text-red-700 hover:bg-red-200' },
];

export function MenuFilters({ filters, onFilterChange, resultCount }: MenuFiltersProps) {
  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative"
      >
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
        <Input
          type="text"
          placeholder="Search meals, ingredients, or tags..."
          value={filters.search}
          onChange={(e) => onFilterChange('search', e.target.value)}
          className="pl-10 h-12 text-base"
        />
      </motion.div>

      {/* Category Tabs */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
      >
        <Tabs value={filters.category} onValueChange={(v) => onFilterChange('category', v)}>
          <TabsList className="w-full grid grid-cols-3 md:grid-cols-6 h-auto gap-2 bg-muted/50 p-2">
            {categories.map((cat) => {
              const Icon = cat.icon;
              return (
                <TabsTrigger
                  key={cat.value}
                  value={cat.value}
                  className="flex items-center gap-2 data-[state=active]:bg-green-600 data-[state=active]:text-white"
                >
                  <Icon className="w-4 h-4" />
                  <span className="hidden sm:inline">{cat.label}</span>
                  <span className="sm:hidden">{cat.label.split(' ')[0]}</span>
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      </motion.div>

      {/* Filter Pills */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="flex flex-wrap gap-3"
      >
        {/* Diet Type */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground">Diet:</span>
          <div className="flex gap-2">
            <Button
              variant={filters.dietType === '' ? 'default' : 'outline'}
              className={`h-8 ${filters.dietType === '' ? 'bg-green-600 hover:bg-green-700 text-white' : ''}`}
              size="sm"
              onClick={() => onFilterChange('dietType', '')}
            >
              All
            </Button>
            <Button
              variant={filters.dietType === 'VEG' ? 'default' : 'outline'}
              className={`h-8 ${filters.dietType === 'VEG' ? 'bg-green-600 hover:bg-green-700 text-white' : ''}`}
              size="sm"
              onClick={() => onFilterChange('dietType', 'VEG')}
            >
              🌱 Veg
            </Button>
            <Button
              variant={filters.dietType === 'NON_VEG' ? 'default' : 'outline'}
              className={`h-8 ${filters.dietType === 'NON_VEG' ? 'bg-green-600 hover:bg-green-700 text-white' : ''}`}
              size="sm"
              onClick={() => onFilterChange('dietType', 'NON_VEG')}
            >
              🍗 Non-Veg
            </Button>
          </div>
        </div>

        {/* Spice Level */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-muted-foreground flex items-center gap-1">
            <Flame className="w-4 h-4" />
            Spice:
          </span>
          <div className="flex gap-2">
            {spiceLevels.map((level) => (
              <Button
                key={level.value}
                variant={filters.spiceLevel === level.value ? 'default' : 'outline'}
                className={`h-8 ${
                  filters.spiceLevel === level.value ? 
                    level.value ? level.color : 'bg-green-600 hover:bg-green-700 text-white'
                    : ''
                }`}
                size="sm"
                onClick={() => onFilterChange('spiceLevel', level.value)}
              >
                {level.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Popular Toggle */}
        <Button
          variant={filters.isPopular ? 'default' : 'outline'}
          className={`h-8 flex items-center gap-1 ${filters.isPopular ? 'bg-green-600 hover:bg-green-700 text-white' : ''}`}
          size="sm"
          onClick={() => onFilterChange('isPopular', !filters.isPopular)}
        >
          <Star className={`w-4 h-4 ${filters.isPopular ? 'fill-current' : ''}`} />
          Popular
        </Button>
      </motion.div>

      {/* Results Count */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="flex items-center justify-between text-sm"
      >
        <Badge variant="secondary" className="text-sm px-3 py-1">
          {resultCount} {resultCount === 1 ? 'meal' : 'meals'} found
        </Badge>

        {/* Clear Filters */}
        {(filters.category !== 'ALL' ||
          filters.dietType !== '' ||
          filters.spiceLevel !== '' ||
          filters.isPopular ||
          filters.search !== '') && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onFilterChange('category', 'ALL');
              onFilterChange('dietType', '');
              onFilterChange('spiceLevel', '');
              onFilterChange('isPopular', false);
              onFilterChange('search', '');
            }}
            className="h-8 text-muted-foreground hover:text-foreground"
          >
            Clear all filters
          </Button>
        )}
      </motion.div>
    </div>
  );
}
