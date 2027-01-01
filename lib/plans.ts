// Central configuration for the MKTV subscription plans.
// Prices are temporary placeholders. Update them here when final prices are ready.
export interface PlanFeature {
  label: string
  included: boolean
}

export interface Plan {
  id: 'free' | 'standard' | 'premium'
  name: string
  tagline: string
  price: string
  period: string
  highlighted?: boolean
  badge?: string
  ctaLabel: string
  features: PlanFeature[]
}

export const PLAN_PRICES = {
  free: '0 €',
  standard: '4,99 €',
  premium: '9,99 €',
}

export const PLANS: Plan[] = [
  {
    id: 'free',
    name: 'Free Plan',
    tagline: 'Découvrir MKTV gratuitement',
    price: PLAN_PRICES.free,
    period: '/ mois',
    ctaLabel: 'Commencer gratuitement',
    features: [
      { label: 'Films et séries en qualité SD', included: true },
      { label: '1 écran à la fois', included: true },
      { label: 'Watchlist et historique de visionnage', included: true },
      { label: 'Qualité HD et Full HD', included: false },
      { label: 'Téléchargements hors ligne', included: false },
      { label: 'Sans publicité', included: false },
    ],
  },
  {
    id: 'standard',
    name: 'Standard Plan',
    tagline: 'Le meilleur choix pour regarder en famille',
    price: PLAN_PRICES.standard,
    period: '/ mois',
    ctaLabel: 'Choisir Standard',
    features: [
      { label: 'Films et séries en qualité HD', included: true },
      { label: '2 écrans à la fois', included: true },
      { label: 'Watchlist et historique de visionnage', included: true },
      { label: 'Téléchargements hors ligne', included: false },
      { label: 'Sans publicité', included: true },
      { label: 'Accès anticipé aux nouveautés', included: false },
    ],
  },
  {
    id: 'premium',
    name: 'Premium Plan',
    tagline: 'Profitez de tout MKTV sans limite',
    price: PLAN_PRICES.premium,
    period: '/ mois',
    highlighted: true,
    badge: 'Populaire',
    ctaLabel: 'Choisir Premium',
    features: [
      { label: 'Films et séries en qualité 4K Ultra HD', included: true },
      { label: '4 écrans à la fois', included: true },
      { label: 'Watchlist et historique de visionnage', included: true },
      { label: 'Téléchargements hors ligne', included: true },
      { label: 'Sans publicité', included: true },
      { label: 'Accès anticipé aux nouveautés', included: true },
    ],
  },
]
