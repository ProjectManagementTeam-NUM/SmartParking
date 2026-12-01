import React from "react";
import type { ActivityEvent } from "../demo/store";

interface ActivityLogProps {
  events: ActivityEvent[];
}

export function ActivityLog({ events }: ActivityLogProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <div>
          <h3 className="text-base font-bold text-navy-900">Бодит цагийн үйл явдлын лог</h3>
          <p className="text-xs text-slate-500">Системийн сүүлийн 20 эвент ба мэдэгдлүүд</p>
        </div>
        <span className="flex shrink-0 whitespace-nowrap items-center gap-1.5 text-xs text-green-600 font-semibold">
          <span className="size-2 rounded-full bg-green-500 animate-pulse" />
          <span className="hidden sm:inline">Шууд дамжуулж байна</span>
          <span className="sm:hidden">Шууд</span>
        </span>
      </div>

      <div className="mt-4 space-y-3 max-h-80 overflow-y-auto pr-1">
        {events.length === 0 ? (
          <p className="text-center text-xs text-slate-400 py-8">Үйл явдал бүртгэгдээгүй байна</p>
        ) : (
          events.map((evt) => {
            const isSuccess = evt.severity === "success";
            const isError = evt.severity === "error";
            const isWarning = evt.severity === "warning";

            return (
              <div
                key={evt.id}
                className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs transition-colors hover:bg-slate-50"
              >
                {/* Status Dot / Icon */}
                <div
                  className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isSuccess
                      ? "bg-green-100 text-green-700"
                      : isError
                      ? "bg-red-100 text-red-700"
                      : isWarning
                      ? "bg-amber-100 text-amber-700"
                      : "bg-blue-100 text-blue-700"
                  }`}
                >
                  {isSuccess ? "✓" : isError ? "!" : isWarning ? "⚠" : "ℹ"}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-navy-900 truncate">{evt.title}</p>
                    <span className="shrink-0 text-[10px] text-slate-400 font-medium">
                      {evt.time}
                    </span>
                  </div>
                  <p className="mt-0.5 text-slate-600 line-clamp-2">{evt.description}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
