import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import vellaLogo from "../assets/vella-landing/vella-white 1.png";
import phoneFront from "../assets/vella-landing/phone-front.png";
import phoneBack from "../assets/vella-landing/phone-back.png";
import donationDrives from "../assets/vella-landing/donation-drives.png";
import bloodRequests from "../assets/vella-landing/blood-requests.png";
import donorCard from "../assets/vella-landing/donor-card.png";
import donationHistory from "../assets/vella-landing/donation-history.png";
import lawigProfile from "../assets/vella-landing/lawig-profile.png";
import rodelasProfile from "../assets/vella-landing/rodelas-profile.png";
import opisProfile from "../assets/vella-landing/opis-profile.png";
import lagunaProfile from "../assets/vella-landing/laguna-profile.png";
import "../styles/vellaLanding.css";

const NAV_ITEMS = [
  { id: "top", label: "Home" },
  { id: "about", label: "About" },
  { id: "features", label: "Features" },
];

const featureStories = [
  {
    number: "01",
    titleLead: "Respond to ",
    titleHighlight: "Blood Requests",
    description: "Allow eligible and compatible donors to discover and respond to blood requests through the VELLA app.",
    image: bloodRequests,
    alt: "VELLA Blood Requests mobile app screen",
    imageClass: "features-screen-requests",
  },
  {
    number: "02",
    titleLead: "Join ",
    titleHighlight: "Donation Drives",
    description: "Allow donors to discover available blood donation drives and participate in organized donation activities.",
    image: donationDrives,
    alt: "VELLA Donation Drives mobile app screen",
    imageClass: "features-screen-drives",
  },
  {
    number: "03",
    titleLead: "Donor Card & ",
    titleHighlight: "Donation History",
    description: "Keep your donor information and donation activity organized in one convenient place.",
    visualLabel: "VELLA Donor Card and Donation History mobile app screens",
    imageClass: "features-screen-donor",
    images: [
      { src: donationHistory, alt: "VELLA Donation History mobile app screen", wrapperClass: "feature-duo-back" },
      { src: donorCard, alt: "VELLA Donor Card mobile app screen", wrapperClass: "feature-duo-front" },
    ],
  },
];

const team = [
  { 
    name: "Myren Joy N. Lawig", 
    role: <>Project Manager & <br /> UI/UX Designer</>, 
    image: lawigProfile 
  },
  { 
    name: "John Ryan P. Rodelas", 
    role: <>Systems Analyst & <br /> Frontend Developer</>, 
    image: rodelasProfile 
  },
  { 
    name: "Jim Rodge M. Opis", 
    role: <>Researcher & <br /> Frontend Developer</>, 
    image: opisProfile 
  },
  { 
    name: "Genroj Louise J. Laguna", 
    role: <>Programmer & <br /> Backend Developer</>, 
    image: lagunaProfile 
  },
];

function HeroBackground() {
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

function Navbar() {
  const [isGlass, setIsGlass] = useState(false);
  const [activeSection, setActiveSection] = useState("top");
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const panelRef = useRef(null);

  useEffect(() => {
    const heroSection = document.querySelector(".hero-section");
    if (!heroSection) return undefined;
    const observer = new IntersectionObserver(([entry]) => setIsGlass(!entry.isIntersecting), { rootMargin: "-80px 0px 0px 0px", threshold: 0 });
    observer.observe(heroSection);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const sections = NAV_ITEMS.map(({ id }) => document.getElementById(id)).filter(Boolean);
    if (!sections.length) return undefined;
    const ratios = new Map();
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => ratios.set(entry.target.id, entry.intersectionRatio));
      let bestId = null;
      let bestRatio = 0;
      ratios.forEach((ratio, id) => {
        if (ratio > bestRatio) {
          bestRatio = ratio;
          bestId = id;
        }
      });
      if (bestId) setActiveSection(bestId);
    }, { rootMargin: "-84px 0px -50% 0px", threshold: [0, 0.25, 0.5, 0.75, 1] });
    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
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

  return (
    <>
      <nav className={`site-nav${isGlass ? " site-nav-glass" : ""}`} aria-label="Main navigation">
        <a className="nav-brand" href="#top" aria-label="Vella home">
          <span className="nav-brand-mark" aria-hidden="true"><img src={vellaLogo} alt="" /></span>
          <strong>vella</strong>
        </a>
        <ul className="nav-links">
          {NAV_ITEMS.map(({ id, label }) => <li key={id}><a href={`#${id}`} className={activeSection === id ? "active" : undefined} aria-current={activeSection === id ? "page" : undefined}>{label}</a></li>)}
        </ul>
        <Link className="nav-login" to="/login">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M6 20V8.5L12 5l6 3.5V20M9 20v-5h6v5M9 10h.01M12 10h.01M15 10h.01" /></svg>
          Organization Login
        </Link>
        <button type="button" className="nav-toggle" onClick={() => setIsMenuOpen((open) => !open)} aria-expanded={isMenuOpen} aria-controls="mobile-nav-panel" aria-label={isMenuOpen ? "Close menu" : "Open menu"}>
          <span className={`nav-toggle-bars${isMenuOpen ? " nav-toggle-open" : ""}`} aria-hidden="true"><span /><span /><span /></span>
        </button>
      </nav>
      <div className={`mobile-nav-overlay${isMenuOpen ? " mobile-nav-open" : ""}`} onClick={closeMenu} aria-hidden={!isMenuOpen}>
        <div className="mobile-nav-panel" id="mobile-nav-panel" ref={panelRef} onClick={(event) => event.stopPropagation()}>
          <ul className="mobile-nav-links">{NAV_ITEMS.map(({ id, label }) => <li key={id}><a href={`#${id}`} onClick={closeMenu}>{label}</a></li>)}</ul>
        </div>
      </div>
    </>
  );
}

function Hero() {
  return (
    <section className="hero-section relative min-h-screen overflow-hidden bg-[#210000] text-white">
      <HeroBackground />
      <div id="top" className="hero-content relative z-10 mx-auto grid min-h-screen items-center">
        <div className="hero-copy">
          <h1 className="hero-title">Saving Lives,<br /><span className="hero-title-line">is Just a <span className="hero-accent">Heartbeat</span> <span className="hero-tail">Away.</span></span></h1>
          <p className="hero-description">VELLA helps connect people to life-saving blood donation opportunities while ensuring efficient management and coordination.</p>
          <div className="hero-download"><button className="download-button" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.35 7.45 7.3 5.67a.45.45 0 0 1 .78-.45l1.1 1.86a5.04 5.04 0 0 1 5.64 0l1.1-1.86a.45.45 0 1 1 .78.45l-1.05 1.78A4.75 4.75 0 0 1 17 10H7a4.75 4.75 0 0 1 1.35-2.55ZM7 10.7h10v6.15A2.15 2.15 0 0 1 14.85 19h-5.7A2.15 2.15 0 0 1 7 16.85V10.7Z" /><rect x="4.7" y="10.7" width="1.55" height="5.7" rx=".775" /><rect x="17.75" y="10.7" width="1.55" height="5.7" rx=".775" /><rect x="8.1" y="17.7" width="1.65" height="3.1" rx=".825" /><rect x="14.25" y="17.7" width="1.65" height="3.1" rx=".825" /><circle cx="9.7" cy="8.8" r=".55" fill="#c7190c" /><circle cx="14.3" cy="8.8" r=".55" fill="#c7190c" /></svg>Download APK</button><p>Android App <span>•</span> Free Download</p></div>
        </div>
        <div className="phone-stage" aria-hidden="true"><div className="phone-stage-glow" /><div className="phone phone-back"><img src={phoneBack} alt="" /></div><div className="phone phone-front"><img src={phoneFront} alt="" /></div></div>
      </div>
      <a className="scroll-indicator" href="#about" aria-label="Scroll to About VELLA"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></a>
    </section>
  );
}

function About() {
  const aboutRef = useRef(null);
  useEffect(() => {
    const section = aboutRef.current;
    if (!section) return undefined;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) {
      section.classList.add("about-visible");
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        section.classList.add("about-visible");
        observer.disconnect();
      }
    }, { threshold: 0.18 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);
  return <section className="about-section" id="about" ref={aboutRef}><div className="about-inner"><div className="about-copy"><p className="about-eyebrow">About VELLA</p><h2><span className="about-title-line">Connecting People Through</span><br /><span className="about-title-line">Life-Saving Action.</span></h2><p className="about-description">VELLA is a centralized blood donation platform that connects donors and healthcare institutions, making it easier to coordinate blood requests, discover donation drives, and manage blood donation activities.</p><p className="about-closing">Connect. Respond. Participate.</p></div></div><a className="scroll-indicator about-scroll-indicator" href="#features" aria-label="Scroll to Features"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></a></section>;
}

function Features() {
  const featuresRef = useRef(null);
  useEffect(() => {
    const section = featuresRef.current;
    if (!section) return undefined;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) {
      section.classList.add("features-visible");
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        section.classList.add("features-visible");
        observer.disconnect();
      }
    }, { threshold: 0.12 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);
  return <section className="features-section" id="features" ref={featuresRef}><div className="features-intro"><p className="features-eyebrow">Features</p><h2>Built Around Real Blood Donation Needs.</h2><p className="features-intro-description">One connected experience for discovering opportunities, responding to need, and making every action count.</p></div><div className="features-list">{featureStories.map((feature) => <article className={`feature-story ${feature.imageClass}`} key={feature.number}><div className="feature-visual" role="img" aria-label={feature.visualLabel ?? feature.alt}>{feature.images ? <div className="feature-duo">{feature.images.map((image) => <img key={image.src} src={image.src} alt={image.alt} className={image.wrapperClass} />)}</div> : <img src={feature.image} alt={feature.alt} />}</div><div className="feature-copy"><span className="feature-number">{feature.number}</span><h3>{feature.titleLead}<span className="feature-highlight">{feature.titleHighlight}</span></h3><p>{feature.description}</p></div></article>)}</div><div className="features-upcoming"><p className="features-eyebrow features-upcoming-eyebrow">Upcoming Features</p><div className="features-upcoming-grid"><article className="upcoming-feature-card"><div className="upcoming-feature-top"><span className="upcoming-feature-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" /><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" /></svg></span><span className="coming-soon-badge">Coming Soon</span></div><span className="upcoming-feature-number">05</span><h3 className="upcoming-feature-title">Learn</h3><p className="upcoming-feature-description">Explore helpful information to become a more informed and prepared blood donor.</p></article><article className="upcoming-feature-card"><div className="upcoming-feature-top"><span className="upcoming-feature-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="6.25" /><path d="m8.35 13.6-1.4 8.15L12 19.2l5.05 2.55-1.4-8.15" /></svg></span><span className="coming-soon-badge">Coming Soon</span></div><span className="upcoming-feature-number">06</span><h3 className="upcoming-feature-title">Rewards</h3><p className="upcoming-feature-description">Stay engaged and be recognized for your continued contribution to the blood donation community.</p></article></div></div></section>;
}

function Developers() {
  const sectionRef = useRef(null);
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return undefined;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMotion.matches) {
      section.classList.add("developers-visible");
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        section.classList.add("developers-visible");
        observer.disconnect();
      }
    }, { threshold: 0.12 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);
  return <section className="developers-section" id="team" ref={sectionRef}><div className="developers-intro"><p className="developers-eyebrow">The Team</p><h2>Meet the Team Behind VELLA</h2><p className="developers-intro-description">A multidisciplinary team working together to build a more connected blood donation experience.</p></div><div className="developers-grid">{team.map((member) => <article className="developer-card" key={member.name}><div className="developer-avatar"><img src={member.image} alt={member.name} /></div><h3 className="developer-name">{member.name}</h3><p className="developer-role">{member.role}</p></article>)}</div></section>;
}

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
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        section.classList.add("footer-visible");
        observer.disconnect();
      }
    }, { threshold: 0.15 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);
  return <footer className="site-footer" id="contact" ref={footerRef}><div className="footer-inner"><div className="footer-top"><div className="footer-brand"><a className="footer-logo" href="#top" aria-label="Vella home"><span className="footer-logo-mark" aria-hidden="true"><img src={vellaLogo} alt="" /></span><strong>VELLA</strong></a><p className="footer-tagline">Saving Lives. Just a Heartbeat Away.</p></div><div className="footer-col"><p className="footer-col-title">Explore</p><ul className="footer-links"><li><a href="#about">About VELLA</a></li><li><a href="#features">Features</a></li><li><a href="#donors">For Donors</a></li><li><a href="#organizations">For Organizations</a></li></ul></div><div className="footer-col"><p className="footer-col-title">Get VELLA</p><ul className="footer-links"><li><a href="#top">Download App</a></li><li><Link to="/login">Organization Login</Link></li></ul></div><div className="footer-col footer-col-contact"><p className="footer-col-title">Contact</p><p className="footer-contact-line">Provincial Health Office / Partner Healthcare Institutions</p><p className="footer-contact-line">Marinduque, Philippines</p></div></div><div className="footer-divider" role="presentation" /><div className="footer-bottom"><p className="footer-copyright">© 2026 VELLA. All rights reserved.</p></div></div></footer>;
}

export default function Home() {
  return <main className="vella-landing-page"><Navbar /><Hero /><About /><Features /><Developers /><Footer /></main>;
}