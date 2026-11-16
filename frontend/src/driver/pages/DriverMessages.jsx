
import { useEffect, useState } from "react";
import {
  MessageCircle,
  Send,
  Plus,
  ArrowLeft,
  RefreshCw,
  User,
  Package,
  AlertCircle,
} from "lucide-react";
import API from "../../utils/api";

const getConversations = (response) =>
  response?.data?.conversations ||
  response?.data?.data ||
  [];

const getMessages = (response) =>
  response?.data?.messages ||
  response?.data?.data ||
  [];

const formatTime = (date) => {
  if (!date) return "";

  return new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

export default function DriverMessages() {
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);

  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const [reply, setReply] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [subject, setSubject] = useState("");
  const [initialMessage, setInitialMessage] = useState("");
  const [relatedOrder, setRelatedOrder] = useState("");

  const loadConversations = async () => {
    try {
      setError("");
      const response = await API.get("/messages");
      const items = getConversations(response);

      setConversations(items);

      if (selected) {
        const updated = items.find(
          (item) => item._id === selected._id
        );

        if (updated) setSelected(updated);
      }
    } catch (err) {
      console.error("Load conversations error:", err);
      setError(
        err.response?.data?.message ||
        "Unable to load your conversations."
      );
    } finally {
      setLoading(false);
    }
  };

  const loadMessages = async (conversation) => {
    if (!conversation?._id) return;

    try {
      setMessagesLoading(true);
      setError("");

      const response = await API.get(`/messages/${conversation._id}`);

      setSelected(response.data?.conversation || conversation);
      setMessages(getMessages(response));
    } catch (err) {
      console.error("Load messages error:", err);
      setError(
        err.response?.data?.message ||
        "Unable to load messages."
      );
    } finally {
      setMessagesLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  const createNewConversation = async (event) => {
    event.preventDefault();

    if (!subject.trim() || !initialMessage.trim()) {
      setError("Please enter a subject and message.");
      return;
    }

    try {
      setSending(true);
      setError("");

      const payload = {
        subject: subject.trim(),
        text: initialMessage.trim(),
      };

      if (relatedOrder.trim()) {
        payload.relatedOrder = relatedOrder.trim();
      }

      const response = await API.post("/messages", payload);

      const newConversation = response.data?.conversation;

      setSubject("");
      setInitialMessage("");
      setRelatedOrder("");
      setShowNew(false);

      await loadConversations();

      if (newConversation?._id) {
        await loadMessages(newConversation);
      }
    } catch (err) {
      console.error("Create conversation error:", err);
      setError(
        err.response?.data?.message ||
        "Unable to create the conversation."
      );
    } finally {
      setSending(false);
    }
  };

  const sendReply = async (event) => {
    event.preventDefault();

    if (!reply.trim() || !selected?._id) return;

    try {
      setSending(true);
      setError("");

      await API.post(`/messages/${selected._id}`, {
        text: reply.trim(),
      });

      setReply("");
      await loadMessages(selected);
      await loadConversations();
    } catch (err) {
      console.error("Send message error:", err);
      setError(
        err.response?.data?.message ||
        "Unable to send your message."
      );
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <RefreshCw className="animate-spin text-[#c6f135]" size={28} />
      </div>
    );
  }

  return (
    <div className="space-y-6 text-white">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm text-gray-400">Driver workspace</p>
          <h1 className="mt-1 text-2xl font-semibold">Messages</h1>
          <p className="mt-2 text-sm text-gray-500">
            Communicate with your administrator and warehouse team.
          </p>
        </div>

        <button
          onClick={() => {
            setShowNew(true);
            setSelected(null);
            setMessages([]);
            setError("");
          }}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#c6f135] px-4 py-2.5 text-sm font-semibold text-black hover:bg-[#d5ff45]"
        >
          <Plus size={17} />
          New conversation
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-400">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="grid min-h-[570px] overflow-hidden rounded-2xl border border-white/[0.07] bg-[#171817] lg:grid-cols-[320px_1fr]">
        <aside
          className={`border-b border-white/[0.07] lg:border-b-0 lg:border-r ${
            selected && !showNew ? "hidden lg:block" : ""
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/[0.07] p-4">
            <div>
              <h2 className="font-semibold">Conversations</h2>
              <p className="mt-1 text-xs text-gray-500">
                {conversations.length} conversations
              </p>
            </div>

            <button
              onClick={loadConversations}
              className="rounded-lg p-2 text-gray-400 hover:bg-white/5 hover:text-white"
              title="Refresh conversations"
            >
              <RefreshCw size={16} />
            </button>
          </div>

          {conversations.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <MessageCircle
                className="mx-auto mb-3 text-gray-600"
                size={30}
              />
              <p className="text-sm text-gray-400">
                No conversations yet.
              </p>
              <p className="mt-1 text-xs text-gray-600">
                Start a new conversation when you need help.
              </p>
            </div>
          ) : (
            <div className="max-h-[600px] overflow-y-auto">
              {conversations.map((conversation) => (
                <button
                  key={conversation._id}
                  onClick={() => {
                    setShowNew(false);
                    loadMessages(conversation);
                  }}
                  className={`w-full border-b border-white/[0.05] p-4 text-left transition hover:bg-white/[0.04] ${
                    selected?._id === conversation._id
                      ? "bg-[#c6f135]/[0.06]"
                      : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="truncate text-sm font-medium text-white">
                      {conversation.subject}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-1 text-[10px] ${
                        conversation.status === "closed"
                          ? "bg-white/10 text-gray-400"
                          : "bg-emerald-500/10 text-emerald-400"
                      }`}
                    >
                      {conversation.status || "open"}
                    </span>
                  </div>

                  <p className="mt-2 line-clamp-2 text-xs text-gray-500">
                    {conversation.lastMessagePreview || "No messages"}
                  </p>

                  <p className="mt-2 text-[11px] text-gray-600">
                    {formatTime(conversation.lastMessageAt)}
                  </p>
                </button>
              ))}
            </div>
          )}
        </aside>

        <main
          className={`flex min-h-[570px] flex-col ${
            !selected && !showNew ? "hidden lg:flex" : ""
          }`}
        >
          {showNew ? (
            <>
              <div className="flex items-center gap-3 border-b border-white/[0.07] p-4">
                <button
                  onClick={() => setShowNew(false)}
                  className="rounded-lg p-2 text-gray-400 hover:bg-white/5 lg:hidden"
                >
                  <ArrowLeft size={18} />
                </button>
                <div>
                  <h2 className="font-semibold">New conversation</h2>
                  <p className="mt-1 text-xs text-gray-500">
                    Send a message to your support team.
                  </p>
                </div>
              </div>

              <form
                onSubmit={createNewConversation}
                className="flex flex-1 flex-col gap-5 p-5"
              >
                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Subject
                  </label>
                  <input
                    value={subject}
                    onChange={(event) => setSubject(event.target.value)}
                    maxLength={120}
                    placeholder="e.g. Delivery route assistance"
                    className="w-full rounded-xl border border-white/10 bg-[#101110] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#c6f135]/50"
                    required
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-gray-300">
                    Related order ID <span className="text-gray-600">(optional)</span>
                  </label>
                  <input
                    value={relatedOrder}
                    onChange={(event) => setRelatedOrder(event.target.value)}
                    placeholder="Paste the MongoDB order ID"
                    className="w-full rounded-xl border border-white/10 bg-[#101110] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#c6f135]/50"
                  />
                  <p className="mt-2 text-xs text-gray-600">
                    If supplied, the backend checks that the order belongs to one of your assigned shipments.
                  </p>
                </div>

                <div className="flex flex-1 flex-col">
                  <label className="mb-2 block text-sm text-gray-300">
                    Message
                  </label>
                  <textarea
                    value={initialMessage}
                    onChange={(event) =>
                      setInitialMessage(event.target.value)
                    }
                    maxLength={3000}
                    rows={7}
                    placeholder="Describe what you need help with..."
                    className="min-h-[160px] flex-1 resize-y rounded-xl border border-white/10 bg-[#101110] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#c6f135]/50"
                    required
                  />
                  <p className="mt-2 text-right text-xs text-gray-600">
                    {initialMessage.length}/3000
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={sending}
                  className="flex items-center justify-center gap-2 rounded-xl bg-[#c6f135] px-5 py-3 text-sm font-semibold text-black hover:bg-[#d5ff45] disabled:opacity-50"
                >
                  {sending ? (
                    <RefreshCw size={16} className="animate-spin" />
                  ) : (
                    <Send size={16} />
                  )}
                  Create conversation
                </button>
              </form>
            </>
          ) : selected ? (
            <>
              <div className="flex items-center gap-3 border-b border-white/[0.07] p-4">
                <button
                  onClick={() => setSelected(null)}
                  className="rounded-lg p-2 text-gray-400 hover:bg-white/5 lg:hidden"
                >
                  <ArrowLeft size={18} />
                </button>

                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#c6f135]/10">
                  <MessageCircle className="text-[#c6f135]" size={20} />
                </div>

                <div className="min-w-0">
                  <h2 className="truncate font-semibold">
                    {selected.subject}
                  </h2>
                  <p className="text-xs text-gray-500">
                    {selected.status === "closed"
                      ? "Conversation closed"
                      : "Support conversation"}
                  </p>
                </div>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
                {messagesLoading ? (
                  <div className="flex h-full items-center justify-center">
                    <RefreshCw
                      className="animate-spin text-[#c6f135]"
                      size={24}
                    />
                  </div>
                ) : messages.length === 0 ? (
                  <p className="py-12 text-center text-sm text-gray-500">
                    No messages in this conversation yet.
                  </p>
                ) : (
                  messages.map((message) => {
                    const senderId =
                      message.sender?._id || message.sender;

                    const isMine =
                      String(senderId) ===
                      String(
                        JSON.parse(localStorage.getItem("user") || "{}")._id ||
                        JSON.parse(localStorage.getItem("user") || "{}").id ||
                        ""
                      );

                    return (
                      <div
                        key={message._id}
                        className={`flex ${
                          isMine ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-3 sm:max-w-[75%] ${
                            isMine
                              ? "rounded-br-sm bg-[#c6f135] text-black"
                              : "rounded-bl-sm bg-[#242624] text-white"
                          }`}
                        >
                          <div className="mb-2 flex items-center gap-2 text-[11px] opacity-70">
                            <User size={12} />
                            {message.sender?.name ||
                              (isMine ? "You" : "Support team")}
                          </div>

                          <p className="whitespace-pre-wrap break-words text-sm">
                            {message.text}
                          </p>

                          <p className="mt-2 text-right text-[10px] opacity-60">
                            {formatTime(message.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <form
                onSubmit={sendReply}
                className="border-t border-white/[0.07] p-4"
              >
                {selected.status === "closed" ? (
                  <p className="rounded-xl bg-white/5 p-4 text-center text-sm text-gray-500">
                    This conversation is closed. You cannot send another reply.
                  </p>
                ) : (
                  <div className="flex items-end gap-3">
                    <textarea
                      value={reply}
                      onChange={(event) => setReply(event.target.value)}
                      maxLength={3000}
                      rows={2}
                      placeholder="Write your message..."
                      className="max-h-32 min-h-[48px] flex-1 resize-y rounded-xl border border-white/10 bg-[#101110] px-4 py-3 text-sm text-white outline-none placeholder:text-gray-600 focus:border-[#c6f135]/50"
                    />

                    <button
                      type="submit"
                      disabled={sending || !reply.trim()}
                      className="rounded-xl bg-[#c6f135] p-3 text-black hover:bg-[#d5ff45] disabled:cursor-not-allowed disabled:opacity-50"
                      title="Send message"
                    >
                      {sending ? (
                        <RefreshCw size={19} className="animate-spin" />
                      ) : (
                        <Send size={19} />
                      )}
                    </button>
                  </div>
                )}
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="rounded-2xl bg-[#c6f135]/10 p-5">
                <MessageCircle size={32} className="text-[#c6f135]" />
              </div>
              <h3 className="mt-5 font-semibold">Your support inbox</h3>
              <p className="mt-2 max-w-sm text-sm text-gray-500">
                Select a conversation to read messages, or create a new one to contact your support team.
              </p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
