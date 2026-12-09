import React, { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { X } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../context/ThemeContext';
import type { SidebarItem } from '../../types/common.types';

interface SidebarProps {
  items: SidebarItem[];
  isOpen: boolean;
  isDesktop: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ items, isOpen, isDesktop, onToggle, onNavigate }) => {
  const { user } = useAuth();
  const { theme } = useTheme();
  const panel = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const toggleRef = useRef(onToggle);
  toggleRef.current = onToggle;
  useEffect(() => {
    if (isDesktop || !isOpen) return;
    const prior = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); toggleRef.current(); }
      if (event.key !== 'Tab') return;
      const targets = Array.from(panel.current?.querySelectorAll<HTMLElement>('a[href],button:not([disabled])') || []);
      if (!targets.length) return;
      const first=targets[0], last=targets[targets.length-1];
      if (event.shiftKey && document.activeElement===first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement===last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown',keydown);
    return () => { document.removeEventListener('keydown',keydown); requestAnimationFrame(() => { const trigger=document.getElementById('portal-menu-toggle'); if(trigger?.isConnected)trigger.focus(); else if(prior?.isConnected)prior.focus(); }); };
  }, [isDesktop,isOpen]);
  if (!user) return null;
  const hidden = !isDesktop && !isOpen;
  const sidebarStyle: React.CSSProperties = { backgroundColor:theme.sidebarBg,color:theme.sidebarText,fontFamily:`'${theme.fontFamily}', sans-serif` };
  return <>
    {!isDesktop && isOpen && <div className="fixed inset-0 bg-black/50 z-40" aria-hidden="true" onClick={onToggle} />}
    <aside id="portal-sidebar" ref={panel} inert={hidden} aria-hidden={hidden || undefined}
      role={!isDesktop && isOpen ? 'dialog' : undefined} aria-modal={!isDesktop && isOpen ? true : undefined} aria-label="CourseHive navigation"
      className={`ch-sidebar fixed top-0 left-0 z-50 flex flex-col shadow-xl transition-[width,transform] duration-300 ${isDesktop ? (isOpen?'w-64':'w-20') : `w-64 ${isOpen?'translate-x-0':'-translate-x-full'}`}`}
      style={sidebarStyle}>
      <div className={`flex items-center shrink-0 gap-3 px-4 h-16 ${isOpen?'justify-between':'justify-center'}`} style={{borderBottom:`1px solid ${theme.sidebarText}33`}}>
        <div className="flex items-center min-w-0 gap-2"><img src="/coursehive.svg" alt="" className="w-9 h-9 shrink-0" />
          {isOpen && <span className="font-bold text-base truncate">CourseHive</span>}
        </div>
        {!isDesktop && <button ref={closeRef} type="button" aria-label="Close navigation" onClick={onToggle} className="p-2 rounded-lg hover:opacity-70"><X className="w-5 h-5" /></button>}
      </div>
      <nav aria-label="Main navigation" className="flex-1 min-h-0 p-3 space-y-1 overflow-y-auto overflow-x-hidden">
        {items.map(item => <NavLink key={item.path} to={item.path} onClick={onNavigate} aria-label={item.label} title={!isOpen?item.label:undefined}
          className={({isActive})=>`ch-nav-item flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium ${!isOpen?'justify-center':''} ${isActive?'sidebar-item-active':'sidebar-item-inactive'}`}
          style={({isActive})=>({backgroundColor:isActive?`${theme.sidebarText}22`:'transparent',color:theme.sidebarText,opacity:isActive?1:0.82})}>
          <span className="shrink-0">{item.icon}</span>{isOpen && <span className="min-w-0 break-words">{item.label}</span>}
        </NavLink>)}
      </nav>
      <div className={`p-4 shrink-0 flex items-center gap-3 ${!isOpen?'justify-center':''}`} style={{borderTop:`1px solid ${theme.sidebarText}33`}}>
        <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" aria-hidden="true" />
        {isOpen && <span className="text-xs uppercase tracking-wider">{user.role?.replace('-', ' ')}</span>}
      </div>
    </aside>
  </>;
};
export default Sidebar;
