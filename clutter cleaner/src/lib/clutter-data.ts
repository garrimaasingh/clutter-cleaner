export type ItemCategory = "receipt" | "ticket" | "event" | "temporary";
export type ItemStatus = "active" | "archived";

export type ClutterItem = {
  id: string;
  title: string;
  source: string;
  category: ItemCategory;
  receivedAt: string;
  confidence: number;
  metadata: string;
  keywords: string[];
  amount?: number;
  eventDate?: string;
  expiresAt?: string;
  imageUrl?: string;
  status: ItemStatus;
};

export const categoryLabels: Record<ItemCategory, string> = {
  receipt: "Receipt",
  ticket: "Ticket",
  event: "Event",
  temporary: "Temporary",
};

export const initialItems: ClutterItem[] = [
  {
    id: "receipt-1",
    title: "Dinner at Bar Part Time",
    source: "Screenshot · Today, 9:42 AM",
    category: "receipt",
    receivedAt: "2026-12-05T09:42:00",
    confidence: 98,
    metadata: "Visa ending 2048",
    keywords: ["dinner", "split", "restaurant", "food", "receipt", "bar part time"],
    amount: 68.4,
    status: "active",
  },
  {
    id: "ticket-1",
    title: "Tokyo to Kyoto",
    source: "Downloads · Today, 8:16 AM",
    category: "ticket",
    receivedAt: "2026-12-05T08:16:00",
    confidence: 96,
    metadata: "Shinkansen Nozomi 219 · Car 8, Seat 12A",
    keywords: ["flight", "train", "ticket", "tokyo", "kyoto", "travel"],
    eventDate: "2026-12-12T10:03:00",
    status: "active",
  },
  {
    id: "event-1",
    title: "Winter Light Festival",
    source: "Screenshot · Yesterday, 6:24 PM",
    category: "event",
    receivedAt: "2026-12-04T18:24:00",
    confidence: 93,
    metadata: "Pier 27, San Francisco",
    keywords: ["festival", "event", "lights", "pier 27", "san francisco"],
    eventDate: "2026-12-19T18:30:00",
    status: "active",
  },
  {
    id: "temp-1",
    title: "Two-factor sign-in code",
    source: "Screenshot · Yesterday, 3:08 PM",
    category: "temporary",
    receivedAt: "2026-12-04T15:08:00",
    confidence: 99,
    metadata: "Code detected · 6 digits",
    keywords: ["otp", "code", "temporary", "verification", "login"],
    expiresAt: "2026-12-06T15:08:00",
    status: "active",
  },
  {
    id: "receipt-2",
    title: "Market Street Grocer",
    source: "Screenshot · Dec 3, 2:17 PM",
    category: "receipt",
    receivedAt: "2026-12-03T14:17:00",
    confidence: 95,
    metadata: "Groceries · 12 items",
    keywords: ["groceries", "market", "receipt", "food"],
    amount: 42.75,
    status: "active",
  },
  {
    id: "receipt-3",
    title: "Matsuya Hotel folio",
    source: "Downloads · Nov 19, 3:40 PM",
    category: "receipt",
    receivedAt: "2026-11-19T15:40:00",
    confidence: 97,
    metadata: "Hotel invoice · 2 nights",
    keywords: ["hotel", "invoice", "folio", "lodging", "travel", "receipt"],
    amount: 286.5,
    status: "active",
  },
  {
    id: "receipt-4",
    title: "Kitchen mixer purchase",
    source: "Screenshot · Nov 25, 1:12 PM",
    category: "receipt",
    receivedAt: "2026-11-25T13:12:00",
    confidence: 94,
    metadata: "Warranty · 2 years",
    keywords: ["warranty", "appliance", "receipt", "purchase", "kitchen"],
    amount: 129.99,
    status: "active",
  },
  {
    id: "temp-2",
    title: "Coffee shop Wi-Fi QR",
    source: "Screenshot · Dec 2, 11:35 AM",
    category: "temporary",
    receivedAt: "2026-12-02T11:35:00",
    confidence: 91,
    metadata: "QR code · Network access",
    keywords: ["qr", "wifi", "temporary", "coffee"],
    expiresAt: "2026-12-04T11:35:00",
    status: "archived",
  },
  {
    id: "temp-3",
    title: "Coffee shop Wi-Fi QR",
    source: "Screenshot · Today, 7:12 AM",
    category: "temporary",
    receivedAt: "2026-12-05T07:12:00",
    confidence: 96,
    metadata: "QR code · Network access",
    keywords: ["qr", "code", "wifi", "temporary", "coffee"],
    expiresAt: "2026-12-07T07:12:00",
    status: "active",
  },
];
