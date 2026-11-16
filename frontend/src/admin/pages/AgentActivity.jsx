
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Bot,
  Truck,
  User,
  CheckCheck,
  Circle,
  RefreshCw,
  AlertCircle,
  Clock,
  Activity,
  MessageSquare,
} from "lucide-react";
import API from "../../utils/api";

const formatTime = (dateValue) => {
  if (!dateValue) return "Unknown time";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "Unknown time";

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getLogText = (log) => {
  if (log.errorMessage) {
    return `Execution failed: ${log.errorMessage}`;
  }

  const parts = [];

  if (log.task) {
    parts.push(`Task: ${log.task}`);
  }

  if (log.decision) {
    const decision =
      typeof log.decision === "string"
        ? log.decision
        : JSON.stringify(log.decision);

    parts.push(`Decision: ${decision}`);
  }

  if (log.output !== undefined && log.output !== null) {
    const output =
      typeof log.output === "string"
        ? log.output
        : JSON.stringify(log.output);

    parts.push(`Result: ${output}`);
  }

  return parts.join("\n\n") || "Agent execution recorded.";
};

const getStatusColor = (status) => {
  const value = String(status || "").toLowerCase();

  if (["success", "completed", "successful"].includes(value)) {
    return "text-[#c6f135] bg-[#c6f135]/10";
  }

  if (["failed", "error"].includes(value)) {
    return "text-red-400 bg-red-400/10";
  }

  return "text-blue-400 bg-blue-400/10";
};

const getAgentIcon = (name) => {
  const value = String(name || "").toLowerCase();

  if (value.includes("fleet") || value.includes("delivery")) {
    return Truck;
  }

  return Bot;
};

export default function Messages() {
  const [logs, setLogs] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const fetchMessages = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await API.get("/agents/logs?limit=50");

      const data =
        response.data?.data ||
        response.data?.logs ||
        [];

      setLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to load agent activity. Please check your backend connection."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Convert real agent logs into conversation groups.
  const chats = useMemo(() => {
    const groups = new Map();

    logs.forEach((log) => {
      const name =
        log.agentName ||
        log.agentType ||
        "AI Agent";

      if (!groups.has(name)) {
        groups.set(name, {
          id: name,
          name,
          role: "AI Agent",
          type: "agent",
          online: false,
          messages: [],
        });
      }

      groups.get(name).messages.push({
        id: log._id || `${name}-${log.createdAt}`,
        text: getLogText(log),
        status: log.status || "Unknown",
        time: log.createdAt || log.startedAt,
        executionTime: log.executionTimeMs,
        task: log.task,
      });
    });

    return Array.from(groups.values())
      .map((chat) => {
        const sortedMessages = [...chat.messages].sort(
          (a, b) =>
            new Date(a.time || 0) - new Date(b.time || 0)
        );

        const latest = sortedMessages[sortedMessages.length - 1];

        return {
          ...chat,
          messages: sortedMessages,
          preview: latest?.task || latest?.text || "No activity",
          time: latest?.time,
        };
      })
      .sort(
        (a, b) =>
          new Date(b.time || 0) - new Date(a.time || 0)
      );
  }, [logs]);

  const filteredChats = useMemo(() => {
    return chats.filter((chat) =>
      chat.name.toLowerCase().includes(search.toLowerCase())
    );
  }, [chats, search]);

  const activeChat = chats.find(
    (chat) => chat.id === selectedChat
  );

  const totalExecutions = logs.length;

  const successfulExecutions = logs.filter((log) =>
    ["success", "completed", "successful"].includes(
      String(log.status || "").toLowerCase()
    )
  ).length;

  const failedExecutions = logs.filter((log) =>
    ["failed", "error"].includes(
      String(log.status || "").toLowerCase()
    )
  ).length;

  const openChat = (id) => {
    setSelectedChat(id);
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="flex items-center gap-3 text-sm text-gray-400">
          <RefreshCw
            size={18}
            className="animate-spin text-[#c6f135]"
          />
          Loading agent activity...
        </div>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">
            Messages & Agent Activity
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Monitor recorded communication and execution activity from AI agents
          </p>
        </div>

        <button
          onClick={() => fetchMessages(true)}
          disabled={refreshing}
          className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#141614] px-3 py-2 text-xs text-gray-300 transition hover:border-[#c6f135]/40 hover:text-[#c6f135] disabled:opacity-50"
        >
          <RefreshCw
            size={14}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-300">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {/* Activity summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-white/[0.07] bg-[#141614] p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-[#c6f135]/10 p-2">
              <Activity size={18} className="text-[#c6f135]" />
            </div>
            <div>
              <p className="text-xs text-gray-500">
                Total Executions
              </p>
              <p className="mt-1 text-xl font-semibold text-white">
                {totalExecutions}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-[#141614] p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-[#c6f135]/10 p-2">
              <CheckCheck size={18} className="text-[#c6f135]" />
            </div>
            <div>
              <p className="text-xs text-gray-500">
                Successful
              </p>
              <p className="mt-1 text-xl font-semibold text-white">
                {successfulExecutions}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.07] bg-[#141614] p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-red-400/10 p-2">
              <AlertCircle size={18} className="text-red-400" />
            </div>
            <div>
              <p className="text-xs text-gray-500">
                Failed
              </p>
              <p className="mt-1 text-xl font-semibold text-white">
                {failedExecutions}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Messaging layout */}
      <div className="grid h-[680px] min-h-0 grid-cols-1 overflow-hidden rounded-xl border border-white/[0.07] bg-[#121412] lg:grid-cols-[340px_minmax(0,1fr)]">
        {/* Conversation sidebar */}
        <section
          className={`min-h-0 flex-col border-r border-white/[0.07] ${
            selectedChat ? "hidden lg:flex" : "flex"
          }`}
        >
          <div className="border-b border-white/[0.07] p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-white">
                Agent Conversations
              </h2>

              <span className="rounded-md bg-[#c6f135]/10 px-3 py-1.5 text-xs text-[#c6f135]">
                {chats.length} Agents
              </span>
            </div>

            <div className="relative mt-5">
              <Search
                size={17}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
              />

              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search agents..."
                className="w-full rounded-lg border border-white/10 bg-[#191b19] py-3 pl-10 pr-3 text-sm text-white outline-none transition focus:border-[#c6f135]"
              />
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {filteredChats.map((chat) => {
              const selected = selectedChat === chat.id;
              const Icon = getAgentIcon(chat.name);

              return (
                <button
                  key={chat.id}
                  onClick={() => openChat(chat.id)}
                  className={`flex w-full items-start gap-4 border-b border-white/[0.04] p-5 text-left transition ${
                    selected
                      ? "border-l-[3px] border-l-[#c6f135] bg-[#c6f135]/[0.07]"
                      : "hover:bg-white/[0.03]"
                  }`}
                >
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#242724]">
                    <Icon size={23} className="text-[#c6f135]" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2">
                      <p className="truncate text-sm font-semibold text-white">
                        {chat.name}
                      </p>

                      <span className="shrink-0 text-[10px] text-gray-500">
                        {formatTime(chat.time)}
                      </span>
                    </div>

                    <p className="mt-1.5 text-xs text-gray-500">
                      {chat.role}
                    </p>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-gray-400">
                        {chat.preview}
                      </p>

                      <span className="shrink-0 rounded-full bg-[#242724] px-2 py-1 text-[10px] text-gray-400">
                        {chat.messages.length}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}

            {filteredChats.length === 0 && (
              <p className="p-6 text-center text-sm text-gray-500">
                {chats.length
                  ? "No matching agents found."
                  : "No agent activity has been recorded yet."}
              </p>
            )}
          </div>
        </section>

        {/* Chat window */}
        {activeChat ? (
          <section className="flex min-h-0 min-w-0 flex-col">
            {/* Chat header */}
            <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-4">
              <div className="flex min-w-0 items-center gap-4">
                <button
                  onClick={() => setSelectedChat(null)}
                  className="text-sm text-gray-400 lg:hidden"
                >
                  Back
                </button>

                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#242724]">
                  <Bot size={23} className="text-[#c6f135]" />
                </div>

                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold text-white">
                    {activeChat.name}
                  </h2>

                  <p className="mt-1.5 flex items-center gap-2 text-xs text-gray-500">
                    <Circle
                      size={8}
                      fill="#c6f135"
                      color="#c6f135"
                    />
                    Recorded agent activity · Read only
                  </p>
                </div>
              </div>

              <span className="rounded-lg bg-[#c6f135]/10 px-3 py-2 text-[10px] text-[#c6f135]">
                {activeChat.messages.length} Logs
              </span>
            </div>

            {/* Messages */}
            <div className="flex-1 space-y-6 overflow-y-auto p-5 md:p-6">
              <div className="text-center">
                <span className="rounded-full bg-[#191b19] px-4 py-1.5 text-xs text-gray-500">
                  Execution History
                </span>
              </div>

              {activeChat.messages.map((msg) => (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-[95%] rounded-xl rounded-bl-sm border border-white/[0.07] bg-[#1b1e1b] p-4 text-gray-200 md:max-w-[85%]">
                    <div className="mb-3 flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md px-2 py-1 text-[10px] font-medium ${getStatusColor(
                          msg.status
                        )}`}
                      >
                        {msg.status}
                      </span>

                      {msg.executionTime !== undefined && (
                        <span className="flex items-center gap-1 text-[10px] text-gray-500">
                          <Clock size={11} />
                          {msg.executionTime} ms
                        </span>
                      )}
                    </div>

                    <p className="whitespace-pre-wrap break-words text-sm leading-6">
                      {msg.text}
                    </p>

                    <div className="mt-3 flex items-center justify-end gap-1 text-[10px] text-gray-500">
                      {formatTime(msg.time)}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Read-only footer */}
            <div className="border-t border-white/[0.07] p-4">
              <div className="flex items-center gap-3 rounded-lg border border-white/[0.07] bg-[#191b19] p-3">
                <MessageSquare
                  size={18}
                  className="shrink-0 text-gray-500"
                />
                <p className="text-xs text-gray-500">
                  Agent conversation history is read-only. Direct messaging
                  will be enabled after a persistent messaging API is added.
                </p>
              </div>
            </div>
          </section>
        ) : (
          <section className="hidden min-h-0 flex-col items-center justify-center gap-4 lg:flex">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#c6f135]/10">
              <User size={30} className="text-[#c6f135]" />
            </div>

            <h3 className="text-base font-semibold text-white">
              Select an agent
            </h3>

            <p className="max-w-xs text-center text-sm text-gray-500">
              Choose an AI agent to inspect its actual execution history.
            </p>
          </section>
        )}
      </div>

      {/* Footer information */}
      <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-[#171917] p-4">
        <Bot
          size={20}
          className="mt-0.5 shrink-0 text-[#c6f135]"
        />

        <div>
          <p className="text-sm font-medium text-white">
            Agent Activity Center
          </p>

          <p className="mt-1 text-xs leading-5 text-gray-500">
            This page currently displays real execution records from the
            backend. Driver messaging, attachments and two-way AI conversations
            require a separate messaging service.
          </p>
        </div>
      </div>
    </div>
  );
}
