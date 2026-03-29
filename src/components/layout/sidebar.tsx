import Link from "next/link";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: DashboardIcon },
  { href: "/projects/new", label: "New Project", icon: PlusIcon },
];

export function Sidebar() {
  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-deep-950 border-r border-deep-700/50 flex flex-col">
      <div className="p-6 border-b border-deep-700/50">
        <h1 className="text-lg font-serif font-bold text-slate-50 tracking-tight">
          Video Creator
        </h1>
        <p className="text-xs text-slate-400 mt-1">
          AI-Powered Video Generator
        </p>
      </div>

      <nav className="p-4 space-y-1">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-300
                       hover:bg-deep-700 hover:text-slate-50
                       cursor-pointer transition-all duration-200 ease-smooth"
          >
            <item.icon />
            <span>{item.label}</span>
          </Link>
        ))}
      </nav>
      <div className="border-t border-deep-700/50" id="sidebar-section-nav" />
      <div className="flex-1" />

      <div className="p-4 border-t border-deep-700/50">
        <p className="text-xs text-slate-500">Local Admin Tool &middot; MVP</p>
      </div>
    </aside>
  );
}

function DashboardIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
