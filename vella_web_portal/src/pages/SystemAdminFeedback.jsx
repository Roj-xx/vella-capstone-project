import { useNavigate } from "react-router-dom";
import {
  FiShield,
  FiArrowLeft,
  FiMessageSquare,
  FiLogOut,
} from "react-icons/fi";

import Feedback from "./Feedback";
import { useAuth } from "../context/AuthContext";

const RED_GRADIENT = "linear-gradient(135deg, #C8102E 0%, #870013 100%)";

export default function SystemAdminFeedback() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const adminName =
    profile?.profile?.fullName || profile?.fullName || "System Admin";
  const initials = adminName.trim()
    ? adminName
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0])
        .join("")
        .toUpperCase()
    : "SA";

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-slate-900 font-['Google_Sans',_sans-serif] font-medium">
      {/* TOP BAR */}
      <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center text-white shadow-sm"
              style={{ background: RED_GRADIENT }}
            >
              <FiShield className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <p className="font-black text-slate-900 text-sm tracking-tight">
                System Admin
              </p>
              <p className="text-[11px] text-slate-400 font-medium">
                User Feedback
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2.5">
              <div
                className="w-9 h-9 text-white flex items-center justify-center rounded-full font-bold text-sm shadow-sm"
                style={{ background: RED_GRADIENT }}
              >
                {initials}
              </div>
              <div className="leading-tight text-right">
                <p className="font-bold text-slate-800 text-sm truncate">
                  {adminName}
                </p>
                <p className="text-[11px] text-slate-400 font-medium">
                  System Administrator
                </p>
              </div>
            </div>

            <button
              onClick={() => navigate("/system-admin")}
              className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-[#C8102E] hover:bg-red-50 rounded-xl font-bold text-sm transition-colors cursor-pointer"
            >
              <FiArrowLeft className="text-base" />
              Back
            </button>

            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:text-[#C8102E] hover:bg-red-50 rounded-xl font-bold text-sm transition-colors cursor-pointer"
            >
              <FiLogOut className="text-base" />
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-8">
        <div className="flex items-center gap-2 mb-6">
          <FiMessageSquare className="text-slate-400" />
          <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">
            Feedback from mobile app users
          </span>
        </div>
        <Feedback />
      </main>
    </div>
  );
}