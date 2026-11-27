import { useState, useEffect, useCallback, FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  LifeBuoy,
  Clock,
  CheckCircle2,
  AlertCircle,
  Send,
  RefreshCw,
  Shield,
  User,
  ArrowLeft,
  RotateCcw,
  Lock,
  X,
} from "lucide-react";
import { fetchTickets, replyToTicket, updateTicketStatus } from "../../api";
import { SupportTicket, TicketPriority, TicketStatus } from "../../types";

export default function AdminTickets() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(
    searchParams.get("ticketId")
  );
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterPriority, setFilterPriority] = useState<string>("all");

  const [replyText, setReplyText] = useState("");
  const [replying, setReplying] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadTickets = useCallback(async (opts: { silent?: boolean } = {}) => {
    try {
      if (!opts.silent) {
        setLoading(true);
      }
      setActionError(null);
      const data = await fetchTickets();
      setTickets(data);
      const paramId = searchParams.get("ticketId");
      if (paramId && data.some((t) => t.id === paramId)) {
        setSelectedTicketId(paramId);
      }
    } catch (err: any) {
      console.error("Failed to load admin tickets:", err);
      if (!opts.silent) {
        setActionError(err.message || "Failed to load support tickets.");
      }
    } finally {
      if (!opts.silent) {
        setLoading(false);
      }
    }
  }, [searchParams]);

  useEffect(() => {
    loadTickets();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible") {
        loadTickets({ silent: true });
      }
    };

    window.addEventListener("focus", handleVisibilityOrFocus);
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);

    return () => {
      window.removeEventListener("focus", handleVisibilityOrFocus);
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
    };
  }, [loadTickets]);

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

  const handleAdminReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !replyText.trim()) return;

    try {
      setReplying(true);
      setReplyError(null);
      const updated = await replyToTicket(selectedTicket.id, replyText.trim());
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setReplyText("");
    } catch (err: any) {
      setReplyError(err.message || "Failed to send admin response.");
    } finally {
      setReplying(false);
    }
  };

  const handleStatusChange = async (ticketId: string, newStatus: TicketStatus) => {
    try {
      setUpdatingStatus(true);
      setActionError(null);
      const updated = await updateTicketStatus(ticketId, { status: newStatus });
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err: any) {
      setActionError(err.message || "Failed to update ticket status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handlePriorityChange = async (ticketId: string, newPriority: TicketPriority) => {
    try {
      setActionError(null);
      const updated = await updateTicketStatus(ticketId, { priority: newPriority });
      setTickets((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err: any) {
      setActionError(err.message || "Failed to update ticket priority.");
    }
  };

  const filteredTickets = tickets.filter((t) => {
    if (filterStatus !== "all" && t.status !== filterStatus) return false;
    if (filterPriority !== "all" && t.priority !== filterPriority) return false;
    return true;
  });

  const getStatusDisplay = (status: TicketStatus) => {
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
            <Clock className="w-3.5 h-3.5" /> In Progress
          </span>
        );
      case "resolved":
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
          </span>
        );
      case "closed":
      default:
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
            <Lock className="w-3.5 h-3.5" /> {status === "closed" ? "Closed" : String(status || "Open")}
          </span>
        );
    }
  };

  const getPriorityBadge = (priority: TicketPriority) => {
    switch (priority) {
      case "urgent":
        return (
          <span className="text-[11px] font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/25 px-2 py-0.5 rounded">
            Urgent
          </span>
        );
      case "high":
        return (
          <span className="text-[11px] font-semibold text-amber-400 bg-amber-500/10 border border-amber-500/25 px-2 py-0.5 rounded">
            High
          </span>
        );
      case "medium":
        return (
          <span className="text-[11px] font-semibold text-indigo-400 bg-indigo-500/10 border border-indigo-500/25 px-2 py-0.5 rounded">
            Medium
          </span>
        );
      case "low":
      default:
        return (
          <span className="text-[11px] font-semibold text-slate-400 bg-[#151F32] border border-slate-700 px-2 py-0.5 rounded">
            {priority === "low" ? "Low" : String(priority || "Medium")}
          </span>
        );
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800/80 pb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400 shrink-0">
            <LifeBuoy className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-display font-bold text-slate-100 tracking-tight">
              Support Management
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Triage, prioritize, and respond to customer support requests.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => loadTickets()}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0F1624] border border-slate-800 hover:border-slate-700 text-slate-300 hover:text-white text-xs font-semibold transition-colors self-start sm:self-auto cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin text-indigo-400" : ""}`} />
          Refresh Queue
        </button>
      </div>

      {actionError && (
        <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-slate-400 hover:text-white p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Stats Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-[#0F1624] border border-slate-800">
          <span className="text-xs text-slate-400 font-medium">Total Inquiries</span>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-slate-100 mt-1">
            {tickets.length}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-[#0F1624] border border-slate-800">
          <span className="text-xs text-sky-400 font-medium">Open & Waiting</span>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-sky-400 mt-1">
            {tickets.filter((t) => t.status === "open").length}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-[#0F1624] border border-slate-800">
          <span className="text-xs text-amber-400 font-medium">In Progress</span>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-amber-400 mt-1">
            {tickets.filter((t) => t.status === "in_progress").length}
          </div>
        </div>
        <div className="p-4 rounded-xl bg-[#0F1624] border border-slate-800">
          <span className="text-xs text-emerald-400 font-medium">Resolved</span>
          <div className="text-2xl font-display font-bold font-mono tabular-nums text-emerald-400 mt-1">
            {tickets.filter((t) => t.status === "resolved").length}
          </div>
        </div>
      </div>

      {/* Split Ticket Queue & Thread */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Queue */}
        <div className={`lg:col-span-5 space-y-3 ${selectedTicket ? "hidden lg:block" : "block"}`}>
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="flex-1 bg-[#0F1624] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="all">All Statuses</option>
              <option value="open">Open (Needs Reply)</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>

            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="flex-1 bg-[#0F1624] border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {loading && tickets.length === 0 ? (
            <div className="p-12 text-center bg-[#0F1624] border border-slate-800 rounded-xl">
              <RefreshCw className="w-5 h-5 animate-spin text-indigo-400 mx-auto mb-2" />
              <p className="text-xs text-slate-400">Loading support queue...</p>
            </div>
          ) : filteredTickets.length === 0 ? (
            <div className="p-12 text-center bg-[#0F1624] border border-slate-800 rounded-xl space-y-3">
              <LifeBuoy className="w-7 h-7 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400 font-medium">
                {tickets.length === 0
                  ? "No support tickets have been submitted yet."
                  : "No tickets match the selected filters."}
              </p>
              {(filterStatus !== "all" || filterPriority !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setFilterStatus("all");
                    setFilterPriority("all");
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#151F32] border border-slate-700 text-xs font-medium text-indigo-300 hover:text-white cursor-pointer"
                >
                  Reset Filters ({tickets.length} total)
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[620px] overflow-y-auto pr-1">
              {filteredTickets.map((ticket) => {
                const isSelected = selectedTicketId === ticket.id;
                const messages = Array.isArray(ticket.messages) ? ticket.messages : [];
                const lastMsg = messages[messages.length - 1];
                const needsReply =
                  lastMsg &&
                  lastMsg.senderRole === "user" &&
                  ticket.status !== "closed" &&
                  ticket.status !== "resolved";

                return (
                  <button
                    key={ticket.id}
                    type="button"
                    onClick={() => selectTicket(ticket.id)}
                    className={`w-full p-4 rounded-xl border transition-colors text-left cursor-pointer ${
                      isSelected
                        ? "bg-[#151F32] border-indigo-500/50"
                        : "bg-[#0F1624] hover:bg-[#151F32]/60 border-slate-800"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="text-xs font-mono text-slate-400 truncate">
                        {ticket.userName} ({ticket.userEmail})
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {getPriorityBadge(ticket.priority)}
                        {getStatusDisplay(ticket.status)}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h4 className="text-sm font-semibold text-slate-100 truncate">
                        {ticket.subject}
                      </h4>
                      {needsReply && (
                        <span className="text-[11px] font-semibold text-amber-400 shrink-0">
                          Awaiting Reply
                        </span>
                      )}
                    </div>

                    {lastMsg && (
                      <p className="text-xs text-slate-400 line-clamp-2 mb-2 leading-relaxed">
                        <span className="text-slate-500 font-medium">
                          {lastMsg.senderRole === "admin" ? "Admin: " : "User: "}
                        </span>
                        {lastMsg.message}
                      </p>
                    )}

                    <div className="flex items-center justify-between text-[11px] text-slate-500 border-t border-slate-800/70 pt-2">
                      <span className="capitalize">{ticket.category}</span>
                      <span className="font-mono tabular-nums">
                        {new Date(ticket.updatedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Conversation & Controls */}
        <div className={`lg:col-span-7 ${!selectedTicket ? "hidden lg:flex" : "block"}`}>
          {selectedTicket ? (
            <div className="bg-[#0F1624] border border-slate-800 rounded-xl flex flex-col h-[640px] w-full overflow-hidden">
              {/* Ticket Header */}
              <div className="p-4 border-b border-slate-800 bg-[#0B101B] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => selectTicket(null)}
                      className="lg:hidden p-1.5 rounded-lg bg-[#151F32] text-slate-300 hover:text-white"
                    >
                      <ArrowLeft className="w-4 h-4" />
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-0.5 text-xs">
                        <span className="font-mono text-slate-500">#{selectedTicket.id}</span>
                        <span className="font-medium text-slate-300 capitalize">
                          {selectedTicket.category}
                        </span>
                        <span className="text-indigo-400 font-medium truncate">
                          {selectedTicket.userName} ({selectedTicket.userEmail})
                        </span>
                      </div>
                      <h2 className="text-base font-display font-bold text-slate-100 truncate">
                        {selectedTicket.subject}
                      </h2>
                    </div>
                  </div>

                  <div>
                    {selectedTicket.status === "closed" ? (
                      <button
                        type="button"
                        disabled={updatingStatus}
                        onClick={() => handleStatusChange(selectedTicket.id, "open")}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/25 text-xs font-semibold disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reopen
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={updatingStatus}
                        onClick={() => handleStatusChange(selectedTicket.id, "closed")}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/25 text-xs font-semibold disabled:opacity-50"
                      >
                        <Lock className="w-3.5 h-3.5" />
                        Close Ticket
                      </button>
                    )}
                  </div>
                </div>

                {/* Status & Priority Toolbar */}
                <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-slate-800/80 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">Status:</span>
                    <select
                      disabled={updatingStatus}
                      value={selectedTicket.status}
                      onChange={(e: any) => handleStatusChange(selectedTicket.id, e.target.value)}
                      className="bg-[#070A11] border border-slate-800 text-slate-200 rounded-lg px-2.5 py-1 focus:outline-none focus:border-indigo-500 font-medium capitalize"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-slate-400">Priority:</span>
                    <select
                      value={selectedTicket.priority}
                      onChange={(e: any) => handlePriorityChange(selectedTicket.id, e.target.value)}
                      className="bg-[#070A11] border border-slate-800 text-slate-200 rounded-lg px-2.5 py-1 focus:outline-none focus:border-indigo-500 font-medium capitalize"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Messages Thread */}
              <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-4 bg-[#070A11]/50">
                {(Array.isArray(selectedTicket.messages) ? selectedTicket.messages : []).map((msg, idx) => {
                  const isAdmin = msg.senderRole === "admin";

                  return (
                    <div
                      key={msg.id || idx}
                      className={`flex gap-3 max-w-[88%] ${
                        isAdmin ? "ml-auto flex-row-reverse" : "mr-auto"
                      }`}
                    >
                      <div
                        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-bold border ${
                          isAdmin
                            ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
                            : "bg-indigo-600/25 text-indigo-300 border-indigo-500/35"
                        }`}
                      >
                        {isAdmin ? (
                          <Shield className="w-4 h-4 text-amber-400" />
                        ) : (
                          <User className="w-4 h-4" />
                        )}
                      </div>

                      <div className="space-y-1">
                        <div
                          className={`flex items-center gap-2 text-xs ${
                            isAdmin ? "justify-end" : "justify-start"
                          }`}
                        >
                          <span
                            className={`font-semibold ${
                              isAdmin ? "text-amber-400" : "text-indigo-400"
                            }`}
                          >
                            {isAdmin ? `Admin (${msg.senderName})` : msg.senderName}
                          </span>
                          <span className="text-[10px] font-mono tabular-nums text-slate-500">
                            {new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        <div
                          className={`p-3.5 rounded-xl text-sm leading-relaxed border ${
                            isAdmin
                              ? "bg-amber-500/10 border-amber-500/25 text-slate-100 rounded-tr-sm"
                              : "bg-[#0F1624] border-slate-800 text-slate-200 rounded-tl-sm"
                          }`}
                        >
                          <p className="whitespace-pre-wrap">{msg.message}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Admin Reply Input */}
              <form
                onSubmit={handleAdminReply}
                className="p-4 bg-[#0B101B] border-t border-slate-800 space-y-2"
              >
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
                    placeholder="Write official support response..."
                    className="flex-1 bg-[#070A11] border border-slate-800 focus:border-indigo-500 rounded-lg p-3 text-sm text-slate-100 placeholder-slate-500 resize-none outline-none"
                  />
                  <button
                    type="submit"
                    disabled={replying || !replyText.trim()}
                    className="px-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {replying ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        <span className="hidden sm:inline">Send</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="w-full h-[640px] bg-[#0F1624] border border-slate-800 rounded-xl flex flex-col items-center justify-center p-8 text-center">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center text-amber-400 mb-3">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="text-base font-display font-bold text-slate-100 mb-1">
                Select a Ticket from Queue
              </h3>
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                Choose any client inquiry on the left to review conversation history, update
                priority, or post an official response.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
