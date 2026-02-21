const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
require('dotenv').config();
const { GoogleGenAI } = require('@google/genai');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Setup Storage
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        // Prefix with template id for organization
        const prefix = req.body.templateId || 'general';
        cb(null, `${prefix}__${file.originalname}`);
    }
});
const upload = multer({ storage: storage });

const DATA_FILE = path.join(__dirname, 'data.json');
const LOGS_FILE = path.join(__dirname, 'logs.json');
const DRAFTS_FILE = path.join(__dirname, 'drafts.json');

// --- Helpers ---
const readData = () => {
    if (fs.existsSync(DATA_FILE)) {
        const raw = fs.readFileSync(DATA_FILE);
        return JSON.parse(raw);
    }
    return { templates: [], global_prompts: {}, suggested_templates: [] };
};

const writeData = (data) => {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
};

const readLogs = () => {
    if (fs.existsSync(LOGS_FILE)) {
        const raw = fs.readFileSync(LOGS_FILE);
        return JSON.parse(raw);
    }
    return [];
};

const appendLog = (logEntry) => {
    const logs = readLogs();
    const logId = Date.now();
    logs.unshift({
        id: logId,
        timestamp: new Date().toISOString(),
        ...logEntry
    });
    if (logs.length > 100) logs.length = 100;
    fs.writeFileSync(LOGS_FILE, JSON.stringify(logs, null, 2));
    return logId;
};

const readDrafts = () => {
    if (fs.existsSync(DRAFTS_FILE)) {
        const raw = fs.readFileSync(DRAFTS_FILE);
        return JSON.parse(raw);
    }
    return [];
};

const writeDrafts = (drafts) => {
    fs.writeFileSync(DRAFTS_FILE, JSON.stringify(drafts, null, 2));
};

const readFileContent = (filename) => {
    const filePath = path.join(uploadDir, filename);
    if (fs.existsSync(filePath) && (filename.endsWith('.txt') || filename.endsWith('.md'))) {
        return fs.readFileSync(filePath, 'utf-8');
    }
    return '';
};

// --- Endpoints ---

// Get all templates
app.get('/api/templates', (req, res) => {
    const data = readData();
    res.json(data.templates || []);
});

// Get single template
app.get('/api/templates/:id', (req, res) => {
    const data = readData();
    const tpl = (data.templates || []).find(t => t.id === req.params.id);
    if (tpl) res.json(tpl);
    else res.status(404).json({ error: 'Template not found' });
});

// Create or update a template
app.post('/api/templates', (req, res) => {
    const { id, name, description, prompt, files, isGlobal, assignedAgents, category } = req.body;
    const data = readData();
    const idx = data.templates.findIndex(t => t.id === id);
    const template = {
        id: id || `tpl_${Date.now()}`,
        name: name || 'Untitled Template',
        description: description || '',
        prompt: prompt || '',
        files: files || [],
        isGlobal: isGlobal ?? false,
        assignedAgents: assignedAgents || [],
        category: category || 'custom'
    };
    if (idx >= 0) {
        data.templates[idx] = template;
    } else {
        data.templates.push(template);
    }
    writeData(data);
    res.json({ success: true, template });
});

// Delete a template
app.delete('/api/templates/:id', (req, res) => {
    const data = readData();
    data.templates = data.templates.filter(t => t.id !== req.params.id);
    writeData(data);
    res.json({ success: true });
});

// Upload file to a template
app.post('/api/templates/:id/upload', upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).send('No file uploaded.');
    const data = readData();
    const tpl = data.templates.find(t => t.id === req.params.id);
    if (tpl) {
        if (!tpl.files) tpl.files = [];
        tpl.files.push(req.file.filename);
        writeData(data);
    }
    res.json({ success: true, file: req.file.filename });
});

// Delete file from a template
app.delete('/api/templates/:id/files/:filename', (req, res) => {
    const data = readData();
    const tpl = data.templates.find(t => t.id === req.params.id);
    if (tpl) {
        tpl.files = (tpl.files || []).filter(f => f !== req.params.filename);
        writeData(data);
    }
    const filePath = path.join(uploadDir, req.params.filename);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    res.json({ success: true });
});

// Get suggested templates
app.get('/api/suggested-templates', (req, res) => {
    const data = readData();
    res.json(data.suggested_templates || []);
});

// Get prompts/templates data (legacy compat)
app.get('/api/data', (req, res) => {
    res.json(readData());
});

// Get generation logs
app.get('/api/logs', (req, res) => {
    res.json(readLogs());
});

// Get single log by ID
app.get('/api/logs/:id', (req, res) => {
    const logs = readLogs();
    const log = logs.find(l => String(l.id) === req.params.id);
    if (log) res.json(log);
    else res.status(404).json({ error: 'Log not found' });
});

// --- Drafts ---
app.get('/api/drafts', (req, res) => {
    res.json(readDrafts());
});

app.post('/api/drafts', (req, res) => {
    const { content, agent, channel, tone, language, logId } = req.body;
    const drafts = readDrafts();
    const draft = {
        id: Date.now(),
        content,
        agent: agent || 'custom',
        channel: channel || 'General',
        tone: tone || 'default',
        language: language || 'en',
        logId: logId || null,
        status: 'pending',
        author: 'Alex Creator',
        createdAt: new Date().toISOString()
    };
    drafts.unshift(draft);
    writeDrafts(drafts);
    res.json({ success: true, draft });
});

app.patch('/api/drafts/:id', (req, res) => {
    const drafts = readDrafts();
    const idx = drafts.findIndex(d => String(d.id) === req.params.id);
    if (idx >= 0) {
        drafts[idx] = { ...drafts[idx], ...req.body };
        writeDrafts(drafts);
        res.json({ success: true, draft: drafts[idx] });
    } else {
        res.status(404).json({ error: 'Draft not found' });
    }
});

app.delete('/api/drafts/:id', (req, res) => {
    let drafts = readDrafts();
    drafts = drafts.filter(d => String(d.id) !== req.params.id);
    writeDrafts(drafts);
    res.json({ success: true });
});

// Get all files in KB (legacy compat - now returns all uploaded files)
app.get('/api/kb', (req, res) => {
    if (!fs.existsSync(uploadDir)) return res.json([]);
    const files = fs.readdirSync(uploadDir).map(file => {
        const stats = fs.statSync(path.join(uploadDir, file));
        return {
            name: file,
            size: `${(stats.size / 1024).toFixed(2)} KB`,
            date: stats.mtime.toLocaleDateString()
        };
    });
    res.json(files);
});

// Upload a file to KB (legacy compat)
app.post('/api/kb/upload', upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).send('No file uploaded.');
    res.json({ success: true, file: req.file.originalname });
});

// Delete a file from KB (legacy compat)
app.delete('/api/kb/:filename', (req, res) => {
    const filePath = path.join(uploadDir, req.params.filename);
    if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
        res.json({ success: true });
    } else {
        res.status(404).send('File not found');
    }
});

// Generate content via Gemini
app.post('/api/generate', async (req, res) => {
    const { channel, language, tone, input, promptInput, agent } = req.body;

    const data = readData();
    const allTemplates = data.templates || [];

    // 1. Always include global/required templates
    const globalTemplates = allTemplates.filter(t => t.isGlobal || t.category === 'required');

    // 2. Include templates assigned to the selected agent
    const agentTemplates = agent
        ? allTemplates.filter(t => !t.isGlobal && t.category !== 'required' && (t.assignedAgents || []).includes(agent))
        : [];

    // 3. Build template context
    const usedTemplateNames = [];
    const usedKbFiles = [];
    let templateContext = '';

    for (const tpl of [...globalTemplates, ...agentTemplates]) {
        usedTemplateNames.push(tpl.name);
        templateContext += `\n--- Template: ${tpl.name} ---\n${tpl.prompt}\n`;

        // Read attached files
        for (const f of (tpl.files || [])) {
            const content = readFileContent(f);
            if (content) {
                usedKbFiles.push(f);
                templateContext += `\n--- File (${f}) ---\n${content}\n`;
            }
        }
    }

    const systemPrompt = `
${data.global_prompts?.core || ''}
${data.global_prompts?.compliance || ''}

${templateContext}

You are generating content for the following channel: ${channel}.
The requested tone is: ${tone}
The target language is: ${language}

If the user requested specific instructions in their prompt:
---
${promptInput || 'No specific instructions provided.'}
---
`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: [
                { role: 'user', parts: [{ text: `Generate the content based on this input:\n\n${input}` }] }
            ],
            config: {
                systemInstruction: systemPrompt,
                temperature: 0.7,
            }
        });

        const logId = appendLog({
            channel, language, tone, agent,
            userInput: input,
            promptInput,
            systemPrompt,
            usedTemplates: usedTemplateNames,
            usedKbFiles,
            output: response.text
        });

        res.json({ success: true, text: response.text, logId });
    } catch (error) {
        console.error('Generation Error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
