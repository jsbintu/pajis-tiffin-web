-- CreateEnum
CREATE TYPE "MealCategory" AS ENUM ('VEGETARIAN', 'NON_VEGETARIAN', 'DESSERT', 'SNACK', 'BEVERAGE');

-- CreateEnum
CREATE TYPE "SpiceLevel" AS ENUM ('MILD', 'MEDIUM', 'SPICY', 'EXTRA_SPICY');

-- CreateTable
CREATE TABLE "Meal" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "nameHindi" TEXT,
    "description" TEXT NOT NULL,
    "category" "MealCategory" NOT NULL,
    "dietType" "DietType" NOT NULL,
    "spiceLevel" "SpiceLevel" NOT NULL DEFAULT 'MEDIUM',
    "imageUrl" TEXT,
    "ingredients" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "allergens" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "calories" INTEGER,
    "protein" INTEGER,
    "carbs" INTEGER,
    "fat" INTEGER,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "isPopular" BOOLEAN NOT NULL DEFAULT false,
    "isSeasonal" BOOLEAN NOT NULL DEFAULT false,
    "prepTimeMinutes" INTEGER NOT NULL DEFAULT 30,
    "servingSize" TEXT,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Meal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Meal_category_dietType_idx" ON "Meal"("category", "dietType");

-- CreateIndex
CREATE INDEX "Meal_isAvailable_isPopular_idx" ON "Meal"("isAvailable", "isPopular");
