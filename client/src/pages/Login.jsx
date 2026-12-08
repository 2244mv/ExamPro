import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function Login() {
  const { login, logout, loading } = useAuth();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState("student");

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState("");

  const handleChange = (e) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    try {
      const data = await login({
        email: formData.email.trim(),
        password: formData.password,
      });

      const actualRole = data.user?.role;

      if (actualRole !== selectedRole) {
        logout();

        setError(
          selectedRole === "admin"
            ? "This account is not registered as an Admin/Recruiter."
            : "Please use the Admin/Recruiter login option for this account.",
        );

        return;
      }

      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || "Login failed. Please try again.",
      );
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>ExamPro</h1>

        <p className="subtitle">Welcome back! Login to continue.</p>

        <div className="login-role-selection">
          <button
            type="button"
            className={
              selectedRole === "student" ? "role-option active" : "role-option"
            }
            onClick={() => {
              setSelectedRole("student");
              setError("");
            }}
          >
            <span>🎓</span>
            <strong>Student Login</strong>
            <small>Attend examinations</small>
          </button>

          <button
            type="button"
            className={
              selectedRole === "admin" ? "role-option active" : "role-option"
            }
            onClick={() => {
              setSelectedRole("admin");
              setError("");
            }}
          >
            <span>🛡️</span>
            <strong>Admin / Recruiter</strong>
            <small>Manage questions</small>
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <label htmlFor="login-email">Email Address</label>

          <input
            id="login-email"
            type="email"
            name="email"
            placeholder="Enter your email"
            value={formData.email}
            onChange={handleChange}
            autoComplete="email"
            required
          />

          <label htmlFor="login-password">Password</label>

          <input
            id="login-password"
            type="password"
            name="password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            autoComplete="current-password"
            required
          />

          <button type="submit" disabled={loading}>
            {loading
              ? "Logging in..."
              : selectedRole === "student"
                ? "Login as Student"
                : "Login as Admin / Recruiter"}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/register">Create Account</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
