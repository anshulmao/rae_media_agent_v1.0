import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Linkedin, MessageCircle, FileText, Mail, Globe, Sparkles, Send } from 'lucide-react'
import './AgentSelector.css'

const ICON_MAP = {
    'linkedin': Linkedin,
    'whatsapp': MessageCircle,
    'press-release': FileText,
    'internal-email': Mail,
    'website-copy': Globe,
    'custom': Sparkles
}

const COLOR_MAP = {
    'linkedin': '#0077B5',
    'whatsapp': '#25D366',
    'press-release': '#6366f1',
    'internal-email': '#ec4899',
    'website-copy': '#14b8a6',
    'custom': '#8b5cf6'
}

// Static fallback agents (always shown)
const staticAgents = [
    { id: 'linkedin', name: 'LinkedIn Post', description: 'Turn industry news into thought-leadership content', category: 'Social Media' },
    { id: 'whatsapp', name: 'WhatsApp Broadcast', description: 'Draft concise updates for messaging platforms', category: 'Social Media' },
    { id: 'press-release', name: 'Press Release', description: 'Formal announcements for external media', category: 'External PR' },
    { id: 'internal-email', name: 'Internal Email', description: 'Company-wide updates and employee newsletters', category: 'Internal Comms' },
    { id: 'website-copy', name: 'Website Copy', description: 'Engaging landing page content and product descriptions', category: 'Campaigns' },
    { id: 'custom', name: 'Custom Request', description: 'Start with a blank slate for any format', category: 'Recommended' }
]

export function AgentSelector() {
    const navigate = useNavigate()
    const [activeCategory, setActiveCategory] = useState('Recommended')
    const [promptInput, setPromptInput] = useState('')
    const [dynamicAgents, setDynamicAgents] = useState([])
    const [suggestions, setSuggestions] = useState([])

    const categories = ['Recommended', 'Social Media', 'Internal Comms', 'External PR', 'Campaigns']

    useEffect(() => {
        fetchAgentTemplates()
    }, [])

    const fetchAgentTemplates = async () => {
        try {
            const res = await fetch('http://localhost:3001/api/templates')
            const templates = await res.json()
            // Templates assigned to agents become selectable agent cards
            const agentTemplates = templates
                .filter(t => t.category === 'agent' && t.assignedAgents && t.assignedAgents.length > 0)
                .map(t => ({
                    id: t.assignedAgents[0],
                    name: t.name,
                    description: t.description,
                    category: 'Recommended'
                }))
            setDynamicAgents(agentTemplates)
        } catch (e) { console.error(e) }
    }

    // Merge static + dynamic, deduplicate by id
    const allAgents = [...staticAgents]
    for (const da of dynamicAgents) {
        if (!allAgents.find(a => a.id === da.id)) {
            allAgents.push(da)
        }
    }

    const filteredAgents = activeCategory === 'Recommended'
        ? allAgents
        : allAgents.filter(a => a.category === activeCategory)

    const detectAgent = (text) => {
        const lowered = text.toLowerCase()
        const matches = []

        if (lowered.includes('linkedin') || lowered.includes('post')) matches.push('linkedin')
        if (lowered.includes('whatsapp') || lowered.includes('message')) matches.push('whatsapp')
        if (lowered.includes('press release') || lowered.includes('announcement')) matches.push('press-release')
        if (lowered.includes('email') || lowered.includes('newsletter')) matches.push('internal-email')
        if (lowered.includes('website') || lowered.includes('landing') || lowered.includes('copy')) matches.push('website-copy')

        return matches
    }

    const handleSelectAgent = (agentId) => {
        navigate(`/creator/generate?agent=${agentId}`)
    }

    const handlePromptSubmit = () => {
        if (!promptInput.trim()) return

        const matches = detectAgent(promptInput)

        if (matches.length === 1) {
            navigate(`/creator/generate?agent=${matches[0]}&prompt=${encodeURIComponent(promptInput)}&auto=true`)
        } else {
            // Ambiguous or no match - show suggestions
            setSuggestions(matches.length > 0 ? matches : ['linkedin', 'whatsapp', 'press-release', 'internal-email', 'website-copy', 'custom'])
        }
    }

    const handleConfirmAgent = (agentId) => {
        navigate(`/creator/generate?agent=${agentId}&prompt=${encodeURIComponent(promptInput)}&auto=true`)
    }

    return (
        <div className="agent-selector-page animate-fade-in">
            <div className="selector-header">
                <h1 className="heading-gradient">Let's craft your next message ✨</h1>
            </div>

            <div className="category-tabs">
                {categories.map(cat => (
                    <button
                        key={cat}
                        className={`category-btn ${activeCategory === cat ? 'active' : ''}`}
                        onClick={() => setActiveCategory(cat)}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            <div className="agents-grid">
                {filteredAgents.map(agent => {
                    const Icon = ICON_MAP[agent.id] || FileText
                    const color = COLOR_MAP[agent.id] || '#6366f1'
                    return (
                        <div
                            key={agent.id}
                            className="agent-card glass-panel"
                            onClick={() => handleSelectAgent(agent.id)}
                        >
                            <div className="agent-card-header">
                                <span className="dot" style={{ backgroundColor: color }}></span>
                                <span className="agent-category">{agent.category}</span>
                            </div>
                            <div className="agent-icon-wrapper" style={{ boxShadow: `0 4px 12px ${color}40` }}>
                                <Icon size={24} color={color} />
                            </div>
                            <h3 className="agent-name">{agent.name}</h3>
                            <p className="agent-description">{agent.description}</p>
                        </div>
                    )
                })}
            </div>

            <div className={`floating-prompt-box glass-panel ${suggestions.length > 0 ? 'has-suggestions' : ''}`}>
                {suggestions.length > 0 && (
                    <div className="suggestion-bubble animate-slide-up">
                        <p className="suggestion-title">Which agent should handle this? ✨</p>
                        <div className="suggestion-list">
                            {suggestions.slice(0, 4).map(id => {
                                const agent = allAgents.find(a => a.id === id) || { name: id.charAt(0).toUpperCase() + id.slice(1) }
                                return (
                                    <button key={id} className="suggestion-chip" onClick={() => handleConfirmAgent(id)}>
                                        {agent.name}
                                    </button>
                                )
                            })}
                            <button className="suggestion-chip secondary" onClick={() => setSuggestions([])}>
                                Cancel
                            </button>
                        </div>
                    </div>
                )}
                <div className="prompt-input-wrapper">
                    <input
                        type="text"
                        placeholder="Describe what you want the agent to do..."
                        value={promptInput}
                        onChange={(e) => {
                            setPromptInput(e.target.value)
                            if (suggestions.length > 0) setSuggestions([])
                        }}
                        onKeyDown={(e) => e.key === 'Enter' && handlePromptSubmit()}
                    />
                    <button className="icon-btn prompt-submit-btn" onClick={handlePromptSubmit}>
                        <Send size={18} />
                    </button>
                </div>
            </div>
        </div>
    )
}
