import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function Exam() {
  const navigate = useNavigate();

  const [attemptId, setAttemptId] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [remainingSeconds, setRemainingSeconds] = useState(600);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [answerSaving, setAnswerSaving] = useState(false);
  const [error, setError] = useState("");

  const submittingRef = useRef(false);
  const savingAnswerRef = useRef(false);
  const autoSubmitAttemptedRef = useRef(false);

  const currentQuestion = questions[currentIndex];

  // Submit exam
  const submitExam = useCallback(async () => {
    if (!attemptId || submittingRef.current || savingAnswerRef.current) {
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setError("");

    try {
      await api.post(`/exams/${attemptId}/submit`);
      navigate(`/result/${attemptId}`, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to submit exam. Please try again.",
      );

      submittingRef.current = false;
      setSubmitting(false);
    }
  }, [attemptId, navigate]);

  // Start or resume exam
  useEffect(() => {
    let cancelled = false;

    const startExam = async () => {
      try {
        const { data } = await api.post("/exams/start");

        if (cancelled) return;

        if (
          !data.attemptId ||
          !Array.isArray(data.questions) ||
          data.questions.length === 0
        ) {
          throw new Error("Invalid exam response from server.");
        }

        setAttemptId(data.attemptId);
        setQuestions(data.questions);
        setRemainingSeconds(Math.max(0, Number(data.remainingSeconds) || 0));

        const savedAnswers = {};

        data.questions.forEach((question) => {
          if (
            question.selectedOptionIndex !== null &&
            question.selectedOptionIndex !== undefined
          ) {
            savedAnswers[question._id] = question.selectedOptionIndex;
          }
        });

        setAnswers(savedAnswers);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              err.message ||
              "Unable to start exam.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    startExam();

    return () => {
      cancelled = true;
    };
  }, []);

  // Countdown timer
  useEffect(() => {
    if (loading || !attemptId || submitting) return;

    if (remainingSeconds <= 0) {
      if (!autoSubmitAttemptedRef.current && !answerSaving) {
        autoSubmitAttemptedRef.current = true;
        submitExam();
      }
      return;
    }

    const timer = setTimeout(() => {
      setRemainingSeconds((previous) => Math.max(0, previous - 1));
    }, 1000);

    return () => clearTimeout(timer);
  }, [
    remainingSeconds,
    loading,
    attemptId,
    submitting,
    answerSaving,
    submitExam,
  ]);

  // Save selected answer
  const handleAnswer = async (optionIndex) => {
    if (!currentQuestion || submitting || savingAnswerRef.current) {
      return;
    }

    const questionId = currentQuestion._id;
    const previousAnswer = answers[questionId];

    savingAnswerRef.current = true;
    setAnswerSaving(true);
    setError("");

    setAnswers((previous) => ({
      ...previous,
      [questionId]: optionIndex,
    }));

    try {
      await api.patch(`/exams/${attemptId}/answer`, {
        questionId,
        selectedOptionIndex: optionIndex,
      });
    } catch (err) {
      setAnswers((previous) => {
        const updated = { ...previous };

        if (previousAnswer === undefined) {
          delete updated[questionId];
        } else {
          updated[questionId] = previousAnswer;
        }

        return updated;
      });

      setError(
        err.response?.data?.message ||
          "Answer could not be saved. Please try again.",
      );
    } finally {
      savingAnswerRef.current = false;
      setAnswerSaving(false);
    }
  };

  // Format timer
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remaining = seconds % 60;

    return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(
      2,
      "0",
    )}`;
  };

  // Loading screen
  if (loading) {
    return <div className="exam-loading">Preparing your exam...</div>;
  }

  // Start error
  if (error && !attemptId) {
    return (
      <div className="exam-loading">
        <p>{error}</p>
        <button onClick={() => navigate("/dashboard")}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  if (!currentQuestion) {
    return (
      <div className="exam-loading">
        No questions available.
        <button onClick={() => navigate("/dashboard")}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="exam-page">
      <header className="exam-header">
        <h2>ExamPro</h2>

        <div className="timer">
          <span>Time Remaining</span>
          <strong>{formatTime(remainingSeconds)}</strong>
        </div>
      </header>

      <main className="exam-container">
        <div className="exam-top">
          <div>
            <h1>Online Examination</h1>
            <p>Choose the correct answer for each question.</p>
          </div>

          <span className="question-count">
            Question {currentIndex + 1} of {questions.length}
          </span>
        </div>

        {error && <div className="error-message">{error}</div>}

        {remainingSeconds <= 0 && !submitting && (
          <div className="error-message">
            Time is over. Your exam needs to be submitted.
            <button
              className="submit-btn"
              onClick={submitExam}
              disabled={answerSaving}
            >
              Retry Submit
            </button>
          </div>
        )}

        <div className="exam-layout">
          <section className="question-card">
            <div className="question-number">QUESTION {currentIndex + 1}</div>

            <h3>{currentQuestion.question}</h3>

            <div className="options-list">
              {currentQuestion.options.map((option, index) => (
                <button
                  key={index}
                  className={`option ${
                    answers[currentQuestion._id] === index ? "selected" : ""
                  }`}
                  onClick={() => handleAnswer(index)}
                  disabled={submitting || answerSaving || remainingSeconds <= 0}
                >
                  <span className="option-letter">
                    {String.fromCharCode(65 + index)}
                  </span>

                  <span>{option}</span>
                </button>
              ))}
            </div>

            {answerSaving && (
              <p className="saving-message">Saving your answer...</p>
            )}

            <div className="question-actions">
              <button
                className="secondary-btn"
                onClick={() =>
                  setCurrentIndex((previous) => Math.max(0, previous - 1))
                }
                disabled={currentIndex === 0 || submitting || answerSaving}
              >
                Previous
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  className="primary-btn"
                  onClick={() =>
                    setCurrentIndex((previous) =>
                      Math.min(questions.length - 1, previous + 1),
                    )
                  }
                  disabled={submitting || answerSaving || remainingSeconds <= 0}
                >
                  Next
                </button>
              ) : (
                <button
                  className="submit-btn"
                  onClick={() => {
                    if (
                      window.confirm(
                        "Are you sure you want to submit the exam?",
                      )
                    ) {
                      submitExam();
                    }
                  }}
                  disabled={submitting || answerSaving}
                >
                  {submitting ? "Submitting..." : "Submit Exam"}
                </button>
              )}
            </div>
          </section>

          <aside className="question-sidebar">
            <h3>Question Palette</h3>
            <p>Track your answers</p>

            <div className="question-grid">
              {questions.map((question, index) => (
                <button
                  key={question._id}
                  className={`question-dot ${
                    currentIndex === index ? "active" : ""
                  } ${answers[question._id] !== undefined ? "answered" : ""}`}
                  onClick={() => setCurrentIndex(index)}
                  disabled={submitting || answerSaving}
                >
                  {index + 1}
                </button>
              ))}
            </div>

            <div className="palette-legend">
              <p>
                <span className="legend-dot answered-dot"></span>
                Answered
              </p>

              <p>
                <span className="legend-dot unanswered-dot"></span>
                Not Answered
              </p>

              <p>
                <span className="legend-dot active-dot"></span>
                Current
              </p>
            </div>

            <div className="progress-info">
              <strong>
                {Object.keys(answers).length} / {questions.length}
              </strong>
              <span>Answered</span>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

export default Exam;
