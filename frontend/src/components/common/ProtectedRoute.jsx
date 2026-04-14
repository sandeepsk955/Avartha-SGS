import React, { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import Sidebar from "./Sidebar";
import Header from "./Header";

import {
  Home,
  Briefcase,
  CheckSquare,
  FileText,
  Users,
  Target,
  Layers,
  Bug,
  Calendar,
  BarChart,
  Folder,
  Box,
  MessageCircle,
  Star,
} from "lucide-react";

const Layout = ({ children }) => {
  const { user, logout ,loggingOut} = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(false);

  // Check authentication
  if (!user) return <Navigate to="/login" replace />;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navigation = [
    // 🔹 Core Workspace
    {
      name: "Dashboard",
      href: "/dashboard",
      icon: Home,
      show: ["admin", "product_owner", "scrum_master", "developer", "tester"].includes(user?.role),
    },
    {
      name: "Projects",
      href: "/projects",
      icon: Briefcase,
      show: ["admin", "product_owner", "scrum_master"].includes(user?.role),
    },
    // Calendar
    {
      name: "Calendar",
      href: "/calendar",
      icon: Calendar,
      show: ["admin", "product_owner", "scrum_master", "developer", "tester", "client"].includes(user?.role),
    },

    // 🔹 Setup Tables (Epics → Features → User Stories)
    {
      name: "Epics",
      href: "/epics",
      icon: Folder,
      show: ["admin", "product_owner", "scrum_master"].includes(user?.role),
      badge: "Setup",
    },
    {
      name: "Features",
      href: "/features",
      icon: Box,
      show: ["admin", "product_owner", "scrum_master"].includes(user?.role),
      badge: "Setup",
    },
    {
      name: "User Stories",
      href: "/user-stories",
      icon: Target,
      show: ["admin", "product_owner", "scrum_master"].includes(user?.role),
    },
    {
      name: "Tasks",
      href: "/tasks",
      icon: CheckSquare,
      show: ["admin", "scrum_master", "developer", "tester","client"].includes(user?.role),
    },
    // 🔹 Sprint Workflow
    {
      name: "Sprints",
      href: "/sprints",
      icon: Target,
      show: ["admin", "scrum_master", "developer", "tester", "client"].includes(user?.role),
    },
    {
      name: "Sprint Backlog",
      href: "/backlog",
      icon: Layers,
      show: ["admin", "scrum_master"].includes(user?.role),
    },
    {
      name: "Bugs",
      href: "/bugs",
      icon: Bug,
      show: ["admin", "scrum_master", "developer", "tester"].includes(user?.role),
    },
    // 🔹 Reports & Analytics
    {
      name: "Reports",
      href: "/reports",
      icon: BarChart,
      show: ["admin", "product_owner", "scrum_master","tester"].includes(user?.role),
    },

    // 🔹 Users & Admin Control
    {
      name: "Users",
      href: "/users",
      icon: Users,
      show: ["admin", "scrum_master"].includes(user?.role),
    },
    {
      name: "Admin Guide",
      href: "/admin-guide",
      icon: FileText,
      show: user?.role === "admin",
    },

    // 🔹 Client Portal
    {
      name: "Client Dashboard",
      href: "/client-dashboard",
      icon: Home,
      show: user?.role === "client",
    },
    {
      name: "My Feedback",
      href: "/client-feedback",
      icon: MessageCircle,
      show: user?.role === "client",
    },

    // 🔹 Feedback Overview (For Admin / Product Owner)
    {
      name: "Client Feedbacks",
      href: "/feedbacks",
      icon: Star,
      show: ["admin", "product_owner"].includes(user?.role),
    },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <div className="flex min-h-screen bg-slate-100">

      {/* SIDEBAR */}
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        user={user}
        handleLogout={handleLogout}
        navigation={navigation}
        loggingOut={loggingOut} // ✅ Pass loggingOut to Sidebar
        isActive={isActive}
      />

      {/* RIGHT SIDE (Header + Content share SAME margin) */}
      <div className="flex-1 flex flex-col transition-all duration-300 overflow-hidden">

        {/* WRAPPER THAT HAS SIDEBAR MARGIN */}
        <div className={`${collapsed ? "ml-20" : "ml-72"} transition-all duration-300 flex flex-col h-screen`}>

          {/* HEADER */}
          <Header />

          {/* MAIN CONTENT - Only vertical scroll, prevent horizontal */}
          <div className="flex-1 overflow-y-auto overflow-x-hidden p-8">
            {children}
          </div>

        </div>

      </div>
    </div>
  );
};

export default Layout;