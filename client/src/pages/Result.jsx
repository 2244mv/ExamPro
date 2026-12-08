import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api from "../services/api";

function Result() {
  const { attemptId } = useParams();

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    const fetchResult = async () => {
      try {
        setLoading(true);
        setError("");

        const { data } = await api.get(`/results/${attemptId}`);

        if (cancelled) return;

        const resultData = data.result || data;

        if (
          resultData.score === undefined ||
          !Array.isArray(resultData.answers)
        ) {
          throw new Error("Invalid result data received from server.");
        }

        setResult(resultData);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Unable to load exam result.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchResult();

    return () => {
      cancelled = true;
    };
  }, [attemptId]);

  if (loading) {
    return <div className="exam-loading">Loading your result...</div>;
  }

  if (error) {
    return (
      <div className="exam-loading">
        <p>{error}</p>
        <Link to="/dashboard" className="primary-btn">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  if (!result) return null;

  const totalQuestions = result.totalQuestions || result.answers.length;

  const score = Number(result.score) || 0;

  const percentage =
    totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;

  const correctCount = result.correctCount ?? 0;

  const wrongCount =
    result.wrongCount ?? Math.max(0, totalQuestions - correctCount);

  const getPerformanceMessage = () => {
    if (percentage >= 70) return "Excellent Work!";
    if (percentage >= 50) return "Good Effort!";
    return "Keep Practicing!";
  };

  return (
    <div className="result-page">
      <header className="dashboard-header">
        <div className="brand">ExamPro</div>

        <Link className="result-home-link" to="/dashboard">
          Dashboard
        </Link>
      </header>

      <main className="result-container">
        {/* Result Summary */}
        <section className="result-summary">
          <p className="eyebrow">EXAM COMPLETED</p>

          <h1>Your Result</h1>

          <div className="score-circle">
            <strong>
              {score}/{totalQuestions}
            </strong>

            <span>{percentage}% Score</span>
          </div>

          <h2>{getPerformanceMessage()}</h2>

          <p>Your exam has been successfully submitted.</p>
        </section>

        {/* Result Statistics */}
        <section className="result-stats">
          <div className="result-stat">
            <span>Correct Answers</span>
            <strong className="correct-text">{correctCount}</strong>
          </div>

          <div className="result-stat">
            <span>Wrong Answers</span>
            <strong className="wrong-text">{wrongCount}</strong>
          </div>

          <div className="result-stat">
            <span>Total Questions</span>
            <strong>{totalQuestions}</strong>
          </div>
        </section>

        {/* Answer Review */}
        <section className="answer-review">
          <h2>Answer Review</h2>

          <p>Review your answers and learn from your mistakes.</p>

          {result.answers.length === 0 ? (
            <p>No answer details are available.</p>
          ) : (
            result.answers.map((answer, index) => {
              const isAnswered =
                answer.selectedAnswer !== null &&
                answer.selectedAnswer !== undefined &&
                answer.selectedAnswer !== "";

              return (
                <div className="review-card" key={answer.questionId || index}>
                  <div className="review-question">
                    <strong>
                      Q{index + 1}. {answer.question}
                    </strong>

                    <span
                      className={
                        answer.isCorrect ? "correct-badge" : "wrong-badge"
                      }
                    >
                      {!isAnswered
                        ? "Not Answered"
                        : answer.isCorrect
                          ? "Correct"
                          : "Incorrect"}
                    </span>
                  </div>

                  <p>
                    Your Answer:{" "}
                    <strong>
                      {isAnswered ? answer.selectedAnswer : "Not Answered"}
                    </strong>
                  </p>

                  <p>
                    Correct Answer:{" "}
                    <strong className="correct-text">
                      {answer.correctAnswer || "Not available"}
                    </strong>
                  </p>

                  {answer.explanation && (
                    <p className="explanation">
                      Explanation: {answer.explanation}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </section>

        {/* Navigation */}
        <div className="result-actions">
          <Link to="/history" className="secondary-btn">
            View Exam History
          </Link>

          <Link to="/dashboard" className="primary-btn">
            Back to Dashboard
          </Link>
        </div>
      </main>
    </div>
  );
}

export default Result;
