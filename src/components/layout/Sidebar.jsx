import React from 'react'
import { NavLink, Link } from 'react-router-dom'
import { PenTool, Database, Settings, ChevronLeft, ChevronRight, Zap, LayoutDashboard, ShieldCheck } from 'lucide-react'
import './Sidebar.css'

export function Sidebar({ isOpen, setIsOpen }) {
    return (
        <div className={`sidebar glass-panel ${isOpen ? 'open' : 'closed'}`}>
            <div className="sidebar-header">
                <Link to="/creator/select" className="logo-container">
                    <div className="logo-icon"><Zap size={24} /></div>
                    {isOpen && <h1 className="logo-text heading-gradient">Rae Media</h1>}
                </Link>
                <button className="toggle-btn" onClick={() => setIsOpen(!isOpen)}>
                    {isOpen ? <ChevronLeft size={20} /> : <ChevronRight size={20} />}
                </button>
            </div>

            <nav className="sidebar-nav">
                <div className="nav-section">
                    {isOpen && <span className="section-label">WORKSPACE</span>}
                    <NavLink to="/creator" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                        <PenTool size={20} />
                        {isOpen && <span>Content Creator</span>}
                    </NavLink>
                </div>

                <div className="nav-section">
                    {isOpen && <span className="section-label">ADMINISTRATION</span>}
                    <NavLink to="/control-panel" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                        <LayoutDashboard size={20} />
                        {isOpen && <span>Admin Control Panel</span>}
                    </NavLink>
                    <NavLink to="/admin" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                        <Database size={20} />
                        {isOpen && <span>Knowledge Base</span>}
                    </NavLink>
                    <NavLink to="/settings" className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                        <Settings size={20} />
                        {isOpen && <span>System Config</span>}
                    </NavLink>
                </div>
            </nav>

            <div className="sidebar-footer">
                <div className="user-profile">
                    <img src="https://ui-avatars.com/api/?name=User&background=6366f1&color=fff" alt="Profile" className="avatar" />
                    {isOpen && (
                        <div className="user-info">
                            <span className="user-name">Alex Creator</span>
                            <span className="user-role">Marketing Pro</span>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
