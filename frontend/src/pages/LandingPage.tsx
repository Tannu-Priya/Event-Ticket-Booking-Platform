import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import gsap from 'gsap';
import {
  ArrowRight,
  Compass,
  Cpu,
  Drama,
  Layers,
  Music,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trophy,
  Wrench,
  Zap,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { HolographicTicket3D } from '../components/three/HolographicTicket3D';
import { MagneticButton } from '../components/ui/MagneticButton';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { EventItem } from '../types';
import { EVENT_CATEGORIES } from '../utils/eventPresentation';

const CATEGORY_ICONS: Record<string, typeof Music> = {
  concert: Music,
  conference: Cpu,
  sports: Trophy,
  theatre: Drama,
  entertainment: Sparkles,
  workshops: Wrench,
};

export function LandingPage() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const heroRef = useRef<HTMLDivElement>(null);

  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const [liveEvents, setLiveEvents] = useState<EventItem[]>([]);

  useEffect(() => {
    if (token) {
      api
        .getEvents()
        .then((data) => setLiveEvents(data.slice(0, 3)))
        .catch(() => setLiveEvents([]));
    } else {
      setLiveEvents([]);
    }
  }, [token]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-stagger',
        { y: 24, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.75, stagger: 0.1, ease: 'power3.out' }
      );
    }, heroRef);
    return () => ctx.revert();
  }, []);

  const handleParallax = (e: React.MouseEvent<HTMLElement>) => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) return;
    const x = (e.clientX / window.innerWidth - 0.5) * 20;
    const y = (e.clientY / window.innerHeight - 0.5) * 20;
    setMouseOffset({ x, y });
  };

  return (
    <div ref={heroRef} onMouseMove={handleParallax} className="relative overflow-hidden">
      {/* Atmospheric glows & grid */}
      <div className="bg-grid-atmospheric pointer-events-none absolute inset-0 opacity-40" />
      <div className="pointer-events-none absolute -top-40 left-1/4 h-[520px] w-[520px] rounded-full bg-violet-600/20 blur-[130px]" />
      <div className="pointer-events-none absolute right-0 top-1/3 h-[420px] w-[420px] rounded-full bg-cyan-500/15 blur-[130px]" />

      {/* HERO SECTION */}
      <section className="relative mx-auto flex min-h-[calc(100vh-5rem)] max-w-7xl flex-col justify-center px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
          {/* Left Typography & CTAs */}
          <div className="lg:col-span-6">
            <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-violet-400/25 bg-violet-500/10 px-3.5 py-1.5 text-xs font-medium text-violet-200">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              <span>Next-Generation Live Experience Platform</span>
            </div>

            <h1 className="hero-stagger mt-6 font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Experience Events{' '}
              <span className="text-gradient-electric">Beyond Imagination.</span>
            </h1>

            <p className="hero-stagger mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Discover extraordinary events. Book unforgettable experiences. Step inside live
              concerts, tech summits, sports arenas, and grand theatre with instant seat
              reservations.
            </p>

            <div className="hero-stagger mt-8 flex flex-wrap items-center gap-4">
              <MagneticButton
                onClick={() => navigate('/events')}
                className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-600 via-purple-600 to-cyan-500 px-7 py-3.5 text-sm font-semibold text-white shadow-xl shadow-violet-600/30 hover:brightness-110"
              >
                <Compass className="h-4 w-4" />
                <span>Explore Events</span>
                <ArrowRight className="h-4 w-4" />
              </MagneticButton>

              <a
                href="#how-it-works"
                className="glass-panel inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-cyan-400/40 hover:text-white"
              >
                <span>How It Works</span>
              </a>
            </div>

            <div className="hero-stagger mt-10 flex flex-wrap gap-6 border-t border-white/10 pt-6 text-sm">
              <div>
                <p className="font-display text-2xl font-bold text-white">Real-Time</p>
                <p className="text-xs text-slate-400">Atomic seat locking</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-cyan-300">JWT Secured</p>
                <p className="text-xs text-slate-400">Role-guarded booking engine</p>
              </div>
              <div>
                <p className="font-display text-2xl font-bold text-violet-300">Instant</p>
                <p className="text-xs text-slate-400">Pre-event cancellation & refunds</p>
              </div>
            </div>
          </div>

          {/* Right 3D Holographic Ticket & Parallax Floating Cards */}
          <div className="relative lg:col-span-6">
            <div className="relative">
              <HolographicTicket3D />

              {/* Surrounding Floating Glass Event Cards */}
              <div
                style={{
                  transform: `translate3d(${mouseOffset.x * 0.6}px, ${mouseOffset.y * 0.6}px, 0)`,
                }}
                className="glass-card pointer-events-none absolute -left-4 -top-4 hidden rounded-2xl p-3.5 shadow-2xl transition-transform duration-200 sm:block"
              >
                <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-300">
                  CON-2026-01
                </p>
                <p className="mt-0.5 text-xs font-semibold text-white">Neon Skyline Night</p>
                <p className="text-[11px] text-slate-400">Grand Arena • $45.00</p>
              </div>

              <div
                style={{
                  transform: `translate3d(${mouseOffset.x * -0.5}px, ${mouseOffset.y * -0.5}px, 0)`,
                }}
                className="glass-card pointer-events-none absolute -right-2 bottom-6 hidden rounded-2xl p-3.5 shadow-2xl transition-transform duration-200 sm:block"
              >
                <p className="font-mono text-[10px] uppercase tracking-wider text-violet-300">
                  TECH-2026-02
                </p>
                <p className="mt-0.5 text-xs font-semibold text-white">Craftsmanship Summit</p>
                <p className="text-[11px] text-emerald-300">Live Seats Available</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* POPULAR CATEGORIES SECTION */}
      <section id="categories" className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300">
              Curated Worlds
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
              Popular Categories
            </h2>
          </div>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-violet-300 hover:text-cyan-300"
          >
            <span>Browse all upcoming events</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {EVENT_CATEGORIES.map((cat, idx) => {
            const Icon = CATEGORY_ICONS[cat.key] || Sparkles;
            return (
              <motion.div
                key={cat.key}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
              >
                <Link
                  to={`/events?category=${cat.key}`}
                  className="glass-card group flex h-full flex-col justify-between rounded-3xl p-6 transition duration-300 hover:-translate-y-1 hover:border-violet-400/40 hover:shadow-2xl hover:shadow-violet-600/15"
                >
                  <div>
                    <div
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${cat.glowGradient} ring-1 ring-white/10`}
                    >
                      <Icon className="h-5 w-5 text-white" />
                    </div>
                    <h3 className="mt-4 font-display text-xl font-bold text-white">{cat.label}</h3>
                    <p className="mt-2 text-sm text-slate-400">{cat.tagline}</p>
                  </div>

                  <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-300 transition group-hover:translate-x-1">
                    <span>Explore {cat.shortLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* LIVE API PREVIEW / CTA SECTION */}
      <section className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="glass-panel rounded-3xl p-6 sm:p-10">
          {user && liveEvents.length > 0 ? (
            <div>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-xs uppercase tracking-widest text-emerald-300">
                    Live Inventory Connected
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-white">
                    Upcoming Experiences Ready to Book
                  </h2>
                </div>
                <Link
                  to="/events"
                  className="rounded-full bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-violet-500"
                >
                  Open Event Discovery
                </Link>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {liveEvents.map((evt) => (
                  <Link
                    key={evt.id}
                    to={`/events/${evt.id}`}
                    className="glass-card rounded-2xl p-5 transition hover:border-cyan-400/40"
                  >
                    <p className="font-mono text-xs text-cyan-300">{evt.eventCode}</p>
                    <h3 className="mt-1 font-display text-lg font-bold text-white">{evt.name}</h3>
                    <p className="mt-1 text-xs text-slate-400">{evt.venue}</p>
                    <div className="mt-4 flex items-center justify-between text-sm">
                      <span className="font-semibold text-white">${evt.ticketPrice.toFixed(2)}</span>
                      <span className="text-emerald-300">{evt.seatsAvailable} seats left</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-violet-300">
                  Protected Real-Time Inventory
                </p>
                <h2 className="mt-2 font-display text-2xl font-bold text-white sm:text-3xl">
                  Ready to reserve your front-row seats?
                </h2>
                <p className="mt-2 max-w-xl text-sm text-slate-300">
                  Sign in or create an account to browse live events, filter by venue or price,
                  and book tickets backed by atomic seat reservations.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  to="/login"
                  className="rounded-full bg-gradient-to-r from-violet-600 to-cyan-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 hover:brightness-110"
                >
                  Sign In to Book
                </Link>
                <Link
                  to="/register"
                  className="rounded-full border border-white/15 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
                >
                  Create Account
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section id="how-it-works" className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="mb-10 text-center">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-violet-300">
            Seamless Flow
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-white sm:text-4xl">
            How EVENTRA Works
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              step: '01',
              icon: Layers,
              title: 'Discover & Filter Live Events',
              desc: 'Search upcoming concerts, conferences, sports, and theatre by venue, category, date window, or price range.',
            },
            {
              step: '02',
              icon: Zap,
              title: 'Atomic Ticket Reservation',
              desc: 'Choose your exact seat count with live price calculation. Database transactions prevent overbooking automatically.',
            },
            {
              step: '03',
              icon: ShieldCheck,
              title: 'Digital Pass & Flexible Cancel',
              desc: 'Access your confirmed passes in My Bookings anytime and cancel before showtime to restore seats immediately.',
            },
          ].map((item, idx) => (
            <motion.div
              key={item.step}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className="glass-card rounded-3xl p-7"
            >
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-500/15 ring-1 ring-violet-400/30">
                  <item.icon className="h-5 w-5 text-cyan-300" />
                </div>
                <span className="font-mono text-sm font-semibold text-slate-500">{item.step}</span>
              </div>
              <h3 className="mt-5 font-display text-xl font-bold text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2 text-slate-300">
            <Ticket className="h-4 w-4 text-violet-400" />
            <span className="font-display font-semibold tracking-widest">EVENTRA</span>
          </div>
          <p>Built with React, Three.js, Framer Motion, Tailwind CSS, Express & SQLite.</p>
        </div>
      </footer>
    </div>
  );
}
