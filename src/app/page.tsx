import Link from "next/link";
import {
  ArrowRight,
  Search,
  FileSearch,
  BrainCircuit,
  ShieldCheck,
  Layers3,
  Sparkles,
} from "lucide-react";

import { HomeHeader } from "@/components/home/home-header";
import { Button } from "@/components/ui/button";

const features = [
  {
    icon: Search,
    title: "Intelligent Research",
    description:
      "Explore information efficiently and discover relevant sources for your research.",
  },
  {
    icon: FileSearch,
    title: "Evidence Collection",
    description:
      "Collect, organize, and connect supporting evidence in one structured workspace.",
  },
  {
    icon: BrainCircuit,
    title: "AI-Powered Analysis",
    description:
      "Turn complex information into meaningful insights with AI-assisted analysis.",
  },
  {
    icon: ShieldCheck,
    title: "Reliable Results",
    description:
      "Keep your research grounded in sources and supporting evidence.",
  },
];

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col">
      <HomeHeader />

      {/* Hero */}
      <section className="px-4 py-24 sm:px-6 sm:py-32">
        <div className="mx-auto max-w-4xl text-center">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm text-muted-foreground">
            <Sparkles className="size-4" />
            AI-powered research workspace
          </div>

          <h1 className="text-4xl font-bold tracking-tight sm:text-6xl lg:text-7xl">
            Research smarter.
            <span className="block text-muted-foreground">
              Discover what matters.
            </span>
          </h1>

          <p className="mx-auto mt-8 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
            Relevant helps you research, organize evidence, and uncover
            meaningful insights. Bring clarity to complex information with one
            intelligent workspace.
          </p>

          <div className="mt-10 flex flex-col justify-center gap-3 sm:flex-row">
            <Button size="lg">
              <Link href="/dashboard" className="flex items-center gap-2">
                Start researching
                <ArrowRight className="size-4" />
              </Link>
            </Button>

            <Button variant="outline" size="lg">
              <Link href="#features">Explore features</Link>
            </Button>
          </div>

          <p className="mt-6 text-xs text-muted-foreground">
            Your research workspace starts here.
          </p>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="border-t bg-muted/30 px-4 py-20 sm:px-6"
      >
        <div className="mx-auto max-w-6xl">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-sm font-semibold text-muted-foreground">
              FEATURES
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              Everything you need to research better
            </h2>

            <p className="mt-4 text-muted-foreground">
              A unified workspace designed to make research more organized,
              efficient, and insightful.
            </p>
          </div>

          <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => {
              const Icon = feature.icon;

              return (
                <div
                  key={feature.title}
                  className="rounded-xl border bg-card p-6 transition-colors hover:bg-accent/50"
                >
                  <div className="mb-5 flex size-11 items-center justify-center rounded-lg bg-muted">
                    <Icon className="size-5" />
                  </div>

                  <h3 className="font-semibold">{feature.title}</h3>

                  <p className="mt-3 text-sm leading-6 text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="px-4 py-20 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <div className="text-center">
            <p className="text-sm font-semibold text-muted-foreground">
              HOW IT WORKS
            </p>

            <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              From questions to clarity
            </h2>
          </div>

          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {[
              {
                number: "01",
                title: "Start with a question",
                description:
                  "Define what you want to understand or investigate.",
              },
              {
                number: "02",
                title: "Gather your evidence",
                description:
                  "Organize relevant information and supporting sources.",
              },
              {
                number: "03",
                title: "Discover insights",
                description:
                  "Analyze your findings and turn information into understanding.",
              },
            ].map((step) => (
              <div key={step.number}>
                <span className="text-4xl font-bold text-muted-foreground/40">
                  {step.number}
                </span>

                <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>

                <p className="mt-3 text-sm leading-6 text-muted-foreground">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section id="about" className="px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-5xl rounded-2xl bg-primary px-6 py-16 text-center text-primary-foreground sm:px-12">
          <Layers3 className="mx-auto size-9" />

          <h2 className="mt-6 text-3xl font-bold tracking-tight sm:text-4xl">
            Make your next research project count.
          </h2>

          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 opacity-80">
            Bring your research together and start discovering what matters.
          </p>

          <Button size="lg" variant="secondary" className="mt-8">
            <Link href="/sign-up" className="flex items-center gap-2">
              Get started
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t px-4 py-8 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 sm:flex-row">
          <Link href="/" className="font-bold">
            Relevant
          </Link>

          <p className="text-center text-xs text-muted-foreground">
            © 2026 Relevant. All rights reserved.
          </p>

          <div className="flex gap-5 text-sm text-muted-foreground">
            <Link href="/sign-in" className="hover:text-foreground">
              Sign in
            </Link>

            <Link href="/sign-up" className="hover:text-foreground">
              Sign up
            </Link>
          </div>
        </div>
      </footer>
    </main>
  );
}
