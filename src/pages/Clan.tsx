import { useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

import { Navbar } from '@/components/home/Navbar';
import { CommunitySection } from '@/components/home/CommunitySection';
import { Footer } from '@/components/home/Footer';
import { HudBar } from '@/components/home/HudBar';

const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? 'https://api.skylinesport.in').replace(/\/$/, '');

/** Public clan shape from GET /clans/by-tag/:tag (snake_case on the wire). */
type PublicClan = {
  id: string;
  name: string;
  tag: string;
  emblem: string;
  game: string;
  style: 'BALANCED' | 'COMPETITIVE' | 'CASUAL';
  join_type: 'OPEN' | 'APPROVAL' | 'INVITE';
  level: number;
  xp: number;
  xp_to_next: number;
  motto?: string | null;
  language?: string | null;
  member_count: number;
  max_members: number;
  created_at: string;
};

// The clan emblems are the same shield artwork the app ships (public/clan-emblems/
// <id>.png). We render the real badge so the web page matches what a leader picked
// in the app. An emoji only stands in for an id the site has no art for.
const EMBLEM_IDS = ['phoenix', 'wolf', 'lion', 'dragon', 'cobra', 'eagle'] as const;
const EMBLEM_GLYPH: Record<string, string> = {
  phoenix: '🔥', wolf: '🐺', lion: '🦁', dragon: '🐉', cobra: '🐍', eagle: '🦅',
};
const glyphFor = (emblem: string) => EMBLEM_GLYPH[emblem] ?? '🛡️';
const emblemArt = (emblem: string) =>
  (EMBLEM_IDS as readonly string[]).includes(emblem) ? `/clan-emblems/${emblem}.png` : null;

const GAME_LABEL: Record<string, string> = { BGMI: 'BGMI', FREE_FIRE: 'Free Fire', COD: 'COD', FORTNITE: 'Fortnite' };
const gameLabel = (g: string) => GAME_LABEL[g] ?? g;
const titleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
const JOIN_LABEL: Record<PublicClan['join_type'], string> = {
  OPEN: 'Open to join', APPROVAL: 'Join by approval', INVITE: 'Invite only',
};

async function fetchClan(tag: string): Promise<PublicClan> {
  const res = await fetch(`${API_URL}/clans/by-tag/${encodeURIComponent(tag)}`);
  if (res.status === 404) throw new Error('not_found');
  if (!res.ok) throw new Error('failed');
  return res.json();
}

/**
 * Public clan page at /clan/:tag — the human landing for a shared clan link
 * (crawlers get server-rendered OG tags from the edge middleware instead). Shows
 * the clan's emblem, level and stats, then points visitors to the app to join.
 */
export default function Clan() {
  const { tag = '' } = useParams<{ tag: string }>();
  const { data: clan, isLoading, isError, error } = useQuery({
    queryKey: ['clan', tag.toUpperCase()],
    queryFn: () => fetchClan(tag),
    retry: (count, e) => (e as Error).message !== 'not_found' && count < 2,
  });

  // Keep the human-visible tab title in step (crawlers use the OG function).
  useEffect(() => {
    if (clan) document.title = `[${clan.tag}] ${clan.name} — SkyLinEsport`;
    return () => {
      document.title = 'Skylinesport — Free BGMI, Free Fire, COD & Fortnite Tournaments';
    };
  }, [clan]);

  const notFound = isError && (error as Error).message === 'not_found';

  return (
    <div className="min-h-screen bg-background pb-8">
      <Navbar />

      <main className="mx-auto w-full max-w-3xl px-4 pt-28 sm:pt-32">
        <Link
          to="/"
          className="mb-8 inline-flex items-center gap-2 font-term text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>

        {isLoading ? (
          <ClanSkeleton />
        ) : notFound ? (
          <ClanMissing tag={tag} />
        ) : isError || !clan ? (
          <ClanError />
        ) : (
          <ClanDetail clan={clan} />
        )}
      </main>

      {/* The "join" CTA: this page can't enroll anyone — point them to the app. */}
      {!isLoading && !notFound && !isError ? <CommunitySection /> : null}
      <Footer />
      <HudBar />
    </div>
  );
}

function ClanDetail({ clan }: { clan: PublicClan }) {
  const pct = clan.xp_to_next > 0 ? Math.min(100, Math.round((clan.xp / clan.xp_to_next) * 100)) : 0;
  const facts = [
    gameLabel(clan.game),
    titleCase(clan.style),
    JOIN_LABEL[clan.join_type],
    clan.language || undefined,
  ].filter(Boolean) as string[];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="glass-card-elevated p-8 sm:p-10">
      <p className="font-term text-xs uppercase tracking-[0.3em] text-primary">// Clan</p>

      <div className="mt-5 flex items-center gap-5">
        <div
          className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border text-4xl"
          style={{
            borderColor: 'hsl(79 86% 59% / 0.4)',
            backgroundColor: emblemArt(clan.emblem) ? 'hsl(0 0% 0%)' : 'hsl(79 86% 59% / 0.1)',
            boxShadow: 'var(--shadow-gold)',
          }}
          aria-hidden
        >
          {emblemArt(clan.emblem) ? (
            <img
              src={emblemArt(clan.emblem) as string}
              alt=""
              className="h-full w-full object-contain"
              loading="lazy"
            />
          ) : (
            glyphFor(clan.emblem)
          )}
        </div>
        <div className="min-w-0">
          <h1 className="truncate font-display text-3xl font-bold uppercase tracking-tight md:text-4xl">{clan.name}</h1>
          <p className="gold-text font-term text-lg font-bold tracking-widest">[{clan.tag}]</p>
        </div>
      </div>

      {/* Level + XP bar */}
      <div className="mt-8">
        <div className="flex items-end justify-between">
          <span className="font-display text-lg font-bold">Level {clan.level}</span>
          <span className="font-term text-xs uppercase tracking-widest text-muted-foreground">
            {clan.xp.toLocaleString()} / {clan.xp_to_next.toLocaleString()} XP
          </span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full rounded-full bg-primary"
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Members */}
      <div className="mt-8 flex items-baseline gap-2">
        <span className="font-display text-2xl font-bold">{clan.member_count.toLocaleString()}</span>
        <span className="font-term text-xs uppercase tracking-widest text-muted-foreground">
          / {clan.max_members} members
        </span>
      </div>

      {clan.motto ? (
        <p
          className="mt-6 border-l-2 pl-4 text-[15px] italic leading-relaxed text-foreground/90"
          style={{ borderColor: 'hsl(79 86% 59% / 0.5)' }}
        >
          “{clan.motto}”
        </p>
      ) : null}

      {/* Facts */}
      <div className="mt-8 flex flex-wrap gap-2">
        {facts.map((f) => (
          <span
            key={f}
            className="rounded-full border border-border px-3 py-1 font-term text-xs uppercase tracking-wider text-foreground/80"
          >
            {f}
          </span>
        ))}
      </div>

      <p className="mt-8 font-term text-xs uppercase tracking-widest text-muted-foreground">
        Get the app below to find <span className="text-primary">[{clan.tag}]</span> and run with them.
      </p>
    </motion.div>
  );
}

function ClanSkeleton() {
  return (
    <div className="glass-card-elevated animate-pulse p-8 sm:p-10">
      <div className="h-3 w-16 rounded bg-white/10" />
      <div className="mt-5 flex items-center gap-5">
        <div className="h-20 w-20 rounded-2xl bg-white/10" />
        <div className="space-y-2">
          <div className="h-7 w-48 rounded bg-white/10" />
          <div className="h-4 w-20 rounded bg-white/10" />
        </div>
      </div>
      <div className="mt-8 h-2.5 w-full rounded-full bg-white/10" />
    </div>
  );
}

function ClanMissing({ tag }: { tag: string }) {
  return (
    <div className="glass-card-elevated p-8 text-center sm:p-10">
      <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-white/5 text-3xl">
        🛡️
      </div>
      <h1 className="font-display text-2xl font-bold uppercase tracking-tight">Clan not found</h1>
      <p className="mt-3 text-[15px] text-muted-foreground">
        No clan with the tag <span className="gold-text font-term font-bold">[{tag.toUpperCase()}]</span> — it may have
        changed its tag or disbanded.
      </p>
      <Link
        to="/download"
        className="mt-7 inline-block rounded-full bg-primary px-6 py-3 font-term text-sm font-bold uppercase tracking-widest text-primary-foreground transition-opacity hover:opacity-90"
      >
        Get the app
      </Link>
    </div>
  );
}

function ClanError() {
  return (
    <div className="glass-card-elevated p-8 text-center sm:p-10">
      <h1 className="font-display text-2xl font-bold uppercase tracking-tight">Couldn’t load this clan</h1>
      <p className="mt-3 text-[15px] text-muted-foreground">Please try again in a moment.</p>
    </div>
  );
}
