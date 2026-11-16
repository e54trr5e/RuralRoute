
import { useEffect, useState } from "react";
import { MessageSquare, Send, RefreshCw, ArrowLeft, UserRound } from "lucide-react";
import API from "../../utils/api";

export default function WarehouseMessages() {
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);

  const loadConversations = async () => {
    setLoading(true);
    try {
      const response = await API.get("/messages");
      setConversations(response.data?.conversations || []);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to load conversations.");
    } finally {
      setLoading(false);
    }
  };

  const openConversation = async (conversation) => {
    setSelected(conversation);
    setLoadingMessages(true);
    try {
      const response = await API.get(`/messages/${conversation._id}`);
      setMessages(response.data?.messages || []);
      await loadConversations();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to load messages.");
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => { loadConversations(); }, []);

  const sendReply = async (e) => {
    e.preventDefault();
    if (!text.trim() || !selected) return;

    setSending(true);
    try {
      await API.post(`/messages/${selected._id}`, { text: text.trim() });
      setText("");
      const response = await API.get(`/messages/${selected._id}`);
      setMessages(response.data?.messages || []);
      await loadConversations();
    } catch (err) {
      alert(err.response?.data?.message || "Message could not be sent.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0C0B] text-white p-6 lg:p-8">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-7">
        <div>
          <p className="text-sm text-gray-500 mb-1">Warehouse / Communication</p>
          <h1 className="text-3xl font-semibold">Messages</h1>
          <p className="text-gray-500 mt-2">Communicate with retailers about orders from your warehouse.</p>
        </div>
        <button onClick={loadConversations} className="p-3 rounded-xl bg-[#171817] border border-white/10">
          <RefreshCw size={18} />
        </button>
      </div>

      <div className="grid lg:grid-cols-[340px_1fr] gap-4 min-h-[620px]">
        <section className={`bg-[#171817] border border-white/5 rounded-2xl overflow-hidden ${selected ? "hidden lg:block" : ""}`}>
          <div className="p-5 border-b border-white/5">
            <h2 className="font-semibold">Conversations</h2>
            <p className="text-xs text-gray-500 mt-1">{conversations.length} conversations</p>
          </div>
          <div className="max-h-[650px] overflow-y-auto">
            {loading ? <p className="p-5 text-gray-500">Loading conversations...</p> :
              conversations.length === 0 ? <p className="p-5 text-gray-500">No conversations for your warehouse yet.</p> :
              conversations.map(c => (
                <button key={c._id} onClick={() => openConversation(c)}
                  className={`w-full text-left p-4 border-b border-white/5 hover:bg-white/[0.03] ${selected?._id === c._id ? "bg-white/[0.04] border-l-2 border-l-[#C6F135]" : ""}`}>
                  <div className="flex justify-between gap-2">
                    <p className="font-medium text-sm truncate">{c.subject}</p>
                    <span className={`text-[10px] ${c.status === "open" ? "text-[#C6F135]" : "text-gray-500"}`}>{c.status}</span>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">{c.customer?.name || "Retailer"}</p>
                  <p className="text-xs text-gray-500 mt-1 truncate">{c.lastMessagePreview}</p>
                  <p className="text-[10px] text-gray-600 mt-2">
                    {c.relatedOrder?.orderId ? `Order ${c.relatedOrder.orderId}` : "Order not linked"}
                  </p>
                </button>
              ))
            }
          </div>
        </section>

        <section className={`bg-[#171817] border border-white/5 rounded-2xl flex flex-col overflow-hidden ${!selected ? "hidden lg:flex" : ""}`}>
          {!selected ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-gray-500 p-8">
              <MessageSquare size={42} className="mb-4 text-[#C6F135]" />
              <h2 className="text-white font-medium">Select a conversation</h2>
              <p className="text-sm mt-2">Choose a conversation to view and reply.</p>
            </div>
          ) : (
            <>
              <div className="p-4 sm:p-5 border-b border-white/5 flex items-center gap-3">
                <button onClick={() => setSelected(null)} className="lg:hidden text-gray-400"><ArrowLeft /></button>
                <div className="w-10 h-10 rounded-xl bg-[#C6F135]/10 text-[#C6F135] flex items-center justify-center"><UserRound /></div>
                <div className="min-w-0">
                  <h2 className="font-semibold truncate">{selected.subject}</h2>
                  <p className="text-xs text-gray-500">{selected.customer?.name || "Retailer"} · {selected.relatedOrder?.orderId || "No linked order"}</p>
                </div>
                <span className="ml-auto text-xs text-gray-500">{selected.status}</span>
              </div>

              <div className="flex-1 p-4 sm:p-6 space-y-4 overflow-y-auto max-h-[520px]">
                {loadingMessages ? <p className="text-gray-500">Loading messages...</p> :
                  messages.length === 0 ? <p className="text-gray-500">No messages yet.</p> :
                  messages.map(m => {
                    const mine = m.sender?._id === JSON.parse(localStorage.getItem("user") || "{}")._id;
                    return (
                      <div key={m._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                        <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${mine ? "bg-[#C6F135] text-black" : "bg-[#0B0C0B] text-white"}`}>
                          <p className={`text-[11px] mb-1 ${mine ? "text-black/60" : "text-gray-500"}`}>{m.sender?.name || "User"} · {m.sender?.role || ""}</p>
                          <p className="text-sm whitespace-pre-wrap break-words">{m.text}</p>
                          <p className={`text-[10px] mt-2 ${mine ? "text-black/50" : "text-gray-600"}`}>{new Date(m.createdAt).toLocaleString()}</p>
                        </div>
                      </div>
                    );
                  })
                }
              </div>

              {selected.status === "open" ? (
                <form onSubmit={sendReply} className="p-4 border-t border-white/5 flex gap-2">
                  <input value={text} onChange={e => setText(e.target.value)} placeholder="Write your reply..."
                    className="flex-1 min-w-0 bg-[#0B0C0B] border border-white/10 rounded-xl px-4 py-3 outline-none focus:border-[#C6F135]" />
                  <button disabled={sending || !text.trim()} className="bg-[#C6F135] text-black rounded-xl px-4 disabled:opacity-50">
                    <Send size={18} />
                  </button>
                </form>
              ) : (
                <p className="p-4 border-t border-white/5 text-sm text-gray-500">This conversation is closed.</p>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
