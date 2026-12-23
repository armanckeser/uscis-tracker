import { ArrowDown, ArrowUp } from "lucide-react";
import type { Move } from "./bulletinCopy";

/** A cutoff's move: arrow and distance. `quiet` is for tables, where only the setbacks should stand out. */
export function MoveMark({ move, quiet = false }: { move: Move; quiet?: boolean }) {
  const Icon = move.direction === "up" ? ArrowUp : ArrowDown;
  return (
    <span className={`move ${move.direction === "down" ? "tone-warning" : quiet ? "tone-muted" : "tone-success"}`}>
      <Icon size={12} strokeWidth={2.5} aria-label={move.direction === "up" ? "forward" : "back"} />
      {move.text}
    </span>
  );
}
