import { Children, ReactElement, ReactNode, cloneElement, isValidElement } from "react";

interface TableProps {
  headers: ReactNode[];
  children: ReactNode;
}

const rowBaseClasses =
  "group overflow-hidden rounded-2xl border border-white/5 bg-slate-900/60 text-white transition duration-200 hover:-translate-y-0.5 hover:border-brand/40 hover:shadow-lg hover:shadow-brand/30 even:bg-slate-900/40";

export const tableActionButtonBase =
  "rounded-full px-3 py-1 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:opacity-50";

const Table = ({ headers, children }: TableProps) => {
  const enhancedRows = Children.map(children, (child) => {
    if (!isValidElement(child)) return child;
    const existing = (child.props as { className?: string }).className ?? "";
    return cloneElement(child as ReactElement, {
      className: `${rowBaseClasses} ${existing}`.trim()
    });
  });

  return (
    <div className="rounded-2xl border border-white/10 bg-slate-900/30 p-4">
      <table className="min-w-full border-separate border-spacing-y-2 text-sm">
        <thead className="rounded-2xl bg-slate-900/60 text-left text-xs uppercase tracking-wider text-slate-400">
          <tr>
            {headers.map((header, index) => (
              <th
                key={index}
                className={`px-4 py-3 ${index === 0 ? "rounded-l-2xl" : ""} ${
                  index === headers.length - 1 ? "rounded-r-2xl text-center" : ""
                }`}
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-white">{enhancedRows}</tbody>
      </table>
    </div>
  );
};

export default Table;
