import { useState, useEffect, useRef } from 'react'
import { CheckCircle2, Sparkles, Send, Bot, Paperclip, FileText, X, Plus, Eye, Edit3, ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { useApp } from '../context/AppContext'
import './CreatorPage.css'

const AGENT_LABELS = {
    'linkedin': 'LinkedIn',
    'whatsapp': 'WhatsApp',
    'press-release': 'Press Release',
    'internal-email': 'Internal Email',
    'website-copy': 'Website Copy',
    'custom': 'Custom'
}

const CHANNEL_MAP = {
    'linkedin': 'LinkedIn Post',
    'whatsapp': 'WhatsApp Message',
    'internal-email': 'Internal Email',
    'website-copy': 'Website Copy',
    'press-release': 'Press Release',
    'custom': 'General'
}

export function CreatorPage() {
    const [inputText, setInputText] = useState('')
    const [isGenerating, setIsGenerating] = useState(false)
    const [uploadedFile, setUploadedFile] = useState(null)
    const [generatedOutput, setGeneratedOutput] = useState('')
    const [lastLogId, setLastLogId] = useState(null)

    // Modifier states — null means not added
    const [toneModifier, setToneModifier] = useState(null)
    const [languageModifier, setLanguageModifier] = useState(null)
    const [customTone, setCustomTone] = useState('')
    const [showToneDropdown, setShowToneDropdown] = useState(false)
    const [showLangDropdown, setShowLangDropdown] = useState(false)
    const [showAddMenu, setShowAddMenu] = useState(false)

    const addMenuRef = useRef(null)

    const { addSubmission } = useApp()
    const [submitted, setSubmitted] = useState(false)
    const [isPreview, setIsPreview] = useState(true)
    const hasAutoRun = useRef(false)

    // Grab URL params
    const queryParams = new URLSearchParams(window.location.search)
    const agentParam = queryParams.get('agent') || 'custom'
    const promptParam = queryParams.get('prompt') || ''

    const agentLabel = AGENT_LABELS[agentParam] || agentParam.charAt(0).toUpperCase() + agentParam.slice(1)
    const channel = CHANNEL_MAP[agentParam] || 'General'

    useEffect(() => {
        if (promptParam && !inputText) {
            setInputText(promptParam)
        }
    }, [promptParam])

    // Auto-generation logic
    useEffect(() => {
        const autoParam = queryParams.get('auto')
        if (autoParam === 'true' && promptParam && !hasAutoRun.current) {
            hasAutoRun.current = true
            handleGenerate()
        }
    }, [promptParam])

    // Close add menu on outside click
    useEffect(() => {
        const handler = (e) => {
            if (addMenuRef.current && !addMenuRef.current.contains(e.target)) {
                setShowAddMenu(false)
            }
        }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [])

    const handleGenerate = async () => {
        if (!inputText.trim()) return
        setIsGenerating(true)
        setGeneratedOutput('')
        setSubmitted(false)

        const effectiveTone = toneModifier === '__custom__' ? customTone : (toneModifier || 'default')
        const effectiveLang = languageModifier || 'en'

        try {
            const res = await fetch('http://localhost:3001/api/generate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    channel,
                    language: effectiveLang,
                    tone: effectiveTone,
                    input: inputText + (uploadedFile ? `\n\n[Attached File: ${uploadedFile.name}]` : ''),
                    promptInput: promptParam,
                    agent: agentParam
                })
            })
            const data = await res.json()
            if (data.success) {
                setGeneratedOutput(data.text)
                if (data.logId) setLastLogId(data.logId)
            } else {
                setGeneratedOutput('Error generating content: ' + data.error)
            }
        } catch (err) {
            setGeneratedOutput('Error connecting to generation server.')
        } finally {
            setIsGenerating(false)
        }
    }

    const handleSubmit = async () => {
        const effectiveTone = toneModifier === '__custom__' ? customTone : (toneModifier || 'default')
        const effectiveLang = languageModifier || 'en'
        try {
            await fetch('http://localhost:3001/api/drafts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    content: generatedOutput,
                    agent: agentParam,
                    channel,
                    tone: effectiveTone,
                    language: effectiveLang,
                    logId: lastLogId
                })
            })
            setSubmitted(true)
        } catch (e) { console.error(e) }
    }

    const handleFileUpload = (e) => {
        const file = e.target.files?.[0]
        if (file) setUploadedFile(file)
    }

    const handleAddTone = () => {
        setShowAddMenu(false)
        setToneModifier('professional')
        setShowToneDropdown(true)
    }

    const handleAddLanguage = () => {
        setShowAddMenu(false)
        setLanguageModifier('en')
        setShowLangDropdown(true)
    }

    const toneDisplayLabel = () => {
        if (toneModifier === '__custom__') return customTone || 'Custom'
        return toneModifier ? toneModifier.charAt(0).toUpperCase() + toneModifier.slice(1) : ''
    }

    const langDisplayLabel = () => {
        const map = { en: 'English', ms: 'Malay', zh: 'Chinese', ta: 'Tamil', hi: 'Hindi' }
        return map[languageModifier] || languageModifier || ''
    }

    return (
        <div className="creator-page animate-fade-in">
            <header className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                    <h1 className="heading-gradient">Content Generation</h1>
                    <p className="subtitle">Collaborate with the AI agent to draft and refine content</p>
                </div>
                <Link to="/creator/select" className="btn btn-secondary btn-sm">
                    <ArrowLeft size={14} /> Back to Selector
                </Link>
            </header>

            <div className="generation-workspace">
                <div className="output-container glass-panel">
                    <div className="card-header">
                        <h2>Generation Workspace</h2>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                            {generatedOutput && (
                                <div className="tab-btn-group" style={{ display: 'flex', background: 'var(--color-surface-1)', padding: '2px', borderRadius: '8px', border: '1px solid var(--color-border)' }}>
                                    <button
                                        className={`tab-btn btn-sm ${isPreview ? 'active' : ''}`}
                                        onClick={() => setIsPreview(true)}
                                        style={{ padding: '4px 12px', minWidth: '80px', fontSize: '0.8rem' }}
                                    >
                                        <Eye size={14} style={{ marginRight: '4px' }} /> Preview
                                    </button>
                                    <button
                                        className={`tab-btn btn-sm ${!isPreview ? 'active' : ''}`}
                                        onClick={() => setIsPreview(false)}
                                        style={{ padding: '4px 12px', minWidth: '80px', fontSize: '0.8rem' }}
                                    >
                                        <Edit3 size={14} style={{ marginRight: '4px' }} /> Edit
                                    </button>
                                </div>
                            )}
                            <div className="status-badge success">
                                <CheckCircle2 size={14} /> Brand Compliant
                            </div>
                        </div>
                    </div>
                    <div className="card-body editor-body">
                        {!isGenerating && !generatedOutput ? (
                            <div className="empty-state">
                                <Sparkles size={48} className="empty-icon" />
                                <h3>Ready to Generate</h3>
                                <p>Configure your prompt in the chat box below and press send.</p>
                            </div>
                        ) : (
                            <div className="editor-container">
                                {isGenerating ? (
                                    <div className="generating-overlay">
                                        <div className="spinner"></div>
                                        <p>Consulting Agentbase Templates...</p>
                                    </div>
                                ) : (
                                    <>
                                        {!isPreview ? (
                                            <textarea
                                                className="output-textarea"
                                                value={generatedOutput}
                                                onChange={(e) => setGeneratedOutput(e.target.value)}
                                                placeholder="Output will appear here..."
                                            />
                                        ) : (
                                            <div className="output-textarea markdown-content" style={{ overflowY: 'auto' }}>
                                                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                                                    {generatedOutput}
                                                </ReactMarkdown>
                                            </div>
                                        )}
                                        <div className="editor-actions">
                                            <button className="btn btn-secondary" onClick={handleGenerate}>Regenerate</button>
                                            {!submitted ? (
                                                <button className="btn btn-primary" onClick={handleSubmit} disabled={!generatedOutput}>
                                                    <Send size={16} /> Submit for Review
                                                </button>
                                            ) : (
                                                <button className="btn btn-secondary" disabled>
                                                    <CheckCircle2 size={16} /> Submitted
                                                </button>
                                            )}
                                        </div>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Floating Chat Box */}
            <div className="creator-prompt-box">
                {/* Dynamic Modifier Pills Row */}
                <div className="prompt-pills-row">
                    {/* Agent pill — always visible */}
                    <div className="pill primary-pill">
                        <Bot size={14} />
                        {agentLabel} Agent
                    </div>

                    {/* Tone modifier pill — only if added */}
                    {toneModifier !== null && (
                        <div className="pill modifier-pill" style={{ position: 'relative' }}>
                            <span onClick={() => setShowToneDropdown(!showToneDropdown)} style={{ cursor: 'pointer' }}>
                                🎨 {toneDisplayLabel()}
                            </span>
                            <button className="clear-btn" onClick={() => { setToneModifier(null); setShowToneDropdown(false); setCustomTone('') }}>
                                <X size={12} />
                            </button>
                            {showToneDropdown && (
                                <div className="modifier-dropdown">
                                    {['professional', 'casual', 'urgent', 'empathetic', 'bold', 'friendly'].map(t => (
                                        <button key={t} className={`modifier-option ${toneModifier === t ? 'active' : ''}`} onClick={() => { setToneModifier(t); setShowToneDropdown(false) }}>
                                            {t.charAt(0).toUpperCase() + t.slice(1)}
                                        </button>
                                    ))}
                                    <div className="modifier-custom-row">
                                        <input
                                            type="text"
                                            placeholder="Custom tone..."
                                            value={customTone}
                                            onChange={e => setCustomTone(e.target.value)}
                                            onKeyDown={e => { if (e.key === 'Enter' && customTone.trim()) { setToneModifier('__custom__'); setShowToneDropdown(false) } }}
                                        />
                                        {customTone.trim() && (
                                            <button className="modifier-option" onClick={() => { setToneModifier('__custom__'); setShowToneDropdown(false) }}>Use</button>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* Language modifier pill — only if added */}
                    {languageModifier !== null && (
                        <div className="pill modifier-pill" style={{ position: 'relative' }}>
                            <span onClick={() => setShowLangDropdown(!showLangDropdown)} style={{ cursor: 'pointer' }}>
                                🌐 {langDisplayLabel()}
                            </span>
                            <button className="clear-btn" onClick={() => { setLanguageModifier(null); setShowLangDropdown(false) }}>
                                <X size={12} />
                            </button>
                            {showLangDropdown && (
                                <div className="modifier-dropdown">
                                    {[
                                        { value: 'en', label: 'English' },
                                        { value: 'ms', label: 'Malay' },
                                        { value: 'zh', label: 'Chinese' },
                                        { value: 'ta', label: 'Tamil' },
                                        { value: 'hi', label: 'Hindi' }
                                    ].map(l => (
                                        <button key={l.value} className={`modifier-option ${languageModifier === l.value ? 'active' : ''}`} onClick={() => { setLanguageModifier(l.value); setShowLangDropdown(false) }}>
                                            {l.label}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Uploaded file pill */}
                    {uploadedFile && (
                        <div className="pill file-pill">
                            <FileText size={14} />
                            {uploadedFile.name}
                            <button className="clear-btn" onClick={() => setUploadedFile(null)}>
                                <X size={12} />
                            </button>
                        </div>
                    )}

                    {/* Add modifier '+' button */}
                    <div className="add-modifier-wrapper" ref={addMenuRef}>
                        <button className="add-modifier-btn" onClick={() => setShowAddMenu(!showAddMenu)} title="Add modifier">
                            <Plus size={14} />
                        </button>
                        {showAddMenu && (
                            <div className="add-modifier-menu">
                                {toneModifier === null && (
                                    <button className="modifier-menu-item" onClick={handleAddTone}>
                                        🎨 Add tone modifier
                                    </button>
                                )}
                                {languageModifier === null && (
                                    <button className="modifier-menu-item" onClick={handleAddLanguage}>
                                        🌐 Add language modifier
                                    </button>
                                )}
                                {toneModifier !== null && languageModifier !== null && (
                                    <div className="modifier-menu-item" style={{ opacity: 0.5, cursor: 'default' }}>All modifiers added</div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                <div className="prompt-input-area">
                    <textarea
                        className="chat-textarea"
                        placeholder="Describe what you want the agent to do..."
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleGenerate();
                            }
                        }}
                    />
                    <div className="prompt-actions">
                        <label className="icon-btn" title="Attach file">
                            <input type="file" style={{ display: 'none' }} onChange={handleFileUpload} />
                            <Paperclip size={18} />
                        </label>
                        <button
                            className="icon-btn submit-btn"
                            onClick={handleGenerate}
                            disabled={isGenerating || !inputText.trim()}
                        >
                            <Send size={18} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    )
}

