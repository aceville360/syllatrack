import React from 'react';
import { CalendarDays } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAcademic } from '@/contexts/AcademicContext';

// Global term/week control. Every progress number in the app is measured against
// this selection, so it lives in the sidebar rather than on a single page.
const AcademicPeriodPicker = () => {
  const {
    term,
    week,
    totalWeeks,
    terms,
    setTerm,
    setWeek,
    expectedCoverage,
    hasCalendar,
  } = useAcademic();

  return (
    <div className="mx-4 mb-4 rounded-xl border border-border bg-background/70 p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          <CalendarDays className="w-3 h-3" />
          Academic period
        </span>
        <span className="text-[10px] font-medium tabular-nums text-muted-foreground">
          {expectedCoverage}% pace
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <Select value={term} onValueChange={setTerm}>
          <SelectTrigger className="h-8 bg-background text-xs">
            <SelectValue placeholder="Term" />
          </SelectTrigger>
          <SelectContent>
            {terms.map((entry) => (
              <SelectItem key={entry.name} value={entry.name} className="text-xs">
                {entry.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={String(week)} onValueChange={(value) => setWeek(Number(value))}>
          <SelectTrigger className="h-8 bg-background text-xs">
            <SelectValue placeholder="Week" />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: totalWeeks }, (_, index) => index + 1).map((value) => (
              <SelectItem key={value} value={String(value)} className="text-xs">
                Week {value}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!hasCalendar && (
        <p className="text-[10px] leading-snug text-muted-foreground">
          No calendar dates for this school yet, so a 13-week term is assumed.
        </p>
      )}
    </div>
  );
};

export default AcademicPeriodPicker;
