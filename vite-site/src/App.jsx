import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import {
  ArrowUpRight,
  ChartNoAxesColumn,
  Check,
  ChevronRight,
  Database,
  Menu,
  Navigation,
  Pause,
  Play,
  Volume2,
  VolumeX,
  Workflow,
  X,
} from "lucide-react";

import {
  faLinkedinIn,
  faXTwitter,
  faYoutube,
} from "@fortawesome/free-brands-svg-icons";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons";

const ProfessionPhysics = lazy(() => import("./ProfessionPhysics"));
const EditorialCollage = lazy(() => import("./EditorialCollage"));
const LivingMosaic = lazy(() => import("./LivingMosaic"));
const Blueprint = lazy(() => import("./Blueprint"));

const FONT_LOADERS = {
  inter: () => import("@fontsource-variable/inter/opsz.css"),
  "inter-display": () => import("@fontsource-variable/inter/opsz.css"),
  geist: () => import("@fontsource-variable/geist/wght.css"),
  lora: () => import("@fontsource-variable/lora"),
  petrona: () => import("@fontsource-variable/petrona"),
  "eb-garamond": () => import("@fontsource-variable/eb-garamond"),
  "zilla-slab": () => import("@fontsource/zilla-slab"),
  cambo: () => import("@fontsource/cambo"),
  "goudy-bookletter": () => import("@fontsource/goudy-bookletter-1911"),
  karma: () => import("@fontsource/karma"),
  "crimson-pro": () => import("@fontsource-variable/crimson-pro"),
  spectral: () => import("@fontsource/spectral"),
};

/* Lucide ships no brand icons, so the marks come from Font Awesome's brand set
   (CC-BY-4.0). Each carries its own viewBox, hence the per-icon width/height.
   Brand marks are solid by nature - an outlined X or LinkedIn would misstate
   the logo - so the envelope is Font Awesome's solid one too, keeping the whole
   row one weight from one set. */
function BrandGlyph({ icon }) {
  const [w, h, , , path] = icon.icon;
  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden="true"
      fill="currentColor"
      stroke="none"
    >
      <path d={path} />
    </svg>
  );
}

/* Live destinations. Every other link composes as `${MERCOR}${path}`, so these
   three constants are the only place a URL is written. Verified against the
   pages recorded in SOURCES.md - no invented paths. */
const MERCOR = "https://www.mercor.com";
const WORK = "https://www.mercor.com/experts/";
const CONTACT = "https://www.mercor.com/partner/";
const SECURITY = "https://trust.mercor.com/";
const LOGIN = "https://www.mercor.com/";

gsap.registerPlugin(ScrollTrigger, SplitText);

function ThemeController() {
  useEffect(() => {
    const root = document.documentElement;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let isTransitioning = false;

    const applyTheme = (theme) => {
      root.dataset.theme = theme;
      root.style.colorScheme = theme;
      themeColor?.setAttribute("content", theme === "dark" ? "#0d0d0d" : "#f9fafb");
      try {
        localStorage.setItem("mercor-theme", theme);
      } catch {
        // The keyboard toggle still works when storage is unavailable.
      }
    };

    const transitionTheme = (theme) => {
      if (isTransitioning || root.dataset.theme === theme) return;

      if (reduceMotion.matches) {
        applyTheme(theme);
        return;
      }

      isTransitioning = true;

      if (typeof document.startViewTransition === "function") {
        const transition = document.startViewTransition(() => applyTheme(theme));
        transition.finished.finally(() => {
          isTransitioning = false;
        });
        return;
      }

      gsap
        .timeline({
          onComplete: () => {
            isTransitioning = false;
          },
        })
        .to(document.body, {
          opacity: 0.9,
          duration: 0.18,
          ease: "power1.inOut",
        })
        .add(() => applyTheme(theme))
        .to(document.body, {
          opacity: 1,
          duration: 0.34,
          ease: "power1.out",
        });
    };

    const onKeyDown = (event) => {
      const target = event.target;
      const isEditing =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

      if (
        event.key.toLowerCase() !== "d" ||
        event.repeat ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isEditing
      )
        return;

      transitionTheme(root.dataset.theme === "dark" ? "light" : "dark");
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      gsap.killTweensOf(document.body);
      gsap.set(document.body, { clearProps: "opacity" });
    };
  }, []);

  return null;
}

function RevealAnimations() {
  useLayoutEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const splits = [];
    const metricFinals = [];
    const context = gsap.context(() => {
      const heroHeading = document.querySelector(".home-hero-heading");

      if (heroHeading) {
        splits.push(
          SplitText.create(heroHeading, {
            type: "lines",
            mask: "lines",
            autoSplit: true,
            onSplit(self) {
              return gsap.from(self.lines, {
                yPercent: 105,
                autoAlpha: 0,
                duration: 0.65,
                stagger: 0.08,
                delay: 0.08,
                ease: "power3.out",
              });
            },
          }),
        );
      }

      gsap.from(".home-hero-supporting > *", {
        y: 16,
        autoAlpha: 0,
        duration: 0.5,
        stagger: 0.08,
        delay: 0.12,
        ease: "power2.out",
      });

      gsap.from(".home-hero-card", {
        y: 20,
        autoAlpha: 0,
        duration: 0.5,
        stagger: 0.065,
        delay: 0.16,
        ease: "power2.out",
      });

      document
        .querySelectorAll(".experts-lede > h2, .section-heading")
        .forEach((heading) => {
          splits.push(
            SplitText.create(heading, {
              type: "lines",
              mask: "lines",
              autoSplit: true,
              onSplit(self) {
                return gsap.from(self.lines, {
                  yPercent: 100,
                  autoAlpha: 0,
                  duration: 0.82,
                  stagger: 0.065,
                  ease: "power3.out",
                  scrollTrigger: {
                    trigger: heading,
                    start: "top 86%",
                    once: true,
                  },
                });
              },
            }),
          );
        });

      // Section rules draw in from the left as each section enters. The tween
      // drives --rule-scale, which the ::before hairline reads; GSAP cannot
      // touch a pseudo-element directly, and a border cannot be scaled at all.
      document
        .querySelectorAll(
          ".expert-stories, .experts-overview, .apex-overview, .enterprise-overview, .blog-overview, .press-overview, .get-started, .site-footer",
        )
        .forEach((section) => {
          gsap.fromTo(
            section,
            { "--rule-scale": 0 },
            {
              "--rule-scale": 1,
              duration: 0.9,
              ease: "power2.inOut",
              scrollTrigger: {
                trigger: section,
                start: "top 92%",
                once: true,
              },
            },
          );
        });

      const revealGroups = [
        [".experts-intro-row", ".experts-overview-intro, .eyebrow"],
        // The video and the roles list share a row, so they reveal together -
        // animating one and not the other reads as a glitch.
        [".experts-showcase-row", ".experts-video, .latest-roles"],
        [".apex-grid", ".apex-board"],
        [".enterprise-grid", ".enterprise-track"],
        [".blog-grid", ".blog-card"],
        [".footer-columns", ".footer-column"],
      ];

      revealGroups.forEach(([triggerSelector, itemSelector]) => {
        const trigger = document.querySelector(triggerSelector);
        if (!trigger) return;

        gsap.from(trigger.querySelectorAll(itemSelector), {
          y: 18,
          autoAlpha: 0,
          duration: 0.68,
          stagger: 0.06,
          ease: "power2.out",
          scrollTrigger: {
            trigger,
            start: "top 88%",
            once: true,
          },
        });
      });

      // The bars carry the section's numbers, so they draw in from the left
      // rather than arriving at full length. Per board, not per grid, so each
      // one runs its own stagger as it comes into view; scaleX rather than
      // width so the growth never triggers layout.
      document.querySelectorAll(".apex-board").forEach((board) => {
        const fills = board.querySelectorAll(".apex-bar > i");
        if (!fills.length) return;

        gsap.from(fills, {
          scaleX: 0,
          duration: 0.85,
          stagger: 0.09,
          // Trails the board's own fade by a beat, so the bars read as
          // filling in after the row lands rather than with it.
          delay: 0.18,
          ease: "power2.out",
          scrollTrigger: {
            trigger: board,
            start: "top 88%",
            once: true,
          },
        });
      });

      document
        .querySelectorAll(".stat-value, .expert-proof-value")
        .forEach((metric, index) => {
          // Read the pristine value, never whatever a previous run left behind:
          // the counter rewrites textContent, so re-reading the DOM after a
          // remount latches onto "$0/hr" and then animates to zero.
          const finalText =
            metric.dataset.metricFinal ?? metric.textContent.trim();
          metric.dataset.metricFinal = finalText;
          const parts = finalText.match(/^([^\d]*)([\d,.]+)(.*)$/);
          if (!parts) return;

          const [, prefix, numericText, suffix] = parts;
          const targetValue = Number(numericText.replaceAll(",", ""));
          if (!Number.isFinite(targetValue)) return;

          metricFinals.push([metric, finalText]);
          const counter = { value: 0 };
          const timeline = gsap.timeline({
            delay: index * 0.055,
            scrollTrigger: {
              trigger: metric,
              start: "top 88%",
              once: true,
            },
          });

          timeline
            .fromTo(
              metric,
              {
                y: 18,
                autoAlpha: 0,
                clipPath: "inset(0 0 100% 0)",
              },
              {
                y: 0,
                autoAlpha: 1,
                clipPath: "inset(0 0 0% 0)",
                duration: 0.72,
                ease: "power3.out",
              },
              0,
            )
            .to(
              counter,
              {
                value: targetValue,
                duration: 1.05,
                ease: "power2.out",
                onUpdate() {
                  metric.textContent = `${prefix}${Math.round(counter.value)}${suffix}`;
                },
                onComplete() {
                  metric.textContent = finalText;
                },
              },
              0,
            );
        });

      [
        [".apex-overview", ".apex-lede-support"],
        [".enterprise-overview", ".apex-lede-support"],
        [".blog-overview", ".blog-heading-support"],
      ].forEach(([triggerSelector, itemSelector]) => {
        const trigger = document.querySelector(triggerSelector);
        const item = trigger?.querySelector(itemSelector);
        if (!trigger || !item) return;

        gsap.from(item, {
          y: 16,
          autoAlpha: 0,
          duration: 0.68,
          ease: "power2.out",
          scrollTrigger: {
            trigger,
            start: "top 84%",
            once: true,
          },
        });
      });
    });

    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      splits.forEach((split) => split.revert());
      // revert() rewinds the counter tween to 0 and fires its onUpdate, so the
      // text has to be restored after it rather than before.
      context.revert();
      metricFinals.forEach(([metric, finalText]) => {
        metric.textContent = finalText;
      });
    };
  }, []);

  return null;
}

function SmoothScroll() {
  useEffect(() => {
    const lenis = new Lenis({
      anchors: true,
      autoRaf: true,
      lerp: 0.085,
      smoothWheel: true,
      stopInertiaOnNavigate: true,
      syncTouch: false,
    });

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    // Arriving at the last pixel under momentum reverses part of that momentum
    // instead of dead-stopping, then a damped spring pulls the page back down
    // onto the end - a collision with a wall, not a rubber band. It is the
    // scroll position that moves, so nothing beyond the end of the page is ever
    // exposed and the footer stays put against the viewport edge.
    const RESTITUTION = 0.42; // share of impact speed sent back up
    const STIFFNESS = 0.12; // pull back toward the end, per frame
    const DAMPING = 0.84; // energy kept per frame
    const MIN_IMPACT = 4; // gentle arrivals just stop, they do not bounce
    const MAX_IMPACT = 130; // a very fast flick bounces no harder than this
    const IDLE_BAND = 40; // px from the end inside which a run cannot be reset

    let bouncing = false;
    let frame = 0;
    let peakSpeed = 0;

    const endBounce = (limit) => {
      cancelAnimationFrame(frame);
      bouncing = false;
      window.scrollTo(0, limit);
      lenis.start();
    };

    const bounce = (limit, impact) => {
      bouncing = true;
      // Lenis is parked while the spring drives the scroll, so the two are
      // never writing a scroll position in the same frame.
      lenis.stop();

      let pos = limit;
      let velocity = -Math.min(impact, MAX_IMPACT) * RESTITUTION;

      const step = () => {
        velocity = (velocity + (limit - pos) * STIFFNESS) * DAMPING;
        pos = Math.min(pos + velocity, limit);

        if (Math.abs(velocity) < 0.1 && limit - pos < 0.5) {
          endBounce(limit);
          return;
        }

        window.scrollTo(0, pos);
        frame = requestAnimationFrame(step);
      };

      frame = requestAnimationFrame(step);
    };

    // Only an upward flick takes control back. Aborting on any wheel event at
    // all would kill the bounce instantly, because a trackpad keeps emitting
    // momentum wheel events for a while after the fingers lift - the very
    // flick that caused the collision would cancel it on the next frame.
    const onWheel = (event) => {
      if (bouncing && event.deltaY < 0) endBounce(lenis.limit);
    };

    const onScroll = ({ scroll, limit, velocity }) => {
      if (reduceMotion || bouncing) return;

      // Lenis eases into its target, so by the time the page is against the
      // end it is crawling - roughly 0.1px a frame, no matter how hard the
      // flick was. The impact is therefore the fastest the page travelled on
      // the way in, held for the whole run rather than for a fixed window:
      // easing in from a hard flick takes about 1.3s, so a timed memory
      // expires mid-approach and keeps downgrading the peak to the current
      // crawl, which is why nothing ever bounced.
      const remaining = limit - scroll;
      if (remaining > IDLE_BAND && velocity < 0.4) peakSpeed = 0;
      if (velocity > peakSpeed) peakSpeed = velocity;

      if (remaining <= 1 && peakSpeed > MIN_IMPACT) {
        const impact = peakSpeed;
        peakSpeed = 0;
        bounce(limit, impact);
      }
    };

    lenis.on("scroll", onScroll);
    window.addEventListener("wheel", onWheel, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("wheel", onWheel);
      lenis.off("scroll", onScroll);
      lenis.destroy();
    };
  }, []);

  return null;
}

const HEADER_TABS = [
  {
    label: "Research",
    href: `${MERCOR}/apex/`,
    links: [
      ["APEX Benchmarks", `${MERCOR}/apex/`],
      ["APEX-Agents", `${MERCOR}/apex/apex-agents-leaderboard/`],
      ["APEX-Accounting", `${MERCOR}/apex/apex-accounting-leaderboard/`],
      ["APEX-SWE", `${MERCOR}/apex/apex-swe-leaderboard/`],
      ["Off-the-shelf data", `${MERCOR}/apex/off-the-shelf-data/`],
    ],
  },
  {
    label: "Enterprise",
    href: `${MERCOR}/enterprise/`,
    links: [
      ["Enterprise AI", `${MERCOR}/enterprise/`],
      ["Human data", `${MERCOR}/enterprise-evals/`],
      ["Data monetization", `${MERCOR}/data/`],
      ["Contact sales", CONTACT],
    ],
  },
  {
    label: "Experts",
    href: `${MERCOR}/experts/`,
    links: [
      ["Find work", `${MERCOR}/experts/`],
      ["Explore listings", WORK],
      ["Help center", "#top"],
      ["Resources", `${MERCOR}/resources/`],
      ["Stories", `${MERCOR}/stories/`],
    ],
  },
  {
    label: "Company",
    href: `${MERCOR}/mission/`,
    links: [
      ["Mission", `${MERCOR}/mission/`],
      ["Careers", `${MERCOR}/careers/`],
      ["Security", SECURITY],
      ["Newsroom", `${MERCOR}/newsroom/`],
      ["Blog", `${MERCOR}/blog/`],
    ],
  },
];

const FONT_OPTIONS = [
  { key: "sf-pro", label: "SF Pro" },
  { key: "suisse", label: "Suisse Intl" },
  { key: "aktiv-grotesk", label: "Aktiv Grotesk" },
  { key: "amiamie", label: "Amiamie" },
  { key: "apfel-grotezk", label: "Apfel Grotezk" },
  { key: "supreme", label: "Supreme" },
  { key: "inter", label: "Inter" },
  { key: "inter-display", label: "Inter Display" },
  { key: "geist", label: "Geist" },
  // Serifs. Only Lora is bundled; the rest resolve from the viewer's own
  // installed copies and fall back to a generic serif when absent - see
  // SOURCES.md for why each one is or is not shipped.
  { key: "mackinac", label: "Mackinac" },
  { key: "gelica", label: "Gelica" },
  { key: "lora", label: "Lora" },
  { key: "romie", label: "Romie" },
  { key: "american-typewriter", label: "American Typewriter" },
  { key: "loretta", label: "Loretta" },
  { key: "louize", label: "Louize" },
  { key: "baskerville", label: "Baskerville" },
  { key: "petrona", label: "Petrona" },
  { key: "remark", label: "Remark" },
  { key: "paragon", label: "Paragon" },
  { key: "meta-old-french", label: "Meta Old French" },
  { key: "superior-serif", label: "Superior Serif" },
  { key: "zilla-slab", label: "Zilla Slab" },
  { key: "spectral", label: "Spectral" },
  { key: "junicode", label: "Junicode" },
  { key: "eb-garamond", label: "EB Garamond" },
  { key: "cambo", label: "Cambo" },
  { key: "goudy-bookletter", label: "Goudy Bookletter" },
  { key: "recoleta", label: "Recoleta" },
  { key: "gambarino", label: "Gambarino" },
  { key: "karma", label: "Karma" },
  { key: "crimson-pro", label: "Crimson Pro" },
  { key: "lastik", label: "Lastik" },
  { key: "cooper-bt", label: "Cooper BT" },
  { key: "mondia-light", label: "Mondia Light" },
  { key: "verona-serial-light", label: "Verona Serial Light" },
];

function FontSwitcher() {
  const [isVisible, setIsVisible] = useState(false);
  const dismissTimer = useRef(null);
  const [activeFont, setActiveFont] = useState(() => {
    if (typeof window === "undefined") return 0;
    try {
      const saved = window.localStorage.getItem("mercor-typeface");
      const savedIndex = FONT_OPTIONS.findIndex(({ key }) => key === saved);
      return savedIndex >= 0 ? savedIndex : 0;
    } catch {
      return 0;
    }
  });

  const cycleFont = () => {
    setIsVisible(true);
    setActiveFont((current) => (current + 1) % FONT_OPTIONS.length);
    window.clearTimeout(dismissTimer.current);
    dismissTimer.current = window.setTimeout(() => {
      setIsVisible(false);
    }, 2200);
  };

  useEffect(
    () => () => {
      window.clearTimeout(dismissTimer.current);
    },
    [],
  );

  useEffect(() => {
    const selected = FONT_OPTIONS[activeFont];
    let cancelled = false;
    const applyTypeface = async () => {
      try {
        await FONT_LOADERS[selected.key]?.();
      } catch {
        // Keep the existing face if an optional font cannot be downloaded.
        return;
      }
      if (!cancelled) document.documentElement.dataset.typeface = selected.key;
    };
    applyTypeface();
    try {
      window.localStorage.setItem("mercor-typeface", selected.key);
    } catch {
      // The switcher still works when storage is unavailable.
    }
    return () => {
      cancelled = true;
    };
  }, [activeFont]);

  useEffect(() => {
    const onKeyDown = (event) => {
      const target = event.target;
      const isEditing =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

      if (
        event.key.toLowerCase() === "f" &&
        !event.repeat &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey &&
        !isEditing
      ) {
        event.preventDefault();
        cycleFont();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const current = FONT_OPTIONS[activeFont];

  return (
    <div
      className={`font-switcher${isVisible ? " is-visible" : ""}`}
      aria-hidden={!isVisible}
    >
      <button
        type="button"
        onClick={cycleFont}
        aria-label={`Current font: ${current.label}. Activate or press F to use the next font.`}
        title="Press F to cycle fonts"
      >
        F
      </button>
      <span className="font-switcher-name" aria-live="polite">
        {current.label}
      </span>
      <span className="font-switcher-count" aria-hidden="true">
        {activeFont + 1}/{FONT_OPTIONS.length}
      </span>
    </div>
  );
}

function LogoMark() {
  return <span className="logo-mark" aria-hidden="true" />;
}

function Brand({ light = false }) {
  return (
    <a
      className={`brand${light ? " brand-light" : ""}`}
      href="#top"
      aria-label="Mercor home"
    >
      <LogoMark />
    </a>
  );
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [headerVisible, setHeaderVisible] = useState(true);
  const lastScrollY = useRef(0);
  const scrollDirection = useRef(0);
  const scrollDistance = useRef(0);
  const scrollFrame = useRef(0);
  const progressRef = useRef(null);

  useEffect(() => {
    const updateHeader = () => {
      scrollFrame.current = 0;

      const currentScrollY = Math.max(window.scrollY, 0);
      const scrollDelta = currentScrollY - lastScrollY.current;

      // Scroll progress. Written straight to the node - putting a value that
      // changes every frame into state would re-render the whole header.
      if (progressRef.current) {
        const span =
          document.documentElement.scrollHeight - window.innerHeight;
        const ratio = span > 0 ? Math.min(currentScrollY / span, 1) : 0;
        progressRef.current.style.transform = `scaleX(${ratio})`;
      }

      setScrolled(currentScrollY > 32);

      if (menuOpen || currentScrollY <= 32) {
        setHeaderVisible(true);
        scrollDirection.current = 0;
        scrollDistance.current = 0;
      } else if (Math.abs(scrollDelta) >= 0.5) {
        const nextDirection = scrollDelta > 0 ? 1 : -1;

        if (nextDirection !== scrollDirection.current) {
          scrollDirection.current = nextDirection;
          scrollDistance.current = 0;
        }

        scrollDistance.current += Math.abs(scrollDelta);

        // A little hysteresis keeps tiny trackpad and Lenis corrections from
        // repeatedly reversing the header while its transition is in flight.
        if (nextDirection > 0 && scrollDistance.current >= 16) {
          setHeaderVisible(false);
        } else if (nextDirection < 0 && scrollDistance.current >= 10) {
          setHeaderVisible(true);
        }
      }

      lastScrollY.current = currentScrollY;
    };
    const onScroll = () => {
      if (!scrollFrame.current) {
        scrollFrame.current = window.requestAnimationFrame(updateHeader);
      }
    };
    const onKey = (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    };
    lastScrollY.current = window.scrollY;
    updateHeader();
    window.addEventListener("scroll", onScroll, { passive: true });
    // Resizing changes the scrollable span, so the progress ratio goes stale
    // until the next scroll without this.
    window.addEventListener("resize", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("keydown", onKey);
      window.cancelAnimationFrame(scrollFrame.current);
      scrollFrame.current = 0;
    };
  }, [menuOpen]);

  // Type "mercor" anywhere and the monogram springs. A rolling buffer rather
  // than an index, so a mistyped run self-corrects on the next keystroke
  // instead of needing to start over.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const SEQUENCE = "mercor";
    let buffer = "";

    const onKeyDown = (event) => {
      const target = event.target;
      const isEditing =
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

      if (isEditing || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.key.length !== 1) return;

      buffer = (buffer + event.key.toLowerCase()).slice(-SEQUENCE.length);
      if (buffer !== SEQUENCE) return;
      buffer = "";

      const mark = document.querySelector(".brand .logo-mark");
      // Ignore a re-trigger mid-performance: restarting the timeline reads as a
      // stutter, and the anticipation dip would fire from a half-sprung state.
      if (!mark || gsap.isTweening(mark)) return;

      gsap
        .timeline()
        .to(mark, {
          scale: 0.84,
          rotate: -7,
          duration: 0.15,
          ease: "power2.in",
        })
        .to(mark, {
          scale: 1,
          rotate: 0,
          duration: 1.1,
          ease: "elastic.out(1, 0.42)",
        });
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      const mark = document.querySelector(".brand .logo-mark");
      if (mark) {
        gsap.killTweensOf(mark);
        gsap.set(mark, { clearProps: "transform" });
      }
    };
  }, []);

  return (
    <>
    <div className="scroll-progress" aria-hidden="true">
      <i ref={progressRef} />
    </div>
    <header
      className={`site-header${scrolled ? " is-scrolled" : ""}${headerVisible ? "" : " is-hidden"}${menuOpen ? " menu-open" : ""}`}
      onFocus={() => setHeaderVisible(true)}
    >
      <div className="header-edge-blur" aria-hidden="true">
        <span className="header-blur-layer header-blur-soft" />
        <span className="header-blur-layer header-blur-medium" />
        <span className="header-blur-layer header-blur-strong" />
      </div>
      <div className="header-inner page-width">
        <Brand />
        <nav className="desktop-nav primary-nav category-nav" aria-label="Main navigation">
          {HEADER_TABS.map((tab) => (
            <a className="nav-tab" href={tab.href} key={tab.label}>
              {tab.label}
              <span className="nav-chevron" aria-hidden="true" />
            </a>
          ))}
        </nav>
        <nav className="desktop-nav secondary-nav" aria-label="Quick links">
          <a className="header-login-button" href={LOGIN}>
            <span>Log in</span>
          </a>
        </nav>
        <button
          className="menu-toggle"
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? "Close" : "Menu"}
          <span aria-hidden="true">
            {menuOpen ? <X /> : <Menu />}
          </span>
        </button>
      </div>
      <nav
        id="mobile-nav"
        className="mobile-nav page-width"
        aria-label="Mobile navigation"
        hidden={!menuOpen}
      >
        {[
          ...HEADER_TABS.map(({ label, href }) => [label, href]),
          ["Log in", LOGIN],
        ].map(([label, href]) => (
          <a key={label} href={href} onClick={() => setMenuOpen(false)}>
            {label}
            <span><ArrowUpRight aria-hidden="true" /></span>
          </a>
        ))}
      </nav>
    </header>
    </>
  );
}

function Actions() {
  return (
    <div className="actions">
      <a className="button button-dark" href={WORK}>
        Find work
      </a>
      <a className="button button-light" href={CONTACT}>
        Partner with us
      </a>
    </div>
  );
}

function Avatar({ person, size = "" }) {
  return (
    <img
      className={`avatar ${size}`}
      src={`/assets/photos/${person}.jpg`}
      alt=""
      width="28"
      height="28"
    />
  );
}

function MiniUI({ type }) {
  if (type === "experts")
    return (
      <div className="glass-panel expert-mini">
        <div className="mini-label">Extraordinary minds. One network.</div>
        {[
          ["ruby", "Ruby", "Biotech researcher"],
          ["milton", "Milton", "Radiologist"],
          ["jared", "Jared", "Software engineer"],
        ].map(([image, name, role]) => (
          <div className="person-row" key={name}>
            <Avatar person={image} />
            <div>
              <strong>{name}</strong>
              <small>{role}</small>
            </div>
            <span className="verified"><Check aria-hidden="true" /></span>
          </div>
        ))}
        <div className="mini-foot">
          Human expertise, without limits <span><ArrowUpRight aria-hidden="true" /></span>
        </div>
      </div>
    );
  if (type === "opportunity")
    return (
      <div className="opportunity-mini">
        <div className="mini-brand">
          <LogoMark />
          mercor<span>•••</span>
        </div>
        <div className="mini-greeting">
          Your expertise.
          <br />A new frontier.
        </div>
        <div className="opportunity-card">
          <span className="mini-label">FIND YOUR NEXT CHAPTER</span>
          <strong>
            Work on the
            <br />
            future of AI.
          </strong>
          <div className="mini-tags">
            <span>Remote</span>
            <span>Flexible</span>
          </div>
        </div>
        <div className="mini-job">
          <span>Software engineering</span>
          <span><ArrowUpRight aria-hidden="true" /></span>
        </div>
        <div className="mini-job">
          <span>Medicine & healthcare</span>
          <span><ArrowUpRight aria-hidden="true" /></span>
        </div>
        <div className="mini-job">
          <span>Finance & research</span>
          <span><ArrowUpRight aria-hidden="true" /></span>
        </div>
      </div>
    );
  if (type === "review")
    return (
      <div className="glass-panel review-mini">
        <div className="mini-label">
          Expert review <span className="status-dot" />
        </div>
        <div className="mini-title">
          A human perspective.
          <br />A better model.
        </div>
        <div className="review-line">
          <span>Domain expertise</span>
          <span>✓</span>
        </div>
        <div className="review-line">
          <span>Real-world reasoning</span>
          <span>✓</span>
        </div>
        <div className="review-line">
          <span>Quality, by design</span>
          <span>✓</span>
        </div>
        <div className="mini-foot">Built on expert judgment</div>
      </div>
    );
  if (type === "research")
    return (
      <div className="glass-panel research-mini">
        <div className="mini-label">
          APEX <span>Mercor Research</span>
        </div>
        <div className="mini-title">
          Intelligence,
          <br />
          put to the test.
        </div>
        <div className="mini-chart">
          {[32, 48, 42, 64, 59, 80, 76, 96].map((height, i) => (
            <i key={i} style={{ height: `${height}%` }} />
          ))}
        </div>
        <div className="mini-foot">Real work. Real benchmarks.</div>
      </div>
    );
  if (type === "code")
    return (
      <div className="glass-panel code-mini">
        <div className="mini-label">
          Software engineering <span>⌘</span>
        </div>
        <div className="code-lines">
          <span>
            <b>def</b> build_the_future():
          </span>
          <span>
            {" "}
            expertise = <em>human</em>
          </span>
          <span>
            {" "}
            possibility = <em>limitless</em>
          </span>
          <span>
            {" "}
            <b>return</b> what_is_next
          </span>
        </div>
        <div className="mini-foot">
          <span className="status-dot" /> Made better by you
        </div>
      </div>
    );
  if (type === "earnings")
    return (
      <div className="glass-panel earnings-mini">
        <div className="mini-label">Expertise has real value</div>
        <div className="mini-number">
          $4M<span>+</span>
        </div>
        <p>paid to experts every day</p>
        <div className="mini-foot">Your knowledge. New possibilities.</div>
      </div>
    );
  if (type === "profile")
    return (
      <div className="glass-panel profile-mini">
        <Avatar person="ruby" size="avatar-large" />
        <div>
          <strong>Ruby</strong>
          <small>Biotech research scientist</small>
        </div>
        <div className="mini-foot">
          Human intelligence at work <span><ArrowUpRight aria-hidden="true" /></span>
        </div>
      </div>
    );
  if (type === "match")
    return (
      <div className="glass-panel match-mini">
        <span className="match-symbol">✳</span>
        <div className="mini-title">
          Your next opportunity
          <br />
          starts with you.
        </div>
        <div className="mini-tags">
          <span>Your expertise</span>
          <span>Your schedule</span>
        </div>
      </div>
    );
  if (type === "global")
    return (
      <div className="glass-panel global-mini">
        <div className="mini-label">A world of opportunity</div>
        <div className="mini-globe">
          <i />
          <i />
          <i />
        </div>
        <div className="mini-foot">Great work. From anywhere.</div>
      </div>
    );
  if (type === "science")
    return (
      <div className="glass-panel science-mini">
        <div className="mini-label">Knowledge without boundaries</div>
        <div className="formula">f(x) → ∞</div>
        <div className="mini-foot">Research · Reasoning · Discovery</div>
      </div>
    );
  return (
    <div className="glass-panel insight-mini">
      <div className="mini-label">The human advantage</div>
      <div className="mini-title">
        What only
        <br />
        you know.
      </div>
      <div className="mini-foot">Expertise that moves AI forward</div>
    </div>
  );
}

function VisualTile({ type, tone = "teal", className = "" }) {
  return (
    <div className={`visual-tile tone-${tone} ${className}`} aria-hidden="true">
      <div className="tile-landscape" />
      <div className="tile-ui">
        <MiniUI type={type} />
      </div>
    </div>
  );
}

function PersonaGradientStops() {
  return (
    <>
      <stop className="persona-tone-light" />
      <stop className="persona-tone-base" offset=".52" />
      <stop className="persona-tone-deep" offset="1" />
    </>
  );
}

function PersonaMark({ type }) {
  if (type === "experts") {
    return (
      <svg className="persona-mark" viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <linearGradient id="experts-fill" x1="5" y1="4" x2="27" y2="28" gradientUnits="userSpaceOnUse">
            <PersonaGradientStops />
          </linearGradient>
        </defs>
        <g fill="url(#experts-fill)">
          <path d="M4 4h12v12C9.37 16 4 10.63 4 4Z" />
          <path d="M28 4v12H16C16 9.37 21.37 4 28 4Z" />
          <path d="M28 28H16V16c6.63 0 12 5.37 12 12Z" />
          <path d="M4 28V16h12c0 6.63-5.37 12-12 12Z" />
        </g>
      </svg>
    );
  }

  if (type === "labs") {
    return (
      <svg className="persona-mark" viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <linearGradient id="labs-fill" x1="6" y1="5" x2="27" y2="28" gradientUnits="userSpaceOnUse">
            <PersonaGradientStops />
          </linearGradient>
        </defs>
        <g fill="url(#labs-fill)">
          <circle cx="11" cy="11" r="7" />
          <circle cx="21" cy="11" r="7" />
          <circle cx="11" cy="21" r="7" />
          <circle cx="21" cy="21" r="7" />
        </g>
      </svg>
    );
  }

  if (type === "companies") {
    return (
      <svg className="persona-mark" viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <linearGradient id="companies-fill" x1="5" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <PersonaGradientStops />
          </linearGradient>
        </defs>
        <g fill="url(#companies-fill)">
          <rect x="10" y="3" width="12" height="7" />
          <rect x="3" y="10" width="7" height="12" />
          <rect x="22" y="10" width="7" height="12" />
          <rect x="10" y="22" width="12" height="7" />
        </g>
      </svg>
    );
  }

  return (
    <svg className="persona-mark" viewBox="0 0 32 32" aria-hidden="true">
      <defs>
        <linearGradient id="enterprises-fill" x1="5" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <PersonaGradientStops />
        </linearGradient>
      </defs>
      <g fill="url(#enterprises-fill)">
        <path d="M9 5v22C3.7 23.2 3.7 8.8 9 5Z" opacity=".34" />
        <path d="M17 5v22C8.4 23.2 8.4 8.8 17 5Z" opacity=".68" />
        <path d="M28 5v22C14.7 25.8 14.7 6.2 28 5Z" />
      </g>
    </svg>
  );
}
function Hero() {
  const paths = [
    {
      mark: "enterprises",
      eyebrow: "Experts",
      title: "Find work",
      description: "Join a global network of experts solving frontier AI challenges",
      href: WORK,
    },
    {
      mark: "companies",
      eyebrow: "AI labs",
      title: "Evaluate models",
      description: "Measure performance on economically valuable work",
      href: `${MERCOR}/apex/`,
    },
    {
      mark: "experts",
      eyebrow: "Companies",
      title: "Hire experts",
      description: "Access domain experts across 300+ professional fields",
      href: CONTACT,
    },
    {
      mark: "labs",
      eyebrow: "Enterprises",
      title: "Transform enterprises",
      description: "Turn AI into measurable business value",
      href: `${MERCOR}/enterprise/`,
    },
  ];

  return (
    <section className="home-hero" aria-labelledby="hero-heading">
      <div className="home-hero-inner">
        <div className="home-hero-top">
          <h1 className="home-hero-heading" id="hero-heading">
            Mercor is organizing human intelligence to power the AI economy.
          </h1>
          <div className="home-hero-supporting">
            <p>
              Mercor connects domain experts with AI teams to train models,
              evaluate performance, and solve high-value problems.
            </p>
            <a
              className="home-hero-supporting-link"
              href={`${MERCOR}/mission/`}
            >
              Mission <ArrowUpRight aria-hidden="true" />
            </a>
          </div>
        </div>
        <nav className="home-hero-grid" aria-label="Choose your path">
          {paths.map(({ mark, eyebrow, title, description, href }) => (
            <a className="home-hero-card" href={href} key={title}>
              <span className="home-hero-card-eyebrow">
                <PersonaMark type={mark} />
                <span>{eyebrow}</span>
              </span>
              <span className="home-hero-card-title">
                {title}
                <span aria-hidden="true"><ChevronRight /></span>
              </span>
              <span className="home-hero-card-description">{description}</span>
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}

function Introduction() {
  const investors = [
    ["benchmark", "Benchmark"],
    ["general-catalyst", "General Catalyst"],
    ["felicis", "Felicis"],
    ["robinhood", "Robinhood Ventures"],
    ["menlo", "Menlo Ventures"],
  ];
  const stats = [
    ["Expertise", "300+", "professional fields"],
    ["Opportunity", "424k", "roles created"],
    ["Value", "$112", "average contracted hourly rate"],
    ["Impact", "$4M+", "paid to experts every day"],
  ];
  return (
    <section className="introduction page-width" aria-label="About Mercor">
      <div className="investor-strip">
        <p className="eyebrow">Backed by those who see what's next</p>
        <div className="investor-logos">
          {investors.map(([file, name]) => (
            <img
              key={file}
              src={`/assets/investors/${file}.png`}
              alt={name}
              className={`investor-${file}`}
              loading="lazy"
            />
          ))}
        </div>
      </div>
      <div className="intro-statement" id="about">
        <p>
          <span>
            Mercor connects human expertise to the next generation of AI.
          </span>{" "}
          From scientists and engineers to doctors and lawyers, we bring
          exceptional people together to train better models, solve harder
          problems, and turn knowledge into opportunity.
        </p>
        <a className="quiet-link" href={`${MERCOR}/mission/`}>
          Our mission <span><ArrowUpRight aria-hidden="true" /></span>
        </a>
      </div>
      <div className="stats-grid">
        {stats.map(([label, value, text], i) => (
          <div className="stat" key={label}>
            <h3 className="eyebrow">{label}</h3>
            <div className="stat-content">
              <p className="stat-value">{value}</p>
              <p className="stat-description">{text}</p>
            </div>
            <span className="index-number">0{i + 1}</span>
          </div>
        ))}
      </div>
      <p className="data-note">
        Figures reported by <a href={MERCOR}>Mercor</a> · August 2026
      </p>
    </section>
  );
}

const services = [
  {
    label: "For experts",
    description:
      "Your experience is the starting point. Find flexible, remote opportunities to help shape AI in the field you know best.",
    links: [
      ["Explore opportunities", WORK],
      ["How it works", `${MERCOR}/experts/`],
      ["Meet our experts", "#experts"],
    ],
  },
  {
    label: "Human data",
    description:
      "Bring expert judgment to your models. Connect with specialists who create training data, evaluate responses, and make intelligence more useful.",
    links: [
      ["Human data & evals", `${MERCOR}/enterprise-evals/`],
      ["Find your experts", CONTACT],
      ["Talk to our team", CONTACT],
    ],
  },
  {
    id: "research",
    label: "Research & evaluations",
    description:
      "Go beyond the leaderboard. APEX benchmarks test how well AI performs the complex, real-world work that professionals do every day.",
    links: [
      ["Explore APEX", `${MERCOR}/apex/`],
      ["View benchmarks", `${MERCOR}/apex/apex-agents-leaderboard/`],
      ["Talk to research", `${CONTACT}?help_with=benchmark-evaluate-models`],
    ],
  },
  {
    label: "Enterprise AI",
    description:
      "Turn the expertise inside your organization into AI that works for your business. Built around your workflows, your standards, and your people.",
    links: [
      ["Explore enterprise", `${MERCOR}/enterprise/`],
      ["Unlock your data", `${MERCOR}/data/`],
      ["Start a conversation", CONTACT],
    ],
  },
];

function WhatWeDo() {
  return (
    <section id="what-we-do" className="services page-width">
      <h2 className="section-heading">What we do</h2>
      <div className="service-list">
        {services.map((service, i) => (
          <article className="service" id={service.id} key={service.label}>
            <div className="numbered-rule">
              <span>0{i + 1}</span>
            </div>
            <div className="service-content">
              <div className="service-copy">
                <h3>{service.label}</h3>
                <p>{service.description}</p>
              </div>
              <div className="service-links">
                {service.links.map(([label, href]) => (
                  <a key={label} href={href}>
                    {label}
                    <span aria-hidden="true"><ArrowUpRight aria-hidden="true" /></span>
                  </a>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

const expertStats = [
  ["$113/hr", "Average pay"],
  ["427K", "Roles created"],
  ["$4M+", "Daily payouts"],
];

const latestRoles = [
  ["Financial Crime, AML & KYC Analyst", "75 recently hired", "$75–$100/hr"],
  ["Generalist", "71 recently hired", "$80–$160/hr"],
  ["Health Plan PBM Contracting Survey — Pharmacist", "68 recently hired", "$70/hr"],
  ["Tax Controversy Attorney", "64 recently hired", "$120–$180/hr"],
  ["Clinical Trial Protocol Reviewer", "59 recently hired", "$90–$140/hr"],
  ["Semiconductor Process Engineer", "52 recently hired", "$110/hr"],
  ["Commercial Underwriting Analyst", "47 recently hired", "$65–$95/hr"],
  ["Structural Engineer — Seismic Retrofit", "43 recently hired", "$105–$150/hr"],
  ["Localization Linguist — Japanese", "38 recently hired", "$60/hr"],
  ["Medical Device Regulatory Specialist", "35 recently hired", "$95–$130/hr"],
  ["Quantitative Risk Modeler", "31 recently hired", "$115/hr"],
  ["Patent Prosecution Paralegal", "27 recently hired", "$55–$80/hr"],
];

const ROLES_PER_PAGE = 4;
const ROLE_PAGE_MS = 6000;
const latestRolePages = Array.from(
  { length: Math.ceil(latestRoles.length / ROLES_PER_PAGE) },
  (_, page) =>
    latestRoles.slice(page * ROLES_PER_PAGE, page * ROLES_PER_PAGE + ROLES_PER_PAGE),
);

function ExpertsSection() {
  const videoRef = useRef(null);
  const [videoPlaying, setVideoPlaying] = useState(true);
  const [videoMuted, setVideoMuted] = useState(true);
  const [rolePage, setRolePage] = useState(0);
  const [rolesPaused, setRolesPaused] = useState(false);

  const sendVideoCommand = (method, value) => {
    videoRef.current?.contentWindow?.postMessage(
      value === undefined ? { method } : { method, value },
      "https://player.vimeo.com",
    );
  };

  const togglePlayback = () => {
    sendVideoCommand(videoPlaying ? "pause" : "play");
    setVideoPlaying((playing) => !playing);
  };

  // The roles group advances on its own; the progress bars double as its timer.
  useEffect(() => {
    if (rolesPaused) return undefined;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      return undefined;
    const id = setTimeout(
      () => setRolePage((page) => (page + 1) % latestRolePages.length),
      ROLE_PAGE_MS,
    );
    return () => clearTimeout(id);
  }, [rolePage, rolesPaused]);

  const toggleMute = () => {
    const nextMuted = !videoMuted;
    sendVideoCommand("setMuted", nextMuted);
    if (!nextMuted) sendVideoCommand("setVolume", 1);
    setVideoMuted(nextMuted);
  };

  return (
    <section id="experts" className="experts-overview page-width">
      <div className="experts-split">
        <div className="experts-row experts-intro-row">
          <div className="experts-lede">
            <p className="eyebrow">Experts</p>
            {/* nbsp binds "to work" so text-wrap:balance breaks after it. */}
            <h2>{"Put your expertise to\u00A0work on the frontier of AI."}</h2>
          </div>

          <div className="experts-summary">
            <div className="expert-proof-grid">
              {expertStats.map(([value, label]) => (
                <div className="expert-proof-item" key={label}>
                  <p className="expert-proof-label">{label}</p>
                  <p className="expert-proof-value">{value}</p>
                </div>
              ))}
            </div>

            <p className="experts-overview-intro">
              Flexible, remote opportunities matched to the expertise you
              already have. Work with leading AI teams on projects that value
              real-world judgment.
            </p>
          </div>
        </div>

        <div className="experts-row experts-showcase-row">
          <div className="experts-video">
            <iframe
              ref={videoRef}
              src="https://player.vimeo.com/video/1215933654?autoplay=1&muted=1&loop=1&background=1&autopause=0&dnt=1"
              title="Experts working with Mercor"
              allow="autoplay; fullscreen; picture-in-picture"
              loading="lazy"
            />
            <div className="experts-video-controls" aria-label="Video controls">
              <button
                type="button"
                onClick={togglePlayback}
                aria-label={videoPlaying ? "Pause video" : "Play video"}
                aria-pressed={!videoPlaying}
              >
                {videoPlaying ? (
                  <Pause aria-hidden="true" />
                ) : (
                  <Play aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                onClick={toggleMute}
                aria-label={videoMuted ? "Unmute video" : "Mute video"}
                aria-pressed={!videoMuted}
              >
                {videoMuted ? (
                  <VolumeX aria-hidden="true" />
                ) : (
                  <Volume2 aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <div
            className="latest-roles"
            onMouseEnter={() => setRolesPaused(true)}
            onMouseLeave={() => setRolesPaused(false)}
            onFocusCapture={() => setRolesPaused(true)}
            onBlurCapture={() => setRolesPaused(false)}
          >
            <div className="latest-roles-head">
              <h3>Latest roles</h3>
              <div
                className={`carousel-dots${rolesPaused ? " is-paused" : ""}`}
                style={{ "--role-page-ms": `${ROLE_PAGE_MS}ms` }}
              >
                {latestRolePages.map((_, page) => (
                  <button
                    key={page}
                    type="button"
                    className={page === rolePage ? "is-current" : undefined}
                    aria-current={page === rolePage}
                    aria-label={`Roles ${page + 1} of ${latestRolePages.length}`}
                    onClick={() => setRolePage(page)}
                  />
                ))}
              </div>
            </div>
            <ul className="latest-role-list" key={rolePage}>
              {latestRolePages[rolePage].map(([title, activity, rate]) => (
                <li key={title}>
                  <a className="latest-role" href={WORK}>
                    <span className="latest-role-title">{title}</span>
                    <span className="latest-role-activity">{activity}</span>
                    <span className="latest-role-rate">{rate}</span>
                  </a>
                </li>
              ))}
            </ul>
            <a className="quiet-link latest-roles-more" href={WORK}>
              View all roles <span aria-hidden="true"><ArrowUpRight aria-hidden="true" /></span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* Official vendor marks (Simple Icons, CC0), normalised to a 24x24 box so the
   three sit at one optical size. Single filled path each, so they take the
   row's ink colour. */
const LAB_MARKS = {
  anthropic: {
    label: "Anthropic",
    path: "M17.3041 3.541h-3.6718l6.696 16.918H24Zm-10.6082 0L0 20.459h3.7442l1.3693-3.5527h7.0052l1.3693 3.5528h3.7442L10.5363 3.5409Zm-.3712 10.2232 2.2914-5.9456 2.2914 5.9456Z",
  },
  meta: {
    label: "Meta",
    path: "M6.915 4.03c-1.968 0-3.683 1.28-4.871 3.113C.704 9.208 0 11.883 0 14.449c0 .706.07 1.369.21 1.973a6.624 6.624 0 0 0 .265.86 5.297 5.297 0 0 0 .371.761c.696 1.159 1.818 1.927 3.593 1.927 1.497 0 2.633-.671 3.965-2.444.76-1.012 1.144-1.626 2.663-4.32l.756-1.339.186-.325c.061.1.121.196.183.3l2.152 3.595c.724 1.21 1.665 2.556 2.47 3.314 1.046.987 1.992 1.22 3.06 1.22 1.075 0 1.876-.355 2.455-.843a3.743 3.743 0 0 0 .81-.973c.542-.939.861-2.127.861-3.745 0-2.72-.681-5.357-2.084-7.45-1.282-1.912-2.957-2.93-4.716-2.93-1.047 0-2.088.467-3.053 1.308-.652.57-1.257 1.29-1.82 2.05-.69-.875-1.335-1.547-1.958-2.056-1.182-.966-2.315-1.303-3.454-1.303zm10.16 2.053c1.147 0 2.188.758 2.992 1.999 1.132 1.748 1.647 4.195 1.647 6.4 0 1.548-.368 2.9-1.839 2.9-.58 0-1.027-.23-1.664-1.004-.496-.601-1.343-1.878-2.832-4.358l-.617-1.028a44.908 44.908 0 0 0-1.255-1.98c.07-.109.141-.224.211-.327 1.12-1.667 2.118-2.602 3.358-2.602zm-10.201.553c1.265 0 2.058.791 2.675 1.446.307.327.737.871 1.234 1.579l-1.02 1.566c-.757 1.163-1.882 3.017-2.837 4.338-1.191 1.649-1.81 1.817-2.486 1.817-.524 0-1.038-.237-1.383-.794-.263-.426-.464-1.13-.464-2.046 0-2.221.63-4.535 1.66-6.088.454-.687.964-1.226 1.533-1.533a2.264 2.264 0 0 1 1.088-.285z",
  },
  openai: {
    label: "OpenAI",
    path: "M22.2819 9.8211a5.9847 5.9847 0 0 0-.5157-4.9108 6.0462 6.0462 0 0 0-6.5098-2.9A6.0651 6.0651 0 0 0 4.9807 4.1818a5.9847 5.9847 0 0 0-3.9977 2.9 6.0462 6.0462 0 0 0 .7427 7.0966 5.98 5.98 0 0 0 .511 4.9107 6.051 6.051 0 0 0 6.5146 2.9001A5.9847 5.9847 0 0 0 13.2599 24a6.0557 6.0557 0 0 0 5.7718-4.2058 5.9894 5.9894 0 0 0 3.9977-2.9001 6.0557 6.0557 0 0 0-.7475-7.0729zm-9.022 12.6081a4.4755 4.4755 0 0 1-2.8764-1.0408l.1419-.0804 4.7783-2.7582a.7948.7948 0 0 0 .3927-.6813v-6.7369l2.02 1.1686a.071.071 0 0 1 .038.052v5.5826a4.504 4.504 0 0 1-4.4945 4.4944zm-9.6607-4.1254a4.4708 4.4708 0 0 1-.5346-3.0137l.142.0852 4.783 2.7582a.7712.7712 0 0 0 .7806 0l5.8428-3.3685v2.3324a.0804.0804 0 0 1-.0332.0615L9.74 19.9502a4.4992 4.4992 0 0 1-6.1408-1.6464zM2.3408 7.8956a4.485 4.485 0 0 1 2.3655-1.9728V11.6a.7664.7664 0 0 0 .3879.6765l5.8144 3.3543-2.0201 1.1685a.0757.0757 0 0 1-.071 0l-4.8303-2.7865A4.504 4.504 0 0 1 2.3408 7.872zm16.5963 3.8558L13.1038 8.364 15.1192 7.2a.0757.0757 0 0 1 .071 0l4.8303 2.7913a4.4944 4.4944 0 0 1-.6765 8.1042v-5.6772a.79.79 0 0 0-.407-.667zm2.0107-3.0231l-.142-.0852-4.7735-2.7818a.7759.7759 0 0 0-.7854 0L9.409 9.2297V6.8974a.0662.0662 0 0 1 .0284-.0615l4.8303-2.7866a4.4992 4.4992 0 0 1 6.6802 4.66zM8.3065 12.863l-2.02-1.1638a.0804.0804 0 0 1-.038-.0567V6.0742a4.4992 4.4992 0 0 1 7.3757-3.4537l-.142.0805L8.704 5.459a.7948.7948 0 0 0-.3927.6813zm1.0976-2.3654l2.602-1.4998 2.6069 1.4998v2.9994l-2.5974 1.4997-2.6067-1.4997Z",
  },
};

function LabMark({ lab }) {
  const mark = LAB_MARKS[lab];
  if (!mark) return null;
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label={mark.label} fill="currentColor">
      <path d={mark.path} />
    </svg>
  );
}

const benchmarks = [
  {
    name: "APEX-Agents",
    href: `${MERCOR}/apex/apex-agents-leaderboard/`,
    description: "Long-horizon, cross-application tasks in professional services",
    results: [
      ["anthropic", "Fable 5.1", "Max", 62.0],
      ["anthropic", "Opus 5", "Max", 60.6],
      ["anthropic", "Fable 5.1", "High", 60.0],
    ],
  },
  {
    name: "APEX-Accounting",
    href: `${MERCOR}/apex/apex-accounting-leaderboard/`,
    description: "Long-horizon, cross-application tasks in professional accounting",
    results: [
      ["anthropic", "Fable 5", "Max", 56.4],
      ["meta", "Muse Spark 1.1", "xHigh", 52.6],
      ["openai", "GPT-5.6 Sol", "Max", 51.5],
    ],
  },
  {
    name: "APEX-SWE",
    href: `${MERCOR}/apex/apex-swe-leaderboard/`,
    description: "Real-world software engineering across integration and observability",
    results: [
      ["anthropic", "Opus 5", "Max", 63.7],
      ["anthropic", "Fable 5.1", "Max", 63.6],
      ["anthropic", "Fable 5", "Max", 58.8],
    ],
  },
];

function ResearchSection() {
  return (
    <section id="research" className="apex-overview page-width">
      <div className="experts-row experts-intro-row">
        <div className="experts-lede">
          <p className="eyebrow">Research</p>
          <h2>APEX Benchmarks</h2>
        </div>
        <div className="apex-lede-support">
          <p className="experts-overview-intro">
            The APEX family of benchmarks assesses whether frontier AI models
            can perform economically valuable tasks across professional
            services, medicine, and software engineering.
          </p>
        </div>
      </div>

      <div className="apex-grid">
        {benchmarks.map(({ name, href, description, results }) => (
          <a className="apex-board" href={href} aria-label={name} key={name}>
            <span className="apex-board-title">
              {name}
              <span aria-hidden="true"><ChevronRight /></span>
            </span>
            <p className="apex-board-description">{description}</p>
            <ol className="apex-rank-list">
              {results.map(([lab, model, effort, score], i) => (
                <li className={`apex-rank lab-${lab}`} key={`${model}-${effort}-${i}`}>
                  <span className="apex-rank-model">
                    <LabMark lab={lab} />
                    {model} <em>{effort}</em>
                  </span>
                  <span className="apex-rank-score">{score.toFixed(1)}%</span>
                  {/* The bar is decoration: the figure beside it already states the value. */}
                  <span className="apex-bar" aria-hidden="true">
                    <i style={{ "--score": score }} />
                  </span>
                </li>
              ))}
            </ol>
          </a>
        ))}
      </div>
    </section>
  );
}

const enterpriseTracks = [
  {
    icon: ChartNoAxesColumn,
    name: "Human data & evals",
    cta: "Talk to research",
    href: `${MERCOR}/enterprise-evals/`,
    points: [
      "30k+ experts: physicians, lawyers, engineers, consultants.",
      "Benchmarks and RL environments built on real professional work (APEX).",
      "Human evaluation at the scale frontier labs rely on.",
    ],
  },
  {
    icon: Database,
    name: "Data monetization",
    cta: "Estimate payout",
    href: `${MERCOR}/enterprise/`,
    points: [
      "Create a new revenue stream from the workflow data your business already generates.",
      "Automated anonymization masks 60+ categories of sensitive identifiers.",
      "Your organization retains full control over what data is shared.",
    ],
  },
  {
    icon: Workflow,
    name: "Enterprise AI",
    cta: "Book demo",
    href: CONTACT,
    points: [
      "Identify high-value AI opportunities by mapping enterprise workflows and institutional knowledge.",
      "Deploy production AI with embedded Forward Deployed Engineers and enterprise-grade integrations.",
      "Measure and improve AI performance with a platform for context, evaluations, and continuous optimization.",
    ],
  },
];

function EnterpriseSection() {
  return (
    <section id="enterprise" className="enterprise-overview page-width">
      <div className="experts-row experts-intro-row">
        <div className="experts-lede">
          <p className="eyebrow">Enterprise</p>
          {/* nbsp keeps "built on" together so text-wrap:balance breaks after
              it, not before - holds in every cycler face, unlike a hard <br>. */}
          <h2>{"Frontier AI, built\u00A0on your expertise"}</h2>
        </div>
        <div className="apex-lede-support">
          <p className="experts-overview-intro">
            Mercor helps enterprises turn their expertise into production AI,
            new revenue streams, and the human intelligence behind the world’s
            leading models.
          </p>
        </div>
      </div>

      <div className="enterprise-grid">
        {enterpriseTracks.map(({ icon: Icon, name, cta, href, points }) => (
          <a className="enterprise-track" href={href} aria-label={name} key={name}>
            <Icon className="enterprise-track-icon" aria-hidden="true" />
            <span className="apex-board-title">
              {name}
            </span>
            <ul className="enterprise-points">
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
            <span className="home-hero-supporting-link enterprise-cta">
              {cta} <ArrowUpRight aria-hidden="true" />
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}

const blogPosts = [
  {
    date: "Jul 9, 2026",
    title: "Mercor to acquire Deeptune",
    image: "/assets/blog/deeptune-theme-v11.png",
    href: `${MERCOR}/blog/mercor-to-acquire-deeptune/`,
    description:
      "Mercor's five million experts plus Deeptune's platform make it possible to build realistic training environments across more industries and roles.",
  },
  {
    date: "Aug 8, 2026",
    title: "Part 3: When AI strengthens the investment thesis",
    image: "/assets/blog/investment-theme-v11.png",
    href: `${MERCOR}/blog/ai-due-diligence-case-study/`,
    description:
      "How investment teams can apply AI without diluting the judgment behind a strong thesis.",
  },
  {
    date: "Aug 27, 2026",
    title: "Your AI should earn underwriting authority the way a new underwriter does",
    image: "/assets/blog/underwriting-theme-v11.png",
    href: `${MERCOR}/blog/ai-underwriting-evals/`,
    description:
      "Why reliable AI earns greater autonomy through evidence, controls, and continuous feedback.",
  },
  {
    date: "Aug 8, 2026",
    title: "Part 2: An AI due diligence framework for private equity",
    image: "/assets/blog/diligence-theme-v11.png",
    href: `${MERCOR}/blog/ai-due-diligence-framework/`,
    description:
      "A practical framework for evaluating AI opportunities across the private equity workflow.",
  },
];

function BlogSection() {
  return (
    <section id="blog" className="blog-overview page-width">
      <div className="blog-heading-row">
        <div className="experts-lede">
          <p className="eyebrow">Blogs</p>
          <h2>Read latest blogs</h2>
        </div>
        <div className="blog-heading-support">
          <p>
            Ideas on expert intelligence, frontier AI, and the future of work.
          </p>
          <a className="home-hero-supporting-link blog-view-all" href={`${MERCOR}/blog/`}>
            Read all <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="blog-grid">
        {blogPosts.map((post) => (
          <a className="blog-card" href={post.href} aria-label={post.title} key={post.title}>
            <div className="card-body">
              <span className="blog-card-artwork">
                <img src={post.image} alt="" width="1448" height="1086" loading="lazy" decoding="async" />
              </span>
              <span className="blog-card-content">
                <span className="blog-card-date">{post.date}</span>
                <span className="blog-card-title">
                  {post.title}
                  <ChevronRight aria-hidden="true" />
                </span>
                <span className="blog-card-description">{post.description}</span>
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

const pressStories = [
  {
    outlet: "CNBC",
    mark: "CNBC",
    markClass: "press-mark-cnbc",
    title:
      "AI startup Mercor now valued at $10 billion with new $350 million funding round",
    href: "https://www.cnbc.com/2025/10/27/ai-hiring-startup-mercor-funding.html",
  },
  {
    outlet: "Forbes",
    mark: "Forbes",
    markClass: "press-mark-forbes",
    title: "AI's next job? Recruiting people to train more AI",
    href: "https://www.forbes.com/sites/richardnieva/2025/09/03/ais-next-job-recruiting-people-to-train-more-ai/",
  },
  {
    outlet: "TIME",
    mark: "TIME",
    markClass: "press-mark-time",
    title: "AI is learning to do the jobs of doctors, lawyers, and consultants",
    href: "https://time.com/7322386/ai-mercor-professional-tasks-data-annotation/",
  },
  {
    outlet: "Bloomberg",
    mark: "Bloomberg",
    markClass: "press-mark-bloomberg",
    title: "24 AI startups to watch in 2026",
    href: "https://www.bloomberg.com/features/2025-top-ai-startups/",
  },
];

function PressSection() {
  return (
    <section id="press" className="press-overview page-width" aria-labelledby="press-heading">
      <div className="press-heading-row">
        <div className="experts-lede">
          <p className="eyebrow">In the press</p>
          <h2 id="press-heading">Mercor in the news</h2>
        </div>
        <p className="press-heading-support">
          Reporting on the people, research, and infrastructure powering the
          next generation of AI.
        </p>
      </div>

      <div className="press-grid">
        {pressStories.map(({ outlet, mark, markClass, title, href }) => (
          <a className="press-card" href={href} target="_blank" rel="noreferrer" aria-label={`${outlet}: ${title}`} key={outlet}>
            <div className="card-body">
              <span className="press-card-outlet">{outlet}</span>
              <span className={`press-mark ${markClass}`} aria-hidden="true">
                {mark}
              </span>
              <span className="press-card-copy">
                <span className="press-card-title">
                  <span>{title}</span>
                  <ChevronRight aria-hidden="true" />
                </span>
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

function GetStarted() {
  const resources = [
    ["For experts", "Put your expertise to work", WORK],
    [
      "For AI labs",
      "Build with human intelligence",
      `${MERCOR}/enterprise-evals/`,
    ],
    ["For researchers", "See what AI can really do", `${MERCOR}/apex/`],
    [
      "For enterprises",
      "Make AI work for your business",
      `${MERCOR}/enterprise/`,
    ],
  ];
  return (
    <section className="get-started page-width">
      <div className="section-top">
        <h2 className="section-heading">Make your next move.</h2>
        <Actions />
      </div>
      <div className="resource-grid">
        {resources.map(([label, title, href], i) => (
          <a className="resource" href={href} key={label}>
            <div className="resource-title">
              <p className="eyebrow">{label}</p>
              <h3>
                {title}
                <span aria-hidden="true"><ArrowUpRight aria-hidden="true" /></span>
              </h3>
            </div>
            <span className="index-number">0{i + 1}</span>
          </a>
        ))}
      </div>
    </section>
  );
}

function Footer() {
  const [logoStage, setLogoStage] = useState(0);
  useEffect(() => {
    // Fresh mounts start at zero; also reset when restored from browser cache.
    const resetLogo = () => setLogoStage(0);
    window.addEventListener("pageshow", resetLogo);
    return () => window.removeEventListener("pageshow", resetLogo);
  }, []);
  const cycleLogo = () => setLogoStage((stage) => (stage + 1) % 5);
  const logoAction = [
    "Drop profession pills inside Mercor",
    "Explore the human expertise collage inside Mercor",
    "Explore the Mercor blueprint",
    "Explore the living mosaic inside Mercor",
    "Return to the blue Mercor logo",
  ][logoStage];
  const columns = [
    [
      "Experts",
      [
        ["Find work", WORK],
        ["How it works", "/experts/"],
        ["Expert stories", "/stories/"],
        ["Resources", "/resources/"],
        ["Help center", "#top"],
      ],
    ],
    [
      "Research",
      [
        ["APEX benchmarks", "/apex/"],
        ["APEX-Agents", "/apex/apex-agents-leaderboard/"],
        ["APEX-Accounting", "/apex/apex-accounting-leaderboard/"],
        ["APEX-SWE", "/apex/apex-swe-leaderboard/"],
        ["Off-the-shelf data", "/apex/off-the-shelf-data/"],
      ],
    ],
    [
      "Enterprise",
      [
        ["Enterprise AI", "/enterprise/"],
        ["Human data", "/enterprise-evals/"],
        ["Data monetization", "/data/"],
        ["Contact sales", "/partner/"],
      ],
    ],
    [
      "Company",
      [
        ["Mission", "/mission/"],
        ["Careers", "/careers/"],
        ["Blog", "/blog/"],
        ["Newsroom", "/newsroom/"],
        ["Security", SECURITY],
      ],
    ],
  ];
  const socialLinks = [
    ["Email", "/partner/", () => <BrandGlyph icon={faEnvelope} />],
    ["LinkedIn", "#top", () => <BrandGlyph icon={faLinkedinIn} />],
    ["X", "#top", () => <BrandGlyph icon={faXTwitter} />],
    ["YouTube", "#top", () => <BrandGlyph icon={faYoutube} />],
  ];
  return (
    <footer className="site-footer">
      <div className="page-width">
        <div className="footer-lede">
          <p className="eyebrow footer-eyebrow">Mercor</p>
          <p className="footer-invitation">
            Human intelligence{" "}
            <br />
            for frontier AI
          </p>
        </div>
        <div className="footer-columns">
          {columns.map(([label, links]) => (
            <div className="footer-column" key={label}>
              <h2>{label}</h2>
              <ul>
                {links.map(([text, href]) => (
                  <li key={text}>
                    <a
                      href={href.startsWith("http") ? href : `${MERCOR}${href}`}
                    >
                      {text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <p>© {new Date().getFullYear()} Mercor</p>
          <p className="footer-location">
            <Navigation aria-hidden="true" />
            San Francisco, CA
          </p>
          <nav className="footer-socials" aria-label="Contact and social links">
            {socialLinks.map(([label, href, Icon]) => (
              <a
                href={href.startsWith("#") ? href : `${MERCOR}${href}`}
                aria-label={label}
                title={label}
                key={label}
              >
                <Icon aria-hidden="true" />
              </a>
            ))}
          </nav>
        </div>
        {/* Cycle through the mark, profession pills, and editorial collage. */}
        <div
          className={`footer-wordmark${logoStage === 1 ? " is-physics" : logoStage === 2 ? " is-collage" : logoStage === 3 ? " is-blueprint" : logoStage === 4 ? " is-mosaic" : ""}`}
          data-logo-stage={logoStage}
          role="button"
          tabIndex={0}
          aria-label={logoAction}
          onClick={cycleLogo}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              if (!event.repeat) cycleLogo();
            } else if (event.key === "Escape") {
              setLogoStage(0);
            }
          }}
        >
          {/* Inlined rather than masked like .logo-mark: a CSS mask can only
              fill a shape, and this one needs a stroke as well as a fill.
              The viewBox is the artwork's measured bounds, not the file's
              nominal 33x24 - the source carries ~0.41 units of dead space on
              the right and ~0.60 below, which would stop the mark short of the
              grid's right edge. Trimmed, the shapes span the box exactly and
              line up with the columns above; the stroke's outer half is given
              room by the frame instead. */}
          <svg className="footer-wordmark-mark" viewBox="0 0 32.5859 23.3958" aria-hidden="true">
            <defs>
              <linearGradient id="footer-brand-gradient" x1="0" y1="0" x2="32.5859" y2="23.3958" gradientUnits="userSpaceOnUse">
                <stop className="brand-gradient-light" />
                <stop className="brand-gradient-base" offset=".52" />
                <stop className="brand-gradient-deep" offset="1" />
              </linearGradient>
              <clipPath id="footer-professions-clip">
                <path d="M11.429 0.0183685L14.0336 0.0109811C14.8326 0.00996522 15.6971 -0.030902 16.4898 0.083944C16.759 0.122965 17.0403 0.345268 17.2473 0.540464C17.9705 1.22243 17.8389 2.27392 17.8438 3.2366C17.8507 4.41032 17.8141 5.59909 17.8539 6.77235C17.8671 7.16233 18.0047 7.5209 18.2696 7.76782C18.5095 7.99289 18.8178 8.09379 19.123 8.04706C19.3499 8.01007 19.5605 7.88853 19.7234 7.70049C20.0368 7.34085 20.6217 6.27339 20.9005 5.81271C21.8555 4.23488 22.7839 2.6131 23.7425 1.03892C24.0034 0.610748 24.4678 0.11599 24.9313 0.0721204C26.0572 -0.034275 27.2448 0.0104732 28.3822 0.00520883C29.2994 0.0362408 30.2666 -0.0580105 31.1763 0.0671795C31.8323 0.157505 32.5262 1.05258 32.5543 1.81213C32.5947 2.89307 32.5789 3.97555 32.5789 5.05243L32.5777 11.5547L32.5785 18.1591C32.5789 19.2559 32.603 20.3794 32.5622 21.4674C32.5238 22.4912 31.7796 23.3436 30.9004 23.3662C30.0809 23.3875 29.267 23.3879 28.4447 23.3709C27.1007 23.3436 25.465 23.7915 25.0446 21.7911C24.9286 21.2286 24.9733 20.5443 24.9749 19.968L24.9836 17.0269C24.9852 16.4796 25.0002 15.9306 24.9693 15.3866C24.9199 14.5221 24.4294 13.9107 23.6535 14.0451C23.2417 14.1162 23.0419 14.4358 22.8124 14.7932L19.6585 20.0728C19.1487 20.9299 18.6051 21.8774 18.0706 22.7073C17.7811 23.1016 17.2749 23.3773 16.8204 23.3709C15.9737 23.3589 14.9137 23.5837 14.2363 22.8458C13.6442 22.2012 13.659 21.3626 13.659 20.5013C13.6591 18.7581 13.6752 17.0259 13.6584 15.2845C13.6938 14.2317 12.4011 13.5916 11.8054 14.3702C11.3613 14.9507 10.9277 15.7449 10.5465 16.391L8.17208 20.3836C7.72415 21.1395 7.26556 21.955 6.77397 22.6671C6.41241 23.1912 5.96871 23.3565 5.40289 23.3699C4.69585 23.3861 3.92504 23.3833 3.21623 23.3796C2.78215 23.3778 1.75335 23.4157 1.3836 23.3233C1.08139 23.2499 0.801382 23.0836 0.572407 22.8421C0.129698 22.3674 0.0105797 21.7892 0.00816484 21.1053C-0.00339474 17.8419 -0.00137557 14.5771 0.00614608 11.3136C0.00670031 11.0809 0.0230497 10.7623 0.0617268 10.53C0.177837 9.83191 0.670941 9.18624 1.26432 9.00199C1.75758 8.85939 2.34965 8.91236 2.85677 8.90972C3.81523 8.90478 4.76901 8.93577 5.72668 8.91804C6.33102 8.90718 8.247 8.72561 8.5 8.04706C8.97827 7.61701 8.95499 6.6485 8.97827 6.13666C9.02526 5.1042 8.86493 2.29534 9.04264 1.42128C9.11093 1.07863 9.25673 0.763602 9.46488 0.50902C9.94824 -0.0855288 10.7858 0.0375787 11.429 0.0183685Z" />
                <path d="M0 1C0 0.447716 0.447715 0 1 0L5.02869 0C5.58098 0 6.02869 0.447715 6.02869 1V4.87833C6.02869 5.43061 5.58098 5.87833 5.02869 5.87833H1C0.447716 5.87833 0 5.43061 0 4.87833V1Z" />
              </clipPath>
            </defs>
            <g id="footer-mark-shape">
            <path d="M11.429 0.0183685L14.0336 0.0109811C14.8326 0.00996522 15.6971 -0.030902 16.4898 0.083944C16.759 0.122965 17.0403 0.345268 17.2473 0.540464C17.9705 1.22243 17.8389 2.27392 17.8438 3.2366C17.8507 4.41032 17.8141 5.59909 17.8539 6.77235C17.8671 7.16233 18.0047 7.5209 18.2696 7.76782C18.5095 7.99289 18.8178 8.09379 19.123 8.04706C19.3499 8.01007 19.5605 7.88853 19.7234 7.70049C20.0368 7.34085 20.6217 6.27339 20.9005 5.81271C21.8555 4.23488 22.7839 2.6131 23.7425 1.03892C24.0034 0.610748 24.4678 0.11599 24.9313 0.0721204C26.0572 -0.034275 27.2448 0.0104732 28.3822 0.00520883C29.2994 0.0362408 30.2666 -0.0580105 31.1763 0.0671795C31.8323 0.157505 32.5262 1.05258 32.5543 1.81213C32.5947 2.89307 32.5789 3.97555 32.5789 5.05243L32.5777 11.5547L32.5785 18.1591C32.5789 19.2559 32.603 20.3794 32.5622 21.4674C32.5238 22.4912 31.7796 23.3436 30.9004 23.3662C30.0809 23.3875 29.267 23.3879 28.4447 23.3709C27.1007 23.3436 25.465 23.7915 25.0446 21.7911C24.9286 21.2286 24.9733 20.5443 24.9749 19.968L24.9836 17.0269C24.9852 16.4796 25.0002 15.9306 24.9693 15.3866C24.9199 14.5221 24.4294 13.9107 23.6535 14.0451C23.2417 14.1162 23.0419 14.4358 22.8124 14.7932L19.6585 20.0728C19.1487 20.9299 18.6051 21.8774 18.0706 22.7073C17.7811 23.1016 17.2749 23.3773 16.8204 23.3709C15.9737 23.3589 14.9137 23.5837 14.2363 22.8458C13.6442 22.2012 13.659 21.3626 13.659 20.5013C13.6591 18.7581 13.6752 17.0259 13.6584 15.2845C13.6938 14.2317 12.4011 13.5916 11.8054 14.3702C11.3613 14.9507 10.9277 15.7449 10.5465 16.391L8.17208 20.3836C7.72415 21.1395 7.26556 21.955 6.77397 22.6671C6.41241 23.1912 5.96871 23.3565 5.40289 23.3699C4.69585 23.3861 3.92504 23.3833 3.21623 23.3796C2.78215 23.3778 1.75335 23.4157 1.3836 23.3233C1.08139 23.2499 0.801382 23.0836 0.572407 22.8421C0.129698 22.3674 0.0105797 21.7892 0.00816484 21.1053C-0.00339474 17.8419 -0.00137557 14.5771 0.00614608 11.3136C0.00670031 11.0809 0.0230497 10.7623 0.0617268 10.53C0.177837 9.83191 0.670941 9.18624 1.26432 9.00199C1.75758 8.85939 2.34965 8.91236 2.85677 8.90972C3.81523 8.90478 4.76901 8.93577 5.72668 8.91804C6.33102 8.90718 8.247 8.72561 8.5 8.04706C8.97827 7.61701 8.95499 6.6485 8.97827 6.13666C9.02526 5.1042 8.86493 2.29534 9.04264 1.42128C9.11093 1.07863 9.25673 0.763602 9.46488 0.50902C9.94824 -0.0855288 10.7858 0.0375787 11.429 0.0183685Z" />
            <path d="M0 1C0 0.447716 0.447715 0 1 0L5.02869 0C5.58098 0 6.02869 0.447715 6.02869 1V4.87833C6.02869 5.43061 5.58098 5.87833 5.02869 5.87833H1C0.447716 5.87833 0 5.43061 0 4.87833V1Z" />
            </g>
            <Suspense fallback={null}>
              {logoStage === 1 && <ProfessionPhysics run={1} />}
              {logoStage === 2 && <EditorialCollage />}
              {logoStage === 4 && <LivingMosaic />}
              {logoStage === 3 && <Blueprint />}
            </Suspense>
          </svg>
        </div>
      </div>
    </footer>
  );
}

const CURSOR_TARGETS = "a[href], button:not(:disabled), [role=button], input:not(:disabled):not([type=hidden]), select:not(:disabled), summary"

function CustomCursor() {
  const cursorRef = useRef(null);
  const shapeRef = useRef(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    const shape = shapeRef.current;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!cursor || !shape) return;

    let audioContext = null;
    let lastHoverSound = 0;
    const soundTarget = (target) => {
      const element = target instanceof Element ? target.closest(CURSOR_TARGETS) : null;
      return element && !element.closest('[aria-disabled="true"], [inert], :disabled') ? element : null;
    };
    const unlockAudio = () => {
      if (typeof window.AudioContext !== "function") return;
      try {
        audioContext ??= new AudioContext();
        if (audioContext.state === "suspended") void audioContext.resume().catch(() => {});
      } catch { /* Audio may be unavailable in an embedded browser. */ }
    };
    const playSound = (kind) => {
      if (document.hidden || audioContext?.state !== "running") return;
      const hover = kind === "hover";
      const now = audioContext.currentTime + 0.005;
      const duration = hover ? 0.028 : 0.045;
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(hover ? 1050 : 680, now);
      oscillator.frequency.exponentialRampToValueAtTime(hover ? 740 : 340, now + duration);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(hover ? 0.012 : 0.024, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start(now);
      oscillator.stop(now + duration + 0.005);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    };
    const hoverSound = (event) => {
      if (event.pointerType !== "mouse" || !event.isTrusted) return;
      const target = soundTarget(event.target);
      if (!target || target === soundTarget(event.relatedTarget)) return;
      const now = performance.now();
      if (now - lastHoverSound < 80) return;
      lastHoverSound = now;
      // Browsers permit hover audio only after the first user interaction.
      playSound("hover");
    };
    const clickSound = (event) => {
      if (!event.isTrusted || !soundTarget(event.target)) return;
      unlockAudio();
      if (audioContext?.state === "suspended") {
        void audioContext.resume().then(() => playSound("click")).catch(() => {});
      } else playSound("click");
    };
    let positioned = false;
    let animationFrame = 0;
    let previousTime = 0;
    let currentX = 0;
    let currentY = 0;
    let targetX = 0;
    let targetY = 0;

    const updateLogoContrast = () => {
      // Hit-test the eased cursor position, not the entire SVG bounding box:
      // the gaps between the logo's lobes should retain the regular cursor.
      const hit = document.elementFromPoint(currentX, currentY);
      cursor.dataset.overLogo = String(Boolean(hit?.closest("#footer-mark-shape")));
    };

    const render = (time) => {
      const elapsed = previousTime ? Math.min(time - previousTime, 50) : 16;
      previousTime = time;
      const amount = 1 - Math.exp(-elapsed / 70);
      currentX += (targetX - currentX) * amount;
      currentY += (targetY - currentY) * amount;
      cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
      updateLogoContrast();

      if (Math.abs(targetX - currentX) > 0.05 || Math.abs(targetY - currentY) > 0.05) {
        animationFrame = requestAnimationFrame(render);
      } else {
        currentX = targetX;
        currentY = targetY;
        cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
        animationFrame = 0;
      }
    };

    const move = (event) => {
      if (!finePointer.matches || event.pointerType !== "mouse" || document.hidden) return;
      targetX = event.clientX;
      targetY = event.clientY;

      if (!positioned) {
        currentX = targetX;
        currentY = targetY;
        cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
        positioned = true;
      } else if (!animationFrame) {
        previousTime = 0;
        animationFrame = requestAnimationFrame(render);
      }

      document.documentElement.classList.add("has-custom-cursor");
      cursor.dataset.visible = "true";
      cursor.dataset.interactive = String(event.target instanceof Element && Boolean(event.target.closest(CURSOR_TARGETS)));
      updateLogoContrast();
    };

    const hide = () => {
      cursor.dataset.visible = "false";
      document.documentElement.classList.remove("has-custom-cursor");
      positioned = false;
      previousTime = 0;
      cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      gsap.killTweensOf(shape);
      gsap.set(shape, { scale: 1 });
    };

    const leave = (event) => {
      if (!event.relatedTarget) hide();
    };

    const pressEmptySpace = (event) => {
      move(event);
      if (!positioned || event.pointerType !== "mouse" || event.button !== 0 || !(event.target instanceof Element) || event.target.closest(CURSOR_TARGETS)) return;

      gsap.fromTo(shape, { scale: 0.85 }, { scale: 1, duration: 0.16, ease: "power2.out", overwrite: true });

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof window.AudioContext !== "function") return;
      audioContext ??= new AudioContext();

      const play = () => {
        if (audioContext.state !== "running") return;
        const now = audioContext.currentTime + 0.01;
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(720, now);
        oscillator.frequency.exponentialRampToValueAtTime(420, now + 0.018);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.018, now + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
        oscillator.connect(gain).connect(audioContext.destination);
        oscillator.start(now);
        oscillator.stop(now + 0.024);
        oscillator.onended = () => {
          oscillator.disconnect();
          gain.disconnect();
        };
      };
      if (audioContext.state === "suspended") {
        void audioContext.resume().then(play).catch(() => {});
      } else {
        play();
      }
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("scroll", updateLogoContrast, { passive: true });
    document.addEventListener("pointerdown", pressEmptySpace);
    document.addEventListener("pointerdown", unlockAudio, { passive: true });
    document.addEventListener("pointerover", hoverSound, { passive: true });
    document.addEventListener("click", clickSound, true);
    window.addEventListener("blur", hide);
    window.addEventListener("pageshow", hide);
    window.addEventListener("pagehide", hide);
    const handleVisibility = () => {
      if (document.hidden) hide();
    };

    document.addEventListener("visibilitychange", handleVisibility);
    document.addEventListener("pointerout", leave);
    document.addEventListener("pointercancel", hide);
    finePointer.addEventListener("change", hide);

    return () => {
      document.documentElement.classList.remove("has-custom-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("scroll", updateLogoContrast);
      document.removeEventListener("pointerdown", pressEmptySpace);
      document.removeEventListener("pointerdown", unlockAudio);
      document.removeEventListener("pointerover", hoverSound);
      document.removeEventListener("click", clickSound, true);
      window.removeEventListener("blur", hide);
      window.removeEventListener("pageshow", hide);
      window.removeEventListener("pagehide", hide);
      document.removeEventListener("visibilitychange", handleVisibility);
      document.removeEventListener("pointerout", leave);
      document.removeEventListener("pointercancel", hide);
      finePointer.removeEventListener("change", hide);
      cancelAnimationFrame(animationFrame);
      gsap.killTweensOf(shape);
      void audioContext?.close();
    };
  }, []);

  return (
    <div ref={cursorRef} className="custom-cursor" aria-hidden="true">
      <span ref={shapeRef} className="custom-cursor-shape" />
    </div>
  );
}

export default function App() {
  return (
    <>
      <SmoothScroll />
      <ThemeController />
      <RevealAnimations />
      <CustomCursor />
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <div id="top" />
      <Header />
      <FontSwitcher />
      <main id="main">
        <Hero />
        <ExpertsSection />
        <ResearchSection />
        <EnterpriseSection />
        <BlogSection />
        <PressSection />
      </main>
      <Footer />
    </>
  );
}
