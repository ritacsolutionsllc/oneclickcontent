export type Plan = "free" | "creator" | "pro" | "agency";

export const PLANS: Record<
  Plan,
  {
    name: string;
    price: number;
    generationsPerMonth: number | null; // null = unlimited
    maxDays: number;
    brandKits: number;
    exportEnabled: boolean;
    watermark: boolean;
    priceEnv: string | null;
    features: string[];
  }
> = {
  free: {
    name: "Free",
    price: 0,
    generationsPerMonth: 3,
    maxDays: 3,
    brandKits: 0,
    exportEnabled: false,
    watermark: true,
    priceEnv: null,
    features: [
      "3 generations / month",
      "Max 3 days",
      "All platforms",
      "Watermarked output",
    ],
  },
  creator: {
    name: "Creator",
    price: 15,
    generationsPerMonth: 30,
    maxDays: 7,
    brandKits: 1,
    exportEnabled: false,
    watermark: false,
    priceEnv: "STRIPE_PRICE_CREATOR",
    features: [
      "30 generations / month",
      "All platforms, 7 days",
      "Brand Kit",
      "No watermark",
    ],
  },
  pro: {
    name: "Pro",
    price: 39,
    generationsPerMonth: null,
    maxDays: 7,
    brandKits: 3,
    exportEnabled: true,
    watermark: false,
    priceEnv: "STRIPE_PRICE_PRO",
    features: [
      "Unlimited generations",
      "3 brand kits",
      "CSV / PDF export",
      "Priority speed",
    ],
  },
  agency: {
    name: "Agency",
    price: 99,
    generationsPerMonth: null,
    maxDays: 7,
    brandKits: 10,
    exportEnabled: true,
    watermark: false,
    priceEnv: "STRIPE_PRICE_AGENCY",
    features: [
      "10 brand kits",
      "Team seats (up to 5)",
      "Client folders",
      "CSV / PDF export",
    ],
  },
};

export function planOf(plan: string | null | undefined): Plan {
  return (plan as Plan) in PLANS ? (plan as Plan) : "free";
}

export const PLATFORMS = [
  "Instagram",
  "LinkedIn",
  "X/Twitter",
  "Facebook",
  "TikTok (script)",
  "Threads",
] as const;

export type Platform = (typeof PLATFORMS)[number];

export const PLATFORM_LIMITS: Record<string, number> = {
  Instagram: 2200,
  LinkedIn: 3000,
  "X/Twitter": 280,
  Facebook: 63206,
  "TikTok (script)": 2200,
  Threads: 500,
};

export const TONES = [
  "Professional",
  "Friendly",
  "Bold",
  "Funny",
  "Inspirational",
] as const;
