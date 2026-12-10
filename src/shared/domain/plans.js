// Plan limits and prices. The one place quota numbers come from; provisioning, usage and billing all read it.
// `net` is the monthly price before GST, in rupees.
export const PLAN_LIMITS = {
  Starter: {price: "₹4,900", net: 4900, seats: 25, storage: 25, sms: 3000, wa: 2000},
  Growth: {price: "₹12,400", net: 12400, seats: 50, storage: 50, sms: 10000, wa: 8000},
  Scale: {price: "₹28,000", net: 28000, seats: 100, storage: 100, sms: 40000, wa: 30000},
};

export const PLAN_NAMES = Object.keys(PLAN_LIMITS);
