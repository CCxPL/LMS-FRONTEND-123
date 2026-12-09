import { useEffect, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import Sidebar from '../components/common/Sidebar';
import Navbar from '../components/common/Navbar';
import type { SidebarItem } from '../types/common.types';

const desktopQuery = '(min-width: 1024px)';
export default function PortalLayout({ items, children }: { items: SidebarItem[]; children: ReactNode }) {
  const location = useLocation();
  const [desktop, setDesktop] = useState(() => window.matchMedia(desktopQuery).matches);
  const [expanded, setExpanded] = useState(true);
  const [drawer, setDrawer] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(desktopQuery);
    const change = () => { setDesktop(media.matches); setDrawer(false); };
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  useEffect(() => { setDrawer(false); }, [location.pathname]);
  useEffect(() => {
    if (desktop || !drawer) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = old; };
  }, [desktop, drawer]);
  const isOpen = desktop ? expanded : drawer;
  const toggle = () => desktop ? setExpanded(v => !v) : setDrawer(v => !v);
  return <div className="ch-portal min-h-screen bg-gray-50">
    <Sidebar items={items} isOpen={isOpen} isDesktop={desktop} onToggle={toggle} onNavigate={() => setDrawer(false)} />
    <div inert={!desktop && drawer}>
      <Navbar onMenuToggle={toggle} isSidebarOpen={isOpen} />
      <main id="main-content" className={`ch-main pt-16 min-h-screen transition-[margin] duration-300 ${expanded ? 'lg:ml-64' : 'lg:ml-20'}`}>
        <div className="ch-content p-3 sm:p-4 lg:p-6 min-w-0">{children}</div>
      </main>
    </div>
  </div>;
}
