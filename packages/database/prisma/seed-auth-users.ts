/**
 * Seed script to create test authentication users
 * Run with: npx ts-node prisma/seed-auth-users.ts
 */

import { PrismaClient, Role } from '@prisma/client'
import bcrypt from 'bcrypt'

const prisma = new PrismaClient()

const SALT_ROUNDS = 10

interface TestUser {
  name: string
  email: string
  password: string
  role: Role
}

const testUsers: TestUser[] = [
  {
    name: 'Admin User',
    email: 'admin@pajis.com',
    password: 'Admin123!',
    role: 'ADMIN',
  },
  {
    name: 'Kitchen Staff',
    email: 'kitchen@pajis.com',
    password: 'Kitchen123!',
    role: 'KITCHEN_STAFF',
  },
  {
    name: 'Delivery Staff',
    email: 'delivery@pajis.com',
    password: 'Delivery123!',
    role: 'DELIVERY',
  },
  {
    name: 'Customer User',
    email: 'customer@pajis.com',
    password: 'Customer123!',
    role: 'CUSTOMER',
  },
]

async function main() {
  console.log('🌱 Seeding authentication test users...\n')

  for (const testUser of testUsers) {
    try {
      // Check if user already exists
      const existingUser = await prisma.user.findUnique({
        where: { email: testUser.email },
      })

      if (existingUser) {
        console.log(`⏭️  User ${testUser.email} already exists, skipping...`)
        continue
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(testUser.password, SALT_ROUNDS)

      // Create user
      const user = await prisma.user.create({
        data: {
          name: testUser.name,
          email: testUser.email,
          password: hashedPassword,
          role: testUser.role,
        },
      })

      console.log(`✅ Created user: ${user.email} (${user.role})`)
    } catch (error) {
      console.error(`❌ Error creating user ${testUser.email}:`, error)
    }
  }

  console.log('\n🎉 Seeding complete!\n')
  console.log('Test credentials:')
  console.log('================')
  testUsers.forEach((user) => {
    console.log(`\n${user.role}:`)
    console.log(`  Email: ${user.email}`)
    console.log(`  Password: ${user.password}`)
  })
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
