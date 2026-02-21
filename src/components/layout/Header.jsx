import React from 'react'
import { Bell, Search, ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import './Header.css'

export function Header() {
    const navigate = useNavigate()

    return (
        <header className="header">
            <div className="header-nav">
                <button className="icon-btn header-back-btn" onClick={() => navigate(-1)} title="Go Back">
                    <ArrowLeft size={18} />
                </button>
                <div className="header-search">
                    <Search size={18} className="search-icon" />
                    <input
                        type="text"
                        placeholder="Search templates, drafts or knowledge base..."
                        className="search-input"
                    />
                </div>
            </div>

            <div className="header-actions">
                <button className="icon-btn">
                    <Bell size={20} />
                    <span className="badge">3</span>
                </button>
                <button className="btn btn-primary">
                    New Content
                </button>
            </div>
        </header>
    )
}
