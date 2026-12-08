"use client";

import { Bot, Maximize2, RotateCcw, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChatComposer, ChatEmptyState, ChatThread } from "./chat-ui";
import { useAssistantChat } from "./use-chat";

export function Assistant({ studentId, termCode }: { studentId: string; termCode: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const chat = useAssistantChat({ studentId, termCode, active: open });

  // Keep the newest message in view.
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [chat.messages, chat.busy]);

  // Focus the input on open; Escape closes the panel.
  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // The dedicated /assistant page already shows the full chat — hide the widget there.
  if (pathname?.startsWith("/assistant")) return null;

  return (
    <>
      <button
        type="button"
        data-no-print
        aria-label={open ? "Close assistant" : "Open assistant"}
        onClick={() => setOpen((v) => !v)}
        className="fixed right-5 bottom-5 z-50 grid size-13 place-items-center rounded-full bg-accent text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
      >
        {open ? <X className="size-5" /> : <Sparkles className="size-5" />}
      </button>

      {open && (
        <div
          data-no-print
          role="dialog"
          aria-label="Course assistant"
          className="fixed right-5 bottom-22 z-50 flex h-[min(560px,calc(100dvh-8rem))] w-[min(380px,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-lg animate-in slide-in-from-bottom-2 fade-in-0 duration-200"
        >
          <header className="flex items-center gap-2.5 border-b border-zinc-100 px-4 py-3">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent-fg">
              <Bot className="size-4" />
            </span>
            <div className="min-w-0 leading-tight">
              <p className="text-[13px] font-semibold text-zinc-900">Course Assistant</p>
              <p className="text-[11px] text-zinc-400">Grounded in your SDU record</p>
            </div>
            <div className="ml-auto flex items-center gap-0.5">
              <Link
                href="/assistant"
                onClick={() => setOpen(false)}
                title="Open full page"
                aria-label="Open the assistant in full page"
                className="grid size-7 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
              >
                <Maximize2 className="size-4" />
              </Link>
              {chat.messages.length > 0 && (
                <button
                  type="button"
                  onClick={chat.newChat}
                  title="New chat"
                  aria-label="Start a new chat"
                  className="grid size-7 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
                >
                  <RotateCcw className="size-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close"
                aria-label="Close assistant"
                className="grid size-7 place-items-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700"
              >
                <X className="size-4" />
              </button>
            </div>
          </header>

          <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 scrollbar-thin">
            {chat.messages.length === 0 ? <ChatEmptyState onPick={chat.send} /> : <ChatThread chat={chat} />}
          </div>

          <ChatComposer chat={chat} inputRef={inputRef} className="border-t border-zinc-100 p-3" />
        </div>
      )}
    </>
  );
}
