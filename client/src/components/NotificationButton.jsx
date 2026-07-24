import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";

/**
 * @param {Array<{ id?: string; title: string; message?: string; time?: string; unread?: boolean }>} [notifications]
 */
export default function NotificationButton({ notifications = [] }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const unreadCount = notifications.filter((n) => n.unread).length;

  useEffect(() => {
    if (!open) return;
    const onDoc = (e) => {
      if (!rootRef.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  return (
    <div className="relative shrink-0" ref={rootRef}>
      <button
        type="button"
        className="btn btn-ghost btn-circle relative"
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Notifications"
        onClick={() => setOpen((v) => !v)}
      >
        <Bell className="h-5 w-5 opacity-80" strokeWidth={2} />
        {unreadCount > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-error px-1 text-[10px] font-bold leading-none text-error-content">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          className="absolute right-0 top-full z-50 mt-2 w-80 rounded-box border border-base-300 bg-base-100 shadow-lg"
          role="menu"
        >
          <div className="border-b border-base-300 px-4 py-3">
            <div className="text-sm font-bold text-base-content">Notifications</div>
            {unreadCount > 0 ? (
              <div className="text-xs opacity-60">{unreadCount} unread</div>
            ) : null}
          </div>
          <ul className="max-h-72 overflow-y-auto py-1">
            {notifications.length === 0 ? (
              <li className="px-4 py-8 text-center text-sm text-base-content/50">
                No notifications yet
              </li>
            ) : (
              notifications.map((n) => (
                <li
                  key={n.id || `${n.title}-${n.time}`}
                  className={`border-b border-base-200 px-4 py-3 last:border-0 ${
                    n.unread ? "bg-primary/5" : ""
                  }`}
                >
                  <div className="text-sm font-semibold text-base-content">{n.title}</div>
                  {n.message ? (
                    <div className="mt-0.5 text-xs text-base-content/70">{n.message}</div>
                  ) : null}
                  {n.time ? (
                    <div className="mt-1 text-[11px] text-base-content/45">{n.time}</div>
                  ) : null}
                </li>
              ))
            )}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
