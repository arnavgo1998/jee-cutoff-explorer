import { Link, useLocation } from 'react-router-dom';
import { useQueryStore } from '../../store/queryStore';

export function Header() {
  const { shortlist } = useQueryStore();
  const location = useLocation();

  const navItems = [
    { to: '/', label: 'Search' },
    { to: '/compare', label: 'Compare' },
    { to: '/shortlist', label: `Shortlist${shortlist.length > 0 ? ` (${shortlist.length})` : ''}` },
  ];

  return (
    <header className="border-b border-border bg-bg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-7 h-7 bg-accent rounded-lg flex items-center justify-center">
            <span className="text-white text-xs font-bold">JC</span>
          </div>
          <span className="font-semibold text-text">JEE Cutoffs</span>
          <span className="text-xs text-muted bg-surface px-2 py-0.5 rounded-full">Beta</span>
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          {navItems.map(item => (
            <Link
              key={item.to}
              to={item.to}
              className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${
                location.pathname === item.to
                  ? 'bg-accent/10 text-accent'
                  : 'text-muted hover:text-text hover:bg-surface'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <a
          href="https://github.com"
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-muted hover:text-text transition-colors"
        >
          Open Source
        </a>
      </div>
    </header>
  );
}
