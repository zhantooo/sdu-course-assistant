"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useHasChatted } from "@/components/dashboard/use-has-chatted";
import { useStagedSections } from "@/components/dashboard/use-staged-sections";

export interface ChatMessage {
  role: "user" | "assistant";
  text: string;
}

/** A course the assistant named that the student can add straight to their plan. */
export interface CatalogCourse {
  code: string; // "CSS 342"
  title: string;
  credits: number;
  sectionIds: string[]; // add targets the first; any match counts as "in plan"
}

export const CHAT_SUGGESTIONS = [
  "What should I take this semester?",
  "Which prerequisites am I missing?",
  "How many credits until I graduate?",
];

const COURSE_CODE = /\b[A-Z]{2,4}\s?\d{3}\b/g;
const norm = (code: string) => code.replace(/\s+/g, "").toUpperCase();
const SYNC = "sdu:chat-sync";
const chatKey = (studentId: string) => `sdu:chat:${studentId}`;

export type AssistantChat = ReturnType<typeof useAssistantChat>;

/**
 * The AI course-assistant engine, shared by the floating widget and the full
 * `/assistant` page. The conversation is persisted per student in localStorage
 * (key `sdu:chat:<id>`) and kept in sync across every mounted instance and tab,
 * so the history survives reloads and both surfaces always show the same thread.
 */
export function useAssistantChat({
  studentId,
  termCode,
  active,
}: {
  studentId: string;
  termCode: string;
  /** Load the catalog (so named courses become addable) only while in view. */
  active: boolean;
}) {
  const key = chatKey(studentId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<Map<string, CatalogCourse>>(new Map());
  const [collapsed, setCollapsed] = useState<Set<number>>(new Set());

  const { stagedIds, setStagedIds } = useStagedSections(`sdu:plan:${studentId}:${termCode}`);
  const stagedSet = useMemo(() => new Set(stagedIds), [stagedIds]);
  const [, markChatted] = useHasChatted();

  const read = useCallback((): ChatMessage[] => {
    try {
      const raw = window.localStorage.getItem(key);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(
        (m): m is ChatMessage =>
          !!m &&
          typeof m === "object" &&
          ((m as ChatMessage).role === "user" || (m as ChatMessage).role === "assistant") &&
          typeof (m as ChatMessage).text === "string",
      );
    } catch {
      // Storage unavailable (private mode, blocked) — start with an empty thread.
      return [];
    }
  }, [key]);

  // Hydrate the saved conversation on mount / student change.
  useEffect(() => {
    setMessages(read());
    setHydrated(true);
  }, [read]);

  // Persist and broadcast on change.
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(messages));
      window.dispatchEvent(new CustomEvent(SYNC, { detail: key }));
    } catch {
      // Non-fatal: the chat still works for this session.
    }
  }, [messages, hydrated, key]);

  // Re-read when another instance (floating widget / full page / other tab) writes.
  useEffect(() => {
    const resync = () =>
      setMessages((prev) => {
        const next = read();
        const same =
          prev.length === next.length && prev.every((m, i) => m.role === next[i].role && m.text === next[i].text);
        return same ? prev : next;
      });
    const onCustom = (e: Event) => {
      if ((e as CustomEvent).detail === key) resync();
    };
    const onStorage = (e: StorageEvent) => {
      if (e.key === key) resync();
    };
    window.addEventListener(SYNC, onCustom);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(SYNC, onCustom);
      window.removeEventListener("storage", onStorage);
    };
  }, [read, key]);

  // Load the catalog once, while in view, so named courses become addable.
  useEffect(() => {
    if (!active || catalog.size > 0) return;
    let alive = true;
    (async () => {
      try {
        const res = await fetch("/api/courses");
        const data = await res.json().catch(() => ({}));
        if (!alive || !res.ok || !Array.isArray(data.results)) return;
        const map = new Map<string, CatalogCourse>();
        for (const c of data.results as Array<{
          code: string;
          title: string;
          credits: number;
          sections?: { id: string }[];
        }>) {
          const sectionIds = (c.sections ?? []).map((s) => s.id);
          if (sectionIds.length > 0) map.set(norm(c.code), { code: c.code, title: c.title, credits: c.credits, sectionIds });
        }
        setCatalog(map);
      } catch {
        // Catalog unavailable — the chat still works, just without add-cards.
      }
    })();
    return () => {
      alive = false;
    };
  }, [active, catalog.size]);

  /** Courses named in a reply that we can actually offer to add (deduped, in order). */
  const pickCourses = useCallback(
    (text: string): CatalogCourse[] => {
      if (catalog.size === 0) return [];
      const seen = new Set<string>();
      const out: CatalogCourse[] = [];
      for (const m of text.match(COURSE_CODE) ?? []) {
        const k = norm(m);
        const course = catalog.get(k);
        if (course && !seen.has(k)) {
          seen.add(k);
          out.push(course);
        }
      }
      return out;
    },
    [catalog],
  );

  const addCourse = useCallback(
    (course: CatalogCourse) => {
      const target = course.sectionIds[0];
      if (!target) return;
      setStagedIds((prev) => (prev.includes(target) ? prev : [...prev, target]));
    },
    [setStagedIds],
  );

  const toggleCollapsed = useCallback((index: number) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }, []);

  const newChat = useCallback(() => {
    setMessages([]);
    setCollapsed(new Set());
    setError(null);
    setInput("");
  }, []);

  const send = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || busy) return;
      setError(null);
      const next = [...messages, { role: "user" as const, text: trimmed }];
      setMessages(next);
      setInput("");
      setBusy(true);
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: next.slice(-12) }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setError(data?.error?.message ?? "The assistant is unavailable.");
        } else {
          setMessages((m) => [...m, { role: "assistant", text: data.reply as string }]);
          markChatted();
        }
      } catch {
        setError("Couldn't reach the assistant.");
      } finally {
        setBusy(false);
      }
    },
    [messages, busy, markChatted],
  );

  return {
    messages,
    hydrated,
    input,
    setInput,
    busy,
    error,
    catalog,
    collapsed,
    stagedSet,
    pickCourses,
    addCourse,
    toggleCollapsed,
    newChat,
    send,
  };
}
