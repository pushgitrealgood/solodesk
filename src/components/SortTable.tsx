"use client";

import { useState, type ReactNode } from "react";

export type SortColumn = { label: string; right?: boolean; className?: string };
export type SortRow = { key: string; cells: ReactNode[]; sort: (string | number)[]; className?: string };

/** A plain table whose column headings sort it (click again to reverse). */
export function SortTable({ columns, rows, initial = 0, initialDir = "desc" }: { columns: SortColumn[]; rows: SortRow[]; initial?: number; initialDir?: "asc" | "desc" }) {
  const [col, setCol] = useState(initial);
  const [dir, setDir] = useState<"asc" | "desc">(initialDir);
  const sorted = [...rows].sort((a, b) => {
    const x = a.sort[col];
    const y = b.sort[col];
    const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "en-GB", { numeric: true });
    return dir === "asc" ? c : -c;
  });
  return (
    <div className="overflow-x-auto">
      <table className="tbl">
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={c.label} className={`${c.right ? "text-right" : ""} ${c.className ?? ""}`} aria-sort={col === i ? (dir === "asc" ? "ascending" : "descending") : undefined}>
                <button
                  type="button"
                  onClick={() => {
                    if (col === i) setDir(dir === "asc" ? "desc" : "asc");
                    else {
                      setCol(i);
                      setDir("asc");
                    }
                  }}
                  className={`inline-flex items-center gap-1 hover:text-ink ${col === i ? "text-ink" : ""}`}
                >
                  {c.label}
                  <span className={`text-[10px] ${col === i ? "" : "opacity-0"}`}>{dir === "asc" ? "▲" : "▼"}</span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r) => (
            <tr key={r.key} className={r.className}>
              {r.cells.map((cell, i) => (
                <td key={i} className={`${columns[i].right ? "text-right" : ""} ${columns[i].className ?? ""}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
