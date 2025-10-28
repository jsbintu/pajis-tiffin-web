import { z } from 'zod';

// Order status enum for kitchen
export enum KitchenOrderStatus {
  PENDING = 'PENDING',
  IN_PREPARATION = 'IN_PREPARATION',
  READY = 'READY',
  PICKED_UP = 'PICKED_UP',
  CANCELLED = 'CANCELLED',
}

// Update order status DTO
export const updateOrderStatusSchema = z.object({
  status: z.nativeEnum(KitchenOrderStatus),
  notes: z.string().optional(),
  preparedBy: z.string().optional(),
  prepTime: z.number().optional(), // in minutes
});

export type UpdateOrderStatusDto = z.infer<typeof updateOrderStatusSchema>;

// Meal availability DTO
export const updateMealAvailabilitySchema = z.object({
  mealId: z.string(),
  isAvailable: z.boolean(),
  reason: z.string().optional(),
  estimatedBackDate: z.string().datetime().optional(),
});

export type UpdateMealAvailabilityDto = z.infer<typeof updateMealAvailabilitySchema>;

// Batch order update
export const batchUpdateOrdersSchema = z.object({
  orderIds: z.array(z.string()),
  status: z.nativeEnum(KitchenOrderStatus),
  notes: z.string().optional(),
});

export type BatchUpdateOrdersDto = z.infer<typeof batchUpdateOrdersSchema>;

// Kitchen metrics query
export const kitchenMetricsQuerySchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  timeRange: z.enum(['today', 'week', 'month']).optional(),
});

export type KitchenMetricsQueryDto = z.infer<typeof kitchenMetricsQuerySchema>;

// Inventory item DTO
export const updateInventorySchema = z.object({
  itemName: z.string(),
  quantity: z.number(),
  unit: z.string(),
  lowStockThreshold: z.number().optional(),
  notes: z.string().optional(),
});

export type UpdateInventoryDto = z.infer<typeof updateInventorySchema>;
