import { FiAward } from "react-icons/fi";

export default function RewardsLeaderboard() {
  return (
    <div className="flex flex-col items-center justify-center text-center min-h-[70vh] px-6">
      <div className="w-20 h-20 rounded-full bg-red-50 flex items-center justify-center mb-5">
        <FiAward className="w-8 h-8 text-[#C8102E]" />
      </div>

      <span className="px-3 py-1 rounded-full border border-red-100 bg-white text-[#C8102E] text-[11px] font-black uppercase tracking-wider mb-4">
        Coming Soon
      </span>

      <h2 className="text-2xl font-black text-slate-900 tracking-tight">
        Rewards &amp; Leaderboard Will Appear Here
      </h2>
      <p className="text-sm text-slate-400 font-medium mt-2 max-w-md leading-relaxed">
        Track donor achievements, points, and a ranked leaderboard recognizing your most active and consistent blood donors.
      </p>
    </div>
  );
}