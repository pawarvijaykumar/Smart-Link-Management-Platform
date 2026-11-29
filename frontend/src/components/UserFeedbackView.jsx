import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  MessageSquare,
  Send,
  Star,
  Inbox,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Bug,
  Lightbulb,
  HelpCircle,
  Heart,
  Mail,
  ArrowRight,
  Clock,
  Sparkles,
} from "lucide-react";
import "./UserFeedbackView.css";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000";

const FEEDBACK_API_URL = `${API_BASE_URL}/api/feedback`;

// Helper: Format IST Date
function formatISTDate(dateStr) {
  if (!dateStr) return "Just now";
  try {
    const d = new Date(dateStr);
    return d.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch (_) {
    return dateStr;
  }
}

export default function UserFeedbackView({
  token,
  user,
  initialTab = "send",
  onNavigate,
  onMarkSeen,
}) {
  const [activeTab, setActiveTab] = useState(initialTab); // "send" | "mine"

  // ---------------------------------------------------------------------------
  // Tab 1: Send Feedback Form State
  // ---------------------------------------------------------------------------
  const [category, setCategory] = useState("idea");
  const [rating, setRating] = useState(null);
  const [hoverRating, setHoverRating] = useState(null);
  const [message, setMessage] = useState("");
  const [contactEmail, setContactEmail] = useState(user?.email || "");
  const [honeypot, setHoneypot] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  // ---------------------------------------------------------------------------
  // Tab 2: My Feedback State
  // ---------------------------------------------------------------------------
  const [myFeedbackList, setMyFeedbackList] = useState([]);
  const [loadingMine, setLoadingMine] = useState(false);
  const [mineError, setMineError] = useState(null);
  const [hasUnread, setHasUnread] = useState(false);

  // Fetch user's feedback list
  const fetchMyFeedback = useCallback(async () => {
    if (!token) return;
    setLoadingMine(true);
    setMineError(null);
    try {
      const res = await axios.get(`${FEEDBACK_API_URL}/mine`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data && res.data.success) {
        setMyFeedbackList(res.data.feedback || []);
        setHasUnread(Boolean(res.data.hasUnread));
      }
    } catch (err) {
      console.error("Failed to fetch user feedback:", err);
      setMineError(
        err.response?.data?.message || "Failed to load your feedback history."
      );
    } finally {
      setLoadingMine(false);
    }
  }, [token]);

  // Mark user's replies as seen
  const markSeen = useCallback(async () => {
    if (!token) return;
    try {
      await axios.patch(
        `${FEEDBACK_API_URL}/mine/seen`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setHasUnread(false);
      setMyFeedbackList((prev) =>
        prev.map((item) => ({ ...item, userSeenReply: true }))
      );
      if (onMarkSeen) {
        onMarkSeen();
      }
    } catch (err) {
      console.error("Failed to mark feedback as seen:", err);
    }
  }, [token, onMarkSeen]);

  // Initial load of feedback history
  useEffect(() => {
    fetchMyFeedback();
  }, [fetchMyFeedback]);

  // When switching to "mine" tab, automatically mark unread feedback as seen
  useEffect(() => {
    if (activeTab === "mine") {
      markSeen();
    }
  }, [activeTab, markSeen]);

  // Handle Form Submit
  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!token) {
      setSubmitError("You must be signed in to send feedback.");
      return;
    }

    if (!message.trim()) {
      setSubmitError("Please enter your feedback message.");
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    try {
      const payload = {
        category,
        message: message.trim(),
        rating: rating || null,
        contactEmail: contactEmail.trim() || null,
        page: window.location.pathname || "/feedback",
        website: honeypot || undefined, // Honeypot field
      };

      const res = await axios.post(FEEDBACK_API_URL, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data && res.data.success) {
        setSubmitSuccess(true);
        setMessage("");
        setRating(null);
        // Refresh feedback history
        fetchMyFeedback();
      }
    } catch (err) {
      console.error("Failed to submit feedback:", err);
      setSubmitError(
        err.response?.data?.message ||
          "Failed to send feedback. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  // Render category chip
  const renderCategoryChip = (cat) => {
    switch (cat) {
      case "bug":
        return (
          <span className="user-feedback-chip user-feedback-chip--bug">
            <Bug size={13} aria-hidden="true" />
            <span>Bug</span>
          </span>
        );
      case "idea":
        return (
          <span className="user-feedback-chip user-feedback-chip--idea">
            <Lightbulb size={13} aria-hidden="true" />
            <span>Idea</span>
          </span>
        );
      case "question":
        return (
          <span className="user-feedback-chip user-feedback-chip--question">
            <HelpCircle size={13} aria-hidden="true" />
            <span>Question</span>
          </span>
        );
      case "praise":
        return (
          <span className="user-feedback-chip user-feedback-chip--praise">
            <Heart size={13} aria-hidden="true" />
            <span>Praise</span>
          </span>
        );
      default:
        return (
          <span className="user-feedback-chip">
            <MessageSquare size={13} aria-hidden="true" />
            <span>{cat}</span>
          </span>
        );
    }
  };

  // Render status chip
  const renderStatusChip = (status) => {
    switch (status) {
      case "new":
        return (
          <span className="user-status-chip user-status-chip--new">
            New
          </span>
        );
      case "reviewing":
        return (
          <span className="user-status-chip user-status-chip--reviewing">
            Reviewing
          </span>
        );
      case "planned":
        return (
          <span className="user-status-chip user-status-chip--planned">
            Planned
          </span>
        );
      case "done":
        return (
          <span className="user-status-chip user-status-chip--done">
            Done
          </span>
        );
      default:
        return <span className="user-status-chip">{status}</span>;
    }
  };

  // Render Star Rating Display
  const renderRatingStars = (ratingVal) => {
    if (!ratingVal) return null;
    return (
      <div className="user-rating-stars-display" title={`${ratingVal} of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={13}
            className={`user-star-icon ${star <= ratingVal ? "filled" : ""}`}
            aria-hidden="true"
          />
        ))}
      </div>
    );
  };

  return (
    <div className="user-feedback-root">
      {/* 1. Header */}
      <div className="user-feedback-header">
        <div>
          <div className="user-header-badge">
            <Sparkles size={12} aria-hidden="true" />
            <span>Feedback</span>
          </div>
          <h1 className="user-feedback-title">Feedback & Suggestions</h1>
          <p className="user-feedback-subtitle">
            Share ideas, report issues, and view responses from the SmartLink team.
          </p>
        </div>

        {/* Tab Toggle Navigation */}
        <div className="user-feedback-tabs-nav" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "send"}
            className={`user-feedback-tab-btn ${activeTab === "send" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("send");
              setSubmitSuccess(false);
            }}
          >
            <Send size={14} aria-hidden="true" />
            <span>Send feedback</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "mine"}
            className={`user-feedback-tab-btn ${activeTab === "mine" ? "active" : ""}`}
            onClick={() => setActiveTab("mine")}
          >
            <Inbox size={14} aria-hidden="true" />
            <span>My feedback</span>
            {hasUnread && (
              <span
                className="user-feedback-tab-dot"
                title="You have an unread reply or status update"
              />
            )}
          </button>
        </div>
      </div>

      {/* 2. TAB 1: Send Feedback Form */}
      {activeTab === "send" && (
        <div className="user-feedback-card">
          {submitSuccess ? (
            <div className="user-feedback-success-card">
              <div className="user-success-icon-box">
                <CheckCircle2 size={36} color="#7c4a2b" />
              </div>
              <h2 className="user-success-title">Thank you for your feedback!</h2>
              <p className="user-success-desc">
                Your message has been sent to our team. We read and review all feedback
                carefully to guide future improvements.
              </p>
              <div className="user-success-actions">
                <button
                  type="button"
                  className="user-btn-primary"
                  onClick={() => setActiveTab("mine")}
                >
                  <span>View in My feedback</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="user-btn-secondary"
                  onClick={() => {
                    setSubmitSuccess(false);
                    setMessage("");
                    setRating(null);
                  }}
                >
                  Send another message
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmitFeedback} className="user-feedback-form">
              {submitError && (
                <div className="user-feedback-alert user-feedback-alert--error">
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Category Picker */}
              <div className="user-form-group">
                <label className="user-form-label">
                  What kind of feedback do you have?
                </label>
                <div className="user-category-grid">
                  <button
                    type="button"
                    className={`user-category-option ${category === "idea" ? "selected" : ""}`}
                    onClick={() => setCategory("idea")}
                  >
                    <Lightbulb size={18} className="user-cat-icon user-cat-icon--idea" />
                    <span className="user-cat-title">Feature Idea</span>
                    <span className="user-cat-desc">Suggest improvements or new tools</span>
                  </button>

                  <button
                    type="button"
                    className={`user-category-option ${category === "bug" ? "selected" : ""}`}
                    onClick={() => setCategory("bug")}
                  >
                    <Bug size={18} className="user-cat-icon user-cat-icon--bug" />
                    <span className="user-cat-title">Bug Report</span>
                    <span className="user-cat-desc">Report an issue or unexpected behavior</span>
                  </button>

                  <button
                    type="button"
                    className={`user-category-option ${category === "question" ? "selected" : ""}`}
                    onClick={() => setCategory("question")}
                  >
                    <HelpCircle size={18} className="user-cat-icon user-cat-icon--question" />
                    <span className="user-cat-title">Question</span>
                    <span className="user-cat-desc">Ask about using SmartLink</span>
                  </button>

                  <button
                    type="button"
                    className={`user-category-option ${category === "praise" ? "selected" : ""}`}
                    onClick={() => setCategory("praise")}
                  >
                    <Heart size={18} className="user-cat-icon user-cat-icon--praise" />
                    <span className="user-cat-title">Praise</span>
                    <span className="user-cat-desc">Tell us what you love</span>
                  </button>
                </div>
              </div>

              {/* Star Rating (Optional) */}
              <div className="user-form-group">
                <label className="user-form-label">
                  Overall rating <span className="user-optional-tag">(optional)</span>
                </label>
                <div className="user-star-picker">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const isFilled =
                      hoverRating !== null ? star <= hoverRating : star <= (rating || 0);
                    return (
                      <button
                        key={star}
                        type="button"
                        className="user-star-btn"
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(null)}
                        onClick={() => setRating(rating === star ? null : star)}
                        title={`${star} star${star > 1 ? "s" : ""}`}
                        aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                      >
                        <Star
                          size={22}
                          className={`user-picker-star ${isFilled ? "filled" : ""}`}
                        />
                      </button>
                    );
                  })}
                  {rating && (
                    <button
                      type="button"
                      className="user-clear-rating-btn"
                      onClick={() => setRating(null)}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              {/* Feedback Message */}
              <div className="user-form-group">
                <div className="user-label-row">
                  <label htmlFor="user-feedback-msg" className="user-form-label">
                    Your message <span className="user-required-tag">*</span>
                  </label>
                  <span className="user-char-count">{message.length} / 2000</span>
                </div>
                <textarea
                  id="user-feedback-msg"
                  className="user-feedback-textarea"
                  placeholder="Share details, examples, or steps to reproduce..."
                  rows={5}
                  maxLength={2000}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  required
                />
              </div>

              {/* Contact Email (Optional) */}
              <div className="user-form-group">
                <label htmlFor="user-contact-email" className="user-form-label">
                  Contact email <span className="user-optional-tag">(optional)</span>
                </label>
                <div className="user-email-input-wrap">
                  <Mail size={16} className="user-input-icon" aria-hidden="true" />
                  <input
                    id="user-contact-email"
                    type="email"
                    className="user-feedback-input"
                    placeholder="name@example.com"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    maxLength={254}
                  />
                </div>
                <span className="user-form-hint">
                  Only used to reply to you. We never share it.
                </span>
              </div>

              {/* Honeypot hidden input */}
              <div style={{ display: "none" }} aria-hidden="true">
                <label htmlFor="website-hp">Leave this empty</label>
                <input
                  id="website-hp"
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              {/* Submit Button */}
              <div className="user-form-actions">
                <button
                  type="submit"
                  disabled={submitting || !message.trim()}
                  className="user-btn-primary"
                >
                  <Send size={15} aria-hidden="true" />
                  <span>{submitting ? "Sending..." : "Submit feedback"}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* 3. TAB 2: My Feedback History */}
      {activeTab === "mine" && (
        <div className="user-my-feedback-section">
          <div className="user-mine-header">
            <h2 className="user-mine-title">Your Feedback History</h2>
            <button
              type="button"
              className="user-mine-refresh-btn"
              onClick={fetchMyFeedback}
              disabled={loadingMine}
              title="Refresh submissions"
            >
              <RefreshCw
                size={13}
                className={loadingMine ? "spin-animate" : ""}
                aria-hidden="true"
              />
              <span>Refresh</span>
            </button>
          </div>

          {loadingMine && myFeedbackList.length === 0 ? (
            <div className="user-empty-state">
              <RefreshCw size={26} className="spin-animate" color="#7c4a2b" />
              <p className="user-empty-desc">Loading your feedback history...</p>
            </div>
          ) : mineError ? (
            <div className="user-feedback-alert user-feedback-alert--error">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{mineError}</span>
            </div>
          ) : myFeedbackList.length === 0 ? (
            <div className="user-empty-state">
              <div className="user-empty-icon-box" aria-hidden="true">
                <Inbox size={28} />
              </div>
              <h3 className="user-empty-title">You haven't submitted any feedback yet</h3>
              <p className="user-empty-desc">
                Have a feature idea, question, or bug report? Send us your thoughts and
                track our replies right here.
              </p>
              <button
                type="button"
                className="user-btn-primary"
                onClick={() => setActiveTab("send")}
                style={{ marginTop: "8px" }}
              >
                <Send size={14} aria-hidden="true" />
                <span>Send feedback now</span>
              </button>
            </div>
          ) : (
            <div className="user-feedback-list">
              {myFeedbackList.map((item) => (
                <article
                  key={item._id}
                  className={`user-feedback-item-card ${
                    item.userSeenReply === false ? "unread-glow" : ""
                  }`}
                >
                  {/* Card Header: Category, Rating, Date, Status */}
                  <div className="user-feedback-item-header">
                    <div className="user-header-left">
                      {renderCategoryChip(item.category)}
                      {renderRatingStars(item.rating)}
                      <span className="user-feedback-date">
                        <Clock size={12} aria-hidden="true" />
                        <span>{formatISTDate(item.createdAt)}</span>
                      </span>
                    </div>

                    <div className="user-header-right">
                      {renderStatusChip(item.status)}
                    </div>
                  </div>

                  {/* User Message */}
                  <div className="user-feedback-msg-body">{item.message}</div>

                  {/* Team Reply Box */}
                  {item.adminReply ? (
                    <div className="user-admin-reply-box">
                      <div className="user-admin-reply-header">
                        <div className="user-reply-badge">
                          <MessageSquare size={13} aria-hidden="true" />
                          <span>Reply from the SmartLink team</span>
                        </div>
                        {item.repliedAt && (
                          <span className="user-reply-date">
                            {formatISTDate(item.repliedAt)}
                          </span>
                        )}
                      </div>
                      <div className="user-admin-reply-content">
                        {item.adminReply}
                      </div>
                    </div>
                  ) : (
                    <div className="user-no-reply-yet">
                      <span>Status: </span>
                      <strong style={{ textTransform: "capitalize" }}>
                        {item.status}
                      </strong>
                      <span className="user-no-reply-dot">•</span>
                      <span>Our team reviews all submissions.</span>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
