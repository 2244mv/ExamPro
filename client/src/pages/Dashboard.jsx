import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

function Dashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [totalAttempts, setTotalAttempts] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const { data } = await api.get("/results/history?page=1&limit=5");

      setHistory(data.history || []);
      setTotalAttempts(data.totalAttempts || 0);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load exam history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const totalScore = history.reduce(
    (total, attempt) => total + (Number(attempt.score) || 0),
    0,
  );

  const totalQuestions = history.reduce(
    (total, attempt) => total + (attempt.questions?.length || 10),
    0,
  );

  const averageScore =
    history.length > 0 ? (totalScore / history.length).toFixed(1) : "0.0";

  const averagePercentage =
    totalQuestions > 0 ? Math.round((totalScore / totalQuestions) * 100) : 0;

  const formatDate = (date) => {
    if (!date) return "Date unavailable";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Date unavailable";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="dashboard-page">
      <header className="dashboard-header">
        <div className="brand">ExamPro</div>

        <div className="header-right">
          <span>{user?.name || "Student"}</span>

          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-content">
        {/* Welcome Section */}
        <section className="welcome-section">
          <div>
            <p className="eyebrow">STUDENT DASHBOARD</p>

            <h1>Welcome, {user?.name || "Student"}!</h1>

            <p>Ready to test your knowledge? Let's get started.</p>
          </div>

          <button className="primary-btn" onClick={() => navigate("/exam")}>
            Start New Exam
          </button>
        </section>

        {/* Statistics */}
        <section className="stats-grid">
          <div className="stat-card">
            <p>Total Attempts</p>
            <h2>{loading ? "..." : totalAttempts}</h2>
          </div>

          <div className="stat-card">
            <p>Average Score</p>
            <h2>{loading ? "..." : `${averageScore}/10`}</h2>
          </div>

          <div className="stat-card">
            <p>Average Percentage</p>
            <h2>{loading ? "..." : `${averagePercentage}%`}</h2>
          </div>

          <div className="stat-card">
            <p>Exam Duration</p>
            <h2>10 Minutes</h2>
          </div>
        </section>

        {/* Recent Attempts */}
        <section className="history-section">
          <div className="section-heading">
            <div>
              <h2>Recent Attempts</h2>
              <p>Your previous exam performance</p>
            </div>

            <button
              className="secondary-btn"
              onClick={() => navigate("/history")}
            >
              View All
            </button>
          </div>

          {loading ? (
            <p className="empty-message">Loading your attempts...</p>
          ) : error ? (
            <div className="error-message">
              <p>{error}</p>

              <button className="secondary-btn" onClick={fetchHistory}>
                Try Again
              </button>
            </div>
          ) : history.length === 0 ? (
            <div className="empty-state">
              <h3>No attempts yet</h3>

              <p>Your completed exams will appear here.</p>

              <button className="primary-btn" onClick={() => navigate("/exam")}>
                Start Your First Exam
              </button>
            </div>
          ) : (
            <div className="attempt-list">
              {history.map((attempt) => {
                const questionCount = attempt.questions?.length || 10;

                return (
                  <div className="attempt-row" key={attempt._id}>
                    <div>
                      <strong>Exam Attempt</strong>

                      <p>{formatDate(attempt.submittedAt)}</p>
                    </div>

                    <div className="attempt-score">
                      {attempt.score ?? 0}/{questionCount}
                    </div>

                    <button
                      className="view-result-btn"
                      onClick={() => navigate(`/result/${attempt._id}`)}
                    >
                      View Result
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default Dashboard;
