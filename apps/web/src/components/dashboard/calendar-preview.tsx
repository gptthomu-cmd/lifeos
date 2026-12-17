"use client";

import * as React from "react";
import { CalendarDays, Plus } from "lucide-react";
import { useAppState } from "@/components/providers/app-state-provider";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { SectionHeader } from "@/components/dashboard/section-header";
import { cn } from "@/lib/utils";

export function CalendarPreview() {
  const { events, openQuickCreate } = useAppState();
  const [days, setDays] = React.useState<
    { key: string; weekday: string; dayNum: string; isToday: boolean }[]
  >([]);

  React.useEffect(() => {
    const today = new Date();
    const list = Array.from({ length: 7 }, (_, idx) => {
      const d = new Date(today);
      d.setDate(today.getDate() + idx);
      return {
        key: d.toISOString().slice(0, 10),
        weekday: new Intl.DateTimeFormat("en-IN", { weekday: "short" }).format(d),
        dayNum: String(d.getDate()),
        isToday: idx === 0,
      };
    });
    setDays(list);
  }, []);

  return (
    <Card>
      <CardHeader>
        <div className="w-full">
          <SectionHeader
            title="Calendar Preview"
            subtitle="7-day horizon & scheduled blocks"
            icon={CalendarDays}
            href="/calendar"
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => openQuickCreate("event")}
              >
                <Plus className="h-3.5 w-3.5" />
                Add Event
              </Button>
            }
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-7 gap-1.5">
          {days.map((day) => (
            <div
              key={day.key}
              className={cn(
                "flex flex-col items-center rounded-lg border px-1.5 py-2 text-center",
                day.isToday
                  ? "border-accent-cyan/45 bg-accent-cyan/10 text-accent-cyan"
                  : "border-border-subtle bg-bg-secondary text-text-secondary"
              )}
            >
              <span className="text-[10px] uppercase">{day.weekday}</span>
              <span className="mt-0.5 text-sm font-semibold tabular-nums">
                {day.dayNum}
              </span>
            </div>
          ))}
        </div>

        {events.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="No scheduled events"
            description="Your agenda is clear. Add a prototype event or time block to preview today's schedule."
            actionLabel="Create Event"
            onAction={() => openQuickCreate("event")}
          />
        ) : (
          <ul className="space-y-2">
            {events.slice(0, 4).map((evt) => (
              <li
                key={evt.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-bg-secondary px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium text-text-primary">
                    {evt.title}
                  </p>
                  <p className="text-[11px] text-text-muted">
                    {evt.date} at {evt.time}
                  </p>
                </div>
                <Badge tone="teal">{evt.category}</Badge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
