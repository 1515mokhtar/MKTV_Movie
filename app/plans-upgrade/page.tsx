"use client"

import Link from "next/link"
import { Check, X, Sparkles, Shield, Smartphone, CreditCard } from "lucide-react"
import { toast } from "sonner"
import { PLANS, type Plan } from "@/lib/plans"
import { useAuth } from "@/hooks/use-auth"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export default function PlansUpgradePage() {
  const { user } = useAuth()
  const currentPlan = user ? (user.planType || "free").toLowerCase() : ""

  const handleSelectPlan = (plan: Plan) => {
    toast.info("Paiement bientôt disponible", {
      description: "Les abonnements ne sont pas encore activés dans cette version de MKTV.",
    })
  }

  return (
    <div className="container mx-auto px-4 py-10 md:py-14 space-y-12">
      {/* Header */}
      <section className="text-center max-w-3xl mx-auto space-y-4">
        <Badge variant="secondary" className="gap-1">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          Abonnements MKTV
        </Badge>
        <h1 className="text-3xl md:text-5xl font-bold tracking-tight">
          Choisissez votre <span className="text-primary">formule</span>
        </h1>
        <p className="text-base md:text-lg text-muted-foreground">
          Regardez vos films et séries préférés avec la qualité et les fonctionnalités qui vous conviennent.
          Passez d'une formule à l'autre à tout moment.
        </p>
      </section>

      {/* Plans Grid */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch max-w-6xl mx-auto">
        {PLANS.map((plan) => {
          const isCurrent = currentPlan === plan.id
          return (
            <Card
              key={plan.id}
              className={cn(
                "relative flex flex-col transition-all duration-300 hover:-translate-y-1 hover:shadow-lg",
                plan.highlighted
                  ? "border-primary ring-2 ring-primary shadow-lg md:-translate-y-2"
                  : "border-border"
              )}
            >
              {plan.badge && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary text-primary-foreground">
                  {plan.badge}
                </Badge>
              )}
              <CardHeader className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-bold">{plan.name}</h2>
                  {isCurrent && (
                    <Badge variant="secondary">Formule actuelle</Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground min-h-[40px]">{plan.tagline}</p>
                <div className="flex items-baseline gap-2 pt-2">
                  <span className="text-4xl font-extrabold tracking-tight">{plan.price}</span>
                  <span className="text-sm text-muted-foreground">{plan.period}</span>
                </div>
              </CardHeader>

              <CardContent className="flex-1">
                <ul className="space-y-3 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature.label} className="flex items-start gap-2">
                      {feature.included ? (
                        <Check className="h-4 w-4 mt-0.5 text-primary flex-shrink-0" />
                      ) : (
                        <X className="h-4 w-4 mt-0.5 text-muted-foreground/60 flex-shrink-0" />
                      )}
                      <span className={feature.included ? "" : "text-muted-foreground/70"}>
                        {feature.label}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>

              <CardFooter>
                {!user ? (
                  <Button
                    asChild
                    className={cn(
                      "w-full",
                      plan.highlighted && "bg-mktv-accent hover:bg-mktv-accent-dark"
                    )}
                  >
                    <Link href="/login">{plan.ctaLabel}</Link>
                  </Button>
                ) : isCurrent ? (
                  <Button variant="outline" className="w-full" disabled>
                    Formule actuelle
                  </Button>
                ) : (
                  <Button
                    onClick={() => handleSelectPlan(plan)}
                    className={cn(
                      "w-full",
                      plan.highlighted && "bg-mktv-accent hover:bg-mktv-accent-dark"
                    )}
                  >
                    {plan.ctaLabel}
                  </Button>
                )}
              </CardFooter>
            </Card>
          )
        })}
      </section>

      {/* Info note */}
      <p className="text-xs text-muted-foreground text-center max-w-2xl mx-auto">
        * Les prix affichés sont temporaires et peuvent changer. Aucun paiement réel n'est activé pour le moment.
      </p>

      {/* Advantages */}
      <section className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Card>
          <CardContent className="pt-6 space-y-2 text-center">
            <CreditCard className="h-8 w-8 mx-auto text-primary" />
            <h3 className="font-semibold">Sans engagement</h3>
            <p className="text-sm text-muted-foreground">
              Changez de formule ou arrêtez votre abonnement quand vous voulez.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 space-y-2 text-center">
            <Smartphone className="h-8 w-8 mx-auto text-primary" />
            <h3 className="font-semibold">Sur tous vos écrans</h3>
            <p className="text-sm text-muted-foreground">
              Compatible PC, tablette et mobile pour regarder où que vous soyez.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6 space-y-2 text-center">
            <Shield className="h-8 w-8 mx-auto text-primary" />
            <h3 className="font-semibold">Compte sécurisé</h3>
            <p className="text-sm text-muted-foreground">
              Vos données et votre historique restent protégés et liés à votre compte.
            </p>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
