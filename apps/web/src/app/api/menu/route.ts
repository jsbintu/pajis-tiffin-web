import { NextRequest, NextResponse } from 'next/server';

// Lazy-load Prisma to avoid type dependency at build time in this workspace
let prisma: any;
async function getDb() {
  if (!prisma) {
    const mod: any = await import('@prisma/client');
    prisma = new mod.PrismaClient();
  }
  return prisma;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse filters
    const category = searchParams.get('category');
    const dietType = searchParams.get('dietType');
    const spiceLevel = searchParams.get('spiceLevel');
    const isPopular = searchParams.get('isPopular') === 'true';
    const isAvailable = searchParams.get('isAvailable') !== 'false'; // Default to true
    const search = searchParams.get('search');
    
    // Pagination
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');
    const skip = (page - 1) * limit;

    // Build where clause
    const where: any = {
      isAvailable,
    };

    if (category) where.category = category;
    if (dietType) where.dietType = dietType;
    if (spiceLevel) where.spiceLevel = spiceLevel;
    if (isPopular) where.isPopular = true;
    
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { nameHindi: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { tags: { has: search } },
      ];
    }

    // Fetch meals with pagination
    const db = await getDb();
    const [mealsRaw, total] = await Promise.all([
      db.meal.findMany({
        where,
        orderBy: [
          { isPopular: 'desc' },
          { displayOrder: 'asc' },
          { name: 'asc' },
        ],
        skip,
        take: limit,
      }),
      db.meal.count({ where }),
    ]);

    // Sanitize images: if imageUrl is an emoji or non-URL, move it to `emoji` and provide a safe placeholder imageUrl
    const meals = mealsRaw.map((m: any) => {
      // Check if imageUrl is an emoji (short string, not a URL path)
      const isEmoji = !!m.imageUrl && 
                      m.imageUrl.length <= 4 && 
                      !m.imageUrl.startsWith('http') && 
                      !m.imageUrl.startsWith('/');
      
      // Debug: Log first meal to verify data
      if (m === mealsRaw[0]) {
        console.log('First meal data:', {
          name: m.name,
          imageUrl: m.imageUrl,
          imageUrlLength: m.imageUrl?.length,
          isEmoji,
          emoji: isEmoji ? m.imageUrl : null
        });
      }
      
      return {
        ...m,
        emoji: isEmoji ? m.imageUrl : null,
        imageUrl: isEmoji ? null : m.imageUrl, // Set to null if emoji, so component shows emoji instead
      } as any;
    });

    return NextResponse.json({
      meals,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching meals:', error);
    return NextResponse.json(
      { error: 'Failed to fetch meals' },
      { status: 500 }
    );
  }
}

// Get single meal by ID
export async function POST(request: NextRequest) {
  try {
    const { id } = await request.json();
    
    if (!id) {
      return NextResponse.json(
        { error: 'Meal ID is required' },
        { status: 400 }
      );
    }

    const db = await getDb();
    const mealRaw = await db.meal.findUnique({
      where: { id },
    });

    if (!mealRaw) {
      return NextResponse.json(
        { error: 'Meal not found' },
        { status: 404 }
      );
    }

    // Check if imageUrl is an emoji (short string, not a URL path)
    const isEmoji = !!mealRaw.imageUrl && 
                    mealRaw.imageUrl.length <= 4 && 
                    !mealRaw.imageUrl.startsWith('http') && 
                    !mealRaw.imageUrl.startsWith('/');
    const meal = {
      ...mealRaw,
      emoji: isEmoji ? mealRaw.imageUrl : null,
      imageUrl: isEmoji ? null : mealRaw.imageUrl, // Set to null if emoji
    } as any;

    return NextResponse.json({ meal });
  } catch (error) {
    console.error('Error fetching meal:', error);
    return NextResponse.json(
      { error: 'Failed to fetch meal' },
      { status: 500 }
    );
  }
}
