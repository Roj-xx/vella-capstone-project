import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api from "../services/api";
import vellaWhiteLogo from "../assets/vella-landing/vella-white 1.png";
import vellaRedLogo from "../assets/vella-landing/vella-red.png";
import homePhone from "../assets/vella-landing/home-page.png";
import splashPhone from "../assets/vella-landing/splash-screen.png.png";
import mobile1Phone from "../assets/vella-landing/mobile-1.png";
import mobile2Phone from "../assets/vella-landing/mobile-2.png";
import bloodRequestsImg from "../assets/vella-landing/blood-requests.png";
import donationDrivesImg from "../assets/vella-landing/donation-drives.png";
import eligibilityImg from "../assets/vella-landing/eligibility.png";
import donationHistoryImg from "../assets/vella-landing/donation-history.png";
import donorCardImg from "../assets/vella-landing/donor-card.png";
import lawigProfileImg from "../assets/vella-landing/lawig-profile.png";
import rodelasProfileImg from "../assets/vella-landing/rodelas-profile.png";
import opisProfileImg from "../assets/vella-landing/opis-profile.png";
import lagunaProfileImg from "../assets/vella-landing/laguna-profile.png";
import userPic1 from "../assets/vella-landing/user-pictures/1.png";
import userPic2 from "../assets/vella-landing/user-pictures/2.png";
import userPic3 from "../assets/vella-landing/user-pictures/3.png";
import userPic4 from "../assets/vella-landing/user-pictures/4.png";
import userPic5 from "../assets/vella-landing/user-pictures/5.png";
import userPic6 from "../assets/vella-landing/user-pictures/6.png";
import userPic7 from "../assets/vella-landing/user-pictures/7.png";
import userPic8 from "../assets/vella-landing/user-pictures/8.png";
import userPic9 from "../assets/vella-landing/user-pictures/9.png";
import "../styles/landing.css";

// Latest published APK. Its file still carries the pre-renumbering name
// (v1.2.0 = v0.3.0); change both lines when the v0.9.0 APK is published.
export const DOWNLOAD_URL = "https://github.com/Roj-xx/vella-android-download/releases/download/v1.2.0/vella-v1.2.0.apk";
export const APP_VERSION = "v0.3.0";
const VELLA_FACEBOOK_URL = "https://www.facebook.com/vella.savinglives";

const NAV_ITEMS = [
  { id: "home", label: "Home", href: "#home" },
  { id: "about", label: "About", href: "#about" },
  { id: "challenge", label: "Gap", href: "#challenge" },
  { id: "features", label: "Features", href: "#features" },
  { id: "team", label: "Team", href: "#team" },
];

const SECTION_THEMES = {
  home: "dark",
  about: "light",
  challenge: "dark",
  features: "light",
  team: "dark",
  cta: "dark",
};

const ALL_SECTION_IDS = ["home", "about", "challenge", "features", "team", "cta"];

const isReducedMotionPreferred = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ==================================================
   LEGACY HeroBackground
   Kept exported because ReleaseNotes.jsx and
   LegalDocs.jsx import it (styled by lib landing.css).
   ================================================== */
export function HeroBackground() {
  const backgroundRef = useRef(null);

  useEffect(() => {
    const background = backgroundRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame;
    const updatePointerLight = (event) => {
      if (reducedMotion.matches || event.pointerType === "touch") return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        background?.style.setProperty("--pointer-shift-x", `${(event.clientX - window.innerWidth / 2) * 0.16}px`);
        background?.style.setProperty("--pointer-shift-y", `${(event.clientY - window.innerHeight / 2) * 0.16}px`);
      });
    };
    window.addEventListener("pointermove", updatePointerLight, { passive: true });
    return () => {
      window.removeEventListener("pointermove", updatePointerLight);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div className="hero-background" ref={backgroundRef} aria-hidden="true">
      <div className="gradient gradient-one" />
      <div className="gradient gradient-two" />
      <div className="gradient gradient-three" />
      <div className="gradient gradient-four" />
      <div className="color-tide" />
      <div className="glow-bubble glow-bubble-one" />
      <div className="glow-bubble glow-bubble-two" />
      <div className="glow-bubble glow-bubble-three" />
      <div className="interactive-light" />
      <div className="light-trail light-trail-one" />
      <div className="light-trail light-trail-two" />
      <div className="light-wave light-wave-one" />
      <div className="light-wave light-wave-two" />
      <div className="ambient-particle ambient-particle-one" />
      <div className="ambient-particle ambient-particle-two" />
      <div className="ambient-particle ambient-particle-three" />
      <div className="ambient-particle ambient-particle-four" />
      <div className="ambient-light" />
    </div>
  );
}

/* ==================================================
   NEW HeroBackground (rich hero used on the Home page)
   ================================================== */
function HeroBackdrop() {
  const backgroundRef = useRef(null);
  const lightRef = useRef(null);

  useEffect(() => {
    const background = backgroundRef.current;
    const light = lightRef.current;
    if (!background || !light) return undefined;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarsePointerQuery = window.matchMedia("(pointer: coarse)");
    if (reducedMotionQuery.matches || coarsePointerQuery.matches) {
      return undefined;
    }

    const heroSection = background.closest(".hero-section") || background.parentElement;
    if (!heroSection) return undefined;

    const RESTING_OPACITY = 0.32;
    const ACTIVE_OPACITY = 0.68;
    const MAX_SHIFT_X = 220;
    const MAX_SHIFT_Y = 120;
    const LERP_FACTOR = 0.055;
    const OPACITY_LERP = 0.04;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let targetOpacity = RESTING_OPACITY;
    let currentOpacity = RESTING_OPACITY;

    let animId = null;
    let isInside = false;

    let rect = heroSection.getBoundingClientRect();
    const updateRect = () => {
      if (heroSection) {
        rect = heroSection.getBoundingClientRect();
      }
    };

    const applyStyles = (x, y, opacity) => {
      light.style.transform = `translate3d(calc(-50% + ${x.toFixed(2)}px), calc(-50% + ${y.toFixed(2)}px), 0)`;
      light.style.opacity = opacity.toFixed(3);
    };

    const tick = () => {
      currentX += (targetX - currentX) * LERP_FACTOR;
      currentY += (targetY - currentY) * LERP_FACTOR;
      currentOpacity += (targetOpacity - currentOpacity) * OPACITY_LERP;

      applyStyles(currentX, currentY, currentOpacity);

      const isMoving = Math.abs(targetX - currentX) > 0.08 || Math.abs(targetY - currentY) > 0.08;
      const isFading = Math.abs(targetOpacity - currentOpacity) > 0.003;

      if (isMoving || isFading) {
        animId = requestAnimationFrame(tick);
      } else {
        currentX = targetX;
        currentY = targetY;
        currentOpacity = targetOpacity;
        applyStyles(currentX, currentY, currentOpacity);
        animId = null;
      }
    };

    const startLoop = () => {
      if (!animId) {
        animId = requestAnimationFrame(tick);
      }
    };

    const handlePointerEnter = (event) => {
      if (event.pointerType === "touch") return;
      isInside = true;
      updateRect();
      targetOpacity = ACTIVE_OPACITY;
      startLoop();
    };

    const handlePointerMove = (event) => {
      if (event.pointerType === "touch") return;

      if (!isInside) {
        isInside = true;
        updateRect();
        targetOpacity = ACTIVE_OPACITY;
      }

      const relX = (event.clientX - rect.left) / rect.width;
      const relY = (event.clientY - rect.top) / rect.height;
      const normX = Math.max(-1, Math.min(1, (relX - 0.5) * 2));
      const normY = Math.max(-1, Math.min(1, (relY - 0.5) * 2));

      targetX = normX * MAX_SHIFT_X;
      targetY = normY * MAX_SHIFT_Y;

      startLoop();
    };

    const handlePointerLeave = () => {
      isInside = false;
      targetX = 0;
      targetY = 0;
      targetOpacity = RESTING_OPACITY;
      startLoop();
    };

    heroSection.addEventListener("pointerenter", handlePointerEnter, { passive: true });
    heroSection.addEventListener("pointermove", handlePointerMove, { passive: true });
    heroSection.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("resize", updateRect, { passive: true });
    window.addEventListener("scroll", updateRect, { passive: true });
    window.addEventListener("blur", handlePointerLeave, { passive: true });

    return () => {
      heroSection.removeEventListener("pointerenter", handlePointerEnter);
      heroSection.removeEventListener("pointermove", handlePointerMove);
      heroSection.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect);
      window.removeEventListener("blur", handlePointerLeave);
      if (animId) cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <div className="hero-background" ref={backgroundRef} aria-hidden="true">
      <div className="gradient gradient-one" />
      <div className="gradient gradient-two" />
      <div className="gradient gradient-three" />
      <div className="gradient gradient-four" />
      <div className="color-tide" />
      <div className="glow-bubble glow-bubble-one" />
      <div className="glow-bubble glow-bubble-two" />
      <div className="glow-bubble glow-bubble-three" />

      <div className="interactive-light" ref={lightRef} />

      <div className="light-trail light-trail-one" />
      <div className="light-trail light-trail-two" />

      <div className="hero-waving-gradient" aria-hidden="true">
        <div className="hero-wave-band hero-wave-band-primary" />
        <div className="hero-wave-band hero-wave-band-secondary" />
        <div className="hero-wave-band hero-wave-band-accent" />
        <div className="hero-wave-svg-wrap">
          <svg
            className="hero-wave-svg hero-wave-svg-one"
            viewBox="0 0 1600 360"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="none"
          >
            <path
              d="M-100,180 C240,60 540,300 880,160 C1220,20 1480,260 1750,150"
              stroke="url(#vellaWaveGrad1)"
              strokeWidth="85"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="vellaWaveGrad1" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#8a0012" stopOpacity="0" />
                <stop offset="22%" stopColor="#ba0c1c" stopOpacity="0.35" />
                <stop offset="48%" stopColor="#ff4557" stopOpacity="0.65" />
                <stop offset="70%" stopColor="#ff8595" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#66000c" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>
          <svg
            className="hero-wave-svg hero-wave-svg-two"
            viewBox="0 0 1600 360"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            preserveAspectRatio="none"
          >
            <path
              d="M-100,200 C280,310 580,70 920,220 C1260,370 1460,90 1750,210"
              stroke="url(#vellaWaveGrad2)"
              strokeWidth="70"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="vellaWaveGrad2" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#54000b" stopOpacity="0" />
                <stop offset="28%" stopColor="#c7190c" stopOpacity="0.32" />
                <stop offset="52%" stopColor="#ff8266" stopOpacity="0.5" />
                <stop offset="76%" stopColor="#e0211f" stopOpacity="0.28" />
                <stop offset="100%" stopColor="#400007" stopOpacity="0" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>

      <div className="ambient-particle ambient-particle-one" />
      <div className="ambient-particle ambient-particle-two" />
      <div className="ambient-particle ambient-particle-three" />
      <div className="ambient-particle ambient-particle-four" />

      <div className="ambient-light" />

      <div className="hero-ambient-blob hero-blob-crimson" />
      <div className="hero-ambient-blob hero-blob-gold" />
      <div className="hero-ambient-blob hero-blob-ruby" />

      <div className="hero-noise" />
    </div>
  );
}

/* ==================================================
   HERO
   ================================================== */
const DEFAULT_HERO_STATS = {
  registeredUsers: {
    value: null,
    suffix: "",
    label: "Registered Users",
  },
  verifiedDonors: {
    value: null,
    suffix: "",
    label: "Verified Donors",
  },
};

function resolveStat(statProp, defaultStat) {
  if (!statProp && statProp !== 0) return defaultStat;
  if (typeof statProp === "number") {
    return { ...defaultStat, value: statProp };
  }
  if (typeof statProp === "string") {
    const match = statProp.match(/^([\d,]+)(.*)$/);
    if (match) {
      const num = parseInt(match[1].replace(/,/g, ""), 10);
      return {
        ...defaultStat,
        value: isNaN(num) ? statProp : num,
        suffix: match[2] || "",
      };
    }
    return { ...defaultStat, value: statProp, suffix: "" };
  }
  return { ...defaultStat, ...statProp };
}

function AnimatedCounter({ value, suffix = "", placeholder = "—", startDelay = 1350 }) {
  const isNumeric = typeof value === "number";
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isNumeric || isReducedMotionPreferred()) return undefined;

    let startTime = null;
    let animFrame = null;
    const duration = 1200;

    const animate = (time) => {
      if (!startTime) startTime = time;
      const progress = Math.min((time - startTime) / duration, 1);
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setCount(Math.round(eased * value));

      if (progress < 1) {
        animFrame = requestAnimationFrame(animate);
      }
    };

    const timer = setTimeout(() => {
      animFrame = requestAnimationFrame(animate);
    }, startDelay);

    return () => {
      clearTimeout(timer);
      if (animFrame) cancelAnimationFrame(animFrame);
    };
  }, [isNumeric, value, startDelay]);

  if (!isNumeric) {
    return <>{value ?? placeholder}</>;
  }

  if (isReducedMotionPreferred()) {
    return (
      <>
        {value.toLocaleString()}
        {suffix}
      </>
    );
  }

  return (
    <>
      {count.toLocaleString()}
      {suffix}
    </>
  );
}

function Hero({ stats }) {
  const usersStat = resolveStat(stats?.registeredUsers, DEFAULT_HERO_STATS.registeredUsers);
  const donorsStat = resolveStat(stats?.verifiedDonors, DEFAULT_HERO_STATS.verifiedDonors);
  const sectionRef = useRef(null);
  const [animKey, setAnimKey] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || isReducedMotionPreferred()) return undefined;

    let isCurrentlyVisible = true;
    let lastAnimTime = 0;

    const replayAnimation = () => {
      const now = performance.now();
      if (now - lastAnimTime < 500) return;
      lastAnimTime = now;

      setIsVisible(false);
      requestAnimationFrame(() => {
        setIsVisible(true);
        setAnimKey((prev) => prev + 1);
      });
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!isCurrentlyVisible) {
            isCurrentlyVisible = true;
            replayAnimation();
          }
        } else {
          if (isCurrentlyVisible) {
            isCurrentlyVisible = false;
            setIsVisible(false);
          }
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(section);

    const handleNavigation = (e) => {
      const target = e?.detail?.hash || e?.detail?.to || window.location.hash;
      if (
        target === "#top" ||
        target === "/#top" ||
        target === "#home" ||
        target === "/#home" ||
        target === "" ||
        target === "/" ||
        target === "#hero"
      ) {
        replayAnimation();
      }
    };

    window.addEventListener("vella-navigate", handleNavigation);
    window.addEventListener("hashchange", handleNavigation);

    return () => {
      observer.disconnect();
      window.removeEventListener("vella-navigate", handleNavigation);
      window.removeEventListener("hashchange", handleNavigation);
    };
  }, []);

  return (
    <section
      id="home"
      className={`hero-section relative min-h-screen overflow-hidden bg-[#210000] text-white${isVisible ? " hero-visible" : ""}`}
      ref={sectionRef}
    >
      <HeroBackdrop />

      <div
        id="top"
        key={animKey}
        className="hero-content relative z-10 mx-auto grid min-h-screen items-center"
      >
        <div className="hero-copy">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-indicator" aria-hidden="true" />
            <span className="hero-eyebrow-text">VIRTUAL ENHANCED LIFELINE FOR LIFEBLOOD ACCESSIBILITY</span>
          </div>

          <h1 className="hero-title">
            <span className="hero-title-line-wrapper">
              <span className="hero-title-line hero-title-line-1">Saving Lives,</span>
            </span>
            <span className="hero-title-line-wrapper">
              <span className="hero-title-line hero-title-line-2">is Just a</span>
            </span>
            <span className="hero-title-line-wrapper">
              <span className="hero-title-line hero-title-line-3">
                <span className="hero-accent">Heartbeat</span> Away.
              </span>
            </span>
          </h1>

          <p className="hero-description">
            VELLA connects blood donors and healthcare institutions through one centralized platform for smarter, more accessible blood donation.
          </p>

          <div className="hero-download">
            <div className="hero-cta-group">
              <a className="download-button" href={DOWNLOAD_URL} download>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M8.35 7.45 7.3 5.67a.45.45 0 0 1 .78-.45l1.1 1.86a5.04 5.04 0 0 1 5.64 0l1.1-1.86a.45.45 0 1 1 .78.45l-1.05 1.78A4.75 4.75 0 0 1 17 10H7a4.75 4.75 0 0 1 1.35-2.55ZM7 10.7h10v6.15A2.15 2.15 0 0 1 14.85 19h-5.7A2.15 2.15 0 0 1 7 16.85V10.7Z" />
                  <rect x="4.7" y="10.7" width="1.55" height="5.7" rx=".775" />
                  <rect x="17.75" y="10.7" width="1.55" height="5.7" rx=".775" />
                  <rect x="8.1" y="17.7" width="1.65" height="3.1" rx=".825" />
                  <rect x="14.25" y="17.7" width="1.65" height="3.1" rx=".825" />
                  <circle cx="9.7" cy="8.8" r=".55" fill="#c7190c" />
                  <circle cx="14.3" cy="8.8" r=".55" fill="#c7190c" />
                </svg>
                Get the App
              </a>

              <a
                href="#about"
                className="secondary-cta-button"
                onClick={(e) => {
                  e.preventDefault();
                  const target = document.querySelector("#about") || document.querySelector("#challenge");
                  if (target) {
                    target.scrollIntoView({ behavior: "smooth" });
                    window.history.pushState(null, "", "#about");
                  }
                }}
              >
                <span>Learn More</span>
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path d="M3.5 8h9m-4-4 4 4-4 4" />
                </svg>
              </a>
            </div>

            <div className="hero-metadata">
              <span className="hero-meta-platform">Android App</span>
              <span className="hero-meta-sep" aria-hidden="true">•</span>
              <span className="hero-meta-version">{APP_VERSION}</span>
              <span className="hero-meta-sep" aria-hidden="true">•</span>
              <Link className="hero-meta-notes" to="/releases">
                View Release Notes
              </Link>
            </div>

            {/* hero stats */}
            <div className="hero-stats" aria-label="Platform Credibility Statistics">
              <div className="hero-stat-item hero-stat-item-1">
                <span className="hero-stat-number">
                  <AnimatedCounter
                    value={usersStat.value}
                    suffix={usersStat.suffix}
                    startDelay={1350}
                  />
                </span>
                <span className="hero-stat-label">{usersStat.label}</span>
              </div>
              <div className="hero-stat-divider" aria-hidden="true" />
              <div className="hero-stat-item hero-stat-item-2">
                <span className="hero-stat-number">
                  <AnimatedCounter
                    value={donorsStat.value}
                    suffix={donorsStat.suffix}
                    startDelay={1480}
                  />
                </span>
                <span className="hero-stat-label">{donorsStat.label}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="phone-stage" aria-hidden="true">
          <div className="phone-stage-glow" />

          <div className="phone phone-back phone-desktop">
            <img
              src={splashPhone}
              alt=""
              width="4050"
              height="4050"
              loading="eager"
              decoding="async"
            />
          </div>
          <div className="phone phone-front phone-desktop">
            <img
              src={homePhone}
              alt=""
              width="3994"
              height="3994"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
          </div>

          <div className="phone phone-mobile phone-mobile-1">
            <img
              src={mobile1Phone}
              alt=""
              width="4114"
              height="4114"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="phone phone-mobile phone-mobile-2">
            <img
              src={mobile2Phone}
              alt=""
              width="3960"
              height="3858"
              loading="lazy"
              decoding="async"
            />
          </div>
        </div>
      </div>

      <a className="scroll-indicator" href="#about" aria-label="Scroll to About VELLA">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m6 9 6 6 6-6" />
        </svg>
      </a>
    </section>
  );
}

/* ==================================================
   NAVBAR
   ================================================== */
function Navbar() {
  const [isScrolled, setIsScrolled] = useState(() => {
    if (typeof window !== "undefined") {
      return window.scrollY > 20;
    }
    return false;
  });
  const [navbarTheme, setNavbarTheme] = useState("dark");
  const [activeSection, setActiveSection] = useState(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      const hashId = window.location.hash.replace("#", "");
      if (NAV_ITEMS.some((item) => item.id === hashId)) {
        return hashId;
      }
    }
    return "home";
  });
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const panelRef = useRef(null);
  const toggleRef = useRef(null);

  useEffect(() => {
    let ticking = false;

    const updateNavbarContext = () => {
      const scrollY = window.scrollY;
      const scrolled = scrollY > 20;
      setIsScrolled((prev) => (prev !== scrolled ? scrolled : prev));

      const navbarY = 65;
      let detectedTheme = "dark";

      for (let i = 0; i < ALL_SECTION_IDS.length; i++) {
        const el = document.getElementById(ALL_SECTION_IDS[i]);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= navbarY && rect.bottom > navbarY) {
            detectedTheme = SECTION_THEMES[ALL_SECTION_IDS[i]] || "dark";
            break;
          }
        }
      }

      setNavbarTheme((prev) => (prev !== detectedTheme ? detectedTheme : prev));

      if (scrollY < 80) {
        setActiveSection("home");
      } else if (
        window.innerHeight + scrollY >=
        document.documentElement.scrollHeight - 90
      ) {
        setActiveSection("team");
      } else {
        const focalY = Math.max(90, Math.min(window.innerHeight * 0.28, 260));
        for (let i = 0; i < NAV_ITEMS.length; i++) {
          const id = NAV_ITEMS[i].id;
          const el = document.getElementById(id);
          if (el) {
            const rect = el.getBoundingClientRect();
            if (rect.top <= focalY && rect.bottom > focalY) {
              setActiveSection(id);
              break;
            }
          }
        }
      }

      ticking = false;
    };

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateNavbarContext);
        ticking = true;
      }
    };

    updateNavbarContext();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });

    const handleHashChange = () => {
      const hashId = window.location.hash.replace("#", "");
      if (NAV_ITEMS.some((item) => item.id === hashId)) {
        setActiveSection(hashId);
      }
    };
    window.addEventListener("hashchange", handleHashChange);

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  useEffect(() => {
    if (!isMenuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  useEffect(() => {
    const desktopQuery = window.matchMedia("(min-width: 901px)");
    const handleChange = (event) => {
      if (event.matches) setIsMenuOpen(false);
    };
    desktopQuery.addEventListener("change", handleChange);
    return () => desktopQuery.removeEventListener("change", handleChange);
  }, []);

  const closeMenu = () => setIsMenuOpen(false);

  const handleLinkClick = (event, id) => {
    event.preventDefault();
    closeMenu();

    setActiveSection(id);

    const targetEl = document.getElementById(id);
    if (targetEl) {
      targetEl.scrollIntoView({ behavior: "smooth" });
      window.history.pushState(null, "", `#${id}`);
    }

    if (id === "about") {
      window.dispatchEvent(new CustomEvent("vella-navigate-about"));
    }
  };

  const isItemActive = (id) => activeSection === id;

  return (
    <>
      <nav
        className={`site-nav${isScrolled ? " site-nav-glass" : " site-nav--top"} site-nav--${navbarTheme}`}
        aria-label="Main navigation"
      >
        <a
          className="nav-brand"
          href="#home"
          onClick={(e) => handleLinkClick(e, "home")}
          aria-label="Vella Home"
        >
          <span className="nav-brand-mark" aria-hidden="true">
            <img
              src={vellaWhiteLogo}
              alt=""
              className="nav-brand-logo nav-brand-logo--white"
              width="426"
              height="426"
              loading="eager"
              fetchPriority="high"
              decoding="async"
            />
            <img
              src={vellaRedLogo}
              alt=""
              className="nav-brand-logo nav-brand-logo--red"
              width="2009"
              height="2340"
              loading="lazy"
              decoding="async"
            />
          </span>
          <strong className="nav-brand-text-wrap">
            <span className="nav-brand-text nav-brand-text--white">vella</span>
            <span className="nav-brand-text nav-brand-text--red">vella</span>
          </strong>
        </a>

        <ul className="nav-links">
          {NAV_ITEMS.map(({ id, label, href }) => {
            const active = isItemActive(id);
            return (
              <li key={id}>
                <a
                  href={href}
                  onClick={(e) => handleLinkClick(e, id)}
                  className={active ? "active" : undefined}
                  aria-current={active ? "location" : undefined}
                >
                  {label}
                </a>
              </li>
            );
          })}
        </ul>

        <button
          type="button"
          className="nav-toggle"
          ref={toggleRef}
          onClick={() => setIsMenuOpen((open) => !open)}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-nav-panel"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
        >
          <span
            className={`nav-toggle-bars${isMenuOpen ? " nav-toggle-open" : ""}`}
            aria-hidden="true"
          >
            <span />
            <span />
            <span />
          </span>
        </button>
      </nav>

      <div
        className={`mobile-nav-overlay${isMenuOpen ? " mobile-nav-open" : ""} mobile-nav-overlay--${navbarTheme}`}
        onClick={closeMenu}
        aria-hidden={!isMenuOpen}
      >
        <div
          className="mobile-nav-panel"
          id="mobile-nav-panel"
          ref={panelRef}
          onClick={(event) => event.stopPropagation()}
        >
          <ul className="mobile-nav-links">
            {NAV_ITEMS.map(({ id, label, href }) => {
              const active = isItemActive(id);
              return (
                <li key={id}>
                  <a
                    href={href}
                    onClick={(e) => handleLinkClick(e, id)}
                    className={active ? "active" : undefined}
                    aria-current={active ? "location" : undefined}
                  >
                    {label}
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </>
  );
}

/* ==================================================
   ABOUT VELLA
   ================================================== */
const CAROUSEL_PHOTOS = [
  { id: "photo-1", src: userPic1, alt: "Participant evaluating VELLA app during user testing session 1" },
  { id: "photo-2", src: userPic2, alt: "Healthcare professional and participant testing VELLA donation workflow" },
  { id: "photo-3", src: userPic3, alt: "Participant reviewing VELLA mobile interface" },
  { id: "photo-4", src: userPic4, alt: "Donor testing VELLA blood request notification experience" },
  { id: "photo-5", src: userPic5, alt: "User exploring donation eligibility features in VELLA" },
  { id: "photo-6", src: userPic6, alt: "Participant reviewing blood drive schedule in VELLA" },
  { id: "photo-7", src: userPic7, alt: "Testing session with healthcare partner" },
  { id: "photo-8", src: userPic8, alt: "User validating blood donation response experience" },
  { id: "photo-9", src: userPic9, alt: "Real user interacting with VELLA mobile application" },
];

const INFO_DATA = {
  mission: {
    label: "Our Mission",
    badge: "OUR MISSION",
    title: "Strengthening Blood Donation Coordination",
    description:
      "To strengthen donor mobilization, participation, and coordination among blood donors and healthcare institutions through a centralized digital platform that improves communication, blood donation activities, and the management of donation information.",
  },
  vision: {
    label: "Our Vision",
    badge: "OUR VISION",
    title: "Building a More Connected Blood Donation Network",
    description:
      "To contribute to a more responsive and sustainable blood donation network where donors and healthcare institutions are better connected, blood donation activities are more efficiently coordinated, and information supports better planning and decision-making.",
  },
};

function AboutVella() {
  const [isRevealed, setIsRevealed] = useState(isReducedMotionPreferred);
  const [isInView, setIsInView] = useState(true);
  const [isTextAnimating, setIsTextAnimating] = useState(true);
  const [selectedInfo, setSelectedInfo] = useState(null);

  const sectionRef = useRef(null);

  const toggleInfo = (type) => {
    setSelectedInfo((current) => (current === type ? null : type));
  };

  const triggerTextAnimation = useCallback(() => {
    if (isReducedMotionPreferred()) return;
    setIsTextAnimating(false);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setIsTextAnimating(true);
      });
    });
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || isReducedMotionPreferred()) return undefined;

    let hasBeenVisible = false;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsRevealed(true);
          setIsInView(true);
          if (!hasBeenVisible) {
            hasBeenVisible = true;
            triggerTextAnimation();
          }
        } else {
          setIsInView(false);
          hasBeenVisible = false;
        }
      },
      { threshold: 0.12 }
    );

    observer.observe(section);

    const handleNavigate = () => {
      triggerTextAnimation();
    };

    window.addEventListener("vella-navigate-about", handleNavigate);

    return () => {
      observer.disconnect();
      window.removeEventListener("vella-navigate-about", handleNavigate);
    };
  }, [triggerTextAnimation]);

  return (
    <section
      id="about"
      className={`about-vella${isRevealed ? " about-vella--revealed" : ""}${isInView ? " about-vella--in-view" : ""}`}
      ref={sectionRef}
      aria-labelledby="about-vella-heading"
    >
      <div className="about-vella__container">
        <div className={`about-vella__content${isTextAnimating ? " about-text-enter" : ""}`}>
          <div className="about-vella__eyebrow">
            <span className="about-vella__eyebrow-dot" aria-hidden="true" />
            <span>ABOUT VELLA</span>
          </div>

          <h2 id="about-vella-heading" className="about-vella__title">
            <span className="about-title-line about-title-line-1">
              A Virtual Enhanced Lifeline
            </span>
            <span className="about-title-line about-title-line-2">
              for{" "}
              <span className="about-vella__title-highlight">
                Lifeblood Accessibility
              </span>
            </span>
          </h2>

          <p className="about-vella__description">
            VELLA is a centralized mobile blood donation and web-based management system designed to connect blood donors and healthcare institutions, strengthen donor mobilization and participation, improve the coordination of blood requests and donation activities, and support more efficient management of blood donation information.
          </p>

          <div className="about-selectors-row" role="group" aria-label="Our Mission and Vision">
            <button
              type="button"
              id="about-selector-mission"
              className={`about-selector-btn${selectedInfo === "mission" ? " about-selector-btn--active" : ""}`}
              onClick={() => toggleInfo("mission")}
              aria-expanded={selectedInfo === "mission"}
              aria-controls="about-shared-panel"
            >
              <span className="about-selector-icon" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="9" />
                  <circle cx="12" cy="12" r="5" />
                  <circle cx="12" cy="12" r="1.5" />
                </svg>
              </span>
              <span className="about-selector-label">Our Mission</span>
              <span className="about-selector-arrow" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="7 7 17 7 17 17" />
                </svg>
              </span>
            </button>

            <button
              type="button"
              id="about-selector-vision"
              className={`about-selector-btn${selectedInfo === "vision" ? " about-selector-btn--active" : ""}`}
              onClick={() => toggleInfo("vision")}
              aria-expanded={selectedInfo === "vision"}
              aria-controls="about-shared-panel"
            >
              <span className="about-selector-icon" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7z" />
                  <circle cx="12" cy="12" r="3.2" />
                </svg>
              </span>
              <span className="about-selector-label">Our Vision</span>
              <span className="about-selector-arrow" aria-hidden="true">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="7 7 17 7 17 17" />
                </svg>
              </span>
            </button>
          </div>

          <div
            id="about-shared-panel"
            role="region"
            aria-labelledby={selectedInfo ? `about-selector-${selectedInfo}` : undefined}
            className={`about-shared-panel${selectedInfo ? " about-shared-panel--open" : ""}`}
            aria-hidden={!selectedInfo}
          >
            <div className="about-shared-panel-inner">
              {selectedInfo && (
                <div key={selectedInfo} className="about-shared-panel-content">
                  <div className="about-shared-panel-badge">
                    {INFO_DATA[selectedInfo].badge}
                  </div>
                  <h3 className="about-shared-panel-heading">
                    {INFO_DATA[selectedInfo].title}
                  </h3>
                  <p className="about-shared-panel-text">
                    {INFO_DATA[selectedInfo].description}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div
        className="about-carousel-wrap"
        role="region"
        aria-label="VELLA Real User Experience Photos"
      >
        <div className="about-marquee-container">
          <div className="about-marquee-track">
            <div className="about-marquee-group">
              {CAROUSEL_PHOTOS.map((photo) => (
                <div key={`track1-${photo.id}`} className="about-photo-item">
                  <img
                    src={photo.src}
                    alt={photo.alt}
                    className="about-photo-img"
                    loading="lazy"
                    decoding="async"
                    width="4000"
                    height="2857"
                    draggable={false}
                  />
                  <div className="about-photo-overlay" aria-hidden="true" />
                </div>
              ))}
            </div>

            <div className="about-marquee-group" aria-hidden="true">
              {CAROUSEL_PHOTOS.map((photo) => (
                <div key={`track2-${photo.id}`} className="about-photo-item">
                  <img
                    src={photo.src}
                    alt=""
                    className="about-photo-img"
                    loading="lazy"
                    decoding="async"
                    width="4000"
                    height="2857"
                    draggable={false}
                  />
                  <div className="about-photo-overlay" aria-hidden="true" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="about-facebook-cta" aria-labelledby="about-facebook-heading">
        <div className="about-facebook-cta__inner">
          <h3 id="about-facebook-heading" className="about-facebook-cta__headline">
            Want to learn more about VELLA?
          </h3>
          <p className="about-facebook-cta__text">
            Stay connected with us on Facebook for updates, activities, and announcements.
          </p>
          <a
            href={VELLA_FACEBOOK_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="about-facebook-cta__link"
            aria-label="Follow VELLA on Facebook (opens in a new tab)"
          >
            <span>Follow VELLA on Facebook</span>
            <span className="about-facebook-cta__arrow" aria-hidden="true">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="7" y1="17" x2="17" y2="7" />
                <polyline points="7 7 17 7 17 17" />
              </svg>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}

/* ==================================================
   CHALLENGE / THE GAP
   ================================================== */
const RADIUS = 136;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const TARGET_RATE = 30.7;
const ANIMATION_DURATION = 950;

const FINAL_STATS = {
  collected: 697,
  target: 2265,
  deficit: 1568,
  rate: TARGET_RATE,
};

const INITIAL_STATS = {
  collected: 0,
  target: 0,
  deficit: 0,
  rate: 0,
};

function Challenge() {
  const sectionRef = useRef(null);
  const [isRevealed, setIsRevealed] = useState(isReducedMotionPreferred);
  const [stats, setStats] = useState(() =>
    isReducedMotionPreferred() ? FINAL_STATS : INITIAL_STATS
  );

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || isReducedMotionPreferred()) return undefined;

    let animId = null;
    let isCurrentlyVisible = false;

    const startCountAnimation = () => {
      if (animId) cancelAnimationFrame(animId);

      const startTime = performance.now();

      const animate = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / ANIMATION_DURATION, 1);
        const ease = 1 - Math.pow(1 - progress, 3);

        setStats({
          collected: Math.round(ease * FINAL_STATS.collected),
          target: Math.round(ease * FINAL_STATS.target),
          deficit: Math.round(ease * FINAL_STATS.deficit),
          rate: Number((ease * TARGET_RATE).toFixed(1)),
        });

        if (progress < 1) {
          animId = requestAnimationFrame(animate);
        } else {
          setStats(FINAL_STATS);
          animId = null;
        }
      };

      animId = requestAnimationFrame(animate);
    };

    const resetToInitialState = () => {
      if (animId) {
        cancelAnimationFrame(animId);
        animId = null;
      }
      setIsRevealed(false);
      setStats(INITIAL_STATS);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!isCurrentlyVisible) {
            isCurrentlyVisible = true;
            setIsRevealed(true);
            startCountAnimation();
          }
        } else if (isCurrentlyVisible) {
          isCurrentlyVisible = false;
          resetToInitialState();
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(section);

    return () => {
      observer.disconnect();
      if (animId) cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <section
      className={`challenge-section${isRevealed ? " challenge-revealed" : ""}`}
      id="challenge"
      ref={sectionRef}
      aria-labelledby="challenge-heading"
    >
      <div className="challenge-photo-layer" aria-hidden="true" />
      <div className="challenge-ambient-glow" aria-hidden="true" />

      <div className="challenge-container">
        <div className="challenge-body">
          <div className="challenge-info-pane">
            <div className="challenge-eyebrow">
              <span className="challenge-eyebrow-dot" aria-hidden="true" />
              <span>THE GAP</span>
            </div>

            <h2 id="challenge-heading" className="challenge-title">
              A Significant Gap in{" "}
              <span className="title-accent">Marinduque’s Blood Supply</span>
            </h2>

            <p className="challenge-description">
              In 2025, Marinduque collected only 697 blood units against an annual
              target of 2,265, leaving a gap of 1,568 units. VELLA is designed to
              help close this gap by making donor coordination, blood requests,
              and donation opportunities more accessible and connected.
            </p>

            <div className="challenge-timestamp">As of 2025</div>

            <div
              className="challenge-metrics"
              role="group"
              aria-label="Marinduque blood supply statistics"
            >
              <div className="metrics-row">
                <div className="metric metric-collected">
                  <span className="metric-value">
                    {isRevealed ? stats.collected.toLocaleString() : "0"}
                  </span>
                  <span className="metric-label">Units Collected</span>
                </div>

                <div className="metric metric-target">
                  <span className="metric-value">
                    {isRevealed ? stats.target.toLocaleString() : "0"}
                  </span>
                  <span className="metric-label">Annual Target</span>
                </div>
              </div>

              <div className="metrics-row">
                <div className="metric metric-deficit">
                  <span className="metric-value">
                    {isRevealed ? stats.deficit.toLocaleString() : "0"}
                  </span>
                  <span className="metric-label">Units Needed</span>
                </div>

                <div className="metric metric-rate">
                  <span className="metric-value">
                    {isRevealed ? stats.rate.toFixed(1) : "0.0"}%
                  </span>
                  <span className="metric-label">Target Reached</span>
                </div>
              </div>
            </div>
          </div>

          <div className="challenge-visual-pane">
            <div className="donut-wrapper">
              <svg
                className="donut-svg"
                viewBox="0 0 360 360"
                role="img"
                aria-label="Circular chart showing 30.7% of target blood units reached"
              >
                <defs>
                  <linearGradient id="vellaCompletedGradient" x1="0%" y1="100%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#D71920" />
                    <stop offset="55%" stopColor="#F05A3C" />
                    <stop offset="100%" stopColor="#FFD27A" />
                  </linearGradient>
                </defs>

                <circle
                  className="donut-track"
                  cx="180"
                  cy="180"
                  r={RADIUS}
                  strokeWidth="18"
                  fill="none"
                />

                <circle
                  className="donut-progress-ring"
                  cx="180"
                  cy="180"
                  r={RADIUS}
                  stroke="url(#vellaCompletedGradient)"
                  strokeWidth="18"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={CIRCUMFERENCE}
                />
              </svg>

              <div className="donut-center" aria-hidden="true">
                <span className="donut-center-value">
                  {isRevealed ? stats.rate.toFixed(1) : "0.0"}%
                </span>
                <span className="donut-center-label">Target Reached</span>
                <span className="donut-center-caption">
                  {isRevealed ? stats.collected.toLocaleString() : "0"} / 2,265 units
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ==================================================
   FEATURES
   ================================================== */
const FEATURES_DATA = [
  {
    id: "01",
    label: "FEATURE 01",
    navTitle: "Respond to Blood Requests",
    title: "Respond to Blood Requests",
    titlePrefix: "Respond to",
    titleHighlight: "Blood Requests",
    description:
      "Find blood requests that match your blood type and eligibility, then respond when you can help.",
    image: bloodRequestsImg,
    width: 1086,
    height: 1448,
    alt: "VELLA Respond to Blood Requests screen",
    isComingSoon: false,
  },
  {
    id: "02",
    label: "FEATURE 02",
    navTitle: "Join Donation Drives",
    title: "Join Donation Drives",
    titlePrefix: "Join",
    titleHighlight: "Donation Drives",
    description:
      "Discover upcoming donation drives, check your eligibility, and join activities that fit your availability.",
    image: donationDrivesImg,
    width: 1086,
    height: 1448,
    alt: "VELLA Join Donation Drives screen",
    isComingSoon: false,
  },
  {
    id: "03",
    label: "FEATURE 03",
    navTitle: "Eligibility Tracking",
    title: "Eligibility Tracking",
    titlePrefix: "Eligibility",
    titleHighlight: "Tracking",
    description:
      "Stay informed about your donation eligibility and interval, so you know when you can safely donate again.",
    image: eligibilityImg,
    width: 1086,
    height: 1448,
    alt: "VELLA Eligibility Tracking screen",
    isComingSoon: false,
  },
  {
    id: "04",
    label: "FEATURE 04",
    navTitle: "Donation History",
    title: "Donation History",
    titlePrefix: "Donation",
    titleHighlight: "History",
    description:
      "View your previous donations and keep track of your participation over time.",
    image: donationHistoryImg,
    width: 1086,
    height: 1448,
    alt: "VELLA Donation History screen",
    isComingSoon: false,
  },
  {
    id: "05",
    label: "FEATURE 05",
    navTitle: "Digital Donor Card",
    title: "Digital Donor Card",
    titlePrefix: "Digital",
    titleHighlight: "Donor Card",
    description:
      "Access your digital donor information whenever you need it, directly from the VELLA app.",
    image: donorCardImg,
    width: 1173,
    height: 1341,
    alt: "VELLA Digital Donor Card screen",
    isComingSoon: false,
  },
  {
    id: "06",
    label: "FEATURE 06",
    navTitle: "Learn & Rewards",
    title: "Learn & Rewards",
    titlePrefix: "Learn",
    titleHighlight: "& Rewards",
    description:
      "Access blood donation education, earn non-monetary rewards, and see your contributions recognized through VELLA.",
    image: null,
    width: null,
    height: null,
    alt: "VELLA Learn and Rewards coming soon preview",
    isComingSoon: true,
  },
];

const AUTOPLAY_INTERVAL = 5000;
const PROGRESS_TICK = 40;
const VIEWPORT_THRESHOLD = 0.4;

function Features() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState("next");
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [animKey, setAnimKey] = useState(0);
  const [isFeaturesVisible, setIsFeaturesVisible] = useState(false);

  const sectionRef = useRef(null);
  const touchStartX = useRef(null);
  const touchStartY = useRef(null);

  const autoplayTimeoutRef = useRef(null);
  const progressIntervalRef = useRef(null);

  const currentFeature = FEATURES_DATA[activeIndex];
  const totalFeatures = FEATURES_DATA.length;

  const clearAutoplayTimers = useCallback(() => {
    if (autoplayTimeoutRef.current) {
      clearTimeout(autoplayTimeoutRef.current);
      autoplayTimeoutRef.current = null;
    }
    if (progressIntervalRef.current) {
      clearInterval(progressIntervalRef.current);
      progressIntervalRef.current = null;
    }
  }, []);

  const goToSlide = useCallback(
    (index, navDirection = "next") => {
      if (index === activeIndex) return;
      setDirection(navDirection);
      setActiveIndex(index);
      setAnimKey((prev) => prev + 1);
      setProgress(0);
    },
    [activeIndex]
  );

  const goToNext = useCallback(() => {
    const nextIndex = (activeIndex + 1) % totalFeatures;
    goToSlide(nextIndex, "next");
  }, [activeIndex, totalFeatures, goToSlide]);

  const goToPrev = useCallback(() => {
    const prevIndex = (activeIndex - 1 + totalFeatures) % totalFeatures;
    goToSlide(prevIndex, "prev");
  }, [activeIndex, totalFeatures, goToSlide]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsFeaturesVisible(entry.isIntersecting);
        if (!entry.isIntersecting) {
          setProgress(0);
        }
      },
      { threshold: VIEWPORT_THRESHOLD }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    clearAutoplayTimers();

    if (isReducedMotionPreferred() || !isFeaturesVisible || isPaused) {
      return clearAutoplayTimers;
    }

    const startTime = Date.now();

    progressIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      setProgress(Math.min((elapsed / AUTOPLAY_INTERVAL) * 100, 100));
    }, PROGRESS_TICK);

    autoplayTimeoutRef.current = setTimeout(() => {
      setProgress(0);
      setDirection("next");
      setAnimKey((k) => k + 1);
      setActiveIndex((prev) => (prev + 1) % totalFeatures);
    }, AUTOPLAY_INTERVAL);

    return clearAutoplayTimers;
  }, [isFeaturesVisible, isPaused, activeIndex, totalFeatures, clearAutoplayTimers]);

  useEffect(() => {
    return () => clearAutoplayTimers();
  }, [clearAutoplayTimers]);

  const handleTouchStart = (e) => {
    if (!e.touches || e.touches.length === 0) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null || !e.changedTouches || e.changedTouches.length === 0) return;

    const deltaX = e.changedTouches[0].clientX - touchStartX.current;
    const deltaY = e.changedTouches[0].clientY - (touchStartY.current || 0);

    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY)) {
      if (deltaX < 0) {
        goToNext();
      } else {
        goToPrev();
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      goToNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      goToPrev();
    }
  };

  return (
    <section
      id="features"
      className={`features-section${isFeaturesVisible ? " features-revealed" : ""}`}
      ref={sectionRef}
      aria-labelledby="features-heading"
    >
      <div className="features-container">
        <div className="features-header">
          <div className="features-eyebrow">
            <span className="features-eyebrow-dot" aria-hidden="true" />
            <span>KEY FEATURES</span>
          </div>

          <h2 id="features-heading" className="features-title">
            Everything You Need to Stay Connected.
          </h2>

          <p className="features-description">
            From finding blood requests to tracking your donation journey, VELLA brings essential donor tools into one place.
          </p>
        </div>

        <div className="features-showcase-wrapper">
          <button
            type="button"
            className="features-carousel-arrow arrow-prev"
            onClick={goToPrev}
            aria-label="Previous feature slide"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m15 18-6-6 6-6" />
            </svg>
          </button>

          <div
            className="features-dark-showcase"
            role="region"
            aria-label="Features product carousel"
            tabIndex={0}
            onKeyDown={handleKeyDown}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
          >
            <div className="features-ambient-glow features-ambient-glow-crimson" aria-hidden="true" />
            <div className="features-ambient-glow features-ambient-glow-burgundy" aria-hidden="true" />
            <div className="features-ambient-glow features-ambient-glow-amber" aria-hidden="true" />

            <div className="features-showcase-body">
              <div className="features-content-pane">
                <div
                  key={`watermark-${animKey}`}
                  className="features-watermark-number"
                  aria-hidden="true"
                >
                  {currentFeature.id}
                </div>

                <div
                  key={`text-${animKey}`}
                  className="features-text-wrap"
                >
                  <h3 className="features-slide-title feat-anim-title">
                    <span className="features-title-prefix">{currentFeature.titlePrefix}</span>
                    <span className="features-title-highlight">{currentFeature.titleHighlight}</span>
                  </h3>

                  <p className="features-slide-desc feat-anim-desc">{currentFeature.description}</p>

                  <div className="features-progress-status feat-anim-progress">
                    <span className="features-counter-text">
                      <span className="features-counter-current">{currentFeature.id}</span>
                      <span className="features-counter-sep">/</span>
                      <span className="features-counter-total">0{totalFeatures}</span>
                    </span>

                    <div
                      className="features-progress-track"
                      role="progressbar"
                      aria-valuenow={Math.round(progress)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label="Feature autoplay progress"
                    >
                      <div
                        className="features-progress-fill"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="features-visual-pane">
                <div
                  key={`mockup-stage-${animKey}`}
                  className={`features-mockup-stage slide-${direction}`}
                >
                  <div className="features-mockup-float">
                    {!currentFeature.isComingSoon && currentFeature.image ? (
                      <img
                        src={currentFeature.image}
                        alt={currentFeature.alt}
                        className="features-screenshot"
                        loading="lazy"
                        decoding="async"
                        width={currentFeature.width || 1086}
                        height={currentFeature.height || 1448}
                      />
                    ) : (
                      <div className="features-coming-soon-visual">
                        <div className="features-coming-soon-glow" aria-hidden="true" />
                        <div className="features-coming-soon-number" aria-hidden="true">
                          06
                        </div>

                        <div className="features-coming-soon-content">
                          <div className="features-coming-soon-icons" aria-hidden="true">
                            <div className="features-coming-soon-icon-wrap">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z" />
                                <path d="M6 6h10" />
                                <path d="M6 10h10" />
                              </svg>
                            </div>
                            <div className="features-coming-soon-icon-wrap">
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="8" r="6" />
                                <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
                              </svg>
                            </div>
                          </div>

                          <div className="features-coming-soon-badge">
                            <span className="features-coming-soon-dot" aria-hidden="true" />
                            <span>COMING SOON</span>
                          </div>

                          <h4 className="features-coming-soon-title">Learn &amp; Rewards</h4>

                          <p className="features-coming-soon-sub">
                            Interactive donor education modules and recognition milestones are currently in development.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            className="features-carousel-arrow arrow-next"
            onClick={goToNext}
            aria-label="Next feature slide"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m9 18 6-6-6-6" />
            </svg>
          </button>
        </div>

        <nav
          className="features-nav-rail"
          aria-label="Features navigation rail"
        >
          {FEATURES_DATA.map((feat, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={feat.id}
                type="button"
                className={`features-nav-item${isActive ? " nav-active" : ""}`}
                onClick={() => goToSlide(index, index > activeIndex ? "next" : "prev")}
                aria-current={isActive ? "true" : undefined}
                aria-label={`Go to feature ${feat.id}: ${feat.navTitle}`}
              >
                <span className="features-nav-num">{feat.id}</span>
                <div className="features-nav-title-wrap">
                  <span className="features-nav-title">{feat.navTitle}</span>
                  {feat.isComingSoon && (
                    <span className="features-nav-tag">COMING SOON</span>
                  )}
                </div>
              </button>
            );
          })}
        </nav>
      </div>
    </section>
  );
}

/* ==================================================
   TEAM
   ================================================== */
const TEAM_MEMBERS = [
  {
    id: "lawig",
    name: "Myren Joy N. Lawig",
    role: "Project Manager & UI/UX Designer",
    image: lawigProfileImg,
    width: 400,
    height: 400,
    alt: "Portrait of Myren Joy N. Lawig, Project Manager & UI/UX Designer at VELLA",
  },
  {
    id: "rodelas",
    name: "John Ryan P. Rodelas",
    role: "Systems Analyst & Frontend Developer",
    image: rodelasProfileImg,
    width: 400,
    height: 400,
    alt: "Portrait of John Ryan P. Rodelas, Systems Analyst & Frontend Developer at VELLA",
  },
  {
    id: "opis",
    name: "Jim Rodge M. Opis",
    role: "Researcher & Frontend Developer",
    image: opisProfileImg,
    width: 400,
    height: 400,
    alt: "Portrait of Jim Rodge M. Opis, Researcher & Frontend Developer at VELLA",
  },
  {
    id: "laguna",
    name: "Genroj Louise J. Laguna",
    role: "Programmer & Backend Developer",
    image: lagunaProfileImg,
    width: 500,
    height: 500,
    alt: "Portrait of Genroj Louise J. Laguna, Programmer & Backend Developer at VELLA",
  },
];

function Team() {
  const [isRevealed, setIsRevealed] = useState(isReducedMotionPreferred);
  const sectionRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || isReducedMotionPreferred()) return undefined;

    let isCurrentlyVisible = false;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!isCurrentlyVisible) {
            isCurrentlyVisible = true;
            setIsRevealed(true);
          }
        } else {
          if (isCurrentlyVisible) {
            isCurrentlyVisible = false;
            setIsRevealed(false);
          }
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="team"
      className={`team-section${isRevealed ? " team-revealed" : ""}`}
      ref={sectionRef}
      aria-labelledby="team-heading"
    >
      <div className="team-background" aria-hidden="true">
        <div className="team-bg-base" />
        <div className="team-bg-glow-center" />
        <div className="team-bg-glow-crimson" />
        <div className="team-bg-glow-gold" />
        <svg
          className="team-bg-arc"
          viewBox="0 0 1440 320"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M-40,230 Q720,20 1480,230"
            stroke="url(#teamArcGrad)"
            strokeWidth="1.25"
            strokeDasharray="5 7"
            opacity="0.32"
          />
          <defs>
            <linearGradient id="teamArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="rgba(189, 0, 27, 0.05)" />
              <stop offset="35%" stopColor="rgba(240, 90, 60, 0.30)" />
              <stop offset="65%" stopColor="rgba(255, 210, 122, 0.38)" />
              <stop offset="100%" stopColor="rgba(189, 0, 27, 0.05)" />
            </linearGradient>
          </defs>
        </svg>
        <div className="team-bg-vignette" />
      </div>

      <div className="team-container">
        <div className="team-header">
          <div className="team-eyebrow">
            <span className="team-eyebrow-dot" aria-hidden="true" />
            <span>THE TEAM</span>
          </div>

          <h2 id="team-heading" className="team-title">
            Meet the Team Behind{" "}
            <span className="team-title-highlight">VELLA</span>
          </h2>

          <p className="team-description">
            A multidisciplinary team working together to build a more connected blood donation experience.
          </p>
        </div>

        <div className="team-grid-wrapper">
          <div className="team-decorative-grid-lines" aria-hidden="true">
            <span className="team-grid-line" />
            <span className="team-grid-line" />
            <span className="team-grid-line" />
            <span className="team-grid-line" />
            <span className="team-grid-line" />
          </div>

          <div className="team-members-grid">
            {TEAM_MEMBERS.map((member) => (
              <article
                key={member.id}
                className={`team-card team-card--${member.id}`}
                tabIndex={0}
                aria-label={`${member.name}, ${member.role}`}
              >
                <div className="team-card__portrait-frame">
                  <div className="team-card__portrait-glow" aria-hidden="true" />

                  <div className="team-card__img-wrap">
                    <img
                      src={member.image}
                      alt={member.alt}
                      className={`team-card__img team-card__img--${member.id}`}
                      loading="lazy"
                      decoding="async"
                      width={member.width || 400}
                      height={member.height || 400}
                    />
                  </div>

                  <div className="team-card__portrait-fade" aria-hidden="true" />
                </div>

                <div className="team-card__content">
                  <div className="team-card__content-inner">
                    <h3 className="team-card__name">{member.name}</h3>
                    <p className="team-card__role">{member.role}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ==================================================
   CTA
   ================================================== */
function CTA() {
  const [isRevealed, setIsRevealed] = useState(isReducedMotionPreferred);
  const sectionRef = useRef(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || isReducedMotionPreferred()) return undefined;

    let isCurrentlyVisible = false;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          if (!isCurrentlyVisible) {
            isCurrentlyVisible = true;
            setIsRevealed(true);
          }
        } else {
          if (isCurrentlyVisible) {
            isCurrentlyVisible = false;
            setIsRevealed(false);
          }
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="cta"
      className={`cta-section${isRevealed ? " cta-revealed" : ""}`}
      ref={sectionRef}
      aria-labelledby="cta-heading"
    >
      <div className="cta-background" aria-hidden="true">
        <div className="cta-bg-glow-crimson" />
        <div className="cta-bg-glow-gold" />
        <div className="cta-bg-vignette" />
      </div>

      <div className="cta-container">
        <div className="cta-eyebrow">
          <span className="cta-eyebrow-dot" aria-hidden="true" />
          <span>READY TO MAKE A DIFFERENCE?</span>
        </div>

        <h2 id="cta-heading" className="cta-heading">
          <span className="cta-heading-plain">Be Someone's </span>
          <span className="cta-heading-highlight">Hero.</span>
        </h2>

        <p className="cta-description">
          Download VELLA and stay connected to opportunities to help when blood is needed most.
        </p>

        <div className="cta-action-wrap">
          <a
            href={DOWNLOAD_URL}
            download
            className="cta-primary-btn"
            role="button"
            aria-label="Get the VELLA App"
          >
            <span>Get the VELLA App</span>
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              className="cta-btn-arrow"
            >
              <path
                d="M3.5 8h9m-4-4 4 4-4 4"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
            </svg>
          </a>
        </div>

        <div className="cta-metadata">
          <span className="cta-meta-platform">Android App</span>
          <span className="cta-meta-sep" aria-hidden="true">•</span>
          <span className="cta-meta-version">{APP_VERSION}</span>
          <span className="cta-meta-sep" aria-hidden="true">•</span>
          <Link to="/releases" className="cta-meta-notes">
            View Release Notes
          </Link>
        </div>

        <div className="cta-heartbeat-wrap" aria-hidden="true">
          <svg
            className="cta-heartbeat-svg"
            viewBox="0 0 320 36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient
                id="cta-heartbeat-gradient"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="0%"
              >
                <stop offset="0%" stopColor="#C7190C" stopOpacity="0.15" />
                <stop offset="28%" stopColor="#E02B12" stopOpacity="0.75" />
                <stop offset="50%" stopColor="#FFA255" stopOpacity="1" />
                <stop offset="72%" stopColor="#E02B12" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#C7190C" stopOpacity="0.15" />
              </linearGradient>
            </defs>
            <path
              className="cta-heartbeat-path-base"
              d="M 0 18 L 105 18 L 115 13 L 123 23 L 131 18 L 142 18 L 148 24 L 156 4 L 164 32 L 172 18 L 182 12 L 192 18 L 204 18 L 211 14 L 217 22 L 223 18 L 320 18"
            />
            <path
              className="cta-heartbeat-path-pulse"
              d="M 0 18 L 105 18 L 115 13 L 123 23 L 131 18 L 142 18 L 148 24 L 156 4 L 164 32 L 172 18 L 182 12 L 192 18 L 204 18 L 211 14 L 217 22 L 223 18 L 320 18"
              stroke="url(#cta-heartbeat-gradient)"
            />
          </svg>
        </div>
      </div>
    </section>
  );
}

/* ==================================================
   FOOTER
   ================================================== */
const FOOTER_COLUMNS = [
  {
    title: "Explore",
    links: [
      { label: "About VELLA", href: "#about" },
      { label: "Features", href: "#features" },
    ],
  },
];

function Footer() {
  const footerRef = useRef(null);

  useEffect(() => {
    const section = footerRef.current;
    if (!section) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) {
      section.classList.add("footer-visible");
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          section.classList.add("footer-visible");
        } else {
          section.classList.remove("footer-visible");
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <footer className="site-footer" id="contact" ref={footerRef}>
      <div className="footer-inner">
        <div className="footer-top">
          <div className="footer-brand">
            <a className="footer-logo" href="#top" aria-label="Vella home">
              <span className="footer-logo-mark" aria-hidden="true">
                <img
                  src={vellaWhiteLogo}
                  alt=""
                  width="426"
                  height="426"
                  loading="lazy"
                  decoding="async"
                />
              </span>
              <strong>VELLA</strong>
            </a>
            <p className="footer-tagline">Saving Lives. Just a Heartbeat Away.</p>
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <div className="footer-col" key={column.title}>
              <p className="footer-col-title">{column.title}</p>
              <ul className="footer-links">
                {column.links.map((link) => (
                  <li key={link.label}>
                    <a href={link.href}>{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="footer-col footer-col-contact">
            <p className="footer-col-title">Contact</p>
            <a className="footer-contact-link" href={VELLA_FACEBOOK_URL} target="_blank" rel="noopener noreferrer">
              VELLA Facebook Page
            </a>
          </div>
        </div>

        <div className="footer-divider" role="presentation" />

        <div className="footer-bottom">
          <p className="footer-copyright">© 2026 VELLA. All rights reserved.</p>
          <Link className="footer-policy-link" to="/privacy-policy">
            Privacy Policy
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function WebsiteFooter() {
  const footerRef = useRef(null);
  const { pathname } = useLocation();
  const isHome = pathname === "/";

  useEffect(() => {
    const section = footerRef.current;
    if (!section) return undefined;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) {
      section.classList.add("footer-visible");
      return undefined;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          section.classList.add("footer-visible");
        } else {
          section.classList.remove("footer-visible");
        }
      },
      { threshold: 0.15 }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  return (
    <footer className="site-footer" id="contact" ref={footerRef}>
      <div className="footer-inner">
        <div className="footer-top">
          <div className="footer-brand">
            <Link className="footer-logo" to={isHome ? "#top" : "/"} aria-label="Vella home">
              <span className="footer-logo-mark" aria-hidden="true">
                <img
                  src={vellaWhiteLogo}
                  alt=""
                  width="426"
                  height="426"
                  loading="lazy"
                  decoding="async"
                />
              </span>
              <strong>VELLA</strong>
            </Link>
            <p className="footer-tagline">Saving Lives. Just a Heartbeat Away.</p>
          </div>

          {FOOTER_COLUMNS.map((column) => (
            <div className="footer-col" key={column.title}>
              <p className="footer-col-title">{column.title}</p>
              <ul className="footer-links">
                {column.links.map((link) => (
                  <li key={link.label}>
                    {isHome ? (
                      <a href={link.href}>{link.label}</a>
                    ) : (
                      <Link to={`/#${link.href.slice(1)}`}>{link.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="footer-col footer-col-contact">
            <p className="footer-col-title">Contact</p>
            <a className="footer-contact-link" href={VELLA_FACEBOOK_URL} target="_blank" rel="noopener noreferrer">
              VELLA Facebook Page
            </a>
          </div>
        </div>

        <div className="footer-divider" role="presentation" />

        <div className="footer-bottom">
          <p className="footer-copyright">© 2026 VELLA. All rights reserved.</p>
          <Link className="footer-policy-link" to="/privacy-policy">
            Privacy Policy
          </Link>
        </div>
      </div>
    </footer>
  );
}

export default function Home() {
  // Live counts for the hero; "—" stays if the request fails.
  const [stats, setStats] = useState(null);
  useEffect(() => {
    let active = true;
    api.get("/public/stats")
      .then((response) => { if (active) setStats(response.data?.data || null); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  return (
    <main className="vella-landing-page">
      <Navbar />
      <Hero stats={stats} />
      <AboutVella />
      <Challenge />
      <Features />
      <Team />
      <CTA />
      <Footer />
    </main>
  );
}