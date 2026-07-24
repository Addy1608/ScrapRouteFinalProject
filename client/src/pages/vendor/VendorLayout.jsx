import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import NotificationButton from "../../components/NotificationButton";
import "./vendor.css";

export default function VendorLayout() {
  const navigate = useNavigate();

  // show current logged-in name if available
  let displayName = "Vendor";
  try {
    const stored = JSON.parse(localStorage.getItem("userInfo") || "{}");
    const u = stored.user || stored.userInfo || stored;
    displayName = u?.name || u?.username || u?.email || "Vendor";
  } catch {
    void 0;
  }

  const onLogout = () => {
    localStorage.removeItem("userInfo");
    navigate("/login");
  };

  return (
    <div className="v-wrap bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900">
      {/* Sidebar */}
      <aside className="v-sidebar">
        <div className="v-brand">
          <div className="v-logo bg-gradient-to-r from-emerald-400 to-teal-500 text-white">♻</div>
          <div>
            <div className="v-brand-title text-white">ScrapRoute</div>
            <div className="v-brand-sub text-emerald-300 text-xs">Vendor Portal</div>
          </div>
        </div>

        <nav className="v-nav">
          <NavLink
            to="/vendor/incoming"
            className={({ isActive }) => (isActive ? "v-link active" : "v-link")}
          >
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m0-4l-3 3m3-3v4m0 4h-18" />
              </svg>
              Incoming Requests
            </span>
          </NavLink>

          <NavLink
            to="/vendor/pickups"
            className={({ isActive }) => (isActive ? "v-link active" : "v-link")}
          >
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v6a2 2 0 002 2h6a2 2 0 002-2V7a2 2 0 00-2-2h2M9 9a6 6 0 0116 0v6a6 6 0 01-6 6H9a6 6 0 01-6-6V9z" />
              </svg>
              Pickups
            </span>
          </NavLink>

          <NavLink
            to="/vendor/agents"
            className={({ isActive }) => (isActive ? "v-link active" : "v-link")}
          >
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 1004.354a4 4 0 1004.354V8a2 2 0 00-2-2H8a2 2 0 00-2 2v4.354a4 4 0 1004.354 8.847a4 4 0 1004.354V8a2 2 0 00-2-2H8a2 2 0 00-2 2v4.354z" />
              </svg>
              Agents
            </span>
          </NavLink>

          <NavLink
            to="/vendor/agent-analytics"
            className={({ isActive }) => (isActive ? "v-link active" : "v-link")}
          >
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2z" />
              </svg>
              Agent Analytics
            </span>
          </NavLink>

          <NavLink
            to="/vendor/profile"
            className={({ isActive }) => (isActive ? "v-link active" : "v-link")}
          >
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0v4a4 4 0 018 0M12 15a4 4 0 1008 0m-4-4v4a4 4 0 018 0m4-4v4a4 4 0 018 0" />
              </svg>
              Profile
            </span>
          </NavLink>

          <button className="v-link logout" onClick={onLogout}>
            <span className="flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4 4m4-4H7a4 4 0 00-4 4v6a4 4 0 004 4h10a4 4 0 004-4V7a4 4 0 00-4-4z" />
              </svg>
              Logout
            </span>
          </button>
        </nav>

        <div className="v-side-footer text-gray-400">© 2026 ScrapRoute</div>
      </aside>

      {/* Main */}
      <main className="v-main bg-gray-50">
        <header className="v-topbar bg-white shadow-sm border-b border-gray-200">
          <div className="v-welcome">
            <div className="v-welcome-small text-gray-500">Welcome</div>
            <div className="v-welcome-name bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">{displayName} 👋</div>
          </div>

          <div className="v-topbar-right">
            <span className="v-topbar-tagline text-gray-600">
              Manage pickups, agents and recycling operations
            </span>
            <NotificationButton />
          </div>
        </header>

        <section className="v-content">
          <Outlet />
        </section>

        <footer className="v-bottom text-gray-500 bg-white border-t border-gray-200">
          Built for E-Waste Management · <span className="text-emerald-600 font-semibold">ScrapRoute</span>
        </footer>
      </main>
    </div>
  );
}
