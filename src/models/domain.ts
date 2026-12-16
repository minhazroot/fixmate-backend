export const categories = [
  "Smartphone",
  "Laptop & PC",
  "AC",
  "Refrigerator",
  "TV",
  "Washing Machine",
  "Electrical",
] as const;
export const roles = ["customer", "technician", "admin"] as const;
export type Role = (typeof roles)[number];
export type Actor = { id: string; email: string; name: string; role: Role };
export const statuses = [
  "requested",
  "accepted",
  "in-progress",
  "completed",
  "rejected",
  "cancelled",
] as const;
export type Status = (typeof statuses)[number];
export const activeStatuses = ["requested", "accepted", "in-progress"] as const;
export const nextStatuses: Record<string, readonly string[]> = {
  requested: ["accepted", "rejected"],
  accepted: ["in-progress"],
  "in-progress": ["completed"],
  completed: [],
  rejected: [],
  cancelled: [],
};
export const canTransition = (from: string, to: string) =>
  nextStatuses[from]?.includes(to) === true;
export const publicServiceFilter = {
  approvalStatus: "approved",
  isAvailable: true,
};
export function moneyCents(amount: number) {
  if (
    !Number.isFinite(amount) ||
    amount < 0.01 ||
    Math.abs(amount * 100 - Math.round(amount * 100)) > 0.000001 ||
    amount > 999999
  )
    throw new Error("Invalid money amount");
  return Math.round(amount * 100);
}
export interface BookingDoc {
  serviceId: string;
  serviceTitle: string;
  serviceImage: string;
  category: string;
  basePrice: number;
  technicianName: string;
  technicianEmail: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: string;
  preferredDate: string;
  problemDescription: string;
  status: string;
  finalAmount: number;
  paymentStatus: string;
  active: boolean;
  createdAt: Date;
  statusHistory: { status: string; changedAt: Date }[];
  demoKey?: string;
  rating?: number;
  review?: string;
  reviewedAt?: Date;
  checkoutSessionId?: string;
  checkoutAttempt?: number;
  checkoutStartedAt?: Date;
}
