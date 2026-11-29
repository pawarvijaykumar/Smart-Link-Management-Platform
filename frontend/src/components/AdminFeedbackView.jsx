import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import axios from "axios";
import { motion, useReducedMotion } from "motion/react";
import {
  RefreshCw,
  Search,
  SlidersHorizontal,
  ChevronDown,
  Copy,
  Check,
  Star,
  Bug,
  Lightbulb,
  HelpCircle,
  Heart,
  MessageSquare,
  ShieldAlert,
  ArrowLeft,
  X,
} from "lucide-react";
import Button from "./Button";
import "./AdminFeedbackView.css";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  import.meta.env.VITE_API_URL ||
  "http://localhost:5000";

const FEEDBACK_ADMIN_URL = `${API_BASE_URL}/api/admin/feedback`;

// Status definitions with 6px colored dots
const STATUS_OPTIONS = [
  { key: "new", label: "New", color: "var(--accent, #7c4a2b)" },
  { key: "reviewing", label: "Reviewing", color: "var(--warning, #d97706)" },
  { key: "planned", label: "Planned", color: "#2563eb" },
  { key: "done", label: "Resolved", color: "var(--success, #16a34a)" },
  { key: "declined", label: "Declined", color: "var(--text-muted, #888888)" },
];

const REPLY_TEMPLATES = [
  "Thank you for the feedback!",
  "We are investigating this issue.",
  "Planned for an upcoming release.",
];

// Relative date helper
function formatAdminDate(dateStr) {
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

// Plain 13px/500 type label with 14px stroke icon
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
    <div className="admin-type-label">
      <Icon size={14} strokeWidth={1.5} className="admin-type-icon" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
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
        <Button
          variant="primary"
          size="md"
          icon={ArrowLeft}
          onClick={() => {
            if (onNavigate) {
              onNavigate("/dashboard");
            } else {
              window.history.pushState({}, "", "/dashboard");
              window.dispatchEvent(new PopStateEvent("popstate"));
            }
          }}
        >
          Back to Dashboard
        </Button>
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

  // Status dropdown & reply states
  const [statusDropdownOpenId, setStatusDropdownOpenId] = useState(null);
  const [replyingId, setReplyingId] = useState(null);
  const [replyDraft, setReplyDraft] = useState("");
  const [submittingReplyId, setSubmittingReplyId] = useState(null);
  const [replyError, setReplyError] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  // Filters & Controls
  const [statusTab, setStatusTab] = useState("all");
  const [sortBy, setSortBy] = useState("newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [ratingFilter, setRatingFilter] = useState("all");
  const [showFilterPopover, setShowFilterPopover] = useState(false);

  // Pagination (10 per page with Load more)
  const [visibleCount, setVisibleCount] = useState(10);

  const filterPopoverRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  // Close popovers on click outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (filterPopoverRef.current && !filterPopoverRef.current.contains(e.target)) {
        setShowFilterPopover(false);
      }
      if (
        statusDropdownOpenId &&
        !e.target.closest(".admin-status-control-wrap")
      ) {
        setStatusDropdownOpenId(null);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [statusDropdownOpenId]);

  // Fetch feedback from backend
  const fetchFeedback = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await axios.get(FEEDBACK_ADMIN_URL, {
        headers: { Authorization: `Bearer ${token}` },
        params: { limit: 100 }, // fetch up to 100 for comprehensive admin filtering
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
  }, [token]);

  useEffect(() => {
    fetchFeedback();
  }, [fetchFeedback]);

  // Handle status update
  const handleStatusChange = async (feedbackId, targetStatus) => {
    if (!token) return;
    setUpdatingId(feedbackId);
    setStatusDropdownOpenId(null);
    try {
      const res = await axios.patch(
        `${FEEDBACK_ADMIN_URL}/${feedbackId}`,
        { status: targetStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data && res.data.success) {
        setFeedback((prev) =>
          prev.map((item) =>
            item._id === feedbackId ? { ...item, status: targetStatus } : item
          )
        );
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

  // Copy email exactly as stored
  const handleCopyEmail = (email, id) => {
    if (!email) return;
    navigator.clipboard.writeText(email);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // Compute status counts for segmented tabs
  const statusCounts = useMemo(() => {
    const counts = {
      all: feedback.length,
      new: 0,
      reviewing: 0,
      planned: 0,
      resolved: 0,
      declined: 0,
    };
    feedback.forEach((item) => {
      const s = String(item.status || "new").toLowerCase();
      if (s === "new") counts.new++;
      else if (s === "reviewing") counts.reviewing++;
      else if (s === "planned") counts.planned++;
      else if (s === "done" || s === "resolved") counts.resolved++;
      else if (s === "declined") counts.declined++;
    });
    return counts;
  }, [feedback]);

  // Filtered & Sorted Feedback
  const filteredFeedback = useMemo(() => {
    let result = [...feedback];

    // Status tab filter
    if (statusTab !== "all") {
      result = result.filter((item) => {
        const s = String(item.status || "new").toLowerCase();
        if (statusTab === "resolved") return s === "done" || s === "resolved";
        return s === statusTab;
      });
    }

    // Category filter
    if (categoryFilter !== "all") {
      result = result.filter((item) => String(item.category).toLowerCase() === categoryFilter);
    }

    // Rating filter
    if (ratingFilter !== "all") {
      const r = parseInt(ratingFilter, 10);
      result = result.filter((item) => item.rating === r);
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter((item) => {
        const sender = (item.contactEmail || item.userId?.email || item.userId?.username || "").toLowerCase();
        const msg = (item.message || "").toLowerCase();
        const page = (item.page || "").toLowerCase();
        return sender.includes(q) || msg.includes(q) || page.includes(q);
      });
    }

    // Sort
    result.sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.createdAt) - new Date(b.createdAt);
      }
      if (sortBy === "highest_rating") {
        return (b.rating || 0) - (a.rating || 0);
      }
      return new Date(b.createdAt) - new Date(a.createdAt); // newest
    });

    return result;
  }, [feedback, statusTab, categoryFilter, ratingFilter, searchQuery, sortBy]);

  const pagedFeedback = useMemo(() => {
    return filteredFeedback.slice(0, visibleCount);
  }, [filteredFeedback, visibleCount]);

  const hasMore = visibleCount < filteredFeedback.length;
  const activePopoverFilterCount = (categoryFilter !== "all" ? 1 : 0) + (ratingFilter !== "all" ? 1 : 0);

  if (isForbidden) {
    return <AdminForbiddenView onNavigate={onNavigate} />;
  }

  // Motion variants
  const containerVariants = {
    hidden: { opacity: shouldReduceMotion ? 1 : 0 },
    show: {
      opacity: 1,
      transition: shouldReduceMotion ? { duration: 0 } : { staggerChildren: 0.04 },
    },
  };

  const rowVariants = {
    hidden: { opacity: shouldReduceMotion ? 1 : 0, y: shouldReduceMotion ? 0 : 3 },
    show: {
      opacity: 1,
      y: 0,
      transition: shouldReduceMotion ? { duration: 0 } : { duration: 0.2, ease: "easeOut" },
    },
  };

  return (
    <div className="admin-feedback-root">
      {/* 1. HEADER: Title, one muted line, Refresh */}
      <div className="admin-feedback-header">
        <div>
          <h1 className="admin-feedback-title">Feedback inbox</h1>
          <p className="admin-feedback-subtitle">
            Reviews, bug reports and ideas from users.
          </p>
        </div>

        <div className="admin-header-actions">
          <Button
            variant="secondary"
            size="md"
            icon={RefreshCw}
            loading={loading}
            onClick={fetchFeedback}
            title="Refresh feedback list"
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* 2. STATS: ONE card with 3 columns separated by dividers */}
      <div className="admin-stats-card">
        <div className="admin-stat-col">
          <span className="admin-stat-col-label">Average rating</span>
          <span className="admin-stat-col-value">
            {stats.averageRating != null ? stats.averageRating : "—"}
          </span>
        </div>
        <div className="admin-stat-divider" aria-hidden="true" />
        <div className="admin-stat-col">
          <span className="admin-stat-col-label">Responses</span>
          <span className="admin-stat-col-value">{stats.totalResponses}</span>
        </div>
        <div className="admin-stat-divider" aria-hidden="true" />
        <div className="admin-stat-col">
          <span className="admin-stat-col-label">New</span>
          <span className="admin-stat-col-value">{stats.newCount}</span>
        </div>
      </div>

      {/* 3. FILTERS: Segmented tabs, search, sort, and Filters popover on one line */}
      <div className="admin-toolbar">
        {/* Status segmented tabs */}
        <div className="admin-status-segmented" role="tablist">
          {[
            { key: "all", label: "All", count: statusCounts.all },
            { key: "new", label: "New", count: statusCounts.new },
            { key: "reviewing", label: "Reviewing", count: statusCounts.reviewing },
            { key: "planned", label: "Planned", count: statusCounts.planned },
            { key: "resolved", label: "Resolved", count: statusCounts.resolved },
            { key: "declined", label: "Declined", count: statusCounts.declined },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={statusTab === tab.key}
              className={`admin-segmented-btn ${statusTab === tab.key ? "active" : ""}`}
              onClick={() => {
                setStatusTab(tab.key);
                setVisibleCount(10);
              }}
            >
              <span>{tab.label}</span>
              <span className="admin-segmented-count">{tab.count}</span>
            </button>
          ))}
        </div>

        {/* Search, Sort, Filters group */}
        <div className="admin-toolbar-controls">
          {/* Search Input */}
          <div className="admin-search-wrap">
            <Search size={14} className="admin-search-icon" aria-hidden="true" />
            <input
              type="text"
              placeholder="Search messages..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setVisibleCount(10);
              }}
              className="admin-search-input"
            />
          </div>

          {/* Sort Dropdown */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="admin-sort-select"
            aria-label="Sort feedback list"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="highest_rating">Highest rating</option>
          </select>

          {/* Popover Filters Button */}
          <div className="admin-popover-anchor" ref={filterPopoverRef}>
            <Button
              variant="secondary"
              size="md"
              icon={SlidersHorizontal}
              onClick={() => setShowFilterPopover((prev) => !prev)}
              aria-expanded={showFilterPopover}
            >
              Filters{activePopoverFilterCount > 0 ? ` (${activePopoverFilterCount})` : ""}
            </Button>

            {showFilterPopover && (
              <div className="admin-filters-popover">
                <div className="admin-popover-header">
                  <span className="admin-popover-title">Filter Feedback</span>
                  {activePopoverFilterCount > 0 && (
                    <button
                      type="button"
                      className="admin-popover-reset-btn"
                      onClick={() => {
                        setCategoryFilter("all");
                        setRatingFilter("all");
                      }}
                    >
                      Reset
                    </button>
                  )}
                </div>

                <div className="admin-popover-group">
                  <label htmlFor="popover-category" className="admin-popover-label">
                    Category
                  </label>
                  <select
                    id="popover-category"
                    value={categoryFilter}
                    onChange={(e) => {
                      setCategoryFilter(e.target.value);
                      setVisibleCount(10);
                    }}
                    className="admin-popover-select"
                  >
                    <option value="all">All Categories</option>
                    <option value="bug">Bugs</option>
                    <option value="idea">Ideas</option>
                    <option value="question">Questions</option>
                    <option value="praise">Praise</option>
                  </select>
                </div>

                <div className="admin-popover-group">
                  <label htmlFor="popover-rating" className="admin-popover-label">
                    Rating
                  </label>
                  <select
                    id="popover-rating"
                    value={ratingFilter}
                    onChange={(e) => {
                      setRatingFilter(e.target.value);
                      setVisibleCount(10);
                    }}
                    className="admin-popover-select"
                  >
                    <option value="all">All Ratings</option>
                    <option value="5">5 Stars</option>
                    <option value="4">4 Stars</option>
                    <option value="3">3 Stars</option>
                    <option value="2">2 Stars</option>
                    <option value="1">1 Star</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. FEEDBACK ROWS: ONE card, rows divided by 1px lines, no box inside box */}
      {loading && feedback.length === 0 ? (
        <div className="admin-feedback-card">
          {[1, 2, 3].map((k) => (
            <div key={k} className="admin-feedback-row skeleton-row">
              <div className="admin-row-top-line">
                <div className="skeleton-box skeleton-box--type" />
                <div className="skeleton-box skeleton-box--control" />
              </div>
              <div className="skeleton-box skeleton-box--msg" />
              <div className="skeleton-box skeleton-box--sender" />
            </div>
          ))}
        </div>
      ) : filteredFeedback.length === 0 ? (
        <div className="admin-empty-card">
          <p className="admin-empty-sentence">No feedback yet.</p>
        </div>
      ) : (
        <motion.div
          className="admin-feedback-card"
          variants={containerVariants}
          initial="hidden"
          animate="show"
        >
          {pagedFeedback.map((item) => {
            const dateInfo = formatAdminDate(item.createdAt);
            const replyDateInfo = formatAdminDate(item.repliedAt);
            const senderEmail =
              item.contactEmail || item.userId?.email || item.userId?.username || "Authenticated user";

            const currentStatusNorm =
              item.status === "done" ? "done" : String(item.status || "new").toLowerCase();
            const currentStatusObj =
              STATUS_OPTIONS.find((s) => s.key === currentStatusNorm) || STATUS_OPTIONS[0];

            return (
              <motion.article
                key={item._id}
                variants={rowVariants}
                className="admin-feedback-row"
              >
                {/* Top line: type label, 5 stars, date, source | Right side: status control */}
                <div className="admin-row-top-line">
                  <div className="admin-row-top-left">
                    {renderTypeLabel(item.category)}

                    {item.rating && (
                      <div
                        className="admin-row-stars"
                        aria-label={`${item.rating} of 5 stars`}
                        title={`${item.rating} of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={14}
                            strokeWidth={1.5}
                            className={`admin-row-star ${
                              star <= item.rating ? "admin-row-star--filled" : "admin-row-star--empty"
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                    )}

                    <span className="admin-row-date" title={dateInfo.full}>
                      {dateInfo.display}
                    </span>

                    {item.page && (
                      <span className="admin-row-source" title={`Page: ${item.page}`}>
                        {item.page}
                      </span>
                    )}
                  </div>

                  {/* Status Control: Secondary dropdown button showing 6px colored dot & neutral text */}
                  <div className="admin-status-control-wrap">
                    <button
                      type="button"
                      className="admin-status-btn"
                      onClick={() =>
                        setStatusDropdownOpenId((prev) => (prev === item._id ? null : item._id))
                      }
                      disabled={updatingId === item._id}
                      aria-haspopup="true"
                      aria-expanded={statusDropdownOpenId === item._id}
                    >
                      <span
                        className="admin-status-dot"
                        style={{ backgroundColor: currentStatusObj.color }}
                        aria-hidden="true"
                      />
                      <span className="admin-status-btn-text">{currentStatusObj.label}</span>
                      <ChevronDown size={13} className="admin-status-chevron" aria-hidden="true" />
                    </button>

                    {statusDropdownOpenId === item._id && (
                      <div className="admin-status-menu" role="menu">
                        {STATUS_OPTIONS.map((opt) => (
                          <button
                            key={opt.key}
                            type="button"
                            role="menuitem"
                            className={`admin-status-menu-item ${
                              currentStatusNorm === opt.key ? "selected" : ""
                            }`}
                            onClick={() => handleStatusChange(item._id, opt.key)}
                          >
                            <span
                              className="admin-status-dot"
                              style={{ backgroundColor: opt.color }}
                              aria-hidden="true"
                            />
                            <span>{opt.label}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Message: plain 15px text, no beige box */}
                <div className="admin-row-message">{item.message}</div>

                {/* Sender: One line "From name-or-email" with copy icon */}
                <div className="admin-row-sender-line">
                  <span className="admin-sender-text">From {senderEmail}</span>
                  <button
                    type="button"
                    className="admin-sender-copy-btn"
                    onClick={() => handleCopyEmail(senderEmail, item._id)}
                    title="Copy sender email"
                    aria-label="Copy sender email"
                  >
                    {copiedId === item._id ? <Check size={13} /> : <Copy size={13} />}
                  </button>
                </div>

                {/* Reply section */}
                <div className="admin-row-reply-area">
                  {replyingId === item._id ? (
                    <div className="admin-inline-reply-box">
                      {/* 3 Template Chips */}
                      <div className="admin-template-chips">
                        {REPLY_TEMPLATES.map((tmpl, idx) => (
                          <button
                            key={idx}
                            type="button"
                            className="admin-template-chip"
                            onClick={() => setReplyDraft(tmpl)}
                          >
                            {tmpl}
                          </button>
                        ))}
                      </div>

                      <textarea
                        className="admin-reply-textarea"
                        placeholder="Write a response to this user..."
                        rows={3}
                        maxLength={1000}
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        disabled={submittingReplyId === item._id}
                        autoFocus
                      />

                      {replyError && <p className="admin-reply-error-msg">{replyError}</p>}

                      <div className="admin-reply-actions-bar">
                        <span className="admin-reply-char-counter">
                          {replyDraft.length} / 1000
                        </span>

                        <div className="admin-reply-btn-group">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setReplyingId(null);
                              setReplyDraft("");
                              setReplyError(null);
                            }}
                            disabled={submittingReplyId === item._id}
                          >
                            Cancel
                          </Button>

                          <Button
                            variant="primary"
                            size="sm"
                            loading={submittingReplyId === item._id}
                            disabled={!replyDraft.trim()}
                            onClick={() => handleSendReply(item._id)}
                          >
                            Send
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : item.adminReply ? (
                    /* Display saved reply with 2px left accent border and ghost Edit button */
                    <div className="admin-saved-reply">
                      <div className="admin-saved-reply-header">
                        <span className="admin-saved-reply-label">Your reply</span>
                        {item.repliedAt && (
                          <span
                            className="admin-saved-reply-date"
                            title={replyDateInfo.full}
                          >
                            {replyDateInfo.display}
                          </span>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          className="admin-saved-reply-edit"
                          onClick={() => {
                            setReplyingId(item._id);
                            setReplyDraft(item.adminReply || "");
                            setReplyError(null);
                          }}
                        >
                          Edit
                        </Button>
                      </div>
                      <div className="admin-saved-reply-text">{item.adminReply}</div>
                    </div>
                  ) : (
                    /* No reply yet: Primary "Reply" button */
                    <div className="admin-reply-trigger">
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setReplyingId(item._id);
                          setReplyDraft("");
                          setReplyError(null);
                        }}
                      >
                        Reply
                      </Button>
                    </div>
                  )}
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      )}

      {/* Pagination: Load more button */}
      {hasMore && !loading && (
        <div className="admin-load-more-wrap">
          <Button
            variant="secondary"
            size="md"
            onClick={() => setVisibleCount((prev) => prev + 10)}
          >
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}
