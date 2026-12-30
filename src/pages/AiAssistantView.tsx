import { useState } from 'react';
import { Sparkles, Send, Upload, Camera, AlertCircle, Wrench } from 'lucide-react';
import { api } from '../lib/api';

interface Props {
  aiMode: string;
  onStartBooking: (slug: string, serviceType?: string) => void;
}

interface ChatEntry {
  role: 'user' | 'assistant';
  text: string;
  isDemo?: boolean;
  suggestedService?: string | null;
  suggestedSlug?: string | null;
}

const STARTER_PROMPTS = [
  'My washing machine is producing an unpleasant smell.',
  'Split AC is running but cooling feels weak.',
  'Kitchen chimney oil suction has dropped.',
  'My RO purifier water flow is slow.',
  'What is your booking cancellation policy?',
];

export function AiAssistantView({ aiMode, onStartBooking }: Props) {
  const [tab, setTab] = useState<'chat' | 'vision'>('chat');
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      role: 'assistant',
      isDemo: aiMode === 'demo',
      text:
        aiMode === 'demo'
          ? 'Welcome to HomeEase AI Assistant (currently running in clearly labelled Demo Mode — no live AI API key configured yet).\n\nAsk me about appliance odours, cooling drops, chimney grease, RO care, eco-friendly maintenance, or booking support.'
          : 'Welcome to HomeEase AI Assistant! Describe any appliance issue or maintenance question for safe, practical guidance.',
    },
  ]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);

  // Vision tab state
  const [hintCategory, setHintCategory] = useState('Split AC');
  const [fileName, setFileName] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [visionBusy, setVisionBusy] = useState(false);
  const [visionResult, setVisionResult] = useState<{
    isDemo: boolean;
    disclaimer: string;
    detectedCategory: string;
    suggestedSlug: string;
    visibleComponents: string[];
    visibleConcerns?: string[];
    recommendedService: string;
    summary?: string;
  } | null>(null);

  async function askAI(text: string) {
    const clean = text.trim();
    if (!clean || busy) return;
    setMessages((prev) => [...prev, { role: 'user', text: clean }]);
    setInput('');
    setBusy(true);
    try {
      const res = await api.aiChat(clean);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.reply,
          isDemo: res.isDemo,
          suggestedService: res.suggestedService,
          suggestedSlug: res.suggestedSlug,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Unable to reach the AI assistant right now. Please try again.' },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function onFilePick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPreviewUrl(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function runVision() {
    setVisionBusy(true);
    try {
      const res = await api.aiAnalyzeImage({
        fileName,
        hintCategory,
        imageDataUrl: previewUrl || undefined,
      });
      setVisionResult(res);
    } finally {
      setVisionBusy(false);
    }
  }

  return (
    <div className="stack-lg">
      <div className="row-between">
        <div>
          <h1 style={{ fontSize: 26 }}>AI Home Appliance Assistant</h1>
          <p className="small muted">Troubleshooting guidance, eco maintenance advice, support help, and visible-surface photo screening.</p>
        </div>
        <span className={`badge ${aiMode === 'demo' ? 'badge-amber' : 'badge-green'}`}>
          {aiMode === 'demo' ? 'Demo AI Mode' : `Live AI (${aiMode})`}
        </span>
      </div>

      <div className="chip-row">
        <button className={`chip ${tab === 'chat' ? 'active' : ''}`} onClick={() => setTab('chat')}>
          <Sparkles size={13} style={{ verticalAlign: -2, marginRight: 4 }} /> AI Chatbot & Support
        </button>
        <button className={`chip ${tab === 'vision' ? 'active' : ''}`} onClick={() => setTab('vision')}>
          <Camera size={13} style={{ verticalAlign: -2, marginRight: 4 }} /> AI Image Screening
        </button>
      </div>

      {tab === 'chat' ? (
        <div className="card stack-md">
          <div className="chip-row">
            {STARTER_PROMPTS.map((p) => (
              <button key={p} className="chip" style={{ fontSize: 12 }} onClick={() => askAI(p)}>
                {p}
              </button>
            ))}
          </div>

          <div className="chat-window">
            {messages.map((m, idx) => (
              <div key={idx} className={`chat-bubble ${m.role === 'user' ? 'user' : 'assistant'}`}>
                {m.role === 'assistant' && m.isDemo && (
                  <div style={{ marginBottom: 6 }}>
                    <span className="badge badge-amber" style={{ fontSize: 11 }}>Demo Mode Reply</span>
                  </div>
                )}
                {m.text.replace(/\*\*/g, '')}
                {m.suggestedSlug && m.suggestedService && (
                  <div style={{ marginTop: 10 }}>
                    <button
                      className="btn btn-teal btn-sm"
                      onClick={() => onStartBooking(m.suggestedSlug!, 'deep-cleaning')}
                    >
                      <Wrench size={13} /> Book {m.suggestedService}
                    </button>
                  </div>
                )}
              </div>
            ))}
            {busy && <div className="chat-bubble assistant muted">Thinking through safe maintenance guidance…</div>}
          </div>

          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              askAI(input);
            }}
          >
            <input
              id="ai-chat-input"
              className="input"
              placeholder="Ask about any appliance issue, cleaning schedule, or booking policy…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button className="btn btn-teal" type="submit" disabled={busy}>
              <Send size={15} /> Send
            </button>
          </form>
        </div>
      ) : (
        <div className="grid-2" style={{ alignItems: 'start' }}>
          <div className="card stack-md">
            <h3>Upload Appliance Photo</h3>
            <div className="notice notice-amber small">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>AI photo screening reviews <strong>visible external surfaces only</strong>. It never claims to diagnose hidden internal motor, gas, or electrical faults from an ordinary photograph.</span>
            </div>

            <div className="field">
              <label htmlFor="vision-hint">Appliance hint (helps screening accuracy)</label>
              <select id="vision-hint" className="select" value={hintCategory} onChange={(e) => setHintCategory(e.target.value)}>
                <option value="Split AC">Split AC / Window AC</option>
                <option value="Washing Machine">Washing Machine</option>
                <option value="Kitchen Chimney">Kitchen Chimney / Gas Hob</option>
                <option value="RO Water Purifier">RO / UV Water Purifier</option>
                <option value="Television / Vacuum">Television / Vacuum Cleaner</option>
              </select>
            </div>

            <label
              className="card"
              style={{
                borderStyle: 'dashed',
                textAlign: 'center',
                padding: 24,
                cursor: 'pointer',
                background: 'var(--surface-subtle)',
              }}
            >
              <input type="file" accept="image/*" onChange={onFilePick} style={{ display: 'none' }} />
              <Upload size={26} color="var(--teal)" style={{ margin: '0 auto 8px' }} />
              <div style={{ fontWeight: 600, fontSize: 14 }}>{fileName || 'Click to choose a photo (JPG/PNG)'}</div>
              <div className="small muted">Or test immediately using the appliance hint above</div>
            </label>

            {previewUrl && (
              <img src={previewUrl} alt="Uploaded appliance preview" style={{ width: '100%', maxHeight: 220, objectFit: 'cover', borderRadius: 12 }} />
            )}

            <button className="btn btn-primary" onClick={runVision} disabled={visionBusy}>
              {visionBusy ? 'Analyzing…' : 'Analyze Visible Condition'}
            </button>
          </div>

          <div className="card stack-md">
            <h3>Screening Output</h3>
            {!visionResult ? (
              <p className="small muted">Upload a photo or click <strong>Analyze Visible Condition</strong> to preview HomeEase's external inspection checklist.</p>
            ) : (
              <div className="stack-md">
                {visionResult.isDemo && <span className="badge badge-amber" style={{ width: 'fit-content' }}>Demo Vision Mode</span>}
                <div className="small muted">{visionResult.disclaimer}</div>
                <div>
                  <span className="small muted">Category</span>
                  <h4>{visionResult.detectedCategory}</h4>
                </div>
                {visionResult.summary && <p className="small" style={{ whiteSpace: 'pre-wrap' }}>{visionResult.summary}</p>}
                <div>
                  <strong className="small">Visible components to inspect:</strong>
                  <ul className="small muted" style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                    {visionResult.visibleComponents.map((c) => <li key={c}>{c}</li>)}
                  </ul>
                </div>
                {visionResult.visibleConcerns && (
                  <div>
                    <strong className="small">Maintenance & honesty notes:</strong>
                    <ul className="small muted" style={{ margin: '6px 0 0', paddingLeft: 18 }}>
                      {visionResult.visibleConcerns.map((c) => <li key={c}>{c}</li>)}
                    </ul>
                  </div>
                )}
                <button className="btn btn-teal" onClick={() => onStartBooking(visionResult.suggestedSlug, 'deep-cleaning')}>
                  Book {visionResult.recommendedService}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
