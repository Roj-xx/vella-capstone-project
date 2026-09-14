import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import vellaLogo from "../assets/vella-landing/vella-white 1.png";
import androidLogo from "../assets/vella-landing/android-logo.png";
import { HeroBackground } from "./Home";
import "../styles/vellaLanding.css";

const DOWNLOAD_URL =
  "https://github.com/Roj-xx/vella-android-download/releases/download/v1.1.6/vella-v1.1.6.apk";

function ReleasesNav() {
  return (
    <nav className="site-nav site-nav-glass" aria-label="Main navigation">
      <Link className="nav-brand" to="/" aria-label="Vella home">
        <span className="nav-brand-mark" aria-hidden="true"><img src={vellaLogo} alt="" /></span>
        <strong>vella</strong>
      </Link>
      <Link className="releases-nav-link" to="/">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" /></svg>
        Back to Home
      </Link>
    </nav>
  );
}

function ReleasesHero() {
  return (
    <section className="releases-hero relative overflow-hidden bg-[#210000] text-white">
      <HeroBackground />
      <div className="releases-hero-content">
        <p className="releases-eyebrow">VELLA Android Application</p>
        <h1 className="releases-title">Release Notes</h1>
        <p className="releases-sub">
          Everything that's new, changed, and improved in the latest version of the
          VELLA Android app.
        </p>
        <div className="releases-btn-row">
          <a className="download-button" href={DOWNLOAD_URL} download>
            <img src={androidLogo} alt="" className="download-android-icon" />
            Get the App
          </a>
        </div>
      </div>
    </section>
  );
}

function ReleasesContent() {
  return (
    <section className="releases-section">
      <div className="releases-inner">
        <article className="release-card">
          <header className="release-card-head">
            <span className="release-badge">Beta Release</span>
            <h2 className="release-title">VELLA Android Application — v1.1.6</h2>
            <p className="release-subtitle">Virtual Enhanced Lifeline for Lifeblood Accessibility</p>
            <p className="release-p">
              This release delivers a more consistent and polished experience across
              the application, improves donor record matching, and introduces
              enhancements to profile management and donation history.
            </p>
          </header>

          <h3 className="release-h2">What's New</h3>

          <h4 className="release-h3">Unified Notification Style</h4>
          <ul className="release-list">
            <li>Standardized the look and feel of alerts, messages, and notifications throughout the application.</li>
            <li>Replaced the previously varied notification styles with a single, consistent white rounded-card design.</li>
            <li>Improved clarity of success, error, and informational messages across all screens.</li>
          </ul>

          <h4 className="release-h3">Donor Record Matching Enhancement</h4>
          <ul className="release-list">
            <li>Enhanced how the application matches basic information against existing donor records to reduce duplicate records.</li>
            <li>Now considers the complete set of identifying details provided during registration.</li>
            <li>Improved handling of recorded accounts that match an existing record.</li>
          </ul>

          <h4 className="release-h3">Profile Management Improvements</h4>
          <ul className="release-list">
            <li>Added the ability to select a <strong>Name Suffix</strong> (Jr., Sr., II, III, IV, V) when setting up and editing your profile.</li>
            <li>Suffix preferences are saved with your profile and reflected in your records.</li>
          </ul>

          <h4 className="release-h3">Address Lists Organization</h4>
          <ul className="release-list">
            <li>Regions, provinces, municipalities, and barangays are now listed in alphabetical order.</li>
            <li>Making address selection faster and easier to navigate.</li>
          </ul>

          <h4 className="release-h3">Donation History</h4>
          <ul className="release-list">
            <li>Donation history now reflects your actual records retrieved from the system.</li>
            <li>Improved the way donation history is loaded and displayed.</li>
          </ul>

          <h4 className="release-h3">Bug Fixes and Improvements</h4>
          <ul className="release-list">
            <li>Fixed various minor bugs identified during testing.</li>
            <li>Improved application stability and overall user experience.</li>
            <li>Refined existing functionality based on testing and feedback.</li>
          </ul>

          <h3 className="release-h2">Version Information</h3>
          <div className="release-table-wrap">
            <table className="release-table">
              <tbody>
                <tr><th>Application</th><td>VELLA — Virtual Enhanced Lifeline for Lifeblood Accessibility</td></tr>
                <tr><th>Application Version</th><td><code>1.1.6 (Build 7)</code></td></tr>
                <tr><th>Release Version</th><td><code>v1.1.6</code></td></tr>
                <tr><th>Release Type</th><td>Beta</td></tr>
                <tr><th>Platform</th><td>Android</td></tr>
                <tr><th>Build Type</th><td>Release</td></tr>
              </tbody>
            </table>
          </div>

          <h3 className="release-h2">Beta Testing</h3>
          <p className="release-p">
            This release is intended for <strong>beta testing and system evaluation</strong>.
            Testers are encouraged to report bugs, unexpected behavior, performance
            issues, or other concerns encountered while using the application.
          </p>
          <p className="release-p">
            Feedback gathered during this testing period will be used to further
            improve the functionality, reliability, and usability of VELLA.
          </p>
          <div className="release-note">
            <strong>Note:</strong> VELLA is an ongoing project. Features and
            functionality may continue to be modified, improved, or expanded
            throughout the development and testing process.
          </div>

          <h3 className="release-h2">Acknowledgment</h3>
          <p className="release-p">
            Thank you to everyone participating in the VELLA beta testing and
            contributing feedback toward the continued development and improvement
            of the system.
          </p>
        </article>
      </div>
    </section>
  );
}

function ReleasesFooter() {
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
  return <footer className="site-footer" id="contact" ref={footerRef}><div className="footer-inner"><div className="footer-top"><div className="footer-brand"><Link className="footer-logo" to="/" aria-label="Vella home"><span className="footer-logo-mark" aria-hidden="true"><img src={vellaLogo} alt="" /></span><strong>VELLA</strong></Link><p className="footer-tagline">Saving Lives. Just a Heartbeat Away.</p></div><div className="footer-col"><p className="footer-col-title">Explore</p><ul className="footer-links"><li><a href="/#about">About VELLA</a></li><li><a href="/#features">Features</a></li><li><a href="/#donors">For Donors</a></li><li><a href="/#organizations">For Organizations</a></li><li><a href="/privacy-policy">Privacy Policy</a></li></ul></div><div className="footer-col"><p className="footer-col-title">Get VELLA</p><ul className="footer-links"><li><a href="/#top">Download App</a></li></ul></div><div className="footer-col footer-col-contact"><p className="footer-col-title">Contact</p><ul className="footer-links"><li><a href="https://www.facebook.com/vella.savinglives" target="_blank" rel="noopener noreferrer">VELLA Facebook Page</a></li></ul></div></div><div className="footer-divider" role="presentation" /><div className="footer-bottom"><p className="footer-copyright">© 2026 VELLA. All rights reserved.</p></div></div></footer>;
}

export default function ReleaseNotes() {
  return (
    <main className="vella-landing-page">
      <ReleasesNav />
      <ReleasesHero />
      <ReleasesContent />
      <ReleasesFooter />
    </main>
  );
}