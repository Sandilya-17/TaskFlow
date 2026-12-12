import './SidebarLayout.css';
import { disconnectRealtime } from '../services/realtime';
import LiveStatus from './LiveStatus';
import { Repeat as AutomationIcon } from 'lucide-react';
import { Search } from 'lucide-react';
import { Bell, History } from 'lucide-react';
import { useEffect } from 'react';
import { workspaceApi } from '../services/workspaceApi';
import { Users, Home, Folder, Layout, User, LogOut, CalendarDays } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
export default function Sidebar() {
  const navigate = useNavigate();

  const [expanded, setExpanded] = useState(false);
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    async function refresh() {
      try {
        const result = await workspaceApi('/notifications/unread-count');
        setUnread(result.unread || 0);
      } catch {}
    }

    refresh();
    const timer = setInterval(refresh, 15000);
    window.addEventListener('tf-notifications', refresh);

    return () => {
      clearInterval(timer);
      window.removeEventListener('tf-notifications', refresh);
    };
  }, []);

  const [dark, setDark] = useState(() => localStorage.getItem('tf-theme') === 'dark');
  function theme() { const next = !dark; setDark(next); localStorage.setItem('tf-theme', next ? 'dark' : 'light'); document.documentElement.dataset.theme = next ? 'dark' : 'light'; }
  const links = [['Overview','/dashboard',Home],['Projects','/projects',Folder],['Kanban','/kanban',Layout],['Calendar','/calendar',CalendarDays],['Timeline','/gantt',Layout],['Analytics','/analytics',Layout],['Workload','/workload',Users],['Teams','/teams',Users],['Notifications','/notifications',Bell],['Activity','/activity',History],['Automation','/automation',AutomationIcon],['Profile','/profile',User]];
  return <nav className="sidebar" aria-label="Main navigation"><div className="tf-brand"><span>TF</span><div>TaskFlow<small>WORKSPACE</small></div><button type="button" className="tf-mobile-menu" aria-expanded={expanded} aria-controls="tf-navigation" onClick={() => setExpanded(v => !v)}>{expanded ? "Close" : "Menu"}</button></div><div id="tf-navigation" className={`sidebar-nav ${expanded ? "tf-nav-open" : ""}`}><small className="tf-label">WORKSPACE</small>
    <button className="tf-side-button"
      onClick={() => window.dispatchEvent(new Event('tf-search'))}>
      <Search size={18}/> Search
      <small style={{marginLeft:'auto'}}>⌘ K</small>
    </button>
    {links.map(([name,path,Icon]) => <NavLink key={path} to={path} onClick={() => setExpanded(false)}><Icon size={19}/>{name}
        {path === '/notifications' && unread > 0 && (
          <span style={{
            marginLeft:'auto',background:'#dc2626',
            color:'white',borderRadius:20,
            padding:'2px 7px',fontSize:11
          }}>{unread > 99 ? '99+' : unread}</span>
        )}</NavLink>)}</div><div className="sidebar-footer"><LiveStatus /><button className="tf-side-button" onClick={theme}>{dark ? '☀ Light mode' : '☾ Dark mode'}</button><button className="tf-side-button" onClick={()=>{localStorage.removeItem('token');disconnectRealtime();navigate('/login',{replace:true});}}><LogOut size={18}/> Sign out</button></div></nav>;
}
