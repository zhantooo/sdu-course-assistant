"use client";

import { AlertTriangle, ArrowRight, CheckCircle2, Sparkles } from "lucide-react";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { formatMeeting, MEETING_KIND_ABBR } from "@/lib/domain/time";
import type { Section } from "@/lib/domain/types";
import { cn } from "@/lib/utils";

export interface ClashDialogProps {
  open: boolean;
  /** The section the student picked, which overlaps the plan. */
  section: Section | null;
  /** The smart pick: an open, clash-free sibling section. */
  alternative: Section | null;
  /** Human-readable overlap, e.g. "Overlaps CS102 on Monday 10:00–10:50." */
  message: string;
  onSwitch: () => void;
  onKeep: () => void;
  /** Escape / backdrop — dismiss without adding anything. */
  onDismiss: () => void;
}

/** Compact list of a section's weekly meetings, e.g. "Mon 10:00–11:50 LEC". */
function Meetings({ section, tone }: { section: Section; tone: "clash" | "clear" }) {
  return (
    <div
      className={cn(
        "tnum mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 font-mono text-[11px]",
        tone === "clash" ? "text-zinc-500" : "text-zinc-600",
      )}
    >
      {section.meetings.map((m, i) => (
        <span key={i}>
          {formatMeeting(m)} <span className="text-zinc-400">{MEETING_KIND_ABBR[m.kind]}</span>
        </span>
      ))}
    </div>
  );
}

/**
 * Centered modal shown when a staged pick clashes with the plan and a better,
 * clash-free section of the same course exists. It previews both options side
 * by side — the overlap on the picked section, the clear week on the smart pick
 * — so the student can switch in one click or keep their original choice.
 */
export function ClashDialog({ open, section, alternative, message, onSwitch, onKeep, onDismiss }: ClashDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onDismiss();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onDismiss]);

  if (!open || !section || !alternative) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Time clash"
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
    >
      <button
        type="button"
        aria-hidden
        tabIndex={-1}
        onClick={onDismiss}
        className="absolute inset-0 cursor-default bg-zinc-900/30 backdrop-blur-[1px] animate-in fade-in-0 duration-150"
      />
      <div className="relative w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-5 shadow-lg animate-in zoom-in-95 fade-in-0 duration-150">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <AlertTriangle className="size-4" aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15px] font-semibold text-zinc-900">Time clash</h2>
            <p className="mt-0.5 text-[13px] leading-relaxed text-zinc-500">{message}</p>
          </div>
        </div>

        {/* Your pick — the clashing section */}
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50/40 px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold tracking-wide text-red-600 uppercase">Your pick</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-red-600">
              <AlertTriangle className="size-3" aria-hidden /> overlaps your plan
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs">
            <span className="tnum font-mono font-semibold text-zinc-800">
              {section.courseCode} §{section.sectionNumber}
            </span>
            <span className="truncate text-zinc-500">{section.instructorName}</span>
          </div>
          <Meetings section={section} tone="clash" />
        </div>

        <div className="my-1.5 flex items-center justify-center">
          <ArrowRight className="size-4 rotate-90 text-zinc-300" aria-hidden />
        </div>

        {/* Smart pick — the clash-free alternative (this is the "what it'd look like") */}
        <div className="rounded-xl border border-accent/30 border-l-4 border-l-accent bg-accent-soft px-3 py-2.5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold tracking-wide text-accent-fg uppercase">
              <Sparkles className="size-3.5 text-accent" aria-hidden /> Smart pick
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600">
              <CheckCircle2 className="size-3" aria-hidden /> no clash
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2 text-xs">
            <span className="tnum font-mono font-semibold text-zinc-800">
              {alternative.courseCode} §{alternative.sectionNumber}
            </span>
            <span className="truncate text-zinc-500">{alternative.instructorName}</span>
          </div>
          <Meetings section={alternative} tone="clear" />
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onKeep}>
            Keep §{section.sectionNumber}
          </Button>
          <Button variant="accent" size="sm" onClick={onSwitch} autoFocus>
            <Sparkles aria-hidden /> Switch to §{alternative.sectionNumber}
          </Button>
        </div>
      </div>
    </div>
  );
}
