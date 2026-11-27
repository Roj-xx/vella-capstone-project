import { Link } from "react-router-dom";
import vellaLogo from "../assets/vella-landing/vella-white 1.png";
import androidLogo from "../assets/vella-landing/android-logo.png";
import { APP_VERSION, DOWNLOAD_URL, HeroBackground, WebsiteFooter } from "./Home";
import "../styles/landing.css";

// Full release history, newest first. VELLA is in beta, so versions follow
// 0.x (Semantic Versioning). Releases published before November 2026 were
// labelled 1.x; `formerly` keeps those original labels visible.
const RELEASES = [
  {
    version: "v0.9.0",
    build: 9,
    date: "Upcoming",
    summary: "Feature-complete beta: rewards, learning and notifications connected end to end.",
    notes: [
      "Rewards Hub with real XP, levels, badges, points history and referral codes.",
      "Opt-in leaderboard (Monthly and All-time) showing display names only.",
      "Gallooner recognition confirmed by the MBD Team, with event invitations you can accept or decline.",
      "Learn section with lessons published by the MBD Team and quizzes that earn XP.",
      "Notifications for drives, matching blood requests, rewards, new lessons and eligibility reminders.",
      "New Settings page: notification preferences, leaderboard visibility and account deletion requests.",
      "Redesigned Home screen with Learn and Rewards previews.",
    ],
  },
  {
    version: "v0.3.0",
    formerly: "v1.2.0",
    build: 8,
    date: "October 5, 2026",
    summary: "Account security and a redesigned feedback experience.",
    notes: [
      "Privacy & Security screen and in-app password change.",
      "Redesigned feedback form.",
      "Improvements to profile setup, donor record matching and donation history.",
      "Faster startup and a smaller app size.",
    ],
  },
  {
    version: "v0.2.6",
    formerly: "v1.1.6",
    date: "September 14, 2026",
    summary: "A more consistent and polished experience.",
    notes: [
      "One consistent style for alerts and messages.",
      "Better donor record matching and profile management.",
      "Organized address lists and donation history improvements.",
    ],
  },
  {
    version: "v0.2.5",
    formerly: "v1.1.5",
    date: "September 8, 2026",
    summary: "Support tools and offline handling.",
    notes: [
      "Support section: Help Center, Send Feedback and About VELLA.",
      "Clear screen when there is no internet connection.",
    ],
  },
  {
    version: "v0.2.4",
    formerly: "v1.1.4",
    date: "September 8, 2026",
    summary: "Announcements and Google sign-in.",
    notes: [
      "System-wide announcements from the System Admin.",
      "Sign up and sign in with Google.",
      "Updated app icon and bug fixes.",
    ],
  },
  {
    version: "v0.2.2",
    formerly: "v1.1.2",
    date: "September 7, 2026",
    summary: "Minimum viable product update.",
    notes: ["Fixes and refinements to the first MVP build."],
  },
  {
    version: "v0.2.1",
    formerly: "v1.1.1",
    date: "September 6, 2026",
    summary: "Minimum viable product.",
    notes: ["First MVP build of the VELLA Android application."],
  },
  {
    version: "v0.1.1",
    formerly: "v1.0.1",
    date: "September 6, 2026",
    summary: "First beta release.",
    notes: ["Beta build for early testing."],
  },
  {
    version: "v0.1.0",
    formerly: "v1.0.0",
    date: "September 5, 2026",
    summary: "Initial public release.",
    notes: ["First public build of the VELLA Android application."],
  },
];

const PUBLISHED = RELEASES.find((release) => release.version === APP_VERSION) || RELEASES[1];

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
          Every release of the VELLA Android app, from the first build to the
          latest beta.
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
            <span className="release-badge">Beta</span>
            <h2 className="release-title">Release History</h2>
            <p className="release-subtitle">Virtual Enhanced Lifeline for Lifeblood Accessibility</p>
            <p className="release-p">
              VELLA is in beta, so its versions start with <strong>0</strong>.
              Version <strong>1.0.0</strong> is reserved for the first stable release.
            </p>
          </header>

          {RELEASES.map((release) => (
            <section key={release.version} aria-labelledby={`release-${release.version}`}>
              <h3 className="release-h2" id={`release-${release.version}`}>
                {release.version} · {release.date}
              </h3>
              <p className="release-subtitle">
                {release.summary}
                {release.formerly && ` (formerly ${release.formerly})`}
              </p>
              <ul className="release-list" style={{ marginTop: "1rem" }}>
                {release.notes.map((note) => <li key={note}>{note}</li>)}
              </ul>
            </section>
          ))}

          <h3 className="release-h2">Version Information</h3>
          <div className="release-table-wrap">
            <table className="release-table">
              <tbody>
                <tr><th>Application</th><td>VELLA — Virtual Enhanced Lifeline for Lifeblood Accessibility</td></tr>
                <tr><th>Latest Published Version</th><td><code>{PUBLISHED.version.slice(1)} (Build {PUBLISHED.build})</code></td></tr>
                <tr><th>Release Type</th><td>Beta</td></tr>
                <tr><th>Platform</th><td>Android</td></tr>
              </tbody>
            </table>
          </div>
          <div className="release-note">
            <strong>About the version numbers:</strong> releases published before
            November 2026 were labelled 1.x. They were renumbered to 0.x to show that
            VELLA is still in beta. Only the labels changed; each release is the same
            build as before.
          </div>

          <h3 className="release-h2">Beta Testing</h3>
          <p className="release-p">
            These releases are intended for <strong>beta testing and system evaluation</strong>.
            Testers are encouraged to report bugs, unexpected behavior, performance
            issues, or other concerns through <strong>Send Feedback</strong> in the app.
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

export default function ReleaseNotes() {
  return (
    <main className="vella-landing-page">
      <ReleasesNav />
      <ReleasesHero />
      <ReleasesContent />
      <WebsiteFooter />
    </main>
  );
}
