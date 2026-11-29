import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import {
  MessageSquareText,
  Star,
  Inbox,
  AlertCircle,
  RefreshCw,
  Search,
  ShieldAlert,
  Bug,
  Lightbulb,
  HelpCircle,
  Heart,
  Globe,
  Mail,
  ArrowLeft,
  Sparkles,
} from "lucide-react";
import "./AdminFeedbackView.css";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000";

const FEEDBACK_ADMIN_URL = `${API_BASE_URL}/api/admin/feedback`;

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

// 403 Forbidden Access Denied View
export function AdminForbiddenView({ onNavigate }) {
  return (
    <div className="admin-forbidden-root">
      <div className="admin-forbidden-card">
        <div className="admin-forbidden-icon-box" aria-hidden="true">
          <ShieldAlert size={36} />
        </div>
        <h1 className="admin-forbidden-title">403 — Admin Access Required</h1>
        <p className="admin-forbidden-desc">
          This feedback inbox is restricted to administrators listed in the platform configuration.
          Your account is not authorized to access this section.
        </p>
        <button
          type="button"
          className="admin-forbidden-btn"
          onClick={() => {
            if (onNavigate) {
              onNavigate("/dashboard");
            } else {
              window.history.pushState({}, "", "/dashboard");
              window.dispatchEvent(new PopStateEvent("popstate"));
            }
          }}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          <span>Back to Dashboard</span>
        </button>
      </div>
    </div>
  );
}

export default function AdminFeedbackView({ token, user, onNavigate }) {
  const [feedback, setFeedback] = useState([]);
  const [stats, setStats] = useState({
    averageRating: null,
    totalResponses: 0,
    newCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [isForbidden, setIsForbidden] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  // Reply state
  const [replyingId, setReplyingId] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [submittingReplyId, setSubmittingReplyId] = useState(null);
  const [replyError, setReplyError] = useState(null);

  // Filters
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchFeedback = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = {};
      if (categoryFilter !== "all") params.category = categoryFilter;
      if (statusFilter !== "all") params.status = statusFilter;
      if (ratingFilter !== "all") params.rating = ratingFilter;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await axios.get(FEEDBACK_ADMIN_URL, {
        headers: { Authorization: `Bearer ${token}` },
        params,
      });

      if (res.data && res.data.success) {
        setFeedback(res.data.feedback || []);
        if (res.data.stats) {
          setStats(res.data.stats);
        }
        setIsForbidden(false);
      }
    } catch (err) {
      if (err.response?.status === 403) {
        setIsForbidden(true);
      } else {
        console.error("Failed to fetch admin feedback:", err);
      }
    } finally {
      setLoading(false);
    }
  }, [token, categoryFilter, statusFilter, ratingFilter, searchQuery]);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  // Handle status update
  const handleStatusChange = async (feedbackId, newStatus) => {
    if (!token) return;
    setUpdatingId(feedbackId);
    try {
      const res = await axios.patch(
        `${FEEDBACK_ADMIN_URL}/${feedbackId}`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data && res.data.success) {
        // Optimistically update list
        setFeedback((prev) =>
          prev.map((item) =>
            item._id === feedbackId ? { ...item, status: newStatus } : item
          )
        );
        // Refresh stats
        fetchFeedback();
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    } finally {
      setUpdatingId(null);
    }
  };

  // Handle admin reply submit
  const handleSendReply = async (feedbackId) => {
    if (!token || !replyDraft.trim()) return;
    setSubmittingReplyId(feedbackId);
    setReplyError(null);
    try {
      const res = await axios.patch(
        `${FEEDBACK_ADMIN_URL}/${feedbackId}/reply`,
        { reply: replyDraft.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data && res.data.success) {
        setFeedback((prev) =>
          prev.map((item) =>
            item._id === feedbackId
              ? {
                  ...item,
                  adminReply: res.data.feedback?.adminReply || replyDraft.trim(),
                  repliedAt: res.data.feedback?.repliedAt || new Date().toISOString(),
                  userSeenReply: false,
                }
              : item
          )
        );
        setReplyingId(null);
        setReplyDraft("");
        setReplyError(null);
      }
    } catch (err) {
      console.error("Failed to send reply:", err);
      setReplyError(
        err.response?.data?.message || "Failed to send reply. Please try again."
      );
    } finally {
      setSubmittingReplyId(null);
    }
  };

  const handleResetFilters = () => {
    setCategoryFilter("all");
    setStatusFilter("all");
    setRatingFilter("all");
    setSearchQuery("");
  };

  if (isForbidden) {
    return <AdminForbiddenView onNavigate={onNavigate} />;
  }

  // Render Category Chip
  const renderCategoryChip = (cat) => {
    switch (cat) {
      case "bug":
        return (
          <span className="feedback-chip feedback-chip--bug">
            <Bug size={13} aria-hidden="true" />
            <span>Bug</span>
          </span>
        );
      case "idea":
        return (
          <span className="feedback-chip feedback-chip--idea">
            <Lightbulb size={13} aria-hidden="true" />
            <span>Idea</span>
          </span>
        );
      case "question":
        return (
          <span className="feedback-chip feedback-chip--question">
            <HelpCircle size={13} aria-hidden="true" />
            <span>Question</span>
          </span>
        );
      case "praise":
        return (
          <span className="feedback-chip feedback-chip--praise">
            <Heart size={13} aria-hidden="true" />
            <span>Praise</span>
          </span>
        );
      default:
        return (
          <span className="feedback-chip">
            <MessageSquareText size={13} aria-hidden="true" />
            <span>{cat}</span>
          </span>
        );
    }
  };

  // Render Star Rating
  const renderRatingStars = (rating) => {
    if (!rating) {
      return <span className="feedback-no-rating">No rating</span>;
    }
    return (
      <div className="feedback-rating-stars" title={`${rating} out of 5 stars`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            size={14}
            className={`feedback-star-icon ${star <= rating ? "filled" : ""}`}
            aria-hidden="true"
          />
        ))}
      </div>
    );
  };

  const hasActiveFilters =
    categoryFilter !== "all" ||
    statusFilter !== "all" ||
    ratingFilter !== "all" ||
    searchQuery.trim().length > 0;

  return (
    <div className="admin-feedback-root">
      {/* 1. Header */}
      <div className="admin-feedback-header">
        <div>
          <div className="admin-header-badge">
            <Sparkles size={12} aria-hidden="true" />
            <span>Admin Portal</span>
          </div>
          <h1 className="admin-feedback-title">Feedback Inbox</h1>
          <p className="admin-feedback-subtitle">
            Review user feedback, bug reports, and product feature ideas.
          </p>
        </div>

        <div className="admin-header-actions">
          <button
            type="button"
            className="admin-refresh-btn"
            onClick={fetchFeedback}
            disabled={loading}
            title="Refresh feedback list"
          >
            <RefreshCw
              size={14}
              className={loading ? "spin-animate" : ""}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 2. Top Stat Cards */}
      <div className="admin-stats-grid">
        {/* Average Rating Card */}
        <div className="admin-stat-card admin-stat-card--focus">
          <div className="admin-stat-header">
            <span className="admin-stat-label">Average rating</span>
            <div className="admin-stat-icon-wrap admin-stat-icon-wrap--gold">
              <Star size={18} fill="#f59e0b" color="#f59e0b" aria-hidden="true" />
            </div>
          </div>
          <div className="admin-stat-number">
            <span>{stats.averageRating != null ? stats.averageRating : "—"}</span>
            {stats.averageRating != null && (
              <span className="admin-stat-star-suffix">/5</span>
            )}
          </div>
          <span className="admin-stat-helper">Overall user satisfaction score</span>
        </div>

        {/* Responses Card */}
        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <span className="admin-stat-label">Responses</span>
            <div className="admin-stat-icon-wrap admin-stat-icon-wrap--blue">
              <Inbox size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="admin-stat-number">{stats.totalResponses}</div>
          <span className="admin-stat-helper">Total submissions recorded</span>
        </div>

        {/* New Submissions Card */}
        <div className="admin-stat-card">
          <div className="admin-stat-header">
            <span className="admin-stat-label">New</span>
            <div className="admin-stat-icon-wrap">
              <AlertCircle size={18} aria-hidden="true" />
            </div>
          </div>
          <div className="admin-stat-number">{stats.newCount}</div>
          <span className="admin-stat-helper">Awaiting review or triage</span>
        </div>
      </div>

      {/* 3. Filter Controls */}
      <div className="admin-filters-card">
        <div className="admin-filters-row">
          {/* Category Filter */}
          <div className="admin-filter-group">
            <label htmlFor="feedback-cat-filter" className="admin-filter-label">
              Category:
            </label>
            <select
              id="feedback-cat-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="admin-filter-select"
            >
              <option value="all">All Categories</option>
              <option value="bug">Bugs</option>
              <option value="idea">Ideas</option>
              <option value="question">Questions</option>
              <option value="praise">Praise</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="admin-filter-group">
            <label htmlFor="feedback-status-filter" className="admin-filter-label">
              Status:
            </label>
            <select
              id="feedback-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="admin-filter-select"
            >
              <option value="all">All Statuses</option>
              <option value="new">New</option>
              <option value="reviewing">Reviewing</option>
              <option value="planned">Planned</option>
              <option value="done">Done</option>
            </select>
          </div>

          {/* Rating Filter */}
          <div className="admin-filter-group">
            <label htmlFor="feedback-rating-filter" className="admin-filter-label">
              Rating:
            </label>
            <select
              id="feedback-rating-filter"
              value={ratingFilter}
              onChange={(e) => setRatingFilter(e.target.value)}
              className="admin-filter-select"
            >
              <option value="all">All Ratings</option>
              <option value="5">5 Stars</option>
              <option value="4">4 Stars</option>
              <option value="3">3 Stars</option>
              <option value="2">2 Stars</option>
              <option value="1">1 Star</option>
            </select>
          </div>

          {/* Search Message */}
          <div className="admin-search-wrap">
            <Search size={15} className="admin-search-icon" aria-hidden="true" />
            <input
              type="text"
              placeholder="Search messages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="admin-search-input"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              className="admin-reset-filters-btn"
              onClick={handleResetFilters}
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* 4. Feedback List or Empty State */}
      {loading && feedback.length === 0 ? (
        <div className="admin-empty-state">
          <RefreshCw size={28} className="spin-animate" color="#7c4a2b" />
          <p className="admin-empty-desc">Loading feedback entries...</p>
        </div>
      ) : feedback.length === 0 ? (
        <div className="admin-empty-state">
          <div className="admin-empty-icon-box" aria-hidden="true">
            <Inbox size={28} />
          </div>
          <h2 className="admin-empty-title">
            {hasActiveFilters ? "No matching feedback" : "No feedback yet"}
          </h2>
          <p className="admin-empty-desc">
            {hasActiveFilters
              ? "Try adjusting or clearing your category, status, or rating filters to see more results."
              : "When users submit bug reports, suggestions, or ratings, they will be listed here."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              className="admin-reset-filters-btn"
              onClick={handleResetFilters}
              style={{ marginTop: "6px" }}
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <div className="admin-feedback-list-wrap">
          {feedback.map((item) => (
            <article key={item._id} className="admin-feedback-card">
              {/* Header: Category chip, Rating, Page, Date, and Status dropdown */}
              <div className="admin-feedback-card-header">
                <div className="admin-card-header-left">
                  {renderCategoryChip(item.category)}
                  {renderRatingStars(item.rating)}
                  {item.page && (
                    <span className="feedback-page-badge" title={`Submitted from page: ${item.page}`}>
                      <Globe size={11} aria-hidden="true" />
                      <span>{item.page}</span>
                    </span>
                  )}
                  <span className="feedback-date">{formatISTDate(item.createdAt)}</span>
                </div>

                {/* Status Dropdown */}
                <div className="feedback-status-dropdown-wrap">
                  <label htmlFor={`status-select-${item._id}`} className="sr-only">
                    Change feedback status
                  </label>
                  <select
                    id={`status-select-${item._id}`}
                    value={item.status}
                    onChange={(e) => handleStatusChange(item._id, e.target.value)}
                    disabled={updatingId === item._id}
                    className={`feedback-status-select feedback-status-select--${item.status}`}
                  >
                    <option value="new">New</option>
                    <option value="reviewing">Reviewing</option>
                    <option value="planned">Planned</option>
                    <option value="done">Done</option>
                  </select>
                </div>
              </div>

              {/* Message */}
              <div className="feedback-message-body">{item.message}</div>

              {/* Admin Reply Section */}
              <div className="admin-reply-section">
                {replyingId === item._id ? (
                  <div className="admin-reply-box">
                    <label htmlFor={`reply-textarea-${item._id}`} className="admin-reply-box-label">
                      {item.adminReply ? "Edit Reply:" : "Reply to User:"}
                    </label>
                    <textarea
                      id={`reply-textarea-${item._id}`}
                      className="admin-reply-textarea"
                      placeholder="Write a clear, helpful response to this user..."
                      rows={3}
                      maxLength={1000}
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      disabled={submittingReplyId === item._id}
                      autoFocus
                    />
                    {replyError && <p className="admin-reply-error">{replyError}</p>}
                    <div className="admin-reply-box-footer">
                      <span className="admin-reply-char-counter">
                        {replyDraft.length} / 1000
                      </span>
                      <div className="admin-reply-box-actions">
                        <button
                          type="button"
                          className="admin-reply-cancel-btn"
                          onClick={() => {
                            setReplyingId(null);
                            setReplyDraft("");
                            setReplyError(null);
                          }}
                          disabled={submittingReplyId === item._id}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          className="admin-reply-send-btn"
                          onClick={() => handleSendReply(item._id)}
                          disabled={submittingReplyId === item._id || !replyDraft.trim()}
                        >
                          {submittingReplyId === item._id ? "Sending..." : "Send Reply"}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : item.adminReply ? (
                  <div className="admin-reply-display">
                    <div className="admin-reply-display-header">
                      <div className="admin-reply-badge">
                        <MessageSquareText size={12} aria-hidden="true" />
                        <span>Reply from SmartLink team</span>
                      </div>
                      {item.repliedAt && (
                        <span className="admin-reply-date">
                          {formatISTDate(item.repliedAt)}
                        </span>
                      )}
                      <button
                        type="button"
                        className="admin-reply-edit-btn"
                        onClick={() => {
                          setReplyingId(item._id);
                          setReplyDraft(item.adminReply || "");
                          setReplyError(null);
                        }}
                      >
                        Edit reply
                      </button>
                    </div>
                    <div className="admin-reply-content">{item.adminReply}</div>
                  </div>
                ) : (
                  <div className="admin-reply-trigger-wrap">
                    <button
                      type="button"
                      className="admin-reply-trigger-btn"
                      onClick={() => {
                        setReplyingId(item._id);
                        setReplyDraft("");
                        setReplyError(null);
                      }}
                    >
                      <MessageSquareText size={13} aria-hidden="true" />
                      <span>Reply</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Footer Meta */}
              <div className="feedback-card-footer">
                <div className="feedback-user-info">
                  <span>From:</span>
                  <span className="feedback-user-email">
                    {item.userId?.email || item.userId?.username || "Authenticated user"}
                  </span>
                  {item.contactEmail && (
                    <span className="feedback-contact-email" title="Direct contact email provided by user">
                      <Mail size={12} aria-hidden="true" />
                      <span>{item.contactEmail}</span>
                    </span>
                  )}
                </div>

                {item.appVersion && (
                  <span className="feedback-app-version">v{item.appVersion}</span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
