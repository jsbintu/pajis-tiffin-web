import { z } from 'zod';

// Delivery status enum
export enum DeliveryStatus {
  SCHEDULED = 'SCHEDULED',
  PICKED_UP = 'PICKED_UP',
  IN_TRANSIT = 'IN_TRANSIT',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
}

// Update delivery status DTO
export const updateDeliveryStatusSchema = z.object({
  status: z.nativeEnum(DeliveryStatus),
  notes: z.string().optional(),
  proofOfDelivery: z.object({
    signature: z.string().optional(),
    photo: z.string().optional(), // Base64 or URL
    timestamp: z.string().datetime(),
    location: z.object({
      lat: z.number(),
      lng: z.number(),
    }).optional(),
  }).optional(),
});

export type UpdateDeliveryStatusDto = z.infer<typeof updateDeliveryStatusSchema>;

// Assign delivery to driver
export const assignDeliverySchema = z.object({
  deliveryIds: z.array(z.string()),
  driverId: z.string(),
  scheduledTime: z.string().datetime().optional(),
});

export type AssignDeliveryDto = z.infer<typeof assignDeliverySchema>;

// Delivery route optimization
export const optimizeRouteSchema = z.object({
  deliveryIds: z.array(z.string()),
  startLocation: z.object({
    lat: z.number(),
    lng: z.number(),
  }),
});

export type OptimizeRouteDto = z.infer<typeof optimizeRouteSchema>;

// Report delivery issue
export const reportIssueSchema = z.object({
  deliveryId: z.string(),
  issueType: z.enum(['customer_not_home', 'wrong_address', 'damaged_package', 'other']),
  description: z.string(),
  resolution: z.string().optional(),
});

export type ReportIssueDto = z.infer<typeof reportIssueSchema>;

// Delivery metrics query
export const deliveryMetricsQuerySchema = z.object({
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  driverId: z.string().optional(),
  timeRange: z.enum(['today', 'week', 'month']).optional(),
});

export type DeliveryMetricsQueryDto = z.infer<typeof deliveryMetricsQuerySchema>;
