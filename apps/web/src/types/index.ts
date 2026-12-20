export type Role = "student" | "operator";
export interface User { id: number; username: string; displayName: string; role: Role; contact: string; createdAt?: string; }
export interface DemoAccount { username: string; displayName: string; password: string; }
export interface Meta {
  appName: string;
  demo: { student: DemoAccount; operator: DemoAccount; password: string };
  categories: string[];
  conditions: string[];
}
export interface Stats {
  totalListings: number; availableListings: number; soldListings: number; openWants: number;
  pickupPoints: number; completedReservations: number;
  categories: { name: string; count: number }[];
}
export interface PickupPoint { id: number; name: string; location: string; hours: string; note?: string; active: boolean; listingCount?: number; }
export interface SellerInfo { id: number; displayName: string; contact?: string; }
export interface Listing {
  id: number; title: string; courseName: string; teacher: string; edition: string; category: string; condition: string;
  priceCents: number; originalPriceCents: number; hasNotes: boolean; note: string;
  pickupPointId: number; pickupPoint: { id: number; name: string; location: string; hours: string } | null;
  seller: SellerInfo | null; status: "available" | "reserved" | "sold" | "off"; createdAt: string;
  myReservation?: Reservation | null;
}
export interface Want {
  id: number; title: string; courseName: string; teacher: string; edition: string; maxPriceCents: number; note: string;
  status: "open" | "closed"; createdAt: string; user: { id: number; displayName: string } | null; isMine: boolean;
}
export interface Reservation {
  id: number; listingId: number; listing: Listing | null;
  buyer: { id: number; displayName: string; contact: string | null } | null;
  seller: { id: number; displayName: string; contact: string | null } | null;
  pickupPoint: { id: number; name: string; location: string; hours: string } | null;
  priceCents: number; note: string; status: "pending" | "confirmed" | "completed" | "cancelled"; createdAt: string;
  confirmedAt: string | null; completedAt: string | null; cancelledAt: string | null; cancelledBy: number | null; myRole?: string | null;
}
export interface MyData { user: User; listings: Listing[]; wants: Want[]; bought: Reservation[]; sold: Reservation[]; }
export interface OperatorOverview {
  generatedAt: string;
  counts: { listingsTotal: number; available: number; reserved: number; sold: number; off: number; wantsOpen: number; wantsTotal: number; pendingReservations: number; confirmedReservations: number; completedReservations: number; cancelledReservations: number; users: number; pickupPoints: number };
  completionValueCents: number;
  topCourses: { courseName: string; listings: number; wants: number }[];
  categoryStats: { name: string; available: number; total: number }[];
  recentReservations: Reservation[];
  recentListings: Listing[];
}
