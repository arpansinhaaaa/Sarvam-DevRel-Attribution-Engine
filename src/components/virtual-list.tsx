"use client";

import { useState, type ReactNode } from "react";

/**
 * Lightweight windowed list. Only the rows near the viewport are rendered,
 * which keeps long lists cheap on mobile without adding a dependency.
 */
export default function VirtualList<T>({
  items,
  itemHeight,
  height,
  overscan = 4,
  getKey,
  renderItem,
  className,
  ariaLabel,
}: {
  items: T[];
  itemHeight: number;
  height: number;
  overscan?: number;
  getKey: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => ReactNode;
  className?: string;
  ariaLabel?: string;
}) {
  const [scrollTop, setScrollTop] = useState(0);
  const totalHeight = items.length * itemHeight;
  const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const visibleCount = Math.ceil(height / itemHeight) + overscan * 2;
  const end = Math.min(items.length, start + visibleCount);
  const visible = items.slice(start, end);

  return (
    <div
      role="list"
      aria-label={ariaLabel}
      className={className}
      style={{ height, overflowY: "auto", position: "relative" }}
      onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
    >
      <div style={{ height: totalHeight, position: "relative" }}>
        {visible.map((item, offset) => {
          const index = start + offset;
          return (
            <div
              key={getKey(item, index)}
              role="listitem"
              style={{
                position: "absolute",
                top: index * itemHeight,
                left: 0,
                right: 0,
                height: itemHeight,
              }}
            >
              {renderItem(item, index)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
