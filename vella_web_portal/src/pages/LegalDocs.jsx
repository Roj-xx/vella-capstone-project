import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import vellaLogo from "../assets/vella-landing/vella-white 1.png";
import { HeroBackground } from "./Home";
import "../styles/vellaLanding.css";

function PrivacyNav() {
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

function PrivacyHero() {
  return (
    <section className="releases-hero relative overflow-hidden bg-[#210000] text-white">
      <HeroBackground />
      <div className="releases-hero-content">
        <p className="releases-eyebrow">VELLA — Virtual Enhanced Lifeline for Lifeblood Accessibility</p>
        <h1 className="releases-title">Privacy Policy</h1>
        <p className="releases-sub">
          How VELLA collects, uses, protects, and processes your personal information
          in accordance with Republic Act No. 10173, the Data Privacy Act of 2012.
        </p>
      </div>
    </section>
  );
}

function PrivacyContent() {
  return (
    <section className="releases-section">
      <div className="releases-inner">
        <article className="release-card">
          <header className="release-card-head">
            <h2 className="release-title">VELLA Privacy Policy</h2>
            <p className="release-subtitle">Virtual Enhanced Lifeline for Lifeblood Accessibility</p>
            <p className="release-p"><strong>Last Updated: September 1, 2026</strong></p>
          </header>

          <h3 className="release-h2">1. Overview</h3>
          <p className="release-p">
            VELLA — Virtual Enhanced Lifeline for Lifeblood Accessibility — is a
            technology platform developed to facilitate blood donation coordination,
            donor registration, donor record management, donation-drive participation,
            blood request coordination, educational information, and related
            administrative functions.
          </p>
          <p className="release-p">
            This Privacy Policy explains what personal information VELLA collects,
            why it is collected, how it is processed, with whom it may be shared, how
            long it is retained, how it is protected, and what rights you have over
            your personal information.
          </p>
          <p className="release-p">
            By creating an account or using VELLA, you acknowledge that you have read
            and understood this Privacy Policy.
          </p>

          <h3 className="release-h2">2. Information We Collect</h3>
          <h4 className="release-h3">Account and Personal Information</h4>
          <p className="release-p">
            When you register an account, VELLA collects information that you provide,
            which may include:
          </p>
          <ul className="release-list">
            <li>First name, middle name, last name, and name suffix</li>
            <li>Email address</li>
            <li>Mobile number</li>
            <li>Date of birth</li>
            <li>Gender</li>
            <li>Residential address information — region, province, municipality, and barangay</li>
          </ul>

          <h4 className="release-h3">Donor Information</h4>
          <p className="release-p">
            To support donor verification and the coordination of blood donation
            activities, VELLA may collect sensitive personal information relating to
            health and blood donation, including:
          </p>
          <ul className="release-list">
            <li>Blood type</li>
            <li>Donor type and donor status classification (Incomplete, Pending, Verified, or Rejected)</li>
            <li>Last donation date and donation history</li>
            <li>Participation in donation drives and responses to blood requests</li>
            <li>Information submitted or confirmed by authorized personnel, including records for individuals who participate in donation activities without having a VELLA account</li>
          </ul>

          <h4 className="release-h3">Authentication and Device Information</h4>
          <p className="release-p">
            VELLA uses Firebase Authentication to manage accounts. If you choose to
            sign in with Google, VELLA receives the basic profile information (such as
            your name and email address) made available by your Google account. VELLA
            may also receive device tokens used to send notifications (such as
            donation-drive announcements and blood-request alerts) through Firebase
            Cloud Messaging.
          </p>

          <h3 className="release-h2">3. How We Use Your Information</h3>
          <p className="release-p">
            Personal information may be processed for purposes including:
          </p>
          <ul className="release-list">
            <li>Account management and authentication</li>
            <li>Donor registration, profile management, and verification</li>
            <li>Matching basic information against existing donor records to reduce duplicate records</li>
            <li>Donation-drive coordination and participation</li>
            <li>Blood-request coordination and response management</li>
            <li>Donation history management and monitoring</li>
            <li>Eligibility screening support</li>
            <li>Service-related notifications and communications</li>
            <li>Reporting, system security, and the lawful operation and improvement of VELLA</li>
          </ul>
          <p className="release-p">
            VELLA follows the principle that personal information collected should be
            relevant and reasonably necessary for the declared and legitimate purposes
            of processing.
          </p>

          <h3 className="release-h2">4. Legal Basis for Processing</h3>
          <p className="release-p">
            The processing of personal information shall be conducted in accordance
            with Republic Act No. 10173, also known as the Data Privacy Act of 2012,
            its Implementing Rules and Regulations, and applicable privacy regulations
            and issuances.
          </p>

          <h3 className="release-h2">5. Sharing and Disclosure</h3>
          <p className="release-p">
            Personal information is shared only where necessary for the lawful
            operation of VELLA, which may include:
          </p>
          <ul className="release-list">
            <li>Authorized administrators and personnel of VELLA</li>
            <li>Partner and participating institutions, including the Provincial Health Office (PHO) and Marinduque Provincial Hospital (MPH)</li>
            <li>Third-party service providers that support VELLA, such as Google Firebase (authentication, hosting, and notification services)</li>
          </ul>
          <p className="release-p">
            VELLA does not sell personal information. Information is not intentionally
            disclosed for purposes unrelated to the legitimate operation of the System.
          </p>

          <h3 className="release-h2">6. Retention of Information</h3>
          <p className="release-p">
            Personal information is retained only for as long as necessary for the
            purposes for which it was collected, including for legitimate
            record-retention, legal, regulatory, and medical-record purposes. Users may
            request account deactivation or deletion, subject to applicable legal,
            regulatory, medical-record, and legitimate record-retention requirements.
          </p>

          <h3 className="release-h2">7. Security</h3>
          <p className="release-p">
            VELLA implements reasonable organizational, physical, and technical
            security measures to protect personal information against unauthorized
            access, use, disclosure, alteration, or destruction.
          </p>

          <h3 className="release-h2">8. Research, Demonstration, and Presentation</h3>
          <p className="release-p">
            VELLA is an ongoing project that may be demonstrated or presented in
            academic, technical, institutional, research, or project-related settings.
            Where practical, presentations, demonstrations, reports, screenshots,
            videos, publications, and other project materials shall use anonymized,
            de-identified, aggregated, or simulated information rather than
            identifiable personal data. Personal information shall not be intentionally
            disclosed in presentations merely for demonstration purposes where such
            disclosure is unnecessary.
          </p>

          <h3 className="release-h2">9. Your Rights and Choices</h3>
          <p className="release-p">
            As a data subject, you have rights under the Data Privacy Act of 2012,
            which may include the right to be informed, the right to access, the right
            to object, the right to erasure or blocking, the right to rectification,
            and the right to seek indemnity or damages. You may also request account
            deactivation or deletion, subject to applicable record-retention
            requirements.
          </p>
          <p className="release-p">
            Where notification preferences are available, you may manage optional
            notifications through the Application. Certain operational, security, or
            service-related communications may remain necessary for the proper
            functioning of your account.
          </p>

          <h3 className="release-h2">10. Changes to This Privacy Policy</h3>
          <p className="release-p">
            This Privacy Policy may be updated from time to time to reflect changes in
            the System, applicable laws, security requirements, institutional
            arrangements, or project development. Material changes may be communicated
            through the Application or other appropriate communication channels. Each
            accepted version should be identifiable by its corresponding version number
            and effective date.
          </p>

          <h3 className="release-h2">11. Contact Information</h3>
          <p className="release-p">
            For questions, concerns, requests, or clarifications regarding this
            Privacy Policy or the processing of your personal information, you may
            contact the VELLA project team through the official contact information
            provided within the Application or through the designated official
            communication channels of the project and participating institutions.
          </p>
          <p className="release-p">
            Privacy-related concerns and requests may also be directed through the
            privacy contact information identified in this Privacy Policy.
          </p>
        </article>
      </div>
    </section>
  );
}

function PrivacyFooter() {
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

export default function PrivacyPolicy() {
  return (
    <main className="vella-landing-page">
      <PrivacyNav />
      <PrivacyHero />
      <PrivacyContent />
      <PrivacyFooter />
    </main>
  );
}