import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

const emptyForm = {
  question: "",
  options: ["", "", "", ""],
  correctOptionIndex: 0,
  explanation: "",
};

function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState([]);
  const [formData, setFormData] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Fetch all questions
  const fetchQuestions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const { data } = await api.get("/questions");

      setQuestions(data.questions || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load questions.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  // Question input
  const handleQuestionChange = (value) => {
    setFormData((previous) => ({
      ...previous,
      question: value,
    }));
  };

  // Option input
  const handleOptionChange = (index, value) => {
    setFormData((previous) => {
      const updatedOptions = [...previous.options];
      updatedOptions[index] = value;

      return {
        ...previous,
        options: updatedOptions,
      };
    });
  };

  // Reset form
  const resetForm = () => {
    setFormData({ ...emptyForm, options: [...emptyForm.options] });
    setEditingId(null);
    setError("");
  };

  // Add or update question
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    const trimmedQuestion = formData.question.trim();
    const trimmedOptions = formData.options.map((option) => option.trim());

    if (!trimmedQuestion) {
      setError("Please enter a question.");
      return;
    }

    if (trimmedOptions.some((option) => !option)) {
      setError("All four options are required.");
      return;
    }

    const correctIndex = Number(formData.correctOptionIndex);

    if (
      !Number.isInteger(correctIndex) ||
      correctIndex < 0 ||
      correctIndex > 3
    ) {
      setError("Please select a valid correct answer.");
      return;
    }

    const payload = {
      question: trimmedQuestion,
      options: trimmedOptions,
      correctOptionIndex: correctIndex,
      explanation: formData.explanation.trim(),
    };

    try {
      setSaving(true);

      if (editingId) {
        await api.put(`/questions/${editingId}`, payload);
        setMessage("Question updated successfully.");
      } else {
        await api.post("/questions", payload);
        setMessage("Question added successfully.");
      }

      resetForm();
      setMessage(
        editingId
          ? "Question updated successfully."
          : "Question added successfully.",
      );

      await fetchQuestions();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save question.");
    } finally {
      setSaving(false);
    }
  };

  // Edit question
  const handleEdit = (question) => {
    setEditingId(question._id);

    setFormData({
      question: question.question || "",
      options: [...question.options],
      correctOptionIndex: question.correctOptionIndex ?? 0,
      explanation: question.explanation || "",
    });

    setError("");
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // Delete question
  const handleDelete = async (questionId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this question?",
    );

    if (!confirmed) return;

    try {
      setDeletingId(questionId);
      setError("");
      setMessage("");

      await api.delete(`/questions/${questionId}`);

      if (editingId === questionId) {
        resetForm();
      }

      setMessage("Question deleted successfully.");

      await fetchQuestions();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to delete question.");
    } finally {
      setDeletingId(null);
    }
  };

  // Logout
  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="admin-page">
      <header className="dashboard-header">
        <div className="brand">ExamPro Admin</div>

        <div className="header-right">
          <span>{user?.name || "Admin"}</span>

          <button className="logout-btn" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="admin-container">
        {/* Dashboard Heading */}
        <div className="admin-heading">
          <div>
            <p className="eyebrow">ADMINISTRATION</p>
            <h1>Question Management</h1>
            <p>Create and manage examination questions.</p>
          </div>

          <div className="admin-count">
            <strong>{questions.length}</strong>
            <span>Total Questions</span>
          </div>
        </div>

        {/* Notifications */}
        {error && <div className="error-message">{error}</div>}

        {message && <div className="success-message">{message}</div>}

        {/* Question Form */}
        <section className="admin-form-card">
          <h2>{editingId ? "Edit Question" : "Add New Question"}</h2>

          <form onSubmit={handleSubmit}>
            <label htmlFor="admin-question">Question</label>

            <textarea
              id="admin-question"
              rows="3"
              value={formData.question}
              onChange={(e) => handleQuestionChange(e.target.value)}
              placeholder="Enter your question"
              maxLength={1000}
              required
            />

            <label>Options</label>

            {formData.options.map((option, index) => (
              <div className="admin-option-input" key={index}>
                <span>{String.fromCharCode(65 + index)}</span>

                <input
                  type="text"
                  value={option}
                  onChange={(e) => handleOptionChange(index, e.target.value)}
                  placeholder={`Enter option ${index + 1}`}
                  maxLength={300}
                  required
                />
              </div>
            ))}

            <label htmlFor="correct-answer">Correct Answer</label>

            <select
              id="correct-answer"
              value={formData.correctOptionIndex}
              onChange={(e) =>
                setFormData((previous) => ({
                  ...previous,
                  correctOptionIndex: Number(e.target.value),
                }))
              }
            >
              {formData.options.map((option, index) => (
                <option key={index} value={index}>
                  Option {String.fromCharCode(65 + index)}
                  {option.trim() ? ` - ${option}` : ""}
                </option>
              ))}
            </select>

            <label htmlFor="question-explanation">Explanation (Optional)</label>

            <textarea
              id="question-explanation"
              rows="2"
              value={formData.explanation}
              onChange={(e) =>
                setFormData((previous) => ({
                  ...previous,
                  explanation: e.target.value,
                }))
              }
              placeholder="Explain the correct answer"
              maxLength={1000}
            />

            <div className="admin-form-actions">
              <button
                type="submit"
                className="primary-btn"
                disabled={saving || loading}
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Update Question"
                    : "Add Question"}
              </button>

              {editingId && (
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={resetForm}
                  disabled={saving}
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </section>

        {/* All Questions */}
        <section className="admin-questions">
          <h2>All Questions ({questions.length})</h2>

          {loading ? (
            <p className="empty-message">Loading questions...</p>
          ) : questions.length === 0 ? (
            <p className="empty-message">
              No questions added yet. Add your first question above.
            </p>
          ) : (
            questions.map((question, index) => (
              <div className="admin-question-card" key={question._id}>
                <div className="admin-question-heading">
                  <strong>
                    Q{index + 1}. {question.question}
                  </strong>

                  <div className="admin-actions">
                    <button
                      onClick={() => handleEdit(question)}
                      disabled={saving || deletingId !== null}
                    >
                      Edit
                    </button>

                    <button
                      className="delete-btn"
                      onClick={() => handleDelete(question._id)}
                      disabled={saving || deletingId !== null}
                    >
                      {deletingId === question._id ? "Deleting..." : "Delete"}
                    </button>
                  </div>
                </div>

                <div className="admin-options-list">
                  {question.options.map((option, optionIndex) => (
                    <p
                      key={optionIndex}
                      className={
                        optionIndex === question.correctOptionIndex
                          ? "admin-correct-option"
                          : ""
                      }
                    >
                      {String.fromCharCode(65 + optionIndex)}. {option}
                      {optionIndex === question.correctOptionIndex ? " ✓" : ""}
                    </p>
                  ))}
                </div>

                {question.explanation && (
                  <p className="explanation">
                    Explanation: {question.explanation}
                  </p>
                )}
              </div>
            ))
          )}
        </section>
      </main>
    </div>
  );
}

export default AdminDashboard;
