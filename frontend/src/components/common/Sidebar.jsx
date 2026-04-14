// src/components/Sidebar.jsx
import React from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Menu,
  LogOut,
  ChevronRight,
  Circle,
  Zap,
  Loader2, // ✅ Add loading icon
} from "lucide-react";

const Sidebar = ({ 
  collapsed, 
  setCollapsed, 
  user, 
  handleLogout, 
  loggingOut, // ✅ Receive loggingOut prop
  navigation, 
  isActive 
}) => {
  const navigate = useNavigate();

  return (
    <div
      className={`${
        collapsed ? "w-20" : "w-72"
      } fixed bg-slate-900 text-white top-0 bottom-0 transition-all duration-300 shadow-2xl flex flex-col z-30`}
    >
      {/* Top Section: Logo + Toggle */}
      <div
        className={`flex items-center border-b border-slate-700/40 py-6 px-4 ${
          collapsed ? "flex-col space-y-3" : "justify-between"
        }`}
      >
        {/* Logo */}
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-gradient-to-br from-[#FF3C1F] to-red-600 rounded-xl flex items-center justify-center shadow-lg">
            <Zap className="h-6 w-6 text-white" />
          </div>

          {!collapsed && (
            <div>
              <h1 className="text-xl font-bold leading-tight">Avarta</h1>
              <p className="text-[10px] tracking-widest uppercase text-slate-300">
                Agile Hub
              </p>
            </div>
          )}
        </div>

        {/* Hamburger Button */}
        <button
          className="hover:opacity-80 transition"
          onClick={() => setCollapsed(!collapsed)}
        >
          <Menu className="h-6 w-6 text-white" />
        </button>
      </div>

      {/* NAV LIST */}
      <nav className="mt-4 px-3 flex-1 overflow-y-auto">
        <ul className="space-y-2">
          {navigation
            .filter((item) => item.show)
            .map((item) => {
              const active = isActive(item.href);

              return (
                <li key={item.name}>
                  <Link
                    to={item.href}
                    className={`flex items-center px-3 py-3 rounded-lg text-sm font-medium transition-all duration-200
                      ${
                        active
                          ? "bg-[#FF3C1F] text-white shadow-lg"
                          : "text-slate-300 hover:bg-slate-800/50 hover:text-white"
                      }
                    `}
                  >
                    {/* Icon */}
                    <div
                      className={`flex items-center justify-center ${
                        collapsed ? "mx-auto" : "mr-3"
                      } w-9 h-9 rounded-lg bg-slate-800/50`}
                    >
                      <item.icon className="h-5 w-5" />
                    </div>

                    {!collapsed && (
                      <>
                        <span className="flex-1">{item.name}</span>

                        {item.badge && (
                          <span className="px-2 py-0.5 bg-blue-500/20 text-blue-300 text-[10px] font-bold rounded-full border border-blue-500/30">
                            {item.badge}
                          </span>
                        )}

                        <ChevronRight className="h-4 w-4 opacity-40" />
                      </>
                    )}
                  </Link>
                </li>
              );
            })}
        </ul>
      </nav>

      {/* USER FOOTER */}
      <div className="border-t border-slate-700/50 p-4">
        {/* User Block (clickable → /profile) */}
        <div
          onClick={() => navigate('/profile')}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => e.key === 'Enter' && navigate('/profile')}
          className={`flex items-center ${
            collapsed ? "justify-center" : "gap-3"
          } p-3 bg-slate-800/40 rounded-xl mb-3 cursor-pointer hover:bg-slate-800/60 transition`}
          aria-label="Go to Profile"
          title="Profile"
        >
          <div className="relative">
            <div className="w-10 h-10 bg-gradient-to-br from-[#FF3C1F] to-red-600 rounded-xl flex items-center justify-center text-white font-bold">
              {user?.name?.charAt(0).toUpperCase() || "U"}
            </div>
            <Circle className="absolute -bottom-1 -right-1 h-4 w-4 text-emerald-500 fill-emerald-500 bg-slate-900 rounded-full" />
          </div>

          {!collapsed && (
            <div>
              <p className="text-sm font-bold">{user?.name}</p>
              <p className="text-xs text-slate-400 capitalize">
                {user?.role?.replace("_", " ")}
              </p>
            </div>
          )}
        </div>

        {/* ✅ UPDATED: Logout Button with Loading State */}
        <button
          onClick={handleLogout}
          disabled={loggingOut} // ✅ Disable when logging out
          className={`
            flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold 
            rounded-xl w-full transition-all duration-200
            ${loggingOut 
              ? 'bg-slate-700 text-slate-400 cursor-not-allowed' 
              : 'text-slate-300 hover:text-white bg-slate-800/50 hover:bg-red-600'
            }
          `}
        >
          {loggingOut ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" /> {/* ✅ Spinning loader */}
              {!collapsed && <span>Logging out...</span>}
            </>
          ) : (
            <>
              <LogOut className="h-5 w-5" />
              {!collapsed && <span>Logout</span>}
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
