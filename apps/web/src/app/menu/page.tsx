'use client'

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { motion } from "framer-motion"
import { 
  ShoppingCart,
  CalendarDays,
} from "lucide-react"

// Complete menu data
const menuData = {
  "Vegetarian Curries": [
    { id: 1, name: "Paneer Butter Masala", desc: "Soft cottage cheese in rich tomato-butter gravy", price: 12, emoji: "??", spice: 2, time: "20 min", rating: 4.8, popular: true, diet: "veg" },
    { id: 2, name: "Dal Makhani", desc: "Creamy black lentils slow-cooked with butter", price: 10, emoji: "??", spice: 1, time: "25 min", rating: 4.9, popular: true, diet: "veg" },
    { id: 3, name: "Palak Paneer", desc: "Cottage cheese cubes in creamy spinach gravy", price: 11, emoji: "??", spice: 1, time: "20 min", rating: 4.7, diet: "veg" },
    { id: 4, name: "Chana Masala", desc: "Chickpeas in tangy tomato-onion masala", price: 9, emoji: "??", spice: 2, time: "15 min", rating: 4.6, diet: "veg" },
    { id: 5, name: "Aloo Gobi", desc: "Potatoes and cauliflower with aromatic spices", price: 8, emoji: "??", spice: 1, time: "15 min", rating: 4.5, diet: "veg" },
  ],
  "Non-Vegetarian Curries": [
    { id: 9, name: "Butter Chicken", desc: "Tender chicken in creamy tomato-butter sauce", price: 14, emoji: "??", spice: 2, time: "25 min", rating: 4.9, popular: true, diet: "non-veg" },
    { id: 10, name: "Chicken Tikka Masala", desc: "Grilled chicken chunks in spicy tomato gravy", price: 14, emoji: "??", spice: 3, time: "30 min", rating: 4.8, popular: true, diet: "non-veg" },
    { id: 11, name: "Chicken Curry", desc: "Classic home-style chicken curry", price: 13, emoji: "??", spice: 2, time: "25 min", rating: 4.7, diet: "non-veg" },
  ],
  "Breads": [
    { id: 21, name: "Butter Naan", desc: "Soft leavened bread brushed with butter", price: 2, emoji: "??", spice: 0, time: "5 min", rating: 4.9, popular: true, diet: "veg" },
    { id: 22, name: "Garlic Naan", desc: "Naan topped with fresh garlic and cilantro", price: 3, emoji: "??", spice: 0, time: "5 min", rating: 5.0, popular: true, diet: "veg" },
  ],
}

export default function MenuPage() {
  const selectedCategory = "All"
  const dietFilter = "all"

  const allItems = Object.values(menuData).flat()
  const filteredItems = allItems.filter(item => {
    const categoryMatch = selectedCategory === "All" || Object.keys(menuData).find(cat => menuData[cat as keyof typeof menuData].includes(item)) === selectedCategory
    const dietMatch = dietFilter === "all" || item.diet === dietFilter
    return categoryMatch && dietMatch
  })

  const groupedItems: Record<string, typeof allItems> = {}
  filteredItems.forEach(item => {
    const cat = Object.keys(menuData).find(c => menuData[c as keyof typeof menuData].includes(item))
    if (cat) {
      if (!groupedItems[cat]) groupedItems[cat] = []
      groupedItems[cat].push(item)
    }
  })

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-green-50">
      <div className="relative bg-gradient-to-r from-orange-600 via-red-600 to-orange-700 text-white py-16">
        <div className="container mx-auto px-4">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
            <h1 className="text-5xl md:text-6xl font-bold mb-4">Our Authentic Menu</h1>
            <p className="text-xl md:text-2xl text-orange-100 mb-8">Fresh, Homemade, Authentic Indian Cuisine</p>
            <div className="flex flex-wrap justify-center gap-4">
              <Button size="lg" variant="secondary" asChild><Link href="/order"><ShoppingCart className="mr-2 h-5 w-5" />Order Takeout</Link></Button>
              <Button size="lg" className="bg-white text-orange-600" asChild><Link href="/subscribe"><CalendarDays className="mr-2 h-5 w-5" />Subscribe Now</Link></Button>
            </div>
          </motion.div>
        </div>
      </div>
      <div className="container mx-auto px-4 py-12">
        {Object.keys(groupedItems).map((category) => (
          <div key={category} className="mb-12">
            <h2 className="text-3xl font-bold mb-6">{category}</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {groupedItems[category].map((item) => (
                <Card key={item.id} className="hover:shadow-2xl transition-all">
                  <CardContent className="p-5">
                    <div className="text-6xl mb-3 text-center">{item.emoji}</div>
                    <h3 className="font-bold text-lg mb-2">{item.name}</h3>
                    <p className="text-sm text-gray-600 mb-3">{item.desc}</p>
                    <div className="flex justify-between items-center">
                      <div className="text-2xl font-bold text-orange-600">\</div>
                      <Button size="sm">Add</Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
