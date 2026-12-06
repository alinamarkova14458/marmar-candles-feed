// Per-master settings. Each new client = one entry here (later: D1 table).

export interface Service { id: string; name: string; minutes: number; price: number }

export interface Tenant {
  id: string;
  hosts: string[];               // domains that serve this master's site
  name: string;
  tz: string;
  email: string;                 // master's address for notifications
  calendarId: string;            // Google Calendar shared with the service account
  deposit: number;               // EUR, 0 = no online payment
  depositNewOnly?: boolean;      // returning clients (same phone or e-mail, past confirmed visit) book without deposit
  stripeAccount?: string;        // Stripe Connect account (acct_...), money goes straight to the master
  cancelHours: number;           // free cancellation window
  leadMinutes: number;           // earliest booking from now
  horizonDays: number;
  stepMinutes: number;
  bufferMinutes: number;         // cleanup time after each visit
  hours: Record<number, [string, string] | null>; // 0=Sun..6=Sat
  services: Service[];
}

export const TENANTS: Tenant[] = [
  {
    id: "demo",
    hosts: ["localhost", "127.0.0.1", "demo.beauty-booking.pages.dev"],
    name: "Nagu studija Līnija (demo)",
    tz: "Europe/Riga",
    email: "demo@example.com",
    calendarId: "primary",
    deposit: 10,
    depositNewOnly: true,
    cancelHours: 24,
    leadMinutes: 120,
    horizonDays: 30,
    stepMinutes: 30,
    bufferMinutes: 15,
    hours: { 0: null, 1: null, 2: ["10:00", "19:00"], 3: ["10:00", "19:00"], 4: ["10:00", "19:00"], 5: ["10:00", "19:00"], 6: ["10:00", "16:00"] },
    services: [
      { id: "manikirs", name: "Manikīrs ar gēla laku", minutes: 90, price: 30 },
      { id: "pedikirs", name: "Pedikīrs ar gēla laku", minutes: 90, price: 40 },
      { id: "pieaudzesana", name: "Nagu pieaudzēšana", minutes: 150, price: 45 },
      { id: "nonemsana", name: "Gēla lakas noņemšana", minutes: 30, price: 10 },
    ],
  },
];

export function tenantFor(host: string): Tenant | undefined {
  const h = host.split(":")[0].toLowerCase();
  return TENANTS.find(t => t.hosts.includes(h));
}
