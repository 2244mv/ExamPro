import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

function History() {
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalAttempts, setTotalAttempts] = useState(0);

  const fetchHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const { data } = await api.get(`/results/history?page=${page}&limit=10`);

      setHistory(data.history || []);
      setTotalPages(data.totalPages || 1);
      setTotalAttempts(data.totalAttempts || 0);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load exam history.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "N/A";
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
    <div className="history-page">
      <header className="dashboard-header">
        <div className="brand">ExamPro</div>

        <Link to="/dashboard" className="result-home-link">
          Dashboard
        </Link>
      </header>

      <main className="history-container">
        <div className="history-title">
          <div>
            <p className="eyebrow">YOUR PERFORMANCE</p>
            <h1>Exam History</h1>
            <p>All your previously completed examinations.</p>
          </div>

          <button className="primary-btn" onClick={() => navigate("/exam")}>
            Start New Exam
          </button>
        </div>

        {!loading && !error && (
          <div className="history-total">
            <strong>{totalAttempts}</strong>
            <span>Total Completed Exams</span>
          </div>
        )}

        {loading ? (
          <div className="empty-state">Loading exam history...</div>
        ) : error ? (
          <div className="error-message">
            <p>{error}</p>

            <button className="primary-btn" onClick={fetchHistory}>
              Try Again
            </button>
          </div>
        ) : history.length === 0 ? (
          <div className="empty-state">
            <h3>No exam history found</h3>
            <p>Complete your first exam to see your results here.</p>

            <button className="primary-btn" onClick={() => navigate("/exam")}>
              Start Your First Exam
            </button>
          </div>
        ) : (
          <>
            <div className="history-table-wrapper">
              <table className="history-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Date</th>
                    <th>Score</th>
                    <th>Correct</th>
                    <th>Wrong</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {history.map((attempt, index) => {
                    const totalQuestions = attempt.questions?.length || 10;

                    return (
                      <tr key={attempt._id}>
                        <td>{(page - 1) * 10 + index + 1}</td>

                        <td>{formatDate(attempt.submittedAt)}</td>

                        <td>
                          <strong>
                            {attempt.score ?? 0}/{totalQuestions}
                          </strong>
                        </td>

                        <td className="correct-text">
                          {attempt.correctCount ?? 0}
                        </td>

                        <td className="wrong-text">
                          {attempt.wrongCount ?? 0}
                        </td>

                        <td>
                          <button
                            className="view-result-btn"
                            onClick={() => navigate(`/result/${attempt._id}`)}
                          >
                            View Result
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="history-pagination">
                <button
                  className="secondary-btn"
                  disabled={page <= 1}
                  onClick={() => setPage((previous) => previous - 1)}
                >
                  Previous
                </button>

                <span>
                  Page {page} of {totalPages}
                </span>

                <button
                  className="secondary-btn"
                  disabled={page >= totalPages}
                  onClick={() => setPage((previous) => previous + 1)}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default History;
