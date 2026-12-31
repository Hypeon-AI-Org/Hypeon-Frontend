'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { ArrowUp, Check, Copy, Loader2, Plus } from 'lucide-react';
import { SiClaude, SiMeta, SiOpenai } from 'react-icons/si';
import type { IconType } from 'react-icons';
import logo from '../../../assets/HypeOn_Logo.png';
import { Accent, DarkCard } from './ui';

/** HypeOn's MCP connector address, the same for every assistant. */
const MCP_URL = 'https://app.hypeon.ai/mcp';
const EASE = [0.22, 1, 0.36, 1] as const;

type Assistant = {
  name: string;
  Icon: IconType;
  tint: string;
  /** Light cast behind the windows while this assistant is in front. */
  glow: string;
  /** The window's own look, so each assistant is recognisable at a glance. */
  look: { window: string; bubble: string; tool: string; answer: string; composer: string; send: string };
  ask: string;
  tool: string;
  found: string;
  ads: { src: string; label: string; days: number }[];
  answer: string;
};

/* Example chats: fictional brands, illustrative findings. `tool` is a real HypeOn MCP tool. */
const ASSISTANTS: Assistant[] = [
  {
    name: 'Claude',
    Icon: SiClaude,
    tint: 'bg-[#d97757]',
    glow: 'rgba(217,119,87,0.42)',
    look: {
      window: 'bg-[#faf9f5] text-[#2b2a27]',
      bubble: 'rounded-2xl bg-[#ece9df]',
      tool: 'rounded-xl border-[#dedacd] bg-white',
      answer: 'font-accent text-[17px] leading-[23px] md:text-[18px] md:leading-[25px]',
      composer: 'rounded-2xl border-[#dedacd] bg-white',
      send: 'rounded-lg bg-[#d97757]',
    },
    ask: 'Which Oakline Skincare ads have run the longest?',
    tool: 'get_brand_ads',
    found: 'Read 24 ads',
    ads: [
      { src: '/hero/ind/beauty-2.webp', label: 'Routine', days: 64 },
      { src: '/hero/ind/beauty-1.webp', label: 'Ingredient', days: 41 },
      { src: '/hero/ind/beauty-3.webp', label: 'Launch', days: 12 },
    ],
    answer: 'The routine ad has run for 64 days. It opens on skin, not the bottle.',
  },
  {
    name: 'ChatGPT',
    Icon: SiOpenai,
    tint: 'bg-[#10a37f]',
    glow: 'rgba(16,163,127,0.4)',
    look: {
      window: 'bg-white text-[#0d0d0d]',
      bubble: 'rounded-[20px] bg-[#f1f1f1]',
      tool: 'rounded-xl border-[#e5e5e5] bg-[#fafafa]',
      answer: 'text-[14px] leading-[21px] md:text-[15px] md:leading-[23px]',
      composer: 'rounded-full border-[#dcdcdc] bg-white',
      send: 'rounded-full bg-[#0d0d0d]',
    },
    ask: 'Find Norrvik and show me what it is advertising.',
    tool: 'search_brand',
    found: 'Found Norrvik on Meta',
    ads: [
      { src: '/hero/ind/fashion-3.webp', label: 'Outerwear', days: 53 },
      { src: '/hero/ind/fashion-2.webp', label: 'Accessories', days: 37 },
      { src: '/hero/ind/fashion-1.webp', label: 'Footwear', days: 20 },
    ],
    answer: 'Norrvik leads with outerwear. All three ads use one bold orange accent.',
  },
  {
    name: 'Muse',
    Icon: SiMeta,
    tint: 'bg-[#0866ff]',
    glow: 'rgba(8,102,255,0.45)',
    look: {
      window: 'bg-[#eef4ff] text-[#0a1a33]',
      bubble: 'rounded-[20px] rounded-br-md bg-[#0866ff] text-white',
      tool: 'rounded-2xl border-[#d3e1fb] bg-white',
      answer: 'text-[14px] leading-[21px] md:text-[15px] md:leading-[23px]',
      composer: 'rounded-full border-[#cfdefa] bg-white',
      send: 'rounded-full bg-[#0866ff]',
    },
    ask: 'Refresh Fernway Home and give me an ad idea.',
    tool: 'refresh_brand_ads',
    found: 'Refreshed 18 ads',
    ads: [
      { src: '/hero/ind/home-1.webp', label: 'Lamp', days: 58 },
      { src: '/hero/ind/home-3.webp', label: 'Living room', days: 46 },
      { src: '/hero/ind/home-2.webp', label: 'Detail', days: 9 },
    ],
    answer: 'Try one lamp in a dark room. Fernway’s simplest shot has run the longest.',
  },
];

/* The conversation's beats, and how long each one holds (ms). */
const TYPING = 0;
const RUNNING = 1;
const RESULTS = 2;
const ANSWER = 3;
const HOLD = [1900, 1700, 1000, 4200];

/** Ad images that count as they land; space is always reserved, so nothing shifts. */
function AdRow({ a, show }: { a: Assistant; show: boolean }) {
  return (
    <div className="mt-3 grid grid-cols-3 gap-2">
      {a.ads.map((ad, k) => (
        <motion.div
          key={ad.src}
          initial={false}
          animate={show ? { opacity: 1, y: 0, scale: 1, rotate: 0 } : { opacity: 0, y: 22, scale: 0.9, rotate: (k - 1) * 5 }}
          transition={{ duration: show ? 0.55 : 0.2, delay: show ? k * 0.12 : 0, ease: EASE }}
          className="relative h-[112px] overflow-hidden rounded-xl bg-black/5 md:h-[132px]"
        >
          <Image src={ad.src} alt="" fill sizes="150px" className="object-cover" />
          <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2 pb-1.5 pt-6 text-[11px] leading-[15px] text-white">
            <span className="block truncate font-medium">{ad.label}</span>
            <span className="block truncate tabular-nums">{ad.days} days live</span>
          </span>
        </motion.div>
      ))}
    </div>
  );
}

function ChatWindow({ a, beat }: { a: Assistant; beat: number }) {
  const { Icon, look } = a;
  const sent = beat >= RUNNING;
  const done = beat >= RESULTS;
  const reveal = (on: boolean) => ({
    initial: false,
    animate: on ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 },
    transition: { duration: on ? 0.4 : 0.15, ease: EASE },
  });
  return (
    <div
      role="img"
      aria-label={`Example ${a.name} chat with fictional brands. Question: ${a.ask} ${a.name} uses the HypeOn connector. Answer: ${a.answer}`}
      className={`flex h-full flex-col overflow-hidden rounded-[20px] shadow-[0_30px_60px_-12px_rgba(0,0,0,0.65)] ring-1 ring-white/15 ${look.window}`}
    >
      <div className="flex h-12 shrink-0 items-center justify-between border-b border-black/[0.07] px-4">
        <span className="flex items-center gap-2 text-[14px] font-medium">
          <span className={`flex h-6 w-6 items-center justify-center rounded-md text-white ${a.tint}`}>
            <Icon className="h-3.5 w-3.5" />
          </span>
          {a.name}
        </span>
        <span className="flex items-center gap-1.5 text-[12px] opacity-70">
          <Image src={logo} alt="" className="h-4 w-4 object-contain" />
          HypeOn connected
        </span>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col px-4 pt-4">
        {/* the empty chat, before the question is sent */}
        <motion.span
          initial={false}
          animate={sent ? { opacity: 0, scale: 0.7 } : { opacity: 1, scale: 1 }}
          transition={{ duration: 0.35, ease: EASE }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <span className={`flex h-14 w-14 items-center justify-center rounded-2xl text-white ${a.tint}`}>
            <Icon className="h-8 w-8" />
          </span>
        </motion.span>
        <motion.p {...reveal(sent)} className={`ml-auto max-w-[88%] px-3.5 py-2 text-[14px] leading-[20px] ${look.bubble}`}>
          {a.ask}
        </motion.p>

        {/* the MCP call: runs, then ticks */}
        <motion.div {...reveal(sent)} className={`relative mt-3 flex h-11 shrink-0 items-center gap-2 overflow-hidden border px-3 text-[13px] ${look.tool}`}>
          <Image src={logo} alt="" className="h-5 w-5 shrink-0 object-contain" />
          <span className="shrink-0 font-medium">{done ? a.found : 'HypeOn MCP'}</span>
          <code className="ml-auto min-w-0 truncate font-mono text-[11px] opacity-60 md:text-[12px]">{a.tool}</code>
          {done ? (
            <Check className="h-4 w-4 shrink-0 text-[#008a50]" />
          ) : (
            <Loader2 className="h-4 w-4 shrink-0 animate-spin opacity-60 motion-reduce:animate-none" />
          )}
          {beat === RUNNING && (
            <motion.span
              className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#e056c8]/20 to-transparent"
              initial={{ x: '-100%' }}
              animate={{ x: '300%' }}
              transition={{ duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
            />
          )}
        </motion.div>

        <AdRow a={a} show={done} />

        {/* the answer streams in word by word */}
        <p className={`mt-3 ${look.answer}`}>
          {a.answer.split(' ').map((w, k) => (
            <motion.span
              key={k}
              initial={false}
              animate={{ opacity: beat >= ANSWER ? 1 : 0 }}
              transition={{ duration: 0.2, delay: beat >= ANSWER ? k * 0.06 : 0 }}
            >
              {w}{' '}
            </motion.span>
          ))}
        </p>
      </div>

      <div className={`mx-3 mb-3 flex h-11 shrink-0 items-center gap-2 border pl-3 pr-1.5 text-[13px] ${look.composer}`}>
        <Plus className="h-4 w-4 shrink-0 opacity-50" />
        <span className="flex min-w-0 flex-1 items-center overflow-hidden whitespace-nowrap">
          {sent ? (
            <span className="opacity-50">Ask {a.name}</span>
          ) : (
            <motion.span
              initial={{ clipPath: 'inset(0 100% 0 0)' }}
              animate={{ clipPath: 'inset(0 0% 0 0)' }}
              transition={{ duration: 1.2, delay: 0.45, ease: 'linear' }}
            >
              {a.ask}
            </motion.span>
          )}
        </span>
        <span className={`flex h-8 w-8 shrink-0 items-center justify-center text-white ${look.send}`}>
          <ArrowUp className="h-4 w-4" />
        </span>
      </div>
    </div>
  );
}

function CopyAddress() {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  useEffect(() => {
    if (state === 'idle') return;
    const id = window.setTimeout(() => setState('idle'), 2000);
    return () => window.clearTimeout(id);
  }, [state]);
  const copy = () =>
    navigator.clipboard.writeText(MCP_URL).then(
      () => setState('copied'),
      () => setState('failed'),
    );
  return (
    <div className="mt-8 flex h-[50px] max-w-[360px] items-center gap-2 rounded-2xl border border-[#464646] bg-white/[0.04] pl-4 pr-1">
      <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-white/90">{MCP_URL}</code>
      <button
        type="button"
        onClick={copy}
        aria-label="Copy the HypeOn connector address"
        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-white px-3.5 text-[14px] font-medium text-[#121212] transition-colors hover:bg-[#e6e6e6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
      >
        {state === 'copied' ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
        <span aria-live="polite" className="max-sm:sr-only">
          {state === 'copied' ? 'Copied' : state === 'failed' ? 'Copy failed' : 'Copy'}
        </span>
      </button>
    </div>
  );
}

/* Where each window sits in the deck: in front, next in line, then last. */
const DECK = [
  { y: 0, scale: 1, opacity: 1, rotateX: 0, zIndex: 3 },
  { y: -26, scale: 0.94, opacity: 0.55, rotateX: 0, zIndex: 2 },
  { y: -48, scale: 0.88, opacity: 0.28, rotateX: 0, zIndex: 1 },
];

/**
 * Wide bento card: a deck of Claude, ChatGPT and Muse windows, each playing a
 * chat that calls HypeOn. It moves on by itself until someone picks one.
 */
export default function ConnectorsCard() {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { margin: '-15% 0px' });
  const reduce = useReducedMotion();
  const [{ front, beat }, setPlay] = useState({ front: 0, beat: TYPING });
  const [picked, setPicked] = useState(false);

  useEffect(() => {
    if (!inView || reduce || (picked && beat === ANSWER)) return;
    const id = window.setTimeout(
      () =>
        setPlay((p) =>
          p.beat < ANSWER ? { ...p, beat: p.beat + 1 } : { front: (p.front + 1) % ASSISTANTS.length, beat: TYPING },
        ),
      HOLD[beat],
    );
    return () => window.clearTimeout(id);
  }, [inView, reduce, picked, front, beat]);

  return (
    <DarkCard className="grid items-center gap-10 px-4 py-6 min-[400px]:px-6 lg:h-[660px] lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1fr)] lg:py-0 lg:pl-[61px] lg:pr-[45px]">
      {/* the light in the card takes on the front assistant's colour */}
      {ASSISTANTS.map((a, k) => (
        <motion.div
          key={a.name}
          aria-hidden
          initial={false}
          animate={{ opacity: k === front ? 1 : 0 }}
          transition={{ duration: reduce ? 0 : 0.9 }}
          className="pointer-events-none absolute bottom-0 right-0 h-[620px] w-full lg:h-full lg:w-[70%]"
          style={{ background: `radial-gradient(closest-side, ${a.glow}, transparent)` }}
        />
      ))}

      <div className="relative z-10 min-w-0">
        <h3 className="text-[24px] font-normal leading-[32px] text-white md:text-[32px] md:leading-[38.4px]">
          Use HypeOn inside
          <br />
          <Accent>your AI assistant</Accent>
        </h3>
        <p className="mt-3 max-w-[380px] text-[16px] leading-6 text-white/60 md:text-[20px] md:leading-[30px]">
          Ask Claude, ChatGPT or Muse about any brand&apos;s ads. Add this address as a custom connector and sign in.
        </p>
        <CopyAddress />
      </div>

      <div ref={ref} className="relative z-10 min-w-0">
        <div className="flex rounded-2xl border border-white/10 bg-black/40 p-1" role="group" aria-label="Example chats">
          {ASSISTANTS.map(({ name, Icon, tint }, k) => (
            <button
              key={name}
              type="button"
              aria-pressed={k === front}
              onClick={() => {
                setPicked(true);
                setPlay({ front: k, beat: TYPING });
              }}
              className={`relative flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl text-[13px] transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60 sm:gap-2 sm:text-[14px] ${
                k === front ? 'text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              {k === front && (
                <motion.span
                  layoutId="connector-pill"
                  transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-white/[0.14] ring-1 ring-inset ring-white/20"
                />
              )}
              <span className={`relative flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-white sm:h-6 sm:w-6 ${tint}`}>
                <Icon className="h-3 w-3 sm:h-3.5 sm:w-3.5" aria-hidden />
              </span>
              <span className="relative">{name}</span>
            </button>
          ))}
        </div>

        <div className="relative mt-[62px] h-[472px] [perspective:1200px] sm:h-[442px]">
          {ASSISTANTS.map((a, k) => {
            const place = (k - front + ASSISTANTS.length) % ASSISTANTS.length;
            const { zIndex, ...pose } = DECK[place];
            // The window leaving the front tips up and over on its way to the back.
            const leaving = place === ASSISTANTS.length - 1;
            return (
              <motion.div
                key={a.name}
                aria-hidden={place !== 0}
                initial={false}
                animate={leaving && !reduce ? { ...pose, y: [null, -58, pose.y], rotateX: [null, 16, 0] } : pose}
                transition={{ duration: reduce ? 0 : 0.8, ease: EASE }}
                className="absolute inset-0 origin-top"
                style={{ zIndex }}
              >
                <ChatWindow a={a} beat={place !== 0 ? TYPING : reduce ? ANSWER : beat} />
              </motion.div>
            );
          })}
        </div>
        <p className="mt-3 text-center text-[12px] text-white/60">Example chats with fictional brands</p>
      </div>
    </DarkCard>
  );
}
