import { lazy, Suspense } from 'react';
import './WorkspacePolish.css';
const Workload = lazy(() => import('./pages/Workload.jsx'));
const Automation = lazy(() => import('./pages/Automation.jsx'));
import GlobalSearch from './components/GlobalSearch.jsx';
const Notifications = lazy(() => import('./pages/Notifications.jsx'));
const Activity = lazy(() => import('./pages/Activity.jsx'));
const Teams = lazy(() => import('./pages/Teams.jsx'));
const Analytics = lazy(() => import('./pages/Analytics.jsx'));
const Gantt = lazy(() => import('./pages/Gantt.jsx'));
const Calendar = lazy(() => import('./pages/Calendar.jsx'));
import { Routes, Route, Navigate } from 'react-router-dom';
const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const Dashboard = lazy(() => import('./pages/Dashboard.jsx'));
const Projects = lazy(() => import('./pages/Projects.jsx'));
const ProjectDetail = lazy(() => import('./pages/ProjectDetail.jsx'));
const Kanban = lazy(() => import('./pages/Kanban.jsx'));
const Profile = lazy(() => import('./pages/Profile.jsx'));
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/Sidebar.jsx';

const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const PublicRoute = ({ children }) => {
  const token = localStorage.getItem('token');
  if (token) {
    return <Navigate to="/dashboard" replace />;
  }
  return children;
};

function App() {
  return (
    <div className="app">
      <Toaster position="top-right" />
      <Suspense fallback={<div className="tf-route-loading" role="status">Loading workspace…</div>}><Routes>
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
        <Route
          path="/*"
          element={
            <ProtectedRoute>
              <a className="tf-skip" href="#workspace-content">Skip to content</a>
              <Sidebar />
              <GlobalSearch />
              <main className="workspace-main" id="workspace-content" tabIndex={-1}>
                <Suspense fallback={<div className="tf-route-loading" role="status">Loading page…</div>}>
                <Routes>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/projects" element={<Projects />} />
                  <Route path="/projects/:id" element={<ProjectDetail />} />
                  <Route path="/calendar" element={<Calendar />} />
                  <Route path="/gantt" element={<Gantt />} />
                  <Route path="/kanban" element={<Kanban />} />
                  <Route path="/workload" element={<Workload />} />
                  <Route path="/analytics" element={<Analytics />} />
                  <Route path="/teams" element={<Teams />} />
                  
                  <Route path="/notifications" element={<Notifications />} />
                  <Route path="/activity" element={<Activity />} />
                  <Route path="/automation" element={<Automation />} />
<Route path="/profile" element={<Profile />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </Suspense></main>
            </ProtectedRoute>
          }
        />
      </Routes></Suspense>
    </div>
  );
}

export default App;