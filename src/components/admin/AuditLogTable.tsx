import React from "react";

interface AuditLogTableProps {
  logs: any[];
}

export const AuditLogTable: React.FC<AuditLogTableProps> = ({ logs }) => {
  return (
    <div className="border rounded-xl bg-card p-4 overflow-x-auto">
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b text-muted-foreground">
            <th className="py-2.5 px-3 font-medium">Timestamp</th>
            <th className="py-2.5 px-3 font-medium">Actor</th>
            <th className="py-2.5 px-3 font-medium">Action</th>
            <th className="py-2.5 px-3 font-medium">Entity</th>
            <th className="py-2.5 px-3 font-medium">Metadata</th>
          </tr>
        </thead>
        <tbody className="divide-y font-mono">
          {logs.map((log) => (
            <tr key={log._id} className="hover:bg-muted/30 transition">
              <td className="py-2.5 px-3 text-muted-foreground whitespace-nowrap">
                {new Date(log.timestamp).toLocaleString()}
              </td>
              <td className="py-2.5 px-3 font-sans text-foreground">
                {log.actorId?.email || log.actorRole}
              </td>
              <td className="py-2.5 px-3">
                <span className="text-[10px] font-semibold bg-muted px-1.5 py-0.5 rounded text-foreground">
                  {log.action}
                </span>
              </td>
              <td className="py-2.5 px-3 text-muted-foreground">{log.targetEntity}</td>
              <td className="py-2.5 px-3 text-[11px] text-muted-foreground truncate max-w-xs font-mono">
                {JSON.stringify(log.metadata)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
