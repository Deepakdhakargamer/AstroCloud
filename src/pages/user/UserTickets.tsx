import { useState, useEffect, FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  LifeBuoy,
  Plus,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertCircle,
  Send,
  RefreshCw,
  ArrowLeft,
  Shield,
  User,
  HelpCircle,
  X,
  ShieldAlert,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { fetchTickets, createTicket, replyToTicket, updateTicketStatus } from "../../api";
import { SupportTicket, TicketPriority, TicketStatus } from "../../types";
import ConfirmDialog from "../../components/ConfirmDialog";

export default function UserTickets() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(searchParams.get("ticketId"));
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [actionError, setActionError] = useState<string | null>(null);

  // Create Modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSubject, setNewSubject] = useState("");
  const [newCategory, setNewCategory] = useState<"technical" | "billing" | "sales" | "general">("technical");
  const [newPriority, setNewPriority] = useState<TicketPriority>("medium");
  const [newMessage, setNewMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Close ticket confirm dialog
  const [closeTargetId, setCloseTargetId] = useState<string | null>(null);
  const [closingTicket, setClosingTicket] = useState(false);

  // Reply state
  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const loadTickets = async () => {
    try {
      setLoading(true);
      setActionError(null);
      const data = await fetchTickets();
      setTickets(data);
      const paramId = searchParams.get("ticketId");
      if (paramId && data.some((t) => t.id === paramId)) {
        setSelectedTicketId(paramId);
      }
    } catch (err: any) {
      console.error("Failed to load tickets:", err);
      setActionError(err?.message || "Failed to load support tickets.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTickets();

    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        fetchTickets().then(setTickets).catch(() => {});
      }
    };
    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);

    return () => {
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, []);

  useEffect(() => {
    const paramId = searchParams.get("ticketId");
    if (paramId !== selectedTicketId) {
      setSelectedTicketId(paramId);
      setReplyError(null);
    }
  }, [searchParams]);

  const selectTicket = (id: string | null) => {
    setSelectedTicketId(id);
    setReplyError(null);
    if (id) {
      setSearchParams({ ticketId: id }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || null;
  const requestedTicketId = searchParams.get("ticketId");
  const isRequestedTicketForbiddenOrMissing = !loading && !!requestedTicketId && !selectedTicket;

  const handleCreateTicket = async (e: FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim()) {
      setCreateError("Please provide a subject line.");
      return;
    }
    if (!newMessage.trim()) {
      setCreateError("Please explain your inquiry or issue.");
      return;
    }

    try {
      setSubmitting(true);
      setCreateError(null);
      const created = await createTicket({
        subject: newSubject.trim(),
        category: newCategory,
        priority: newPriority,
        message: newMessage.trim(),
      });
      setTickets((prev) => [created, ...prev]);
      selectTicket(created.id);
      setShowCreateModal(false);
      setNewSubject("");
      setNewMessage("");
      setNewPriority("medium");
      setNewCategory("technical");
    } catch (err: any) {
      setCreateError(err.message || "Failed to create support ticket.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;

    try {
      setReplying(true);
      setReplyError(null);
      const updated = await replyToTicket(selectedTicket.id, replyText.trim());
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setReplyText("");
    } catch (err: any) {
      setReplyError(err.message || "Failed to post message.");
    } finally {
      setReplying(false);
    }
  };

  const confirmCloseTicket = async () => {
    if (!closeTargetId) return;
    try {
      setClosingTicket(true);
      setActionError(null);
      const updated = await updateTicketStatus(closeTargetId, { status: "closed" });
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setCloseTargetId(null);
    } catch (err: any) {
      setActionError(err.message || "Failed to close ticket.");
      setCloseTargetId(null);
    } finally {
      setClosingTicket(false);
    }
  };

  const filteredTickets = tickets.filter((t) => {
    if (filterStatus === "all") return true;
    return t.status === filterStatus;
  });

  const renderStatusLabel = (status: TicketStatus) => {
    switch (status) {
      case "open":
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-400">
            <Clock className="w-3.5 h-3.5" /> Open
          </span>
        );
      case "in_progress":
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-400">
            <RefreshCw className="w-3.5 h-3.5" /> In Progress
          </span>
        );
      case "resolved":
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
          </span>
        );
      case "closed":
        return <span className="text-xs font-medium text-slate-400">Closed</span>;
      default:
        return null;
    }
  };

  const renderPriorityLabel = (priority: TicketPriority) => {
    switch (priority) {
      case "urgent":
        return <span className="text-xs font-semibold text-rose-400">Urgent</span>;
      case "high":
        return <span className="text-xs font-semibold text-amber-400">High</span>;
      case "medium":
        return <span className="text-xs font-semibold text-indigo-400">Medium</span>;
      case "low":
        return <span className="text-xs font-semibold text-slate-400">Low</span>;
    }
  };

  return (
    <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-100">
            Support Tickets
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Open requests and communicate directly with our infrastructure engineering team.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadTickets}
            aria-label="Refresh tickets"
            className="p-2 rounded-lg bg-[#0F1624] border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            type="button"
            id="open-ticket-btn"
            onClick={() => {
              setCreateError(null);
              setShowCreateModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            New Ticket
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400" />
            {actionError}
          </span>
          <button type="button" onClick={() => setActionError(null)} className="text-xs hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Ticket List */}
        <div className={`lg:col-span-5 space-y-4 ${selectedTicket ? "hidden lg:block" : "block"}`}>
          <div className="flex items-center gap-1 p-1 bg-[#0B101B] border border-slate-800 rounded-xl overflow-x-auto">
            {["all", "open", "in_progress", "resolved", "closed"].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`flex-1 py-1.5 px-2.5 text-xs font-medium rounded-lg capitalize transition-colors whitespace-nowrap cursor-pointer ${
                  filterStatus === st
                    ? "bg-indigo-600 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {st.replace("_", " ")}
              </button>
            ))}
          </div>

          {loading && tickets.length === 0 ? (
            <div className="p-10 text-center bg-[#0F1624] border border-slate-800 rounded-xl text-sm text-slate-400">
              Loading your tickets...
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="p-10 bg-[#0F1624] border border-slate-800 rounded-xl text-center space-y-3">
              <HelpCircle className="w-9 h-9 text-slate-500 mx-auto" />
              <h3 className="text-base font-display font-semibold text-slate-200">
                No support tickets found
              </h3>
              <p className="text-xs text-slate-400 max-w-xs mx-auto">
                {filterStatus === "all"
                  ? "Have questions about your server or billing? Open a ticket to reach our team."
                  : `No tickets match the "${filterStatus.replace("_", " ")}" filter.`}
              </p>
              {filterStatus === "all" && (
                <button
                  type="button"
                  onClick={() => setShowCreateModal(true)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold cursor-pointer"
                >
                  Open First Ticket
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredTickets.map((ticket) => {
                const isSelected = selectedTicketId === ticket.id;
                const messages = Array.isArray(ticket.messages) ? ticket.messages : [];
                const lastMessage = messages[messages.length - 1];
                const hasAdminResponse = messages.some((m) => m.senderRole === "admin");

                return (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => selectTicket(ticket.id)}
                    className={`w-full p-4 rounded-xl border transition-colors cursor-pointer text-left ${
                      isSelected
                        ? "bg-[#151F32] border-indigo-500/60"
                        : "bg-[#0F1624] hover:bg-[#151F32]/60 border-slate-800 hover:border-slate-700"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        #{ticket.id.slice(-6)} · <span className="capitalize">{ticket.category}</span>
                      </span>
                      <div className="flex items-center gap-2.5">
                        {renderPriorityLabel(ticket.priority)}
                        <span className="text-slate-700" aria-hidden="true">·</span>
                        {renderStatusLabel(ticket.status)}
                      </div>
                    </div>

                    <h4 className="text-sm font-semibold text-slate-100 truncate mb-1">
                      {ticket.subject}
                    </h4>

                    {lastMessage && (
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-2">
                        <span className="text-slate-300 font-medium">
                          {lastMessage.senderRole === "admin" ? "Admin: " : "You: "}
                        </span>
                        {lastMessage.message}
                      </p>
                    )}

                    <div className="flex items-center justify-between text-xs text-slate-500 pt-2 border-t border-slate-800/70">
                      <span className="font-mono tabular-nums">
                        {new Date(ticket.updatedAt).toLocaleDateString()}
                      </span>
                      <div className="flex items-center gap-3">
                        {hasAdminResponse && (
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-medium">
                            <Shield className="w-3 h-3" /> Replied
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <MessageSquare className="w-3 h-3" /> {messages.length}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Conversation Thread */}
        <div className={`lg:col-span-7 ${!selectedTicket ? "hidden lg:flex" : "block"}`}>
          {selectedTicket ? (
            <div className="bg-[#0F1624] border border-slate-800 rounded-xl flex flex-col h-[640px] w-full overflow-hidden">
              {/* Thread Header */}
              <div className="p-4 sm:p-5 border-b border-slate-800 bg-[#0B101B] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => selectTicket(null)}
                    className="lg:hidden p-1.5 rounded-lg bg-[#151F32] text-slate-300 hover:text-white"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-400 mb-0.5">
                      <span className="font-mono tabular-nums">#{selectedTicket.id}</span>
                      <span>·</span>
                      <span className="capitalize">{selectedTicket.category}</span>
                      <span>·</span>
                      {renderPriorityLabel(selectedTicket.priority)}
                    </div>
                    <h2 className="text-base sm:text-lg font-display font-bold text-slate-100 truncate">
                      {selectedTicket.subject}
                    </h2>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  {renderStatusLabel(selectedTicket.status)}
                  {selectedTicket.status !== "closed" && (
                    <button
                      type="button"
                      onClick={() => setCloseTargetId(selectedTicket.id)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-rose-300 bg-[#151F32] hover:bg-rose-500/10 border border-slate-700 hover:border-rose-500/30 rounded-lg transition-colors cursor-pointer"
                    >
                      Close Ticket
                    </button>
                  )}
                </div>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#070A11]/50">
                {(Array.isArray(selectedTicket.messages) ? selectedTicket.messages : []).map((msg, idx) => {
                  const isAdmin = msg.senderRole === "admin";
                  return (
                    <div
                      key={msg.id || idx}
                      className={`flex gap-3 max-w-[88%] ${isAdmin ? "mr-auto" : "ml-auto flex-row-reverse"}`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border ${
                          isAdmin
                            ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                            : "bg-indigo-600 text-white border-indigo-500"
                        }`}
                      >
                        {isAdmin ? <Shield className="w-4 h-4" /> : <User className="w-4 h-4" />}
                      </div>

                      <div className="space-y-1">
                        <div className={`flex items-center gap-2 text-xs ${isAdmin ? "justify-start" : "justify-end"}`}>
                          <span className={`font-semibold ${isAdmin ? "text-amber-400" : "text-indigo-400"}`}>
                            {isAdmin ? `Admin (${msg.senderName})` : msg.senderName || "You"}
                          </span>
                          <span className="text-[11px] font-mono tabular-nums text-slate-500">
                            {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>

                        <div
                          className={`p-3.5 rounded-xl text-sm leading-relaxed ${
                            isAdmin
                              ? "bg-[#0F1624] border border-slate-800 text-slate-200"
                              : "bg-indigo-600 text-white"
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.message}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Reply Input */}
              {selectedTicket.status === "closed" ? (
                <div className="p-4 bg-[#0B101B] border-t border-slate-800 text-center text-xs text-slate-500">
                  This ticket is closed. Open a new ticket if you need further assistance.
                </div>
              ) : (
                <form onSubmit={handleSendReply} className="p-4 bg-[#0B101B] border-t border-slate-800 space-y-2">
                  {replyError && (
                    <div className="text-xs text-rose-400 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {replyError}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <textarea
                      rows={2}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Type your reply..."
                      className="flex-1 bg-[#070A11] border border-slate-800 focus:border-indigo-500 rounded-lg p-3 text-sm text-slate-100 placeholder-slate-500 resize-none outline-none"
                    />
                    <button
                      type="submit"
                      disabled={replying || !replyText.trim()}
                      className="px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-lg font-semibold text-sm transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      {replying ? (
                        <RefreshCw className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <Send className="w-4 h-4" />
                          <span className="hidden sm:inline">Reply</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          ) : isRequestedTicketForbiddenOrMissing ? (
            <div className="w-full h-[640px] bg-[#0F1624] border border-rose-500/25 rounded-xl flex flex-col items-center justify-center p-8 text-center">
              <ShieldAlert className="w-10 h-10 text-rose-400 mb-3" />
              <h3 className="text-lg font-display font-bold text-slate-100 mb-2">Ticket Inaccessible</h3>
              <p className="text-sm text-slate-400 max-w-md mb-6">
                This support ticket does not exist or you do not have permission to view it.
              </p>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => selectTicket(null)}
                  className="px-4 py-2 bg-[#151F32] hover:bg-slate-800 text-slate-200 text-xs font-semibold rounded-lg"
                >
                  Clear Selection
                </button>
                <button
                  type="button"
                  onClick={() => {
                    selectTicket(null);
                    setShowCreateModal(true);
                  }}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg"
                >
                  Open New Ticket
                </button>
              </div>
            </div>
          ) : (
            <div className="w-full h-[640px] bg-[#0F1624] border border-slate-800 rounded-xl flex flex-col items-center justify-center p-8 text-center">
              <LifeBuoy className="w-10 h-10 text-indigo-400 mb-3" />
              <h3 className="text-lg font-display font-bold text-slate-100 mb-2">
                Select a ticket to view messages
              </h3>
              <p className="text-sm text-slate-400 max-w-md mb-6">
                Choose an inquiry from the list on the left or open a new support ticket.
              </p>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Create New Ticket
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Create Ticket Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              className="w-full max-w-xl bg-[#0F1624] border border-slate-800 rounded-2xl shadow-2xl overflow-hidden"
            >
              <div className="p-5 border-b border-slate-800 bg-[#0B101B] flex items-center justify-between">
                <div>
                  <h3 className="text-base font-display font-bold text-slate-100">Create Support Ticket</h3>
                  <p className="text-xs text-slate-400">Send a request directly to the engineering team.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-[#151F32]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateTicket} className="p-5 space-y-4">
                {createError && (
                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/25 text-xs text-rose-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                    <span>{createError}</span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Subject *</label>
                  <input
                    type="text"
                    required
                    value={newSubject}
                    onChange={(e) => setNewSubject(e.target.value)}
                    placeholder="e.g. Assistance configuring VPS firewall"
                    className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">Category</label>
                    <select
                      value={newCategory}
                      onChange={(e: any) => setNewCategory(e.target.value)}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="technical">Technical Support</option>
                      <option value="billing">Billing &amp; Invoices</option>
                      <option value="sales">Pre-Sales &amp; Custom Plans</option>
                      <option value="general">General Inquiry</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">Priority</label>
                    <select
                      value={newPriority}
                      onChange={(e: any) => setNewPriority(e.target.value)}
                      className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="low">Low Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="high">High Priority</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">Message *</label>
                  <textarea
                    rows={4}
                    required
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    placeholder="Describe your request or issue in detail..."
                    className="w-full bg-[#070A11] border border-slate-800 rounded-lg px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 resize-none"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white rounded-lg hover:bg-[#151F32]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-2 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send className="w-3.5 h-3.5" />
                        Submit Ticket
                      </>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={!!closeTargetId}
        title="Close support ticket?"
        description="Once closed, you will not be able to add new replies to this conversation thread."
        confirmLabel="Close Ticket"
        loading={closingTicket}
        onConfirm={confirmCloseTicket}
        onCancel={() => setCloseTargetId(null)}
      />
    </div>
  );
}
