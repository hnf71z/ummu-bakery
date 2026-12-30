"use client";

import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { DayPicker } from "react-day-picker";
import { id } from "react-day-picker/locale";

/** Kalender berbahasa Indonesia, minggunya mulai hari Senin. Setiap tanggal 44 piksel supaya mudah ditekan. */
function Calendar({ className, classNames, ...props }: ComponentProps<typeof DayPicker>) {
  return (
    <DayPicker
      locale={id}
      weekStartsOn={1}
      className={cn("p-3.5", className)}
      labels={{ labelPrevious: () => "Bulan sebelumnya", labelNext: () => "Bulan berikutnya" }}
      classNames={{
        months: "relative",
        month: "grid gap-2",
        nav: "absolute inset-x-0 top-0 flex justify-between",
        button_previous: "grid size-11 place-items-center rounded-lg hover:bg-accent aria-disabled:text-icon-disabled",
        button_next: "grid size-11 place-items-center rounded-lg hover:bg-accent aria-disabled:text-icon-disabled",
        month_caption: "flex h-11 items-center justify-center",
        caption_label: "text-base font-semibold",
        month_grid: "border-collapse",
        weekdays: "",
        weekday: "h-7 w-11 text-[0.8125rem] font-semibold text-muted-foreground",
        day: "p-0 pt-0.5 text-center",
        day_button:
          "grid size-11 place-items-center rounded-lg text-[0.9375rem] font-medium hover:bg-accent disabled:text-muted-foreground disabled:line-through disabled:hover:bg-transparent",
        today: "[&>button]:font-bold [&>button]:text-accent-foreground [&>button]:underline [&>button]:underline-offset-4",
        selected: "[&>button]:bg-primary [&>button]:text-primary-foreground [&>button]:no-underline",
        range_start: "",
        range_middle: "[&>button]:rounded-none [&>button]:bg-accent! [&>button]:text-accent-foreground!",
        range_end: "",
        outside: "invisible",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? <ChevronLeftIcon className="size-4" /> : <ChevronRightIcon className="size-4" />,
      }}
      {...props}
    />
  );
}

export { Calendar };
