import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { format, addMonths, subMonths } from 'date-fns';

/**
 * Month navigation component with prev/next arrows.
 * Displays formatted month and year.
 *
 * @param {{ currentMonth: Date, onChange: (date: Date) => void }} props
 */
export default function MonthSelector({ currentMonth, onChange }) {
  const handlePrev = () => {
    onChange(subMonths(currentMonth, 1));
  };

  const handleNext = () => {
    onChange(addMonths(currentMonth, 1));
  };

  return (
    <div className="flex items-center gap-3">
      <button
        onClick={handlePrev}
        className="p-2 rounded-md hover:bg-muted transition-colors"
        aria-label="Previous month"
      >
        <ChevronLeft size={18} />
      </button>
      <span className="text-sm font-semibold text-foreground min-w-[140px] text-center">
        {format(currentMonth, 'MMMM yyyy')}
      </span>
      <button
        onClick={handleNext}
        className="p-2 rounded-md hover:bg-muted transition-colors"
        aria-label="Next month"
      >
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
