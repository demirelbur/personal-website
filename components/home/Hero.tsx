"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { CodeBlock } from "@/components/ui/CodeBlock";
import { Container } from "@/components/layout/Container";
import { profile } from "@/content/profile";
import { copy } from "@/content/copy";
import { fadeInUp, fadeIn, ease } from "@/lib/motion";

const codeLines = [
  { content: '<span class="text-accent-text">intent</span> = <span class="text-text-primary">parse</span>(user_goal)', highlight: true },
  { content: '<span class="text-accent-text">context</span> = <span class="text-text-primary">retrieve</span>(knowledge, intent)', highlight: true },
  { content: '<span class="text-accent-text">plan</span> = agent.<span class="text-text-primary">reason</span>(intent, context)', highlight: true },
  { content: '<span class="text-accent-text">action</span> = controller.<span class="text-text-primary">execute</span>(plan)', highlight: true },
  { content: '<span class="text-accent-text">monitor</span>(action, latency_budget)', highlight: true },
];

export function Hero() {
  return (
    <section className="pt-[96px] pb-8 md:pt-[128px] md:pb-16 lg:pb-24">
      <Container>
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="min-w-0 lg:col-span-7">
            <motion.p
              {...fadeInUp}
              className="text-xs font-medium text-accent-text tracking-widest uppercase"
            >
              {profile.role}
            </motion.p>

            <motion.h1
              {...fadeInUp}
              transition={{ duration: 0.4, delay: 0.1, ease }}
              className="mt-4 text-[36px] leading-[44px] md:text-[40px] md:leading-[48px] lg:text-[64px] lg:leading-[72px] font-bold tracking-tight"
            >
              {profile.headline}{" "}
              <span className="bg-gradient-to-r from-accent-blue to-accent-purple bg-clip-text text-transparent">{profile.headlineAccent}</span>
            </motion.h1>

            <motion.div
              {...fadeInUp}
              transition={{ duration: 0.4, delay: 0.2, ease }}
              className="mt-6 max-w-xl"
            >
              <p className="text-base text-text-secondary leading-relaxed">
                {profile.summary}
              </p>
            </motion.div>

            {profile.signalLine && (
              <motion.p
                {...fadeInUp}
                transition={{ duration: 0.4, delay: 0.25, ease }}
                className="mt-3 text-sm text-text-muted"
              >
                {profile.signalLine}
              </motion.p>
            )}

            <motion.div
              {...fadeInUp}
              transition={{ duration: 0.4, delay: 0.35, ease }}
              className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4"
            >
              <Button href="/projects">
                {copy.hero.cta.primary}
              </Button>
              <Button href="/research" variant="secondary">
                {copy.hero.cta.secondary}
              </Button>
            </motion.div>
          </div>

          <motion.div
            {...fadeIn}
            transition={{ duration: 0.6, delay: 0.3, ease }}
            className="hidden lg:block min-w-0 lg:col-span-5 space-y-4"
          >
            <CodeBlock filename="pipeline.py" lines={codeLines} />

            <div className="rounded-[var(--radius-md)] border border-border bg-bg-secondary p-4 xl:p-6 shadow-[var(--shadow-sm)]">
              <div className="grid grid-cols-3 gap-3 xl:gap-4 text-center">
                <div>
                  <div className="text-2xl font-bold text-text-primary">
                    {profile.stats.papers}
                  </div>
                  <div className="text-xs text-text-muted mt-1">
                    {copy.hero.stats.papers}
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-text-primary">
                    {profile.stats.patents}
                  </div>
                  <div className="text-xs text-text-muted mt-1">
                    {copy.hero.stats.patents}
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold text-text-primary">
                    {profile.stats.citations}
                  </div>
                  <div className="text-xs text-text-muted mt-1">
                    {copy.hero.stats.citations}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </Container>
    </section>
  );
}
