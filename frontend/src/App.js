// ✅ src/App.jsx
import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/common/ProtectedRoute";
import { Toaster } from 'react-hot-toast';

// Auth Pages
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";

// Dashboard Pages
import Dashboard from "./pages/dashboard/Dashboard";
import ClientDashboard from "./pages/dashboard/ClientDashboard";
import DevBugs from "./pages/dashboard/DevBugs";

// Task Pages
import TasksList from "./pages/tasks/TasksList";
import TaskCreate from "./pages/tasks/TaskCreate";
import TaskEdit from "./pages/tasks/TaskEdit";
import TaskDetails from "./pages/tasks/TaskDetails";

// Project Pages
import Projects from "./pages/projects/Projects";
import ProjectForm from "./pages/projects/ProjectForm";
import ProfilePage from "./pages/projects/ProfilePage";

// Epic & Feature Pages
import Epics from "./pages/epics/Epics";
import Features from "./pages/Features";
import Backlog from "./pages/Backlog";
import UserStories from "./pages/user/UserStories";

// Sprint Pages
import Sprints from "./pages/sprints/Sprints";
import SprintForm from "./pages/sprints/SprintForm";
import SprintDetail from "./pages/sprints/SprintDetail";
import SprintBoard from "./pages/sprints/SprintBoard";
import SprintBurndown from "./pages/sprints/SprintBurndown";
import SprintPlanning from "./pages/sprints/SprintPlanning";

// Bug Pages
import BugsList from "./pages/bugs/BugsList";
import TesterBugs from "./pages/bugs/TesterBugs";

// Feedback Pages
import ClientFeedback from "./pages/feedback/ClientFeedback";
import ClientFeedbacks from "./pages/feedback/ClientFeedbacks";

// Other Pages
import Reports from "./pages/reports/Reports";
import Users from "./pages/user/Users";
import AdminGuide from "./pages/admin/AdminGuide";
import CalendarPage from "./pages/calendar/CalendarPage";

function App() {
  return (
    <Router>
      <AuthProvider>
        {/* <ThemeProvider> */}
          <Toaster position="top-right" />

          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* Protected */}
            <Route
              path="/*"
              element={
                <ProtectedRoute>
                  {/* <Layout> */}
                    <Routes>
                      <Route path="/dashboard" element={<Dashboard />} />
                      <Route path="/users" element={<Users />} />
                      <Route path="/profile" element={<ProfilePage />} />

                      <Route path="/epics" element={<Epics />} />
                      <Route path="/features" element={<Features />} />
                      <Route path="/user-stories" element={<UserStories />} />
                      
                      <Route path="/backlog" element={<Backlog />} />

                      <Route path="/tasks" element={<TasksList />} />
                      <Route path="/tasks/new" element={<TaskCreate />} />
                      <Route path="/tasks/:id/edit" element={<TaskEdit />} />
                      <Route path="/tasks/:id" element={<TaskDetails />} />
                      
                      <Route path="/projects" element={<Projects />} />
                      <Route path="/projects/new" element={<ProjectForm />} />

                      <Route path="/sprints" element={<Sprints />} />
                      <Route path="/sprints/new" element={<SprintForm />} />
                      <Route path="/sprints/:id" element={<SprintDetail />} />
                      <Route path="/sprints/:id/edit" element={<SprintForm />} />
                      <Route path="/sprints/:id/board" element={<SprintBoard />} />
                      <Route path="/sprints/:id/burndown" element={<SprintBurndown />} />
                      <Route path="/sprint-planning/:sprintId" element={<SprintPlanning />} />

                      <Route path="/bugs/dev" element={<DevBugs />} />
                      <Route path="/bugs/tester" element={<TesterBugs />} />

                      <Route path="/reports" element={<Reports />} />
                      <Route path="/admin-guide" element={<AdminGuide />} />
                      <Route path="/client-dashboard" element={<ClientDashboard />} />
                      <Route path="/client-feedback" element={<ClientFeedback />} />
                      <Route path="/feedbacks" element={<ClientFeedbacks />} />

                      <Route path="/bugs" element={<BugsList />} />
                      <Route path="/calendar" element={<CalendarPage />} />

                      <Route path="/" element={<Navigate to="/dashboard" replace />} />
                    </Routes>
                  {/* </Layout> */}
                </ProtectedRoute>
              }
            />
          </Routes>
        {/* </ThemeProvider> */}
      </AuthProvider>
    </Router>
  );
}

export default App;