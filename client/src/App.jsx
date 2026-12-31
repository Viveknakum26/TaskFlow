
import { BrowserRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import ProjectDetails from "./pages/ProjectDetails";
import Tasks from "./pages/Tasks";
import TaskDetails from "./pages/TaskDetails";
import TaskDetailsErrorBoundary from "./components/TaskDetailsErrorBoundary";
import Kanban from "./pages/Kanban";
import Team from "./pages/Team";
import Reports from "./pages/Reports";
import Performance from "./pages/Performance";
import ProtectedRoute from "./components/ProtectedRoute";
import Profile from "./pages/Profile";
import Settings from "./pages/Settings";

const TaskDetailsRoute = () => {
    const { taskId } = useParams();

    return (
        <TaskDetailsErrorBoundary key={taskId}>
            <TaskDetails />
        </TaskDetailsErrorBoundary>
    );
};

function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Navigate to="/login" replace />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password/:token" element={<ResetPassword />} />

                <Route element={<ProtectedRoute />}>
                    <Route path="/dashboard" element={<Dashboard />} />
                    <Route path="/projects" element={<Projects />} />
                    <Route path="/projects/:projectId" element={<ProjectDetails />} />
                    <Route path="/tasks" element={<Tasks />} />
                    <Route
                        path="/tasks/:taskId"
                        element={<TaskDetailsRoute />}
                    />
                    <Route path="/kanban" element={<Kanban />} />
                    <Route path="/team" element={<Team />} />
                    <Route path="/reports" element={<Reports />} />
                    <Route path="/performance" element={<Performance />} />
                    <Route path="/profile" element={<Profile />} />
                    <Route path="/settings" element={<Settings />} />

                    <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Route>
            </Routes>
        </BrowserRouter>
    );
}

export default App;
