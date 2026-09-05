import React, { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FiChevronDown, FiSettings, FiLogOut } from "react-icons/fi";

const RED_GRADIENT = "linear-gradient(135deg, #FF233D 0%, #CB001D 47%, #750000 100%)";

// --- PROFILE MENU: avatar trigger + dropdown, self-contained ---
export default function ProfileMenu({ adminUser, role = "System User", onAccountSettings, onSignOut }) {
  const [isOpen, setIsOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    function handleClickOutside(event) {
      if (ref.current && !ref.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const initial = adminUser?.name?.trim()?.charAt(0)?.toUpperCase() || "A";

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full hover:bg-slate-50 transition-colors cursor-pointer shrink-0"
      >
        <div
          className="w-9 h-9 rounded-full text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm"
          style={{ background: RED_GRADIENT }}
        >
          {initial}
        </div>
        <div className="text-left hidden sm:block">
          <p className="text-xs font-bold text-slate-800 leading-tight">{adminUser?.name || "PHO Admin"}</p>
          <p className="text-[11px] text-slate-400 font-medium leading-tight">{role}</p>
        </div>
        <FiChevronDown className={`w-3.5 h-3.5 text-slate-400 hidden sm:block transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-full mt-2 w-[260px] bg-white border border-slate-100 rounded-2xl shadow-2xl z-50 overflow-hidden font-['Google_Sans',_sans-serif]"
          >
            {/* Header */}
            <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100">
              <div
                className="w-10 h-10 rounded-full text-white flex items-center justify-center font-black text-base shrink-0 shadow-sm"
                style={{ background: RED_GRADIENT }}
              >
                {initial}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-black text-slate-800 leading-tight truncate">{adminUser?.name || "PHO Admin"}</p>
                <p className="text-xs text-slate-400 font-medium leading-tight mt-0.5">{role}</p>
              </div>
            </div>

            {/* Menu items */}
            <div className="p-1.5">
              <button
                onClick={() => {
                  setIsOpen(false);
                  onAccountSettings?.();
                }}
                className="w-full flex items-start gap-3 px-3.5 py-2.5 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer text-left"
              >
                <FiSettings className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <p className="text-sm font-bold text-slate-800">Account Settings</p>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">Manage your admin profile</p>
                </div>
              </button>
            </div>

            <div className="border-t border-slate-100" />

            <div className="p-1.5">
              <button
                onClick={() => {
                  setIsOpen(false);
                  onSignOut?.();
                }}
                className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl hover:bg-red-50 transition-colors cursor-pointer text-left"
              >
                <FiLogOut className="w-4 h-4 text-[#C8102E] shrink-0" />
                <p className="text-sm font-bold text-[#C8102E]">Sign out</p>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}