// Browser origins allowed to call the API (native mobile requests send none).
module.exports = [
    "https://vella-savinglives.com",
    "https://www.vella-savinglives.com",
    "https://vella-capstone-project.vercel.app",
    // Vercel preview deployments of this project.
    /^https:\/\/vella-capstone-project-[a-z0-9-]+\.vercel\.app$/,
    // Local development on any port: Flutter web picks a random one. Safe
    // because auth uses Bearer tokens, which browsers never attach by themselves.
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/,
];
