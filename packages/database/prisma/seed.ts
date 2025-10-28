import { PrismaClient, PlanDuration, FamilySize, ServingSize, DietType, AddonUnit, MealCategory, SpiceLevel } from '@prisma/client';

const prisma = new PrismaClient();

// Helper removed - not needed

async function upsertAddonTypes() {
  const addons = [
    { key: 'saturday_delivery', description: 'Include Saturday deliveries', unit: 'PER_WEEK', price: 0 },
    { key: 'sweet_dish', description: 'Sweet dish per delivery day', unit: 'PER_DELIVERY_DAY', price: 2.5 },
    { key: 'extra_rice', description: 'Extra rice per meal', unit: 'PER_MEAL', price: 2.0 },
    { key: 'extra_rotis', description: 'Extra 2 rotis per meal', unit: 'PER_MEAL', price: 1.5 },
  ] as const;

  for (const a of addons) {
    await prisma.addonType.upsert({
      where: { key: a.key },
      update: { description: a.description, unit: a.unit as AddonUnit, defaultPriceCad: a.price },
      create: { key: a.key, description: a.description, unit: a.unit as AddonUnit, defaultPriceCad: a.price },
    });
  }
}

function baseInclusions() {
  return { rotis: 5, riceGrams: 200, mainsTotalOz: 24, raitaOz: 4 };
}

const weeklyVegPrices: Record<string, number> = {
  'SINGLE-REGULAR': 55,
  'SINGLE-LARGE': 62,
  'COUPLE-REGULAR': 105,
  'COUPLE-LARGE': 118,
  'FAMILY-REGULAR': 198,
  'FAMILY-LARGE': 224,
};

const weeklyNonVegPrices: Record<string, number> = {
  'SINGLE-REGULAR': 59,
  'SINGLE-LARGE': 68,
  'COUPLE-REGULAR': 113,
  'COUPLE-LARGE': 132,
  'FAMILY-REGULAR': 215,
  'FAMILY-LARGE': 246,
};

const monthlyVegPrices: Record<string, number> = {
  'SINGLE-REGULAR': 209,
  'SINGLE-LARGE': 235,
  'COUPLE-REGULAR': 398,
  'COUPLE-LARGE': 448,
  'FAMILY-REGULAR': 750,
  'FAMILY-LARGE': 850,
};

const monthlyNonVegPrices: Record<string, number> = {
  'SINGLE-REGULAR': 225,
  'SINGLE-LARGE': 255,
  'COUPLE-REGULAR': 430,
  'COUPLE-LARGE': 484,
  'FAMILY-REGULAR': 810,
  'FAMILY-LARGE': 920,
};

const saturdayAddonByFamily: Record<string, number> = {
  SINGLE: 7,
  COUPLE: 12,
  FAMILY: 18,
};

async function upsertPlan(duration: PlanDuration, code: string) {
  return prisma.subscriptionPlan.upsert({
    where: { code },
    update: { duration, baseInclusions: baseInclusions(), raitaIncluded: true },
    create: { code, duration, baseInclusions: baseInclusions(), raitaIncluded: true },
  });
}

async function createVariant(planId: string, family: FamilySize, serving: ServingSize, diet: DietType, basePriceCad: number) {
  return prisma.planVariant.upsert({
    where: { planId_family_serving_diet_daysPerWeek: { planId, family, serving, diet, daysPerWeek: 5 } },
    update: { basePriceCad },
    create: { planId, family, serving, diet, daysPerWeek: 5, saturdayAvailable: true, basePriceCad },
  });
}

async function attachPlanAddons(variantId: string, family: FamilySize) {
  const saturday = await prisma.addonType.findUnique({ where: { key: 'saturday_delivery' } });
  const sweet = await prisma.addonType.findUnique({ where: { key: 'sweet_dish' } });
  const rice = await prisma.addonType.findUnique({ where: { key: 'extra_rice' } });
  const rotis = await prisma.addonType.findUnique({ where: { key: 'extra_rotis' } });

  if (!saturday || !sweet || !rice || !rotis) throw new Error('Addon types not seeded');

  const entries = [
    { addonTypeId: saturday.id, priceCad: saturdayAddonByFamily[family] },
    { addonTypeId: sweet.id, priceCad: sweet.defaultPriceCad },
    { addonTypeId: rice.id, priceCad: rice.defaultPriceCad },
    { addonTypeId: rotis.id, priceCad: rotis.defaultPriceCad },
  ];

  for (const e of entries) {
    await prisma.planAddon.upsert({
      where: { variantId_addonTypeId: { variantId, addonTypeId: e.addonTypeId } },
      update: { priceCad: e.priceCad },
      create: { variantId, addonTypeId: e.addonTypeId, priceCad: e.priceCad },
    });
  }
}

async function seed() {
  await upsertAddonTypes();

  // Plans
  const weekly = await upsertPlan(PlanDuration.WEEKLY, 'WEEKLY-BASE');
  const monthly = await upsertPlan(PlanDuration.MONTHLY, 'MONTHLY-BASE');

  const families: FamilySize[] = ['SINGLE', 'COUPLE', 'FAMILY'];
  const sizes: ServingSize[] = ['REGULAR', 'LARGE'];
  const diets: DietType[] = ['VEG', 'NON_VEG'];

  // Weekly variants
  for (const family of families) {
    for (const serving of sizes) {
      for (const diet of diets) {
        const key = `${family}-${serving}`;
        const price = diet === 'VEG' ? weeklyVegPrices[key] : weeklyNonVegPrices[key];
        const v = await createVariant(weekly.id, family, serving, diet, price);
        await attachPlanAddons(v.id, family);
      }
    }
  }

  // Monthly variants
  for (const family of families) {
    for (const serving of sizes) {
      for (const diet of diets) {
        const key = `${family}-${serving}`;
        const price = diet === 'VEG' ? monthlyVegPrices[key] : monthlyNonVegPrices[key];
        const v = await createVariant(monthly.id, family, serving, diet, price);
        await attachPlanAddons(v.id, family);
      }
    }
  }

  await seedMeals();

  console.log('✅ Seed complete: Plans, Variants, Add-ons, Meals');
}

// Comprehensive Meal Seed Data
async function seedMeals() {
  const meals = [
    // === VEGETARIAN MAINS ===
    {
      name: 'Palak Paneer',
      nameHindi: 'पालक पनीर',
      description: 'Fresh cottage cheese cubes cooked in creamy spinach gravy with aromatic spices',
      category: MealCategory.VEGETARIAN,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MEDIUM,
      imageUrl: '🥬',
      ingredients: ['Spinach', 'Paneer', 'Onion', 'Tomato', 'Cream', 'Garlic', 'Ginger', 'Spices'],
      allergens: ['Dairy'],
      calories: 280,
      protein: 14,
      carbs: 18,
      fat: 16,
      isPopular: true,
      prepTimeMinutes: 35,
      servingSize: '1 bowl (300g)',
      tags: ['Rich in Iron', 'Protein Rich', 'North Indian'],
      displayOrder: 1,
    },
    {
      name: 'Chana Masala',
      nameHindi: 'छोले मसाला',
      description: 'Chickpeas cooked in tangy tomato-onion gravy with authentic Punjabi spices',
      category: MealCategory.VEGETARIAN,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MEDIUM,
      imageUrl: '🍛',
      ingredients: ['Chickpeas', 'Tomato', 'Onion', 'Ginger', 'Garlic', 'Coriander', 'Cumin', 'Garam Masala'],
      allergens: [],
      calories: 240,
      protein: 12,
      carbs: 38,
      fat: 6,
      isPopular: true,
      prepTimeMinutes: 40,
      servingSize: '1 bowl (300g)',
      tags: ['High Protein', 'Vegan Friendly', 'Fiber Rich'],
      displayOrder: 2,
    },
    {
      name: 'Dal Makhani',
      nameHindi: 'दाल मखनी',
      description: 'Black lentils slow-cooked overnight with butter, cream and aromatic spices',
      category: MealCategory.VEGETARIAN,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MILD,
      imageUrl: '🍲',
      ingredients: ['Black Lentils', 'Kidney Beans', 'Butter', 'Cream', 'Tomato', 'Garlic', 'Ginger'],
      allergens: ['Dairy'],
      calories: 320,
      protein: 16,
      carbs: 42,
      fat: 10,
      isPopular: true,
      prepTimeMinutes: 180,
      servingSize: '1 bowl (300g)',
      tags: ['Comfort Food', 'Rich & Creamy', 'Traditional'],
      displayOrder: 3,
    },
    {
      name: 'Aloo Gobi',
      nameHindi: 'आलू गोभी',
      description: 'Potato and cauliflower curry with turmeric and cumin',
      category: MealCategory.VEGETARIAN,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MILD,
      imageUrl: '🥔',
      ingredients: ['Potato', 'Cauliflower', 'Turmeric', 'Cumin', 'Coriander', 'Ginger', 'Green Chili'],
      allergens: [],
      calories: 180,
      protein: 5,
      carbs: 32,
      fat: 4,
      prepTimeMinutes: 30,
      servingSize: '1 bowl (300g)',
      tags: ['Light & Healthy', 'Vegan', 'Gluten Free'],
      displayOrder: 4,
    },
    {
      name: 'Paneer Tikka Masala',
      nameHindi: 'पनीर टिक्का मसाला',
      description: 'Grilled paneer cubes in rich tomato cream sauce with bell peppers',
      category: MealCategory.VEGETARIAN,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MEDIUM,
      imageUrl: '🧆',
      ingredients: ['Paneer', 'Bell Pepper', 'Tomato', 'Cream', 'Yogurt', 'Kasuri Methi', 'Spices'],
      allergens: ['Dairy'],
      calories: 310,
      protein: 16,
      carbs: 22,
      fat: 18,
      isPopular: true,
      prepTimeMinutes: 45,
      servingSize: '1 bowl (300g)',
      tags: ['Restaurant Style', 'Protein Rich', 'Creamy'],
      displayOrder: 5,
    },
    {
      name: 'Baingan Bharta',
      nameHindi: 'बैंगन भर्ता',
      description: 'Smoky roasted eggplant mashed and cooked with onions, tomatoes and spices',
      category: MealCategory.VEGETARIAN,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MEDIUM,
      imageUrl: '🍆',
      ingredients: ['Eggplant', 'Onion', 'Tomato', 'Green Peas', 'Ginger', 'Garlic', 'Cumin'],
      allergens: [],
      calories: 160,
      protein: 4,
      carbs: 24,
      fat: 6,
      prepTimeMinutes: 50,
      servingSize: '1 bowl (300g)',
      tags: ['Smoky Flavor', 'Low Calorie', 'Traditional'],
      displayOrder: 6,
    },
    {
      name: 'Mixed Vegetable Korma',
      nameHindi: 'मिक्स वेजिटेबल कोरमा',
      description: 'Assorted vegetables in creamy cashew-based gravy',
      category: MealCategory.VEGETARIAN,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MILD,
      imageUrl: '🥗',
      ingredients: ['Carrot', 'Beans', 'Peas', 'Potato', 'Cashew', 'Cream', 'Onion', 'Spices'],
      allergens: ['Nuts', 'Dairy'],
      calories: 250,
      protein: 8,
      carbs: 28,
      fat: 12,
      prepTimeMinutes: 35,
      servingSize: '1 bowl (300g)',
      tags: ['Mild & Creamy', 'Nutrient Rich', 'Family Favorite'],
      displayOrder: 7,
    },
    {
      name: 'Rajma Masala',
      nameHindi: 'राजमा मसाला',
      description: 'Red kidney beans in thick tomato-onion gravy, North Indian comfort food',
      category: MealCategory.VEGETARIAN,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MEDIUM,
      imageUrl: '🫘',
      ingredients: ['Kidney Beans', 'Tomato', 'Onion', 'Ginger', 'Garlic', 'Cumin', 'Coriander'],
      allergens: [],
      calories: 260,
      protein: 14,
      carbs: 42,
      fat: 4,
      isPopular: true,
      prepTimeMinutes: 45,
      servingSize: '1 bowl (300g)',
      tags: ['High Protein', 'Comfort Food', 'Punjabi Special'],
      displayOrder: 8,
    },

    // === NON-VEGETARIAN MAINS ===
    {
      name: 'Butter Chicken',
      nameHindi: 'बटर चिकन',
      description: 'Tender chicken in rich tomato cream sauce with aromatic spices and butter',
      category: MealCategory.NON_VEGETARIAN,
      dietType: DietType.NON_VEG,
      spiceLevel: SpiceLevel.MILD,
      imageUrl: '🍛',
      ingredients: ['Chicken', 'Tomato', 'Butter', 'Cream', 'Yogurt', 'Kasuri Methi', 'Garam Masala'],
      allergens: ['Dairy'],
      calories: 380,
      protein: 28,
      carbs: 18,
      fat: 24,
      isPopular: true,
      prepTimeMinutes: 50,
      servingSize: '1 bowl (350g)',
      tags: ['Signature Dish', 'Rich & Creamy', 'Most Popular'],
      displayOrder: 1,
    },
    {
      name: 'Chicken Tikka Masala',
      nameHindi: 'चिकन टिक्का मसाला',
      description: 'Grilled chicken tikka pieces in creamy tomato-onion gravy',
      category: MealCategory.NON_VEGETARIAN,
      dietType: DietType.NON_VEG,
      spiceLevel: SpiceLevel.MEDIUM,
      imageUrl: '🍢',
      ingredients: ['Chicken', 'Tomato', 'Onion', 'Cream', 'Bell Pepper', 'Yogurt', 'Tandoori Spices'],
      allergens: ['Dairy'],
      calories: 360,
      protein: 32,
      carbs: 20,
      fat: 18,
      isPopular: true,
      prepTimeMinutes: 45,
      servingSize: '1 bowl (350g)',
      tags: ['High Protein', 'Tandoori Style', 'Popular'],
      displayOrder: 2,
    },
    {
      name: 'Chicken Curry',
      nameHindi: 'चिकन करी',
      description: 'Traditional home-style chicken curry with onion-tomato base',
      category: MealCategory.NON_VEGETARIAN,
      dietType: DietType.NON_VEG,
      spiceLevel: SpiceLevel.MEDIUM,
      imageUrl: '🍗',
      ingredients: ['Chicken', 'Onion', 'Tomato', 'Ginger', 'Garlic', 'Coriander', 'Turmeric', 'Chili'],
      allergens: [],
      calories: 320,
      protein: 30,
      carbs: 15,
      fat: 16,
      isPopular: true,
      prepTimeMinutes: 40,
      servingSize: '1 bowl (350g)',
      tags: ['Classic', 'Home Style', 'Authentic'],
      displayOrder: 3,
    },
    {
      name: 'Chicken Korma',
      nameHindi: 'चिकन कोरमा',
      description: 'Mild chicken curry in creamy cashew and yogurt sauce',
      category: MealCategory.NON_VEGETARIAN,
      dietType: DietType.NON_VEG,
      spiceLevel: SpiceLevel.MILD,
      imageUrl: '🥘',
      ingredients: ['Chicken', 'Yogurt', 'Cashew', 'Cream', 'Onion', 'Ginger', 'Cardamom', 'Saffron'],
      allergens: ['Dairy', 'Nuts'],
      calories: 390,
      protein: 28,
      carbs: 22,
      fat: 22,
      prepTimeMinutes: 45,
      servingSize: '1 bowl (350g)',
      tags: ['Mild & Creamy', 'Royal Cuisine', 'Rich'],
      displayOrder: 4,
    },
    {
      name: 'Chicken Vindaloo',
      nameHindi: 'चिकन विंदालू',
      description: 'Spicy Goan-style chicken curry with vinegar and red chilies',
      category: MealCategory.NON_VEGETARIAN,
      dietType: DietType.NON_VEG,
      spiceLevel: SpiceLevel.EXTRA_SPICY,
      imageUrl: '🌶️',
      ingredients: ['Chicken', 'Red Chili', 'Vinegar', 'Garlic', 'Ginger', 'Mustard Seeds', 'Potato'],
      allergens: [],
      calories: 340,
      protein: 32,
      carbs: 18,
      fat: 16,
      prepTimeMinutes: 50,
      servingSize: '1 bowl (350g)',
      tags: ['Extra Spicy', 'Goan Style', 'Tangy'],
      displayOrder: 5,
    },
    {
      name: 'Lamb Rogan Josh',
      nameHindi: 'लैम्ब रोगन जोश',
      description: 'Aromatic Kashmiri lamb curry with yogurt and saffron',
      category: MealCategory.NON_VEGETARIAN,
      dietType: DietType.NON_VEG,
      spiceLevel: SpiceLevel.MEDIUM,
      imageUrl: '🍖',
      ingredients: ['Lamb', 'Yogurt', 'Onion', 'Tomato', 'Kashmiri Chili', 'Saffron', 'Fennel', 'Ginger'],
      allergens: ['Dairy'],
      calories: 420,
      protein: 34,
      carbs: 16,
      fat: 26,
      prepTimeMinutes: 90,
      servingSize: '1 bowl (350g)',
      tags: ['Premium', 'Kashmiri Special', 'Aromatic'],
      displayOrder: 6,
    },
    {
      name: 'Fish Curry',
      nameHindi: 'फिश करी',
      description: 'Fresh fish in coconut-tamarind curry sauce',
      category: MealCategory.NON_VEGETARIAN,
      dietType: DietType.NON_VEG,
      spiceLevel: SpiceLevel.MEDIUM,
      imageUrl: '🐟',
      ingredients: ['Fish', 'Coconut Milk', 'Tamarind', 'Curry Leaves', 'Mustard Seeds', 'Turmeric'],
      allergens: ['Fish'],
      calories: 280,
      protein: 26,
      carbs: 12,
      fat: 16,
      prepTimeMinutes: 35,
      servingSize: '1 bowl (300g)',
      tags: ['Coastal Style', 'Omega-3 Rich', 'Light'],
      displayOrder: 7,
    },

    // === DESSERTS ===
    {
      name: 'Gulab Jamun',
      nameHindi: 'गुलाब जामुन',
      description: 'Soft milk dumplings soaked in rose-flavored sugar syrup',
      category: MealCategory.DESSERT,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MILD,
      imageUrl: '🍡',
      ingredients: ['Milk Powder', 'Flour', 'Sugar', 'Rose Water', 'Cardamom', 'Ghee'],
      allergens: ['Dairy', 'Gluten'],
      calories: 280,
      protein: 4,
      carbs: 46,
      fat: 10,
      isPopular: true,
      prepTimeMinutes: 40,
      servingSize: '2 pieces',
      tags: ['Classic Dessert', 'Sweet', 'Traditional'],
      displayOrder: 1,
    },
    {
      name: 'Kheer (Rice Pudding)',
      nameHindi: 'खीर',
      description: 'Creamy rice pudding with cardamom, saffron and nuts',
      category: MealCategory.DESSERT,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MILD,
      imageUrl: '🍚',
      ingredients: ['Rice', 'Milk', 'Sugar', 'Cardamom', 'Saffron', 'Almonds', 'Pistachios'],
      allergens: ['Dairy', 'Nuts'],
      calories: 220,
      protein: 6,
      carbs: 38,
      fat: 6,
      isPopular: true,
      prepTimeMinutes: 50,
      servingSize: '1 bowl (200g)',
      tags: ['Comfort Dessert', 'Aromatic', 'Rich'],
      displayOrder: 2,
    },
    {
      name: 'Gajar Halwa',
      nameHindi: 'गाजर का हलवा',
      description: 'Carrot pudding slow-cooked with milk, sugar and ghee',
      category: MealCategory.DESSERT,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MILD,
      imageUrl: '🥕',
      ingredients: ['Carrots', 'Milk', 'Sugar', 'Ghee', 'Cardamom', 'Cashews', 'Raisins'],
      allergens: ['Dairy', 'Nuts'],
      calories: 320,
      protein: 5,
      carbs: 44,
      fat: 14,
      isSeasonal: true,
      prepTimeMinutes: 60,
      servingSize: '1 bowl (150g)',
      tags: ['Winter Special', 'Rich', 'Traditional'],
      displayOrder: 3,
    },
    {
      name: 'Rasmalai',
      nameHindi: 'रसमलाई',
      description: 'Soft cheese patties in sweet saffron-flavored milk',
      category: MealCategory.DESSERT,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MILD,
      imageUrl: '🥛',
      ingredients: ['Paneer', 'Milk', 'Sugar', 'Saffron', 'Cardamom', 'Pistachios'],
      allergens: ['Dairy', 'Nuts'],
      calories: 260,
      protein: 8,
      carbs: 36,
      fat: 10,
      isPopular: true,
      prepTimeMinutes: 45,
      servingSize: '2 pieces',
      tags: ['Premium Dessert', 'Festive', 'Delicate'],
      displayOrder: 4,
    },

    // === SNACKS ===
    {
      name: 'Samosa',
      nameHindi: 'समोसा',
      description: 'Crispy triangular pastry filled with spiced potato and peas',
      category: MealCategory.SNACK,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MEDIUM,
      imageUrl: '🥟',
      ingredients: ['Potato', 'Peas', 'Flour', 'Cumin', 'Coriander', 'Green Chili', 'Ginger'],
      allergens: ['Gluten'],
      calories: 262,
      protein: 5,
      carbs: 38,
      fat: 10,
      isPopular: true,
      prepTimeMinutes: 40,
      servingSize: '2 pieces',
      tags: ['Street Food', 'Crispy', 'Popular'],
      displayOrder: 1,
    },
    {
      name: 'Pakora (Mixed Fritters)',
      nameHindi: 'पकोड़ा',
      description: 'Crispy vegetable fritters made with gram flour batter',
      category: MealCategory.SNACK,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MEDIUM,
      imageUrl: '🥙',
      ingredients: ['Onion', 'Potato', 'Spinach', 'Gram Flour', 'Spices', 'Cilantro'],
      allergens: [],
      calories: 180,
      protein: 6,
      carbs: 22,
      fat: 8,
      prepTimeMinutes: 25,
      servingSize: '6 pieces',
      tags: ['Rainy Day Special', 'Crispy', 'Tea Time'],
      displayOrder: 2,
    },
    {
      name: 'Papad',
      nameHindi: 'पापड़',
      description: 'Crispy roasted lentil wafers',
      category: MealCategory.SNACK,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MILD,
      imageUrl: '🫓',
      ingredients: ['Lentil Flour', 'Salt', 'Cumin', 'Black Pepper'],
      allergens: [],
      calories: 45,
      protein: 2,
      carbs: 8,
      fat: 0,
      prepTimeMinutes: 5,
      servingSize: '2 pieces',
      tags: ['Light', 'Crunchy', 'Side Dish'],
      displayOrder: 3,
    },

    // === BEVERAGES ===
    {
      name: 'Mango Lassi',
      nameHindi: 'आम की लस्सी',
      description: 'Sweet and creamy mango yogurt drink',
      category: MealCategory.BEVERAGE,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MILD,
      imageUrl: '🥭',
      ingredients: ['Mango', 'Yogurt', 'Milk', 'Sugar', 'Cardamom'],
      allergens: ['Dairy'],
      calories: 180,
      protein: 6,
      carbs: 32,
      fat: 4,
      isPopular: true,
      prepTimeMinutes: 10,
      servingSize: '1 glass (300ml)',
      tags: ['Refreshing', 'Summer Special', 'Popular'],
      displayOrder: 1,
    },
    {
      name: 'Masala Chai',
      nameHindi: 'मसाला चाय',
      description: 'Aromatic spiced Indian tea with milk',
      category: MealCategory.BEVERAGE,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MILD,
      imageUrl: '☕',
      ingredients: ['Tea Leaves', 'Milk', 'Ginger', 'Cardamom', 'Cloves', 'Cinnamon', 'Sugar'],
      allergens: ['Dairy'],
      calories: 80,
      protein: 2,
      carbs: 14,
      fat: 2,
      isPopular: true,
      prepTimeMinutes: 10,
      servingSize: '1 cup (200ml)',
      tags: ['Classic', 'Aromatic', 'Energizing'],
      displayOrder: 2,
    },
    {
      name: 'Sweet Lassi',
      nameHindi: 'मीठी लस्सी',
      description: 'Traditional sweet yogurt drink with cardamom',
      category: MealCategory.BEVERAGE,
      dietType: DietType.VEG,
      spiceLevel: SpiceLevel.MILD,
      imageUrl: '🥛',
      ingredients: ['Yogurt', 'Sugar', 'Cardamom', 'Rose Water'],
      allergens: ['Dairy'],
      calories: 150,
      protein: 6,
      carbs: 26,
      fat: 3,
      prepTimeMinutes: 5,
      servingSize: '1 glass (300ml)',
      tags: ['Refreshing', 'Probiotic', 'Traditional'],
      displayOrder: 3,
    },
  ];

  for (const meal of meals) {
    await prisma.meal.upsert({
      where: { id: `meal-${meal.name.toLowerCase().replace(/\s+/g, '-')}` },
      update: meal,
      create: {
        id: `meal-${meal.name.toLowerCase().replace(/\s+/g, '-')}`,
        ...meal,
      },
    });
  }

  console.log(`✅ Seeded ${meals.length} meals`);
}

seed()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
