import React from "react";
import { motion } from "framer-motion";
import { FaTrophy } from "react-icons/fa";

export default function RewardsLeaderboard() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center text-center py-24 px-6 font-['Google_Sans',_sans-serif]"
    >
      <div className="w-20 h-20 rounded-full bg-red-50 flex items-center justify-center">
        <FaTrophy className="w-8 h-8 text-[#C8102E]" />
      </div>

      <span className="inline-block mt-5 px-3 py-1 rounded-full border border-red-100 bg-white text-[#C8102E] text-[11px] font-black uppercase tracking-widest">
        Coming Soon
      </span>

      <h2 className="text-2xl font-black text-slate-900 tracking-tight mt-4 max-w-md">
        Donor Rewards &amp; Rankings Will Appear Here
      </h2>
      <p className="text-sm text-slate-400 font-medium mt-2 max-w-sm leading-relaxed">
        View donor rewards, achievements, and rankings based on verified donations and participation.
      </p>
    </motion.div>
  );
}