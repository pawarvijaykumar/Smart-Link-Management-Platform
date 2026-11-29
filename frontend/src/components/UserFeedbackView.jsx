import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  MessageSquare,
  Send,
  Star,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Bug,
  Lightbulb,
  HelpCircle,
  Heart,
  Mail,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import Button from "./Button";
import Badge from "./Badge";
import "./UserFeedbackView.css";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000";

const FEEDBACK_API_URL = `${API_BASE_URL}/api/feedback`;

// Helper: Relative & Full Date Formatter ("Today, 12:48 am", full date in tooltip)
function formatRowDate(dateStr) {
  if (!dateStr) return { display: "Just now", full: "" };
  try {
    const d = new Date(dateStr);
    const now = new Date();

    if (isNaN(d.getTime())) {
      return { display: String(dateStr), full: String(dateStr) };
    }

    const full = d.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });

    const isToday =
      d.getDate() === now.getDate() &&
      d.getMonth() === now.getMonth() &&
      d.getFullYear() === now.getFullYear();

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      d.getDate() === yesterday.getDate() &&
      d.getMonth() === yesterday.getMonth() &&
      d.getFullYear() === yesterday.getFullYear();

    const timeStr = d
      .toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      })
      .toLowerCase();

    if (isToday) {
      return { display: `Today, ${timeStr}`, full };
    }
    if (isYesterday) {
      return { display: `Yesterday, ${timeStr}`, full };
    }

    const dateFormatted = d.toLocaleDateString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "numeric",
      month: "short",
    });
    return { display: `${dateFormatted}, ${timeStr}`, full };
  } catch (_) {
    return { display: String(dateStr), full: String(dateStr) };
  }
}

// Render plain type label: 13px/500 var(--text-muted) with 14px stroke icon
function renderTypeLabel(cat) {
  const s = String(cat || "idea").toLowerCase();
  let Icon = Lightbulb;
  let label = "Idea";

  if (s === "bug") {
    Icon = Bug;
    label = "Bug";
  } else if (s === "question") {
    Icon = HelpCircle;
    label = "Question";
  } else if (s === "praise") {
    Icon = Heart;
    label = "Praise";
  } else if (s !== "idea") {
    Icon = MessageSquare;
    label = cat;
  }

  return (
    <div className="row-type-label">
      <Icon size={14} strokeWidth={1.5} className="row-type-icon" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export default function UserFeedbackView({
  token,
  user,
  initialTab = "send",
  onNavigate,
  onMarkSeen,
}) {
  const [activeTab, setActiveTab] = useState(initialTab);
  const shouldReduceMotion = useReducedMotion();

  // ---------------------------------------------------------------------------
  // Tab 1: Form State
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
  // Tab 2: Feedback History State
  // ---------------------------------------------------------------------------
  const [myFeedbackList, setMyFeedbackList] = useState([]);
  const [loadingMine, setLoadingMine] = useState(false);
  const [mineError, setMineError] = useState(null);
  const [hasUnread, setHasUnread] = useState(false);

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

  useEffect(() => {
    fetchMyFeedback();
  }, [fetchMyFeedback]);

  useEffect(() => {
    if (activeTab === "mine") {
      markSeen();
    }
  }, [activeTab, markSeen]);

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
        website: honeypot || undefined,
      };

      const res = await axios.post(FEEDBACK_API_URL, payload, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data && res.data.success) {
        setSubmitSuccess(true);
        setMessage("");
        setRating(null);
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

  // Motion variants
  const listContainerVariants = {
    hidden: { opacity: shouldReduceMotion ? 1 : 0 },
    show: {
      opacity: 1,
      transition: shouldReduceMotion
        ? { duration: 0 }
        : {
            staggerChildren: 0.04, // 40ms stagger once
          },
    },
  };

  const rowVariants = {
    hidden: { opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : 4 },
    show: {
      opacity: 1,
      y: 0,
      transition: shouldReduceMotion ? { duration: 0 } : { duration: 0.2, ease: "easeOut" },
    },
  };

  return (
    <div className="user-feedback-root">
      {/* 1. Header */}
      <div className="user-feedback-header">
        <div>
          <div className="user-header-badge">
            <Sparkles size={12} aria-hidden="true" />
            <span>FEEDBACK</span>
          </div>
          <h1 className="user-feedback-title">Feedback & Suggestions</h1>
          <p className="user-feedback-subtitle">
            Share ideas, report issues, and view responses from the SmartLink team.
          </p>
        </div>

        {/* Tab Toggle Navigation */}
        <div className="user-feedback-tabs-nav" role="tablist">
          <Button
            variant={activeTab === "send" ? "secondary" : "ghost"}
            size="sm"
            className={`feedback-tab-btn ${activeTab === "send" ? "active" : ""}`}
            onClick={() => {
              setActiveTab("send");
              setSubmitSuccess(false);
            }}
          >
            Send feedback
          </Button>

          <Button
            variant={activeTab === "mine" ? "secondary" : "ghost"}
            size="sm"
            className={`feedback-tab-btn ${activeTab === "mine" ? "active" : ""}`}
            onClick={() => setActiveTab("mine")}
          >
            <span>My feedback</span>
            {hasUnread && (
              <span
                className="user-feedback-tab-dot"
                title="Unread reply or status update"
                aria-hidden="true"
              />
            )}
          </Button>
        </div>
      </div>

      {/* 2. TAB 1: Send Feedback Form */}
      {activeTab === "send" && (
        <div className="user-feedback-form-card">
          {submitSuccess ? (
            <div className="user-feedback-success-card">
              <div className="user-success-icon-box">
                <CheckCircle2 size={32} color="var(--accent)" />
              </div>
              <h2 className="user-success-title">Thank you for your feedback!</h2>
              <p className="user-success-desc">
                Your message has been sent to our team. We read and review all feedback
                carefully to guide future improvements.
              </p>
              <div className="user-success-actions">
                <Button
                  variant="primary"
                  size="md"
                  iconRight={ArrowRight}
                  onClick={() => setActiveTab("mine")}
                >
                  View in My feedback
                </Button>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => {
                    setSubmitSuccess(false);
                    setMessage("");
                    setRating(null);
                  }}
                >
                  Send another message
                </Button>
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

              {/* Category Options */}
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
                    <Lightbulb size={17} className="user-cat-icon user-cat-icon--idea" />
                    <span className="user-cat-title">Feature Idea</span>
                    <span className="user-cat-desc">Suggest improvements or new tools</span>
                  </button>

                  <button
                    type="button"
                    className={`user-category-option ${category === "bug" ? "selected" : ""}`}
                    onClick={() => setCategory("bug")}
                  >
                    <Bug size={17} className="user-cat-icon user-cat-icon--bug" />
                    <span className="user-cat-title">Bug Report</span>
                    <span className="user-cat-desc">Report an issue or unexpected behavior</span>
                  </button>

                  <button
                    type="button"
                    className={`user-category-option ${category === "question" ? "selected" : ""}`}
                    onClick={() => setCategory("question")}
                  >
                    <HelpCircle size={17} className="user-cat-icon user-cat-icon--question" />
                    <span className="user-cat-title">Question</span>
                    <span className="user-cat-desc">Ask about using SmartLink</span>
                  </button>

                  <button
                    type="button"
                    className={`user-category-option ${category === "praise" ? "selected" : ""}`}
                    onClick={() => setCategory("praise")}
                  >
                    <Heart size={17} className="user-cat-icon user-cat-icon--praise" />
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
                          size={20}
                          strokeWidth={1.5}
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

              {/* Message */}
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
                  rows={4}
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
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  icon={Send}
                  loading={submitting}
                  disabled={!message.trim()}
                >
                  Submit feedback
                </Button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* 3. TAB 2: My Feedback History */}
      {activeTab === "mine" && (
        <div className="user-my-feedback-section">
          {/* Header line: Title + single muted team review line + Secondary Refresh Button */}
          <div className="user-mine-header">
            <div className="user-mine-header-text">
              <h2 className="user-mine-title">Your feedback history</h2>
              <p className="user-mine-subtitle">Our team reviews all submissions.</p>
            </div>
            <Button
              variant="secondary"
              size="md"
              icon={RefreshCw}
              loading={loadingMine}
              onClick={fetchMyFeedback}
              title="Refresh submissions"
            >
              Refresh
            </Button>
          </div>

          {mineError && (
            <div className="user-feedback-alert user-feedback-alert--error">
              <AlertCircle size={16} aria-hidden="true" />
              <span>{mineError}</span>
            </div>
          )}

          {/* Skeleton Rows Loading State */}
          {loadingMine && myFeedbackList.length === 0 ? (
            <div className="user-feedback-list-card">
              {[1, 2, 3].map((k) => (
                <div key={k} className="user-feedback-row skeleton-row">
                  <div className="row-top-line">
                    <div className="row-top-left">
                      <div className="skeleton-box skeleton-box--type" />
                      <div className="skeleton-box skeleton-box--stars" />
                    </div>
                    <div className="skeleton-box skeleton-box--date" />
                  </div>
                  <div className="skeleton-box skeleton-box--message" />
                  <div className="row-bottom-line">
                    <div className="skeleton-box skeleton-box--badge" />
                    <div className="skeleton-box skeleton-box--reply" />
                  </div>
                </div>
              ))}
            </div>
          ) : myFeedbackList.length === 0 ? (
            /* Empty State: One plain sentence and a primary "Send feedback" button */
            <div className="user-empty-card">
              <p className="user-empty-sentence">You haven't submitted any feedback yet.</p>
              <Button
                variant="primary"
                size="md"
                icon={Send}
                onClick={() => setActiveTab("send")}
              >
                Send feedback
              </Button>
            </div>
          ) : (
            /* ONE Card containing a list of rows separated by 1px var(--border) */
            <motion.div
              className="user-feedback-list-card"
              variants={listContainerVariants}
              initial="hidden"
              animate="show"
            >
              {myFeedbackList.map((item) => {
                const dateInfo = formatRowDate(item.createdAt);
                const replyDateInfo = formatRowDate(item.repliedAt);

                return (
                  <motion.article
                    key={item._id}
                    variants={rowVariants}
                    className="user-feedback-row"
                  >
                    {/* Top line: type label (left), 5 stars at 14px, date right-aligned */}
                    <div className="row-top-line">
                      <div className="row-top-left">
                        {renderTypeLabel(item.category)}

                        {item.rating && (
                          <div
                            className="row-stars"
                            aria-label={`${item.rating} of 5 stars`}
                            title={`${item.rating} of 5 stars`}
                          >
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                size={14}
                                strokeWidth={1.5}
                                className={`row-star ${
                                  star <= item.rating ? "row-star--filled" : "row-star--empty"
                                }`}
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      <span className="row-date" title={dateInfo.full}>
                        {dateInfo.display}
                      </span>
                    </div>

                    {/* Middle: message as plain 15px text with NO inner beige box */}
                    <div className="row-message">{item.message}</div>

                    {/* Bottom line: status badge on the left, "No reply yet" on right */}
                    <div className="row-bottom-line">
                      <div className="row-bottom-left">
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={item.status}
                            initial={shouldReduceMotion ? false : { opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={shouldReduceMotion ? undefined : { opacity: 0 }}
                            transition={{ duration: 0.15 }}
                          >
                            <Badge status={item.status} />
                          </motion.div>
                        </AnimatePresence>
                      </div>

                      {!item.adminReply && (
                        <div className="row-bottom-right">
                          <span className="row-no-reply">No reply yet</span>
                        </div>
                      )}
                    </div>

                    {/* Team Reply: indented with 2px accent left border */}
                    {item.adminReply && (
                      <div className="row-team-reply">
                        <div className="row-team-reply-header">
                          <span className="row-team-reply-title">
                            Reply from the SmartLink team
                          </span>
                          {item.repliedAt && (
                            <span
                              className="row-team-reply-date"
                              title={replyDateInfo.full}
                            >
                              {replyDateInfo.display}
                            </span>
                          )}
                        </div>
                        <div className="row-team-reply-body">{item.adminReply}</div>
                      </div>
                    )}
                  </motion.article>
                );
              })}
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
}
export { UserFeedbackView };
