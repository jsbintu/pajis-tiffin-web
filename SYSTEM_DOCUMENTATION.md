# Paji's Tiffin - Complete System Documentation

## Overview
Paji's Tiffin is a dual-service Indian meal delivery platform offering both **subscription-based tiffin services** and **on-demand takeout orders** for authentic home-cooked Indian cuisine.

---

## 🍽️ SUBSCRIPTION SYSTEM

### Subscription Plans

#### 1. **Basic Plan**
- **Weekly Price**: Check database for current pricing
- **Monthly Price**: Check database for current pricing (15% discount)
- **Meals Per Week**: Typically 5 days (Mon-Fri)
- **What's Included**: 
  - Daily tiffin with 1-2 main curries
  - Rotis or rice
  - Raita (4 oz included)
- **Portions**:
  - Regular: 5 rotis OR 200g rice + ~24 oz mains + raita 4 oz
  - Large: 7 rotis OR 300g rice + ~32 oz mains + raita 4 oz

#### 2. **Regular Plan**
- **Most Popular Plan** ⭐
- **Weekly Price**: Higher than Basic
- **Monthly Price**: 15% discount applied
- **Meals Per Week**: 5-6 days
- **Enhanced portions and variety**

#### 3. **Family Dinner Plan**
- **Most Popular for Families** ⭐
- Designed for couples or families
- Larger portions
- Multiple main course options daily

#### 4. **Weekend Treat Plan**
- Weekend-only service
- Special festive/elaborate meals
- Perfect for weekend gatherings

---

### Diet Options (All Plans)

#### **Vegetarian (VEG) - Base Price** 🌱
- All vegetable-based curries
- Dal varieties
- Paneer dishes
- Veggie biryanis
- No additional charge

#### **Non-Vegetarian (NON_VEG) - Premium Upgrade** 🍖
**Additional Cost per Plan (Monthly/Weekly):**
- Basic Plan: +$20/month or +$5/week
- Regular Plan: +$25/month or +$6/week
- Family Dinner Plan: +$40/month or +$10/week
- Weekend Treat Plan: +$15/month or +$4/week

**What's Included:**
- One vegetarian curry is swapped for chicken curry
- Same base structure maintained
- Other items remain vegetarian

---

### Subscription Add-ons (Recurring with Subscription)

These add-ons are billed weekly or monthly with your subscription:

#### **Popular Add-ons**
1. **Extra Rotis** (per meal)
   - 2 additional rotis per delivery
   - Weekly/Monthly pricing in database

2. **Extra Rice** (per meal)
   - Additional portion of rice
   - Weekly/Monthly pricing

3. **Sweet Dish** (per delivery day)
   - Traditional Indian desserts
   - Varies: Gulab Jamun, Kheer, Rasmalai, etc.
   - Weekly/Monthly pricing

4. **Saturday Delivery**
   - Extend service to Saturdays
   - One-time add-on per subscription
   - Weekly/Monthly pricing

---

### Subscription Extras (Daily Menu Items)

**Special Subscription Pricing: 20% off regular takeout prices**

These items are added to EVERY delivery at discounted rates:

#### **Appetizers**
| Item | Subscription Price | Regular Price |
|------|-------------------|---------------|
| Paneer Tikka | $180 | $220 |
| Chicken Tikka | $190 | $240 |
| Seekh Kebab | $210 | $260 |
| Samosa (2 pcs) | $50 | $60 |
| Mixed Pakora | $65 | $80 |

#### **Breads**
| Item | Subscription Price | Regular Price |
|------|-------------------|---------------|
| Butter Naan | $32 | $40 |
| Garlic Naan | $40 | $50 |
| Tandoori Roti | $24 | $30 |
| Kulcha | $36 | $45 |
| Paratha | $28 | $35 |
| Cheese Naan | $48 | $60 |
| Plain Naan | $24 | $30 |

#### **Rice Dishes**
| Item | Subscription Price | Regular Price |
|------|-------------------|---------------|
| Steamed Rice | $64 | $80 |
| Jeera Rice | $80 | $100 |
| Veg Pulao | $112 | $140 |
| Lemon Rice | $72 | $90 |

#### **Desserts**
| Item | Subscription Price | Regular Price |
|------|-------------------|---------------|
| Gulab Jamun (2 pcs) | $96 | $120 |
| Rice Kheer | $80 | $100 |
| Rasmalai (2 pcs) | $112 | $140 |
| Kulfi | $64 | $80 |
| Gajar Halwa | $88 | $110 |

#### **Beverages**
| Item | Subscription Price | Regular Price |
|------|-------------------|---------------|
| Masala Chai | $24 | $30 |
| Mango Lassi | $48 | $60 |
| Sweet Lassi | $40 | $50 |
| Fresh Lime Water | $32 | $40 |
| Buttermilk | $28 | $35 |

**How It Works:**
- Select quantity for each item (0-10)
- These items are included with EVERY delivery
- Cost is multiplied by delivery frequency:
  - Weekly: Daily cost × 7 days
  - Monthly: Daily cost × 30 days

---

### Billing Cycles

#### **Weekly Billing**
- Charged every week
- More flexibility
- Can cancel anytime
- Standard pricing

#### **Monthly Billing** ⭐
- **15% Discount** on all plans
- Charged once per month
- Better value for long-term customers
- Same cancellation flexibility

---

### Subscription Process

#### **Step 1: Choose Your Plan**
1. Select plan type (Basic, Regular, Family, Weekend)
2. Choose billing cycle (Weekly/Monthly)
3. Select diet preference (Veg/Non-Veg)
4. Add recurring add-ons if desired

#### **Step 2: Add Menu Extras (Optional)**
1. Browse categorized menu
2. Select quantities for items you want daily
3. See 20% subscription discount applied
4. Items added to every delivery

#### **Step 3: Review & Subscribe**
1. Review plan summary
2. See total cost breakdown
3. Apply promo codes (e.g., WELCOME25 for 25% off first order)
4. Proceed to payment

#### **Step 4: Delivery Details**
- Enter delivery address
- Set delivery preferences
- Choose start date
- Add special instructions

---

### Key Subscription Features

✅ **No Commitment** - Cancel anytime  
✅ **Free Delivery** - All subscriptions include free delivery  
✅ **Fresh Daily** - Meals prepared fresh each day  
✅ **Flexible** - Pause, resume, or modify subscription  
✅ **20% Discount** - On all add-on menu items  
✅ **Weekly Menus** - Veg and Non-Veg rotation calendars published weekly

---

## 🛍️ TAKEOUT/ORDER SYSTEM

### One-Time Orders (No Subscription Required)

#### Order Types

**1. Delivery** 🚗
- **Delivery Fee**: $50
- **FREE Delivery**: Orders over $500
- **Delivery Radius**: Within 10km
- **Time**: Ready in 10-15 minutes + delivery time
- **Payment**: Cash on delivery

**2. Pickup** 🏪
- **Fee**: FREE
- **Time**: Ready in 10-15 minutes
- **Location**: [Your location]
- **Payment**: Cash on pickup

---

### Complete Takeout Menu

#### **Main Courses**
| Item | Price | Description | Spice |
|------|-------|-------------|-------|
| Butter Chicken | $16 | Creamy tomato curry with tender chicken | 🌶️🌶️ |
| Dal Makhani | $12 | Rich black lentils with butter & cream | 🌶️ |
| Chicken Biryani | $18 | Fragrant basmati rice with spiced chicken | 🌶️🌶️ |
| Palak Paneer | $14 | Cottage cheese in creamy spinach gravy | 🌶️ |
| Chole Bhature | $13 | Spiced chickpeas with fried bread | 🌶️🌶️ |
| Rajma Masala | $12 | Kidney beans in thick tomato gravy | 🌶️🌶️ |
| Paneer Makhani | $15 | Cottage cheese in creamy tomato sauce | 🌶️ |
| Mutton Curry | $20 | Tender mutton in aromatic spices | 🌶️🌶️🌶️ |
| Fish Curry | $17 | Fresh fish in coconut curry | 🌶️🌶️ |
| Egg Curry | $10 | Boiled eggs in spiced gravy | 🌶️🌶️ |

#### **Appetizers**
| Item | Price | Description | Spice |
|------|-------|-------------|-------|
| Paneer Tikka | $14 | Grilled cottage cheese with spices | 🌶️🌶️ |
| Chicken Tikka | $15 | Marinated grilled chicken pieces | 🌶️🌶️ |
| Seekh Kebab | $16 | Minced meat skewers with spices | 🌶️🌶️🌶️ |
| Samosa (3 pcs) | $6 | Crispy pastry with spiced potato filling | 🌶️ |
| Mixed Pakora | $7 | Assorted fritters with mint chutney | 🌶️🌶️ |
| Aloo Tikki | $5 | Spiced potato patties with chutneys | 🌶️🌶️ |

#### **Breads**
| Item | Price | Description |
|------|-------|-------------|
| Butter Naan | $3 | Soft leavened flatbread with butter |
| Garlic Naan | $3.50 | Naan topped with fresh garlic |
| Cheese Naan | $4.50 | Naan stuffed with melted cheese |
| Tandoori Roti | $2 | Whole wheat flatbread from tandoor |
| Kulcha | $3 | Leavened bread with onions/potato |
| Paratha | $2.50 | Layered flatbread with ghee |
| Plain Naan | $2.50 | Classic soft leavened bread |

#### **Rice Dishes**
| Item | Price | Description |
|------|-------|-------------|
| Steamed Rice | $4 | Perfectly cooked basmati rice |
| Jeera Rice | $6 | Cumin flavored basmati rice |
| Veg Pulao | $8 | Mixed vegetable pilaf rice |
| Lemon Rice | $5 | Tangy rice with curry leaves |
| Coconut Rice | $5.50 | Rice cooked in coconut milk |

#### **Desserts**
| Item | Price | Description |
|------|-------|-------------|
| Gulab Jamun (3 pcs) | $7.50 | Sweet milk dumplings in syrup |
| Rice Kheer | $6 | Creamy rice pudding with nuts |
| Rasmalai (2 pcs) | $9 | Cottage cheese in sweet milk |
| Kulfi | $5 | Traditional Indian ice cream |
| Gajar Halwa | $7 | Carrot pudding with ghee and nuts |
| Jalebi (4 pcs) | $6.50 | Crispy spirals in sugar syrup |

#### **Beverages**
| Item | Price | Description |
|------|-------|-------------|
| Mango Lassi | $4 | Sweet yogurt drink with mango |
| Sweet Lassi | $3.50 | Traditional sweet yogurt drink |
| Masala Chai | $2 | Spiced Indian tea with milk |
| Fresh Lime Water | $2.50 | Refreshing lime water with mint |
| Buttermilk | $3 | Spiced churned yogurt drink |
| Rose Sharbat | $3.50 | Sweet rose flavored drink |

---

### Takeout Ordering Process

1. **Browse Menu** - Full menu organized by category
2. **Add to Cart** - Select items and quantities
3. **Choose Type** - Delivery or Pickup
4. **Enter Details**:
   - Phone number (required)
   - Delivery address (if delivery)
   - Special instructions (optional)
5. **Review Order**:
   - Subtotal
   - Delivery fee (if applicable)
   - Total amount
6. **Place Order** - Cash on delivery/pickup

---

### Takeout Features

✅ **No Subscription Needed** - Order anytime  
✅ **Lightning Fast** - Ready in 10-15 minutes  
✅ **Free Pickup** - Always free  
✅ **Free Delivery** - On orders over $500  
✅ **Custom Orders** - Call +91 98765 43210  
✅ **Full Menu** - All items available  
✅ **Cash Payment** - Pay on arrival

---

## 💳 PAYMENT & PRICING

### Payment Methods
- **Braintree Integration** (Subscription)
- **Cash on Delivery** (Takeout)
- **Cash on Pickup** (Takeout)

### Tax Information
- **HST (Ontario)**: 13% added to all orders
- Calculated automatically based on province

### Discounts & Promotions
- **WELCOME25**: 25% off first subscription order
- **Monthly Billing**: 15% automatic discount
- **Subscription Menu Items**: 20% off regular prices
- **Free Delivery**: Orders over $500 (takeout)

---

## 🚚 DELIVERY INFORMATION

### Subscription Delivery
- **Schedule**: Monday-Friday (5 days/week standard)
- **Saturday**: Available as add-on
- **Time**: Daily at scheduled time
- **Fee**: Included FREE with all subscriptions
- **Coverage**: 10km radius

### Takeout Delivery
- **Time**: 10-15 minutes preparation + delivery time
- **Fee**: $50 (FREE over $500)
- **Coverage**: 10km radius
- **Tracking**: Real-time updates

---

## 📱 KITCHEN & DELIVERY OPERATIONS

### Kitchen Dashboard
- **Real-time Order Queue**
- **Status Management**:
  - PENDING → IN_PREPARATION → READY → PICKED_UP
- **Preparation Times**: Tracked per order
- **Urgency Levels**: High/Medium/Low
- **Meal Details**:
  - Diet type
  - Family size
  - Serving size
  - Add-ons

### Delivery Dashboard
- **Delivery Assignment**: Automatic/Manual
- **Status Tracking**:
  - READY → PICKED_UP → IN_TRANSIT → DELIVERED
- **Performance Metrics**:
  - Total deliveries
  - Success rate
  - Average delivery time
- **Route Optimization**: Suggested routes

---

## 🎯 KEY DIFFERENTIATORS

### Subscription vs Takeout

| Feature | Subscription | Takeout |
|---------|-------------|---------|
| **Commitment** | Flexible, cancel anytime | None |
| **Delivery** | FREE included | $50 ($0 over $500) |
| **Pricing** | 20% discount on extras | Regular menu prices |
| **Menu** | Curated daily rotation | Full à la carte menu |
| **Billing** | Weekly/Monthly | One-time payment |
| **Preparation** | Batch prepared for route | Made to order |
| **Discount** | 15% monthly billing | Order-based promos |

---

## 📊 PRICING EXAMPLES

### Example 1: Basic Monthly Veg Subscription
- Base Plan: Check database
- Billing: Monthly (15% discount applied)
- Diet: Vegetarian (no premium)
- Add-ons: None
- **Total**: [Base monthly price]

### Example 2: Regular Weekly Non-Veg + Extras
- Base Plan: Check database
- Billing: Weekly
- Diet: Non-Vegetarian (+$6/week)
- Add-ons:
  - Butter Naan daily: $32 × 7 = $224/week
  - Sweet Dish (2/week): [Add-on price] × 2
- **Total**: [Calculated total]

### Example 3: Takeout Order
- Butter Chicken: $16
- Garlic Naan (2): $3.50 × 2 = $7
- Mango Lassi: $4
- **Subtotal**: $27
- Delivery: $50
- **Total**: $77

---

## 🎁 PROMOTIONAL OFFERS

### Current Promotions
1. **WELCOME25**: 25% off first subscription
2. **Monthly Savings**: Automatic 15% discount
3. **Free Delivery**: Takeout orders over $500
4. **Subscription Extras**: 20% off all menu add-ons

### Loyalty Benefits
- 10,000+ satisfied customers
- 4.9/5 average rating
- Cancel anytime guarantee
- Fresh daily guarantee

---

## 📞 CONTACT & SUPPORT

**Phone**: +91 98765 43210  
**Custom Orders**: Available via phone  
**Service Area**: 10km radius  
**Operating Hours**: [Add your hours]

---

## 🏆 TRUST BADGES

✅ Fresh Daily  
✅ 10,000+ Customers  
✅ 4.9/5 Rating  
✅ Cancel Anytime  
✅ Free Delivery (Subscriptions)  
✅ Lightning Fast (10-15 min)  
✅ Home-Style Cooking  
✅ Weekly Menu Rotation

---

*Last Updated: January 2025*  
*All prices in CAD unless specified*  
*Subscription extras pricing calculated based on billing cycle (weekly × 7 days, monthly × 30 days)*
