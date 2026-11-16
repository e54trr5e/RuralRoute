
import { useEffect, useMemo, useState } from "react";
import {
  MessageSquare,
  Search,
  Send,
  RefreshCw,
  User,
  Clock,
  CheckCheck,
  Check,
  Plus,
  Inbox,
  ArrowLeft,
  X,
} from "lucide-react";
import API from "../../utils/api";

const formatTime = (date) => {
  if (!date) return "";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function CustomerMessages() {
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);

  const [search, setSearch] = useState("");
  const [reply, setReply] = useState("");

  const [subject, setSubject] = useState("");
  const [initialMessage, setInitialMessage] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const [loading, setLoading] = useState(true);
  const [threadLoading, setThreadLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [mobileThread, setMobileThread] = useState(false);

  const loadConversations = async () => {
    try {
      setError("");

      const response = await API.get("/messages");

      setConversations(response.data.conversations || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load your conversations."
      );
    } finally {
      setLoading(false);
    }
  };

  const openConversation = async (conversation) => {
    try {
      setSelected(conversation);
      setShowCreate(false);
      setMobileThread(true);
      setThreadLoading(true);
      setError("");

      const response = await API.get(`/messages/${conversation._id}`);

      setMessages(response.data.messages || []);

      await loadConversations();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load this conversation."
      );
    } finally {
      setThreadLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const filteredConversations = useMemo(() => {
    const term = search.toLowerCase().trim();

    if (!term) return conversations;

    return conversations.filter((conversation) =>
      conversation.subject?.toLowerCase().includes(term)
    );
  }, [conversations, search]);

  const handleCreateConversation = async (e) => {
    e.preventDefault();

    if (!subject.trim() || !initialMessage.trim() || creating) {
      return;
    }

    try {
      setCreating(true);
      setError("");

      const response = await API.post("/messages", {
        subject: subject.trim(),
        text: initialMessage.trim(),
      });

      const newConversation = response.data.conversation;

      setSubject("");
      setInitialMessage("");
      setShowCreate(false);

      await loadConversations();

      await openConversation(newConversation);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to create your conversation."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleSend = async (e) => {
    e.preventDefault();

    if (!reply.trim() || !selected || sending) return;

    try {
      setSending(true);
      setError("");

      await API.post(`/messages/${selected._id}`, {
        text: reply.trim(),
      });

      setReply("");

      // Fetch the thread again so sender information is populated.
      const response = await API.get(`/messages/${selected._id}`);

      setMessages(response.data.messages || []);

      await loadConversations();
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to send your message."
      );
    } finally {
      setSending(false);
    }
  };

  const startNewConversation = () => {
    setSelected(null);
    setMessages([]);
    setSubject("");
    setInitialMessage("");
    setError("");
    setShowCreate(true);
    setMobileThread(true);
  };

  return (
    <div className="min-h-full space-y-6 bg-[#0B0C0B] text-white">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#C6F135]/10 p-3">
            <MessageSquare className="h-6 w-6 text-[#C6F135]" />
          </div>

          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">
              Support Messages
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              Contact the RuralRoute support team.
            </p>
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={loadConversations}
            className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#171817] px-3 py-3 text-sm text-gray-300 transition hover:border-[#C6F135]/40 hover:text-[#C6F135]"
          >
            <RefreshCw className="h-4 w-4" />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={startNewConversation}
            className="flex items-center gap-2 rounded-xl bg-[#C6F135] px-4 py-3 text-sm font-semibold text-[#0B0C0B] transition hover:bg-[#d5ff48]"
          >
            <Plus className="h-4 w-4" />
            New message
          </button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-2xl border border-white/10 bg-[#171817] p-5">
          <p className="text-sm text-gray-400">
            Total conversations
          </p>
          <p className="mt-2 text-3xl font-bold">
            {conversations.length}
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#171817] p-5">
          <p className="text-sm text-gray-400">
            Open conversations
          </p>
          <p className="mt-2 text-3xl font-bold text-[#C6F135]">
            {conversations.filter((c) => c.status === "open").length}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Main layout */}
      <div className="grid min-h-[600px] grid-cols-1 overflow-hidden rounded-2xl border border-white/10 bg-[#121412] lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Conversation list */}
        <aside
          className={`border-r border-white/10 ${
            mobileThread ? "hidden lg:block" : "block"
          }`}
        >
          <div className="border-b border-white/10 p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">My conversations</h2>

              <span className="rounded-full bg-[#C6F135]/10 px-2.5 py-1 text-xs font-semibold text-[#C6F135]">
                {conversations.length}
              </span>
            </div>

            <div className="relative mt-4">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500" />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by subject..."
                className="w-full rounded-xl border border-white/10 bg-[#0B0C0B] py-3 pl-10 pr-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#C6F135]/50"
              />
            </div>
          </div>

          <div className="max-h-[650px] overflow-y-auto">
            {loading ? (
              <p className="p-6 text-center text-sm text-gray-500">
                Loading conversations...
              </p>
            ) : filteredConversations.length === 0 ? (
              <div className="px-5 py-12 text-center">
                <Inbox className="mx-auto h-9 w-9 text-gray-600" />

                <p className="mt-3 text-sm text-gray-400">
                  No conversations yet.
                </p>

                <button
                  onClick={startNewConversation}
                  className="mt-4 text-sm font-semibold text-[#C6F135] hover:underline"
                >
                  Contact support
                </button>
              </div>
            ) : (
              filteredConversations.map((conversation) => (
                <button
                  key={conversation._id}
                  onClick={() => openConversation(conversation)}
                  className={`w-full border-b border-white/5 p-4 text-left transition hover:bg-white/[0.04] ${
                    selected?._id === conversation._id
                      ? "border-l-2 border-l-[#C6F135] bg-[#C6F135]/[0.07]"
                      : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C6F135]/10 text-[#C6F135]">
                      <MessageSquare className="h-5 w-5" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold">
                          {conversation.subject}
                        </p>

                        <span className="shrink-0 text-[10px] text-gray-500">
                          {formatTime(conversation.lastMessageAt)}
                        </span>
                      </div>

                      <p className="mt-2 truncate text-xs text-gray-500">
                        {conversation.lastMessagePreview}
                      </p>

                      <span
                        className={`mt-2 inline-block rounded-full px-2 py-1 text-[10px] font-medium ${
                          conversation.status === "open"
                            ? "bg-[#C6F135]/10 text-[#C6F135]"
                            : "bg-gray-500/10 text-gray-400"
                        }`}
                      >
                        {conversation.status}
                      </span>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Chat / Create window */}
        <section
          className={`flex min-h-[600px] flex-col ${
            mobileThread ? "flex" : "hidden lg:flex"
          }`}
        >
          {showCreate ? (
            <>
              <div className="flex items-center gap-3 border-b border-white/10 p-5">
                <button
                  onClick={() => {
                    setShowCreate(false);
                    setMobileThread(false);
                  }}
                  className="rounded-lg p-2 text-gray-400 hover:bg-white/5 lg:hidden"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>

                <div>
                  <h2 className="font-semibold">New support request</h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Send a message to the RuralRoute admin team.
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleCreateConversation}
                className="flex flex-1 flex-col gap-5 p-5 sm:p-8"
              >
                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    Subject
                  </label>

                  <input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    maxLength={120}
                    required
                    placeholder="e.g. Help with my delivery"
                    className="w-full rounded-xl border border-white/10 bg-[#0B0C0B] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#C6F135]/50"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-medium text-gray-300">
                    Your message
                  </label>

                  <textarea
                    value={initialMessage}
                    onChange={(e) =>
                      setInitialMessage(e.target.value)
                    }
                    rows={7}
                    maxLength={3000}
                    required
                    placeholder="Describe how we can help you..."
                    className="w-full resize-y rounded-xl border border-white/10 bg-[#0B0C0B] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#C6F135]/50"
                  />

                  <p className="mt-2 text-right text-xs text-gray-600">
                    {initialMessage.length}/3000 characters
                  </p>
                </div>

                <div className="mt-auto flex justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowCreate(false);
                      setMobileThread(false);
                    }}
                    className="rounded-xl border border-white/10 px-5 py-3 text-sm text-gray-300 hover:bg-white/5"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={
                      !subject.trim() ||
                      !initialMessage.trim() ||
                      creating
                    }
                    className="flex items-center gap-2 rounded-xl bg-[#C6F135] px-5 py-3 text-sm font-semibold text-[#0B0C0B] transition hover:bg-[#d5ff48] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Send className="h-4 w-4" />
                    {creating ? "Sending..." : "Send request"}
                  </button>
                </div>
              </form>
            </>
          ) : !selected ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="rounded-2xl bg-[#C6F135]/10 p-5">
                <MessageSquare className="h-10 w-10 text-[#C6F135]" />
              </div>

              <h3 className="mt-5 text-lg font-semibold">
                How can we help?
              </h3>

              <p className="mt-2 max-w-sm text-sm text-gray-500">
                Start a conversation with our support team or select an
                existing conversation.
              </p>

              <button
                onClick={startNewConversation}
                className="mt-6 flex items-center gap-2 rounded-xl bg-[#C6F135] px-5 py-3 text-sm font-semibold text-[#0B0C0B] hover:bg-[#d5ff48]"
              >
                <Plus className="h-4 w-4" />
                New support request
              </button>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="flex items-center gap-3 border-b border-white/10 p-4 sm:p-5">
                <button
                  onClick={() => setMobileThread(false)}
                  className="rounded-lg p-2 text-gray-400 hover:bg-white/5 lg:hidden"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>

                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C6F135]/10 text-[#C6F135]">
                  <User className="h-5 w-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold">
                    RuralRoute Support
                  </h3>

                  <p className="mt-1 truncate text-xs text-gray-500">
                    {selected.subject}
                  </p>
                </div>

                <span
                  className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                    selected.status === "open"
                      ? "bg-[#C6F135]/10 text-[#C6F135]"
                      : "bg-gray-500/10 text-gray-400"
                  }`}
                >
                  {selected.status}
                </span>
              </div>

              {/* Messages */}
              <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-6">
                {threadLoading ? (
                  <p className="text-center text-sm text-gray-500">
                    Loading messages...
                  </p>
                ) : messages.length === 0 ? (
                  <p className="text-center text-sm text-gray-500">
                    No messages yet.
                  </p>
                ) : (
                  messages.map((message) => {
                    const isCustomer =
                      message.sender?.role === "retailer";

                    return (
                      <div
                        key={message._id}
                        className={`flex ${
                          isCustomer ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[70%] ${
                            isCustomer
                              ? "rounded-br-sm bg-[#C6F135] text-[#0B0C0B]"
                              : "rounded-bl-sm border border-white/10 bg-[#202220] text-white"
                          }`}
                        >
                          <p className="mb-1 text-[10px] font-semibold opacity-60">
                            {isCustomer ? "YOU" : "RURALROUTE SUPPORT"}
                          </p>

                          <p className="whitespace-pre-wrap break-words text-sm">
                            {message.text}
                          </p>

                          <div className="mt-2 flex items-center justify-end gap-1 text-[10px] opacity-60">
                            <Clock className="h-3 w-3" />
                            {formatTime(message.createdAt)}

                            {isCustomer &&
                              (message.isRead ? (
                                <CheckCheck className="ml-1 h-3 w-3" />
                              ) : (
                                <Check className="ml-1 h-3 w-3" />
                              ))}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Reply form */}
              {selected.status === "open" ? (
                <form
                  onSubmit={handleSend}
                  className="border-t border-white/10 p-4 sm:p-5"
                >
                  <div className="flex items-end gap-3">
                    <textarea
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      rows={2}
                      maxLength={3000}
                      placeholder="Write your message..."
                      className="max-h-32 min-h-12 flex-1 resize-y rounded-xl border border-white/10 bg-[#0B0C0B] p-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#C6F135]/50"
                    />

                    <button
                      type="submit"
                      disabled={!reply.trim() || sending || threadLoading}
                      className="flex h-12 items-center gap-2 rounded-xl bg-[#C6F135] px-4 font-semibold text-[#0B0C0B] transition hover:bg-[#d5ff48] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Send className="h-4 w-4" />
                      <span className="hidden sm:inline">
                        {sending ? "Sending..." : "Send"}
                      </span>
                    </button>
                  </div>

                  <p className="mt-2 text-right text-[10px] text-gray-600">
                    {reply.length}/3000 characters
                  </p>
                </form>
              ) : (
                <div className="border-t border-white/10 p-5 text-center text-sm text-gray-500">
                  <X className="mr-2 inline h-4 w-4" />
                  This conversation is closed. You cannot send new messages.
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
