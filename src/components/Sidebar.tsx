import { LayoutDashboard, ShoppingBag, Users, ChevronRight } from 'lucide-react';

type View = 'dashboard' | 'orders' | 'customers';

interface Props {
  currentView: View;
  onNavigate: (view: View) => void;
}

const navItems: { view: View; label: string; Icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { view: 'dashboard', label: 'Dashboard',  Icon: LayoutDashboard },
  { view: 'orders',    label: 'Orders',     Icon: ShoppingBag },
  { view: 'customers', label: 'Customers',  Icon: Users },
];

export function Sidebar({ currentView, onNavigate }: Props) {
  return (
    <aside className="w-60 min-h-screen bg-white border-r border-gray-100 flex flex-col">
      <div className="px-6 py-5 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-rose-500 rounded-lg flex items-center justify-center">
            <span className="text-white text-sm font-bold">C</span>
          </div>
          <div>
            <p className="text-sm font-bold text-gray-900 leading-tight">CakeCraft</p>
            <p className="text-xs text-gray-400 leading-tight">Order Management</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-0.5">
        {navItems.map(({ view, label, Icon }) => {
          const active = currentView === view;
          return (
            <button
              key={view}
              onClick={() => onNavigate(view)}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-all group ${
                active
                  ? 'bg-rose-50 text-rose-600'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon size={16} className={active ? 'text-rose-500' : 'text-gray-400 group-hover:text-gray-600'} />
                {label}
              </span>
              {active && <ChevronRight size={14} className="text-rose-400" />}
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-gray-100">
        <p className="text-xs text-gray-400 text-center">v1.0.0</p>
      </div>
    </aside>
  );
}
