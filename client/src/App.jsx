import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Exam from "./pages/Exam";
import Result from "./pages/Result";
import History from "./pages/History";
import AdminDashboard from "./pages/AdminDashboard";

function App() {
  const { user, authReady } = useAuth();

  if (!authReady) {
    return <div className="exam-loading">Checking your session...</div>;
  }

  const dashboard = user ? (
    user.role === "admin" ? (
      <AdminDashboard />
    ) : (
      <Dashboard />
    )
  ) : (
    <Navigate to="/login" replace />
  );

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/dashboard" replace /> : <Login />}
        />

        <Route
          path="/register"
          element={user ? <Navigate to="/dashboard" replace /> : <Register />}
        />

        <Route path="/dashboard" element={dashboard} />

        <Route
          path="/exam"
          element={
            user?.role === "student" ? (
              <Exam />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          }
        />

        <Route
          path="/result/:attemptId"
          element={
            user?.role === "student" ? (
              <Result />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          }
        />

        <Route
          path="/history"
          element={
            user?.role === "student" ? (
              <History />
            ) : (
              <Navigate to="/dashboard" replace />
            )
          }
        />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
