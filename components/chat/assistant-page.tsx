"use client";

import { Bot, RotateCcw } from "lucide-react";
import { useEffect, useRef } from "react";
import { ChatComposer, ChatEmptyState, ChatThread } from "./chat-ui";
import { useAssistantChat } from "./use-chat";

/** The full-page course assistant: a roomy chat with saved history. */
export function AssistantPage({ studentId, termCode }: { studentId: string; termCode: string }) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const chat = useAssistantChat({ studentId, termCode, active: true });

  // Keep the newest message in view.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [chat.messages, chat.busy]);

  // Focus the input once the saved thread has hydrated.
  useEffect(() => {
    if (chat.hydrated) inputRef.current?.focus();
  }, [chat.hydrated]);

  return (
    <div className="mx-auto flex h-[calc(100dvh-8rem)] max-w-3xl flex-col">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent-fg">
          <Bot className="size-5" />
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <h1 className="text-lg font-semibold tracking-tight text-zinc-900">Course Assistant</h1>
          <p className="text-[13px] text-zinc-500">
            Grounded in your SDU record · your chat history is saved on this device.
          </p>
        </div>
        {chat.messages.length > 0 && (
          <button
            type="button"
            onClick={chat.newChat}
            className="flex items-center gap-1.5 rounded-lg border border-zinc-200 px-3 py-1.5 text-[13px] font-medium text-zinc-600 transition-colors hover:bg-zinc-50"
          >
            <RotateCcw className="size-3.5" /> New chat
          </button>
        )}
      </div>

      <div
        ref={scrollRef}
        className="min-h-0 flex-1 space-y-4 overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-5 scrollbar-thin"
      >
        {chat.messages.length === 0 ? <ChatEmptyState onPick={chat.send} /> : <ChatThread chat={chat} />}
      </div>

      <ChatComposer
        chat={chat}
        inputRef={inputRef}
        className="mt-3 rounded-2xl border border-zinc-200 bg-white p-2.5 shadow-xs"
      />
    </div>
  );
}
