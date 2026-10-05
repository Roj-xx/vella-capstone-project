import { Link } from "react-router-dom";
import vellaLogo from "../assets/vella-landing/vella-white 1.png";
import androidLogo from "../assets/vella-landing/android-logo.png";
import { HeroBackground, WebsiteFooter } from "./Home";
import "../styles/landing.css";

const DOWNLOAD_URL =
  "https://github.com/Roj-xx/vella-android-download/releases/download/v1.2.0/vella-v1.2.0.apk";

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
            <h2 className="release-title">VELLA Android Application — v1.2.0</h2>
            <p className="release-subtitle">Virtual Enhanced Lifeline for Lifeblood Accessibility</p>
            <p className="release-p">
              This release introduces account security controls, a redesigned in-app
              feedback experience, and a range of improvements to profile setup,
              donor records, and donation history.
            </p>
          </header>

          <h3 className="release-h2">What's New</h3>

          <h4 className="release-h3">Privacy &amp; Security</h4>
          <ul className="release-list">
            <li>Added a dedicated <strong>Privacy &amp; Security</strong> screen, now accessible from the side menu.</li>
            <li>Displays the email address currently signed in to your account.</li>
            <li>Quick access to the VELLA <strong>Privacy Policy</strong> and <strong>Terms &amp; Conditions</strong>.</li>
            <li>Terms &amp; Conditions now open in a read-only view, since accepting them is already required when creating an account.</li>
          </ul>

          <h4 className="release-h3">Change Password</h4>
          <ul className="release-list">
            <li>Added the ability to change your account password <strong>directly within the app</strong>.</li>
            <li>No email link or external redirect required — the update completes immediately.</li>
            <li>Requires your current password for verification, and enforces the same password strength rules used at registration.</li>
            <li>Live password strength indicator to help you meet the requirements before submitting.</li>
            <li>Warns you if the new password matches your current password.</li>
            <li>Available for accounts signed in with an email and password. Social sign-in accounts do not use a password.</li>
          </ul>

          <h4 className="release-h3">Redesigned Feedback Experience</h4>
          <ul className="release-list">
            <li>Rebuilt the in-app feedback screen for a clearer and simpler way to share your experience.</li>
            <li>Rate your experience and add comments in a single, streamlined form.</li>
            <li>Your feedback is recorded against your account, with the date it was received shown accurately.</li>
            <li>Improved reliability and error handling when submitting feedback.</li>
          </ul>

          <h4 className="release-h3">Profile Setup Improvements</h4>
          <ul className="release-list">
            <li>Improved profile setup flow for a smoother and more reliable first-time experience.</li>
            <li>Refined validation and handling of donor identification details.</li>
            <li>Improved editing of existing profile information.</li>
          </ul>

          <h4 className="release-h3">Donor Record Handling</h4>
          <ul className="release-list">
            <li>Improved matching of submitted information against existing donor records.</li>
            <li>Clearer handling and presentation of duplicate record matches.</li>
          </ul>

          <h4 className="release-h3">Donation History</h4>
          <ul className="release-list">
            <li>Fixed the <strong>Recent Summary</strong> so it shows your <strong>next eligible donation date</strong> instead of your last donation date.</li>
            <li>Standardized date formatting across the application for a consistent display.</li>
          </ul>

          <h4 className="release-h3">Performance and Stability</h4>
          <ul className="release-list">
            <li>Improved application startup and overall responsiveness.</li>
            <li>Reduced the installed app size through build optimization.</li>
            <li>Fixed various minor bugs identified during testing.</li>
          </ul>

          <h3 className="release-h2">Version Information</h3>
          <div className="release-table-wrap">
            <table className="release-table">
              <tbody>
                <tr><th>Application</th><td>VELLA — Virtual Enhanced Lifeline for Lifeblood Accessibility</td></tr>
                <tr><th>Application Version</th><td><code>1.2.0 (Build 8)</code></td></tr>
                <tr><th>Release Version</th><td><code>v1.2.0</code></td></tr>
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
  return <WebsiteFooter />;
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