'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { SiGoogle, SiMeta, SiPinterest, SiShopify, SiSlack, SiTiktok } from 'react-icons/si';
import PromoCountdown from '@/components/PromoCountdown';
import { GROWTH_OFFER, STUDIO_PLANS_URL } from '@/lib/growthOffer';
import { Accent, Container, DEMO_URL, H2 } from '@/components/home/ui';

/* ============================================================
   Home pricing, in the home page's design language.

   - The three paid plans side by side. Growth, the recommended plan,
     is the dark panel used across the home page, lifted above the
     other two. Each card lists its limits with the numbers in bold.
   - The free Starter plan and what every plan includes share one
     panel underneath, finished with the real integration logos.

   Prices mirror /pricing, which mirrors the product's billing plans:
   change all three together.

   The Growth launch offer comes from src/lib/growthOffer.ts. It buys
   the first month, so it shows on monthly billing only, and it is
   withdrawn on its own once the clock passes `endsAt`.
============================================================ */

type BillingCycle = 'monthly' | 'annual';

type PaidPlan = {
  name: string;
  tagline: string;
  monthly: number;
  annual: number; // per-month equivalent, billed yearly
  cta: string;
  featured?: boolean;
  builds?: string;
  features: ReactNode[];
};

const PAID: PaidPlan[] = [
  {
    name: 'Growth',
    tagline: 'For brands launching new ads every week.',
    monthly: 79,
    annual: 63,
    cta: 'Start with Growth',
    featured: true,
    features: [
      <><b>3</b> brands · <b>3</b> seats</>,
      <><b>2,000</b> credits / mo</>,
      <><b>15</b> deep-dive reports / mo</>,
    ],
  },
  {
    name: 'Pro',
    tagline: 'For teams running several brands at once.',
    monthly: 199,
    annual: 159,
    cta: 'Choose Pro',
    builds: 'Growth',
    features: [
      <><b>10</b> brands · <b>10</b> seats</>,
      <><b>6,000</b> credits / mo</>,
      <><b>40</b> deep-dive reports / mo</>,
    ],
  },
  {
    name: 'Scale',
    tagline: 'For agencies and large ad budgets.',
    monthly: 499,
    annual: 399,
    cta: 'Choose Scale',
    builds: 'Pro',
    features: [
      <><b>Unlimited</b> brands & seats</>,
      <><b>20,000</b> credits / mo + top-ups</>,
      <><b>Unlimited</b> deep-dive reports</>,
      <>Priority support + onboarding</>,
    ],
  },
];

const EVERY_PLAN = [
  'Competitor ad search + Hype Score',
  'Static, video & UGC ad generation',
  'Auto-launch to every ad channel',
  'Competitor deep-dive reports',
  'Auto-scaling budget',
  'Shopify & Slack integrations',
];

const LOGOS = [
  { name: 'Meta', Icon: SiMeta },
  { name: 'Google', Icon: SiGoogle },
  { name: 'TikTok', Icon: SiTiktok },
  { name: 'Pinterest', Icon: SiPinterest },
  { name: 'Shopify', Icon: SiShopify },
  { name: 'Slack', Icon: SiSlack },
];

/** $1,908 / $7.90: thousands separators, cents only when there are any. */
function money(n: number): string {
  return n.toLocaleString('en-US', {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

const reveal = (delay = 0) => ({
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.1 },
  transition: { duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] as const },
});

function BillingToggle({ cycle, onChange }: { cycle: BillingCycle; onChange: (c: BillingCycle) => void }) {
  return (
    <div className="inline-flex items-center rounded-full border border-[#dddddd] bg-white p-1 shadow-[0_3.667px_11px_rgba(16,24,40,0.06)]">
      {(['monthly', 'annual'] as const).map((c) => {
        const active = cycle === c;
        return (
          <button
            key={c}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(c)}
            className={`relative flex h-10 items-center gap-2 rounded-full px-5 text-[15px] font-medium transition-colors duration-200 ${
              active ? 'text-white' : 'text-[#545454] hover:text-black'
            }`}
          >
            {active && (
              <motion.span
                layoutId="home-billing-pill"
                transition={{ type: 'spring', stiffness: 500, damping: 38 }}
                className="absolute inset-0 rounded-full border border-[#464646] bg-gradient-to-b from-[#373737] to-[#121212]"
              />
            )}
            <span className="relative">{c === 'monthly' ? 'Monthly' : 'Yearly'}</span>
            {c === 'annual' && (
              <span
                className={`relative rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  active ? 'bg-white/15 text-white' : 'bg-[#121212]/[0.07] text-[#121212]'
                }`}
              >
                Save 20%
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

function Tick({ dark }: { dark?: boolean }) {
  return (
    <span
      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
        dark ? 'bg-white text-[#121212]' : 'bg-[#121212] text-white'
      }`}
    >
      <Check className="h-3 w-3" strokeWidth={3} />
    </span>
  );
}

function PlanCard({
  plan,
  index,
  cycle,
  offerLive,
  onOfferExpire,
}: {
  plan: PaidPlan;
  index: number;
  cycle: BillingCycle;
  offerLive: boolean;
  onOfferExpire: () => void;
}) {
  const dark = !!plan.featured;
  const offer = offerLive && cycle === 'monthly' && plan.name === GROWTH_OFFER.planName ? GROWTH_OFFER : null;
  const price = offer ? offer.offerPrice : cycle === 'annual' ? plan.annual : plan.monthly;
  const billed = offer
    ? `first month, then $${money(plan.monthly)} / mo`
    : cycle === 'annual'
      ? `$${money(plan.annual * 12)} billed yearly`
      : 'billed monthly';

  const muted = dark ? 'text-white/60' : 'text-[#6b6b6b]';
  const strong = dark ? 'text-white' : 'text-[#121212]';

  return (
    <motion.div
      {...reveal(index * 0.08)}
      className={`relative flex flex-col overflow-hidden rounded-2xl p-6 md:p-7 ${
        dark
          ? 'border border-[#2a2a2a] bg-black bg-[linear-gradient(rgba(0,0,0,0),rgba(255,255,255,0.1)_98%)] shadow-[0_30px_60px_-30px_rgba(0,0,0,0.65)] md:-my-5 md:py-12'
          : 'border border-[#dddddd] bg-white shadow-[0_12px_32px_-16px_rgba(16,24,40,0.18)]'
      }`}
    >
      {dark && (
        <>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-white/60 to-transparent" />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(rgba(255,255,255,0.09)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(black,transparent)]"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 left-1/2 h-48 w-80 -translate-x-1/2 rounded-full bg-white/[0.08] blur-3xl"
          />
        </>
      )}

      <div className="relative flex items-center justify-between gap-3">
        <h3 className={`text-[28px] leading-[36px] ${strong}`}>
          <Accent>{plan.name}</Accent>
        </h3>
        {dark && (
          <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-white">
            Most popular
          </span>
        )}
      </div>
      <p className={`relative mt-1 text-[15px] leading-[22px] md:min-h-[44px] ${muted}`}>{plan.tagline}</p>

      <div className={`relative mt-6 flex items-start ${strong}`}>
        <span className="mt-1.5 text-[24px] leading-none">$</span>
        <motion.span
          key={price}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="text-[56px] font-medium leading-none tracking-[-0.04em]"
        >
          {money(price)}
        </motion.span>
        <span className={`ml-1.5 self-end pb-1.5 text-[15px] ${muted}`}>/ mo</span>
        {offer && <s className={`ml-3 self-end pb-1.5 text-[17px] ${muted}`}>${money(plan.monthly)}</s>}
      </div>
      <p className={`relative mt-2 text-[14px] leading-[20px] ${muted}`}>{billed}</p>
      {offer && <PromoCountdown endsAt={offer.endsAt} onExpire={onOfferExpire} className="relative mt-3" />}

      <a
        href={STUDIO_PLANS_URL}
        className={`group relative mt-6 inline-flex h-[50px] w-full items-center justify-center gap-2 rounded-2xl text-[16px] font-medium transition-[filter,background-color] duration-200 ${
          dark
            ? 'bg-white text-[#121212] hover:bg-[#f0f0f0]'
            : 'border border-[#464646] bg-gradient-to-b from-[#373737] to-[#121212] text-white shadow-[0_3.667px_11px_rgba(16,24,40,0.1)] hover:brightness-125'
        }`}
      >
        {offer ? `Get Growth for $${money(offer.offerPrice)}` : plan.cta}
        <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
      </a>

      <div className={`relative mt-7 border-t pt-6 ${dark ? 'border-white/10' : 'border-[#e6e6e6]'}`}>
        <p className={`text-[13px] ${muted}`}>
          {plan.builds ? (
            <>
              Everything in <Accent>{plan.builds}</Accent>, plus
            </>
          ) : (
            'What you get'
          )}
        </p>
        <ul className="mt-4 flex flex-col gap-3">
          {plan.features.map((f, i) => (
            <li
              key={i}
              className={`flex items-start gap-3 text-[15px] leading-[22px] ${dark ? 'text-white/80' : 'text-[#3a3a3a]'} [&_b]:font-semibold ${
                dark ? '[&_b]:text-white' : '[&_b]:text-[#121212]'
              }`}
            >
              <Tick dark={dark} />
              <span>{f}</span>
            </li>
          ))}
        </ul>
      </div>
    </motion.div>
  );
}

export default function PricingSection() {
  const [cycle, setCycle] = useState<BillingCycle>('monthly');
  // `true` on the server and the first client render so hydration agrees; the
  // effect withdraws the offer if its deadline has already passed, and the
  // countdown withdraws it the second it reaches zero.
  const [offerLive, setOfferLive] = useState(true);
  useEffect(() => {
    if (Date.now() >= Date.parse(GROWTH_OFFER.endsAt)) setOfferLive(false);
  }, []);

  return (
    // No top padding: the "+200M ads" section above shares this background
    // and already ends with 120px of space.
    <section id="pricing" className="scroll-mt-24 bg-[#ededed] pb-16 md:pb-[120px]">
      <Container>
        <div className="text-center">
          <H2 className="text-black">
            Simple pricing. <Accent>Scale as you grow.</Accent>
          </H2>
          <p className="mx-auto mt-3 max-w-[560px] text-balance text-[18px] leading-[28px] text-[#545454] md:text-[20px] md:leading-[30px]">
            Start free. Upgrade when your ads start winning.
          </p>
          <div className="mt-8">
            <BillingToggle cycle={cycle} onChange={setCycle} />
          </div>
        </div>

        <div className="mx-auto mt-12 grid max-w-[480px] grid-cols-1 gap-4 md:mt-16 md:max-w-none md:grid-cols-3 md:items-stretch md:gap-6">
          {PAID.map((plan, i) => (
            <PlanCard
              key={plan.name}
              plan={plan}
              index={i}
              cycle={cycle}
              offerLive={offerLive}
              onOfferExpire={() => setOfferLive(false)}
            />
          ))}
        </div>

        {/* Free plan + what every plan includes, in one panel */}
        <motion.div
          {...reveal()}
          className="mx-auto mt-4 grid max-w-[480px] overflow-hidden rounded-2xl border border-[#dddddd] bg-white shadow-[0_12px_32px_-16px_rgba(16,24,40,0.18)] md:mt-14 md:max-w-none md:grid-cols-[300px_1fr]"
        >
          <div className="flex flex-col border-b border-[#e6e6e6] p-6 md:border-b-0 md:border-r md:p-7">
            <h3 className="text-[28px] leading-[36px] text-[#121212]">
              <Accent>Starter</Accent>
            </h3>
            <div className="mt-3 flex items-start text-[#121212]">
              <span className="mt-1 text-[20px] leading-none">$</span>
              <span className="text-[44px] font-medium leading-none tracking-[-0.04em]">0</span>
              <span className="ml-1.5 self-end pb-1 text-[15px] text-[#6b6b6b]">forever</span>
            </div>
            <p className="mt-3 text-[15px] leading-[22px] text-[#3a3a3a]">
              <b className="font-semibold text-[#121212]">1</b> brand · <b className="font-semibold text-[#121212]">1</b> seat ·{' '}
              <b className="font-semibold text-[#121212]">100</b> credits / mo
            </p>
            <p className="mt-1 text-[14px] text-[#6b6b6b]">No card needed.</p>
            <a
              href={STUDIO_PLANS_URL}
              className="group mt-6 inline-flex h-[50px] w-full items-center justify-center gap-2 rounded-2xl border border-[#121212] text-[16px] font-medium text-[#121212] transition-colors duration-200 hover:bg-[#121212] hover:text-white"
            >
              Start free
              <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
            </a>
          </div>

          <div className="flex flex-col p-6 md:p-7">
            <p className="text-[13px] font-medium uppercase tracking-[0.14em] text-[#6b6b6b]">Every plan includes</p>
            <ul className="mt-5 grid grid-cols-1 gap-x-6 gap-y-3.5 sm:grid-cols-2">
              {EVERY_PLAN.map((f) => (
                <li key={f} className="flex items-start gap-3 text-[15px] leading-[22px] text-[#121212]">
                  <Tick />
                  {f}
                </li>
              ))}
            </ul>
            <div className="mt-7 flex flex-wrap items-center gap-x-[18px] gap-y-3 border-t md:gap-x-6 border-[#e6e6e6] pt-5 md:mt-auto">
              <span className="text-[13px] text-[#6b6b6b]">Works with</span>
              {LOGOS.map(({ name, Icon }) => (
                <Icon key={name} title={name} className="h-5 w-5 text-[#121212]/60" />
              ))}
            </div>
          </div>
        </motion.div>

        <p className="mt-10 text-center text-[14px] text-[#6b6b6b]">
          Prices in USD · Cancel anytime ·{' '}
          <a href={DEMO_URL} className="inline-flex items-center gap-1 font-medium text-[#121212] underline-offset-4 hover:underline">
            Book a demo
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </p>
      </Container>
    </section>
  );
}
