// Script to add emojis to meal imageUrl field
// Run with: node add-meal-emojis.js

const { PrismaClient } = require('./packages/database/node_modules/@prisma/client');
const prisma = new PrismaClient();

const mealEmojis = {
  // Common Indian dishes
  'Butter Chicken': '🍛',
  'Dal Makhani': '🍲',
  'Dal Tadka': '🍲',
  'Chicken Biryani': '🍚',
  'Palak Paneer': '🥬',
  'Paneer Makhani': '🍛',
  'Paneer Butter Masala': '🍛',
  'Chole': '🍲',
  'Chole Bhature': '🍲',
  'Rajma': '🍲',
  'Rajma Masala': '🍲',
  'Aloo Gobi': '🥕',
  'Mixed Vegetables': '🥕',
  'Mutton Curry': '🍛',
  'Fish Curry': '🍛',
  'Egg Curry': '🍛',
  
  // Appetizers
  'Paneer Tikka': '🧆',
  'Chicken Tikka': '🍗',
  'Seekh Kebab': '🍢',
  'Samosa': '🥟',
  'Pakora': '🧄',
  'Mixed Pakora': '🧄',
  'Aloo Tikki': '🥔',
  
  // Breads
  'Naan': '🥖',
  'Butter Naan': '🥖',
  'Garlic Naan': '🧄',
  'Cheese Naan': '🧀',
  'Tandoori Roti': '🫓',
  'Kulcha': '🥖',
  'Paratha': '🥞',
  'Plain Naan': '🥖',
  'Roti': '🫓',
  
  // Rice
  'Steamed Rice': '🍚',
  'Jeera Rice': '🍚',
  'Pulao': '🍚',
  'Veg Pulao': '🍚',
  'Lemon Rice': '🍋',
  'Coconut Rice': '🥥',
  
  // Desserts
  'Gulab Jamun': '🍡',
  'Kheer': '🍮',
  'Rice Kheer': '🍮',
  'Rasmalai': '🧈',
  'Kulfi': '🍦',
  'Gajar Halwa': '🥕',
  'Jalebi': '🍩',
  
  // Beverages
  'Mango Lassi': '🥭',
  'Lassi': '🥛',
  'Sweet Lassi': '🥛',
  'Masala Chai': '☕',
  'Chai': '☕',
  'Fresh Lime': '🍋',
  'Lime Water': '🍋',
  'Fresh Lime Water': '🍋',
  'Buttermilk': '🥛',
  'Rose Sharbat': '🌹',
};

async function updateMealEmojis() {
  try {
    console.log('Fetching all meals...');
    const meals = await prisma.meal.findMany();
    console.log(`Found ${meals.length} meals\n`);

    let updated = 0;
    for (const meal of meals) {
      // Check if imageUrl already has an emoji (single character, not a URL)
      if (meal.imageUrl && meal.imageUrl.length === 2 && !meal.imageUrl.startsWith('http')) {
        console.log(`✓ ${meal.name} already has emoji: ${meal.imageUrl}`);
        continue;
      }

      // Try to find an emoji for this meal
      let emoji = null;
      for (const [name, emojiChar] of Object.entries(mealEmojis)) {
        if (meal.name.includes(name) || name.includes(meal.name)) {
          emoji = emojiChar;
          break;
        }
      }

      if (emoji) {
        await prisma.meal.update({
          where: { id: meal.id },
          data: { imageUrl: emoji }
        });
        console.log(`✓ Updated ${meal.name} with emoji: ${emoji}`);
        updated++;
      } else {
        // Set a default emoji based on category
        let defaultEmoji = '🍽️';
        if (meal.category === 'VEGETARIAN' || meal.category === 'NON_VEGETARIAN') {
          defaultEmoji = '🍛';
        } else if (meal.category === 'DESSERT') {
          defaultEmoji = '🍡';
        } else if (meal.category === 'SNACK') {
          defaultEmoji = '🥟';
        } else if (meal.category === 'BEVERAGE') {
          defaultEmoji = '🥤';
        }

        await prisma.meal.update({
          where: { id: meal.id },
          data: { imageUrl: defaultEmoji }
        });
        console.log(`⚠ ${meal.name} - no specific emoji found, using default: ${defaultEmoji}`);
        updated++;
      }
    }

    console.log(`\n✅ Successfully updated ${updated} meals with emojis`);
  } catch (error) {
    console.error('Error updating meals:', error);
  } finally {
    await prisma.$disconnect();
  }
}

updateMealEmojis();
