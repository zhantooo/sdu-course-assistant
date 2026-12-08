"use client";

import { Bot, Check, ChevronDown, Loader2, Plus, Send, Sparkles } from "lucide-react";
import type { RefObject } from "react";
import { cn } from "@/lib/utils";
import { RichText } from "./rich-text";
import { CHAT_SUGGESTIONS, type AssistantChat } from "./use-chat";

/** Greeting + starter prompts shown when the conversation is empty. */
export function ChatEmptyState({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent-fg">
          <Bot className="size-3.5" aria-hidden />
        </span>
        <p className="rounded-2xl rounded-tl-sm bg-zinc-100 px-3.5 py-2 text-[13px] leading-relaxed text-zinc-700">
          Hi! Ask me about your degree progress, prerequisites, or what to take next — I&apos;ll suggest courses you can
          add to your plan in one tap.
        </p>
      </div>
      <p className="px-1 text-[11px] font-medium tracking-wide text-zinc-400 uppercase">Try asking</p>
      <div className="space-y-1.5">
        {CHAT_SUGGESTIONS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => onPick(s)}
            className="flex w-full items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 text-left text-[13px] text-zinc-700 transition-colors hover:border-accent/40 hover:bg-accent-soft/40"
          >
            <Sparkles className="size-3.5 shrink-0 text-accent/70" aria-hidden />
            {s}
          </button>
        ))}
      </div>
    </div>
  );
}

/** The message thread: user/assistant bubbles, "AI picks" add-cards, busy and error states. */
export function ChatThread({ chat }: { chat: AssistantChat }) {
  return (
    <>
      {chat.messages.map((m, i) => {
        if (m.role === "user") {
          return (
            <div key={i} className="flex flex-col items-end gap-2">
              <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-accent px-3.5 py-2 text-[13px] leading-relaxed whitespace-pre-wrap text-white">
                {m.text}
              </div>
            </div>
          );
        }
        const courses = chat.pickCourses(m.text);
        const isCollapsed = chat.collapsed.has(i);
        return (
          <div key={i} className="flex gap-2">
            <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-lg bg-accent-soft text-accent-fg">
              <Bot className="size-3.5" aria-hidden />
            </span>
            <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
              <div className="max-w-full rounded-2xl rounded-tl-sm bg-zinc-100 px-3.5 py-2 text-[13px] leading-relaxed text-zinc-800">
                <RichText text={m.text} />
              </div>

              {courses.length > 0 && (
                <div className="w-full overflow-hidden rounded-xl border border-zinc-200 bg-white sm:max-w-md">
                  <button
                    type="button"
                    onClick={() => chat.toggleCollapsed(i)}
                    aria-expanded={!isCollapsed}
                    className="flex w-full items-center gap-2 bg-accent-soft/40 px-3 py-2 text-left transition-colors hover:bg-accent-soft/60"
                  >
                    <Sparkles className="size-3.5 shrink-0 text-accent" aria-hidden />
                    <span className="text-[12px] font-medium text-zinc-700">AI picks · this semester</span>
                    <span className="tnum ml-auto rounded-full bg-white px-1.5 text-[10px] font-semibold text-zinc-500">
                      {courses.length}
                    </span>
                    <ChevronDown
                      className={cn("size-3.5 shrink-0 text-zinc-400 transition-transform", isCollapsed && "-rotate-90")}
                      aria-hidden
                    />
                  </button>

                  {!isCollapsed && (
                    <ul className="divide-y divide-zinc-100">
                      {courses.map((course) => {
                        const inPlan = course.sectionIds.some((id) => chat.stagedSet.has(id));
                        return (
                          <li key={course.code} className="flex items-center gap-2 px-3 py-2">
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="tnum font-mono text-[12px] font-semibold text-zinc-900">
                                  {course.code}
                                </span>
                                <span className="tnum text-[10px] text-zinc-400">{course.credits} ECTS</span>
                              </div>
                              <p className="truncate text-[11px] text-zinc-500">{course.title}</p>
                            </div>
                            <button
                              type="button"
                              onClick={() => chat.addCourse(course)}
                              disabled={inPlan}
                              title={inPlan ? `${course.code} is in your plan` : `Add ${course.code} to plan`}
                              aria-label={inPlan ? `${course.code} in plan` : `Add ${course.code} to plan`}
                              className={cn(
                                "grid size-7 shrink-0 place-items-center rounded-lg border transition-colors",
                                inPlan
                                  ? "border-transparent text-emerald-600"
                                  : "border-zinc-200 text-zinc-500 hover:border-accent/40 hover:text-accent",
                              )}
                            >
                              {inPlan ? <Check className="size-4" /> : <Plus className="size-4" />}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}

      {chat.busy && (
        <div className="flex justify-start">
          <div className="flex items-center gap-1.5 rounded-2xl bg-zinc-100 px-3.5 py-2.5 text-zinc-400">
            <Loader2 className="size-3.5 animate-spin" /> <span className="text-xs">Thinking…</span>
          </div>
        </div>
      )}

      {chat.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600">{chat.error}</p>}
    </>
  );
}

/** The input row. `send` reads `chat.input`; the view owns focus via `inputRef`. */
export function ChatComposer({
  chat,
  inputRef,
  autoFocus,
  placeholder = "Ask anything…",
  className,
}: {
  chat: AssistantChat;
  inputRef?: RefObject<HTMLInputElement | null>;
  autoFocus?: boolean;
  placeholder?: string;
  className?: string;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void chat.send(chat.input);
      }}
      className={cn("flex items-center gap-2", className)}
    >
      <input
        ref={inputRef}
        value={chat.input}
        autoFocus={autoFocus}
        onChange={(e) => chat.setInput(e.target.value)}
        placeholder={placeholder}
        className="h-9.5 min-w-0 flex-1 rounded-lg border border-zinc-200 px-3 text-sm outline-none placeholder:text-zinc-400 focus:border-accent"
      />
      <button
        type="submit"
        disabled={chat.busy || !chat.input.trim()}
        aria-label="Send"
        className="grid size-9.5 shrink-0 place-items-center rounded-lg bg-accent text-white transition-opacity hover:opacity-90 disabled:opacity-40"
      >
        <Send className="size-4" />
      </button>
    </form>
  );
}
