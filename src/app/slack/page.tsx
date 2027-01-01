import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

/*
 * Landing page for the HypeOn Slack app, linked from its Slack Marketplace
 * listing. Slack's review reads this page: it must stay public and keep the
 * install button, the steps, the examples, the AI notice, and the support and
 * privacy links.
 *
 * Installing runs through HypeOn's backend (hypeon repo, studio-api
 * app/api/routers/slack.py), which sends people back here with ?slack=<result>.
 * RESULTS has one message for each result that file can send.
 */

const INSTALL_URL = "https://app.hypeon.ai/studio/api-proxy/integrations/slack/install";
const SUPPORT_EMAIL = "info@hypeon.ai";

const TITLE = "HypeOn for Slack: competitor ads in Slackbot | HypeOn AI";
const DESCRIPTION =
  "Ask Slackbot what ads your competitors are running on Meta, Google, Microsoft and Pinterest, and see the answer in Slack.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/slack" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/slack", type: "website" },
};

type Result = { tone: "good" | "warn" | "bad"; title: string; body: string; retry?: boolean };

const RESULTS: Record<string, Result> = {
  added: {
    tone: "good",
    title: "HypeOn is added to your Slack",
    body: "Next: in Slack, open Slackbot, click Apps, then click + next to HypeOn and sign in to your HypeOn account. After that, ask Slackbot about a brand. Your teammates can do the same, with no need to install again.",
  },
  noslackbot: {
    tone: "warn",
    title: "HypeOn is added, but Slackbot isn't available in your workspace",
    body: "HypeOn works through Slackbot's AI features, and your workspace doesn't have them right now. Ask your Slack admin to check your plan and settings. You won't need to install HypeOn again.",
  },
  cancelled: {
    tone: "warn",
    title: "HypeOn wasn't added",
    body: "You cancelled the installation, so nothing changed in your Slack.",
    retry: true,
  },
  expired: {
    tone: "bad",
    title: "That install link expired",
    body: "Install links work once, for 10 minutes, in the browser where you started. Please start again.",
    retry: true,
  },
  unavailable: {
    tone: "warn",
    title: "HypeOn for Slack isn't available yet",
    body: `We're still setting it up. Email ${SUPPORT_EMAIL} and we'll tell you when it's ready.`,
  },
  error: {
    tone: "bad",
    title: "HypeOn couldn't be added to Slack",
    body: `The installation didn't finish. Wait a minute, then try again. If it still doesn't work, email ${SUPPORT_EMAIL} and we'll help you.`,
    retry: true,
  },
};

const TONES = {
  good: "border-emerald-200 bg-emerald-50",
  warn: "border-amber-200 bg-amber-50",
  bad: "border-red-200 bg-red-50",
} as const;

const STEPS = [
  {
    title: "Add HypeOn to Slack",
    body: "Click Add to Slack and choose Allow. One person does this for the whole workspace. Some workspaces need an admin to approve it.",
  },
  {
    title: "Connect your HypeOn account",
    body: "In Slack, open Slackbot and click Apps. Click + next to HypeOn, then sign in. Each person does this once, with their own account.",
  },
  {
    title: "Ask Slackbot",
    body: "Ask about a brand in your own words. When Slackbot asks to use HypeOn, choose Allow once or Always allow.",
  },
];

const TOOLS = [
  { name: "Find a brand", body: "Looks up a brand in the ad libraries.", ask: "Find Gymshark in the UK on HypeOn." },
  { name: "See a brand's ads", body: "Lists the ads with their pictures, text and dates.", ask: "What ads is Gymshark running on Meta in the UK?" },
  { name: "Open one ad", body: "Shows the full details of a single ad.", ask: "Tell me more about the second ad." },
  { name: "List your brands", body: "Shows the brands you track in HypeOn.", ask: "Which brands am I tracking in HypeOn?" },
  { name: "Refresh a brand", body: "Collects a brand's newest ads when they are missing or old.", ask: "Refresh Gymshark's ads in HypeOn." },
];

function AddToSlack() {
  // A plain link, not next/link: this leaves the site and must never be
  // prefetched, because each request starts an install. The image is Slack's
  // own button, which its brand guidelines ask apps to use unchanged.
  return (
    <a href={INSTALL_URL} className="inline-block rounded-[4px]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        alt="Add to Slack"
        height={40}
        width={139}
        src="https://platform.slack-edge.com/img/add_to_slack.png"
        srcSet="https://platform.slack-edge.com/img/add_to_slack.png 1x, https://platform.slack-edge.com/img/add_to_slack@2x.png 2x"
      />
    </a>
  );
}

function ResultNotice({ result }: { result: Result }) {
  return (
    <div role="status" className={`mb-10 rounded-2xl border p-6 ${TONES[result.tone]}`}>
      <p className="text-lg font-semibold text-[#1a1a1a]">{result.title}</p>
      <p className="mt-2 leading-relaxed text-slate-700">{result.body}</p>
      {result.retry && (
        <a href={INSTALL_URL} className="mt-4 inline-block font-medium text-[#1a1a1a] underline">
          Try again
        </a>
      )}
    </div>
  );
}

const h2 = "text-xl font-semibold tracking-tight text-[#1a1a1a] sm:text-2xl";
const inlineLink = "text-[#1a1a1a] underline underline-offset-2";

export default async function SlackPage({
  searchParams,
}: {
  searchParams: Promise<{ slack?: string | string[] }>;
}) {
  const { slack } = await searchParams;
  const result =
    typeof slack === "string" && Object.hasOwn(RESULTS, slack) ? RESULTS[slack] : undefined;
  const installed = slack === "added" || slack === "noslackbot";

  return (
    <div className="flex min-h-screen flex-col bg-white">
      <Navbar />

      <main className="flex-1 px-4 pb-24 pt-32 sm:px-6 sm:pt-36">
        <div className="mx-auto max-w-3xl">
          {result && <ResultNotice result={result} />}

          <h1 className="text-3xl font-bold leading-tight tracking-tighter text-[#1a1a1a] sm:text-5xl">
            See your competitors&apos; ads without leaving Slack
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-slate-600">
            Checking what other brands advertise usually means opening several ad libraries, one by
            one. With HypeOn in Slack, you ask Slackbot and get the ads back in the same chat, from
            Meta, Google, Microsoft and Pinterest in the EU, EEA and UK.
          </p>
          {!installed && (
            <div className="mt-8">
              <AddToSlack />
            </div>
          )}

          <section className="mt-16">
            <h2 className={h2}>How it works</h2>
            <ol className="mt-6 grid gap-4 sm:grid-cols-3">
              {STEPS.map((s, i) => (
                <li key={s.title} className="rounded-2xl border border-slate-200 p-5">
                  <span className="text-sm font-medium text-slate-500">Step {i + 1}</span>
                  <h3 className="mt-1 font-semibold text-[#1a1a1a]">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.body}</p>
                </li>
              ))}
            </ol>
          </section>

          <section className="mt-16">
            <h2 className={h2}>What you can ask</h2>
            <ul className="mt-4 divide-y divide-slate-200">
              {TOOLS.map((t) => (
                <li key={t.name} className="grid gap-2 py-4 sm:grid-cols-2 sm:gap-6">
                  <div>
                    <h3 className="font-medium text-[#1a1a1a]">{t.name}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">{t.body}</p>
                  </div>
                  <p className="self-center rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-800">
                    &ldquo;{t.ask}&rdquo;
                  </p>
                </li>
              ))}
            </ul>
          </section>

          <section className="mt-16">
            <h2 className={h2}>What you need</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-slate-600">
              <li>
                A Slack plan that includes Slackbot&apos;s AI features. Slack&apos;s Free plan does
                not.
              </li>
              <li>
                A HypeOn account for each person. Seeing other brands&apos; ads needs a paid HypeOn
                plan.{" "}
                <Link href="/pricing" className={inlineLink}>
                  See pricing
                </Link>
                .
              </li>
            </ul>
          </section>

          <section className="mt-16">
            <h2 className={h2}>AI and your data</h2>
            <p className="mt-4 leading-relaxed text-slate-600">
              Slackbot uses AI to write its answers, so they can be inaccurate or incomplete. Check
              the ad itself before you rely on an answer.
            </p>
            <p className="mt-3 leading-relaxed text-slate-600">
              HypeOn cannot read your Slack messages, channels or files. It receives what Slackbot
              sends to answer your question, such as a brand name and a country. Slack also includes
              your Slack user ID and your workspace or organization ID, which we don&apos;t use or
              store. Read more in our{" "}
              <Link href="/privacy-policy#slack" className={inlineLink}>
                Privacy Policy
              </Link>
              .
            </p>
          </section>

          <section id="support" className="mt-16 scroll-mt-28">
            <h2 className={h2}>Help and support</h2>
            <p className="mt-4 leading-relaxed text-slate-600">
              Email{" "}
              <a href={`mailto:${SUPPORT_EMAIL}`} className={inlineLink}>
                {SUPPORT_EMAIL}
              </a>{" "}
              and we&apos;ll reply within 2 business days. You don&apos;t need an account to contact
              us.
            </p>
            <p className="mt-3 leading-relaxed text-slate-600">
              To remove HypeOn, open it in your workspace&apos;s app settings in Slack and choose
              Remove app. You may need an admin to do this.
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
