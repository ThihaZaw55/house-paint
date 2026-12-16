// components/SidebarItem.tsx
import type { LucideIcon } from "lucide-react";

interface SidebarItemProps {
  icon: LucideIcon;
  label: string;
  open: boolean;
  badgeCount?: number;
}

export default function SidebarItem({
  icon: Icon,
  label,
  open,
  badgeCount,
}: SidebarItemProps) {
  return (
    <div
      className={`relative flex h-11 items-center rounded-xl ${
        open ? "gap-3 px-3" : "justify-center px-2"
      }`}
    >
      <div className="relative flex shrink-0 items-center justify-center">
        <Icon className="h-5 w-5" strokeWidth={1.8} />
        {/* Sidebar ပိတ်ထားချိန်မှာ ပေါ်မည့် Badge လေး */}
        {!open && badgeCount !== undefined && badgeCount > 0 && (
          <span className="absolute -right-3 -top-2 min-w-4 rounded-full bg-red-500 px-1 text-center text-[9px] font-bold leading-4 text-white ring-2 ring-white">
            {badgeCount > 99 ? "99+" : badgeCount}
          </span>
        )}
      </div>

      {open && (
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {label}
        </span>
      )}

      {/* Sidebar ဖွင့်ထားချိန်မှာ ပေါ်မည့် Badge လေး */}
      {open && badgeCount !== undefined && badgeCount > 0 && (
        <span className="min-w-5 rounded-full bg-red-500 px-1.5 text-center text-[10px] font-bold leading-5 text-white">
          {badgeCount > 99 ? "99+" : badgeCount}
        </span>
      )}
    </div>
  );
}