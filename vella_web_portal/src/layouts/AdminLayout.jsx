import { useState, useRef, useEffect } from "react";
import { NavLink, useNavigate, Outlet } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FiGrid, FiUsers, FiDroplet, FiCalendar,
  FiBarChart2, FiAward, FiBookOpen, FiBell, FiLogOut, FiChevronUp,
  FiChevronsLeft, FiChevronsRight, FiMessageSquare
} from "react-icons/fi";

import logo from "../assets/images/sidebar-vella-logo-red.png";
import { useAuth } from "../context/AuthContext";

function Sidebar({ collapsed, onToggle }) {
  const navigate = useNavigate();
  const [showLogoutDropdown, setShowLogoutDropdown] = useState(false);
  const dropdownRef = useRef(null);
  const { profile } = useAuth();

  const adminName = profile?.profile?.fullName || profile?.fullName || "PHO Admin";
  const initials = adminName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase() || "PH";

  // When collapsed, labels/text stay hidden at every breakpoint.
  // When expanded, fall back to the original responsive behavior (icon-only on small screens).
  const showText = collapsed ? "hidden" : "hidden md:block";
  const justifyNav = collapsed ? "justify-center" : "justify-center md:justify-start";

  const primaryMenu = [
    { name: "Dashboard", icon: <FiGrid />, path: "/system-user/dashboard" },
    { name: "Manage Donors", icon: <FiUsers />, path: "/system-user/donors" },
    { name: "Request Blood", icon: <FiDroplet />, path: "/system-user/requests" },
    { name: "Donation Drives", icon: <FiCalendar />, path: "/system-user/drives" },
  ];

  const manageMenu = [
    { name: "Reports & Analytics", icon: <FiBarChart2 />, path: "/system-user/analytics" },
    { name: "Rewards & Leaderboard", icon: <FiAward />, path: "/system-user/rewards" },
    { name: "Educational Content", icon: <FiBookOpen />, path: "/system-user/education" },
    { name: "User Feedback", icon: <FiMessageSquare />, path: "/system-user/feedback" },
    { name: "Notifications", icon: <FiBell />, path: "/system-user/notifications" },
  ];

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    navigate("/login");
  };

  // Close dropdown if clicking anywhere outside the profile card area
  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowLogoutDropdown(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <>
      <aside
        className={`fixed left-0 top-0 h-screen bg-white flex flex-col z-50 rounded-r-[32px] shadow-[8px_0_30px_rgba(0,0,0,0.03)] pt-6 pb-5 border-r border-gray-100 select-none overflow-hidden font-['Google_Sans',_sans-serif] font-medium transition-all duration-300 ${
          collapsed ? "w-[84px] px-3.5" : "w-[84px] md:w-[280px] lg:w-[310px] px-3.5 md:px-6"
        }`}
      >

        {/* BRAND HEADER */}
        <div className={`flex items-center gap-3.5 mb-6 shrink-0 px-1 ${justifyNav}`}>
          <img src={logo} alt="Vella Core" className="w-12 h-12 md:w-15 md:h-15 object-contain" />
          <div className={`${showText} leading-none`}>
            <h1 className="text-[32px] font-extrabold text-[#870013] tracking-tight font-['Google_Sans',_sans-serif]">vella</h1>
            <p className="text-[11px] text-[#870013]/80 font-medium tracking-wide mt-0.5">Saving Lives, Just a Heartbeat Away.</p>
          </div>
        </div>

        {/* CORE MENU REGION */}
        <div className="flex-1 flex flex-col justify-between overflow-hidden space-y-4">
          
          {/* TOP LEVEL NAVIGATION CONTAINER */}
          <div className="space-y-5 overflow-hidden">
            
            {/* PRIMARY SECTION */}
            <div>
              <p className={`${showText} text-[12px] font-bold text-slate-400 tracking-widest mb-2 uppercase px-4`}>
                Menu
              </p>
              <div className="space-y-1.5">
                {primaryMenu.map((item, i) => (
                  <NavLink
                    key={i}
                    to={item.path}
                    style={({ isActive }) => isActive ? {
                      background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)"
                    } : {}}
                    className={({ isActive }) => `
                      flex items-center gap-4 px-4 py-3 rounded-[16.13px] transition-all duration-150 ${justifyNav} group text-[15px] lg:text-base
                      ${isActive 
                        ? "text-white font-bold shadow-md" 
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-semibold"}
                    `}
                  >
                    <span className="text-2xl shrink-0">{item.icon}</span>
                    <span className={`${showText} tracking-wide`}>{item.name}</span>
                  </NavLink>
                ))}
              </div>
            </div>

            {/* MANAGED OPERATION SECTION */}
            <div>
              <p className={`${showText} text-[12px] font-bold text-slate-400 tracking-widest mb-2 uppercase px-4`}>
                Manage
              </p>
              <div className="space-y-1.5">
                {manageMenu.map((item, i) => (
                  <NavLink
                    key={i}
                    to={item.path}
                    style={({ isActive }) => isActive ? {
                      background: "linear-gradient(to right, #C80017 0%, #870013 51%, #6B0101 100%)"
                    } : {}}
                    className={({ isActive }) => `
                      flex items-center gap-4 px-4 py-3 rounded-[16.13px] transition-all duration-150 ${justifyNav} group text-[15px] lg:text-base
                      ${isActive 
                        ? "text-white font-bold shadow-md" 
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-semibold"}
                    `}
                  >
                    <span className="text-2xl shrink-0">{item.icon}</span>
                    <span className={`${showText} tracking-wide`}>{item.name}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          </div>

          {/* PROFILE CARD & DROPDOWN SYSTEM */}
          <div ref={dropdownRef} className="pt-4 border-t border-slate-100 shrink-0 relative">
            <AnimatePresence>
              {showLogoutDropdown && (
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  className="absolute bottom-20 left-0 right-0 bg-white border border-slate-100 rounded-2xl shadow-[0_-10px_25px_rgba(0,0,0,0.05),0_10px_25px_rgba(0,0,0,0.05)] p-1.5 z-50 mx-1"
                >
                  <button 
                    onClick={handleLogout}
                    className={`w-full flex items-center gap-4 px-4 py-3 text-slate-600 hover:bg-red-50 hover:text-red-600 rounded-xl transition-all duration-150 ${justifyNav} cursor-pointer group text-[15px] lg:text-base font-bold`}
                  >
                    <FiLogOut className="text-xl text-red-500 shrink-0 group-hover:text-red-600" />
                    <span className={`${showText} tracking-wide`}>Logout System</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* PROFILE CARD ACTIONS ACCORDION CLICK EVENT */}
            <div 
              onClick={() => setShowLogoutDropdown(!showLogoutDropdown)}
              className={`p-3 rounded-2xl flex items-center gap-4 justify-between border cursor-pointer transition-all duration-200
                ${showLogoutDropdown 
                  ? "bg-slate-100/80 border-slate-200 shadow-inner" 
                  : "bg-slate-50 border-slate-100 hover:bg-slate-100/50 hover:border-slate-200"
                }`}
            >
              <div className={`flex items-center gap-4 overflow-hidden w-full ${justifyNav}`}>
                <div className="w-11 h-11 lg:w-12 lg:h-12 bg-[#870013] text-white flex items-center justify-center rounded-full font-bold shrink-0 shadow-sm text-base">
                  {initials}
                </div>
                <div className={`${showText} overflow-hidden leading-tight flex-1`}>
                  <p className="font-extrabold text-slate-800 text-[15px] lg:text-base truncate">{adminName}</p>
                  <p className="text-xs text-slate-400 font-bold tracking-wide truncate mt-0.5">System User</p>
                </div>
              </div>
              
              <FiChevronUp 
                className={`${showText} text-slate-400 text-lg transition-transform duration-200 shrink-0 mr-1
                  ${showLogoutDropdown ? "rotate-180 text-slate-600" : ""}`} 
              />
            </div>
          </div>

        </div>
      </aside>

      {/* SIDEBAR COLLAPSE TOGGLE */}
      <button
        onClick={onToggle}
        className={`fixed top-1/2 -translate-y-1/2 z-50 w-8 h-8 rounded-full bg-white border border-rose-100 shadow-[0_2px_10px_rgba(0,0,0,0.08)] flex items-center justify-center text-[#C8102E] hover:bg-rose-50 transition-all duration-300 cursor-pointer ${
          collapsed ? "left-[68px]" : "left-[68px] md:left-[264px] lg:left-[294px]"
        }`}
      >
        {collapsed ? <FiChevronsRight className="w-4 h-4" /> : <FiChevronsLeft className="w-4 h-4" />}
      </button>
    </>
  );
}

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-slate-900 font-['Google_Sans',_sans-serif] font-medium overflow-x-hidden">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div
        className={`transition-all duration-300 ${
          collapsed ? "pl-[84px]" : "pl-[84px] md:pl-[280px] lg:pl-[310px]"
        }`}
      >
        <main className="p-6 sm:p-10 max-w-[1440px] mx-auto w-full min-h-screen">
          <Outlet context={{ sidebarCollapsed: collapsed }} />
        </main>
      </div>
    </div>
  );
}