import { useMemo, useRef, useState } from 'react'
import { toPng } from 'html-to-image'
import JSZip from 'jszip'
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, ChevronDown, Download,
  FileImage, Layers3, LayoutTemplate, Plus, RefreshCw, Sparkles, Trash2,
  Type, WandSparkles, X
} from 'lucide-react'

const themes = {
  graphite: { name: 'Graphite', bg: '#17191e', panel: '#20232a', accent: '#d5ff58', text: '#f4f3ee', muted: '#a3a6ad', line: '#343840' },
  amber: { name: 'Amber', bg: '#201a16', panel: '#2b211b', accent: '#ffad66', text: '#fff4e9', muted: '#c3a997', line: '#4a382d' },
  violet: { name: 'Violet', bg: '#1c1928', panel: '#282338', accent: '#b6a0ff', text: '#f5f0ff', muted: '#aaa2bd', line: '#403852' },
  ocean: { name: 'Ocean', bg: '#111e25', panel: '#182a33', accent: '#72d9d0', text: '#edfbfa', muted: '#9cb8b8', line: '#2b444b' },
}

const starterText = `O conteúdo certo merece ser apresentado de forma clara.

Um bom carrossel não é apenas uma sequência de imagens bonitas. É uma história dividida em pequenas ideias, com ritmo e intenção.

Começa com uma frase que desperta curiosidade. Depois, desenvolve uma ideia de cada vez, sem sobrecarregar quem está a ler.

Termina com uma conclusão ou uma chamada para ação que faça sentido.

Agora transforma as tuas ideias em slides e publica com confiança.`

const uid = () => Math.random().toString(36).slice(2, 9)
const clean = (s) => s.replace(/\s+/g, ' ').trim()

function splitLongParagraph(text, limit = 250) {
  const sentences = text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [text]
  const chunks = []
  let current = ''
  for (const sentence of sentences) {
    const next = clean(current + ' ' + sentence)
    if (next.length > limit && current) {
      chunks.push(clean(current))
      current = clean(sentence)
    } else current = next
  }
  if (current) chunks.push(current)
  return chunks
}

function paragraphToSlide(paragraph, index, total) {
  const text = clean(paragraph)
  const words = text.split(' ')
  let title = text
  let body = ''
  if (words.length > 11) {
    const cut = Math.min(Math.max(5, Math.ceil(words.length * 0.34)), 11)
    title = words.slice(0, cut).join(' ').replace(/[,:;]$/, '')
    body = words.slice(cut).join(' ')
  }
  return {
    id: uid(),
    title,
    body,
    kicker: index === 0 ? 'IDEIA PRINCIPAL' : 'PONTO ' + String(index + 1).padStart(2, '0'),
    number: String(index + 1).padStart(2, '0'),
    total: String(total).padStart(2, '0'),
  }
}

function makeSlides(text) {
  if (!text.trim()) return []
  const paragraphs = text.split(/\n\s*\n/).map(clean).filter(Boolean)
  const pieces = paragraphs.flatMap(p => splitLongParagraph(p))
  const total = Math.max(1, pieces.length)
  return pieces.map((p, i) => paragraphToSlide(p, i, total))
}

function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

function createExportNode(slide, index, total, theme, format = 'portrait') {
  const [width, height] = format === 'square' ? [1080, 1080] : format === 'landscape' ? [1920, 1080] : [1080, 1350]
  const node = document.createElement('div')
  node.style.cssText = `width:${width}px;height:${height}px;box-sizing:border-box;padding:88px 88px 72px;background:${theme.bg};color:${theme.text};font-family:Manrope,Arial,sans-serif;display:flex;flex-direction:column;position:relative;overflow:hidden;`
  node.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:space-between;font:700 19px 'DM Sans',Arial,sans-serif;letter-spacing:3px;color:${theme.muted};text-transform:uppercase">
      <span>CARROSSEL STUDIO</span><span style="color:${theme.accent}">●</span>
    </div>
    <div style="height:1px;background:${theme.line};margin-top:34px"></div>
    <div style="margin-top:88px;color:${theme.accent};font:700 20px 'DM Sans',Arial,sans-serif;letter-spacing:4px;text-transform:uppercase">${escapeHtml(slide.kicker || 'IDEIA')}</div>
    <div style="margin-top:34px;font-size:${slide.title.length > 85 ? 58 : slide.title.length > 55 ? 70 : 82}px;line-height:1.08;letter-spacing:-3px;font-weight:800;overflow-wrap:anywhere">${escapeHtml(slide.title)}</div>
    ${slide.body ? `<div style="margin-top:42px;font:500 34px/1.5 'DM Sans',Arial,sans-serif;color:${theme.muted};white-space:pre-wrap;overflow-wrap:anywhere">${escapeHtml(slide.body)}</div>` : ''}
    <div style="margin-top:auto;display:flex;align-items:center;justify-content:space-between;border-top:1px solid ${theme.line};padding-top:30px;color:${theme.muted};font:700 19px 'DM Sans',Arial,sans-serif;letter-spacing:2px">
      <span>IDEIAS QUE FICAM</span><span style="color:${theme.text}">${String(index + 1).padStart(2, '0')} <span style="color:${theme.muted}">/ ${String(total).padStart(2, '0')}</span></span>
    </div>
    <div style="position:absolute;width:380px;height:380px;border:1px solid ${theme.line};border-radius:50%;right:-210px;top:430px;opacity:.65"></div>
  `
  return node
}

export default function App() {
  const [source, setSource] = useState(starterText)
  const [slides, setSlides] = useState(() => makeSlides(starterText))
  const [active, setActive] = useState(0)
  const [themeKey, setThemeKey] = useState('graphite')
  const [format, setFormat] = useState('portrait')
  const [notice, setNotice] = useState('')
  const [exporting, setExporting] = useState(false)
  const previewRef = useRef(null)
  const theme = themes[themeKey]
  const current = slides[active]
  const dimensions = format === 'portrait' ? '4 / 5' : format === 'square' ? '1 / 1' : '16 / 9'

  const updateCurrent = (field, value) => {
    setSlides(prev => prev.map((s, i) => i === active ? { ...s, [field]: value } : s))
  }

  const generate = () => {
    const next = makeSlides(source)
    if (!next.length) {
      setNotice('Adiciona algum texto para gerar os slides.')
      return
    }
    setSlides(next)
    setActive(0)
    setNotice(next.length + ' slides criados a partir dos parágrafos.')
  }

  const addSlide = () => {
    const next = [...slides, { id: uid(), title: 'Nova ideia', body: 'Escreve aqui o conteúdo deste slide.', kicker: 'NOVO PONTO', number: String(slides.length + 1).padStart(2, '0') }]
    setSlides(next)
    setActive(next.length - 1)
  }

  const removeSlide = () => {
    if (slides.length === 1) return
    const next = slides.filter((_, i) => i !== active)
    setSlides(next)
    setActive(Math.max(0, active - 1))
  }

  const moveSlide = (direction) => {
    const target = active + direction
    if (target < 0 || target >= slides.length) return
    const next = [...slides]
    ;[next[active], next[target]] = [next[target], next[active]]
    setSlides(next)
    setActive(target)
  }

  const exportAll = async () => {
    setExporting(true)
    setNotice('A preparar as imagens...')
    const zip = new JSZip()
    const folder = zip.folder('carrossel-studio')
    const mount = document.createElement('div')
    mount.style.cssText = 'position:fixed;left:-20000px;top:0;z-index:-1'
    document.body.appendChild(mount)
    try {
      for (let i = 0; i < slides.length; i++) {
        const node = createExportNode(slides[i], i, slides.length, theme, format)
        mount.appendChild(node)
        const dataUrl = await toPng(node, { pixelRatio: 1, cacheBust: true })
        folder.file(`slide-${String(i + 1).padStart(2, '0')}.png`, dataUrl.split(',')[1], { base64: true })
        node.remove()
      }
      const blob = await zip.generateAsync({ type: 'blob' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'meu-carrossel.zip'
      a.click()
      URL.revokeObjectURL(url)
      setNotice('Carrossel exportado com sucesso.')
    } catch (error) {
      console.error(error)
      setNotice('Não foi possível exportar. Tenta novamente.')
    } finally {
      mount.remove()
      setExporting(false)
    }
  }

  const exportOne = async () => {
    if (!current) return
    setExporting(true)
    try {
      const node = createExportNode(current, active, slides.length, theme, format)
      const mount = document.createElement('div')
      mount.style.cssText = 'position:fixed;left:-20000px;top:0'
      mount.appendChild(node)
      document.body.appendChild(mount)
      const dataUrl = await toPng(node, { pixelRatio: 1, cacheBust: true })
      const a = document.createElement('a')
      a.href = dataUrl
      a.download = `slide-${String(active + 1).padStart(2, '0')}.png`
      a.click()
      mount.remove()
      setNotice('Slide descarregado.')
    } catch (error) {
      console.error(error)
      setNotice('Erro ao exportar este slide.')
    } finally {
      setExporting(false)
    }
  }

  const progress = useMemo(() => slides.length ? ((active + 1) / slides.length) * 100 : 0, [active, slides.length])

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="Carrossel Studio início">
          <span className="brand-mark"><Layers3 size={19} /></span>
          <span>carrossel<span className="brand-light">studio</span></span>
          <span className="version">BETA</span>
        </a>
        <div className="top-actions">
          <span className="local-badge"><span /> 100% no teu navegador</span>
          <button className="button button-primary button-small" onClick={exportAll} disabled={exporting}>
            <Download size={16} /> {exporting ? 'A exportar...' : 'Exportar carrossel'}
          </button>
        </div>
      </header>

      <main className="workspace">
        <aside className="left-panel">
          <div className="panel-heading">
            <div><span className="eyebrow">01 / CONTEÚDO</span><h1>Transforma texto<br />em carrossel.</h1></div>
            <span className="heading-icon"><WandSparkles size={19}/></span>
          </div>
          <p className="intro">Cola o teu texto. Cada parágrafo transforma-se num slide que podes editar livremente.</p>
          <label className="field-label" htmlFor="source-text">O teu texto</label>
          <textarea id="source-text" className="source-textarea" value={source} onChange={e => setSource(e.target.value)} placeholder={'Escreve ou cola o teu conteúdo...\n\nSepara as ideias com uma linha em branco.'} />
          <div className="text-meta"><span>{source.trim() ? source.trim().split(/\s+/).length : 0} palavras</span><span>Parágrafos = slides</span></div>
          <button className="button button-primary generate-button" onClick={generate}><Sparkles size={17}/> Gerar slides automaticamente <ArrowRight size={16}/></button>

          <div className="panel-divider" />
          <div className="section-title"><span className="eyebrow">02 / APARÊNCIA</span><span className="section-hint">Escolhe um ambiente</span></div>
          <div className="theme-grid">
            {Object.entries(themes).map(([key, item]) => (
              <button key={key} className={`theme-option ${themeKey === key ? 'selected' : ''}`} onClick={() => setThemeKey(key)} aria-label={item.name}>
                <span className="theme-swatch" style={{ background: item.bg, borderColor: item.line }}><i style={{ background: item.accent }}/></span>
                <span>{item.name}</span>{themeKey === key && <Check size={13}/>}
              </button>
            ))}
          </div>
          <div className="format-row">
            <label className="field-label" htmlFor="format-select">Formato</label>
            <div className="select-wrap"><select id="format-select" value={format} onChange={e => setFormat(e.target.value)}><option value="portrait">Instagram 4:5</option><option value="square">Quadrado 1:1</option><option value="landscape">Horizontal 16:9</option></select><ChevronDown size={15}/></div>
          </div>
          <div className="privacy-note"><span className="privacy-dot"/><span>Privado por natureza. O texto não sai do teu dispositivo.</span></div>
        </aside>

        <section className="center-panel">
          <div className="canvas-toolbar">
            <div><span className="eyebrow">03 / PRÉ-VISUALIZAÇÃO</span><span className="canvas-subtitle">Visualização em tempo real</span></div>
            <div className="canvas-tools">
              <button className="icon-button" title="Adicionar slide" onClick={addSlide}><Plus size={17}/></button>
              <button className="icon-button" title="Descarregar slide atual" onClick={exportOne} disabled={exporting}><Download size={16}/></button>
            </div>
          </div>
          <div className="preview-stage">
            <div className="preview-wrap" style={{ aspectRatio: dimensions }}>
              <article className={`slide-preview ${format}`} ref={previewRef} style={{ '--slide-bg': theme.bg, '--slide-panel': theme.panel, '--slide-accent': theme.accent, '--slide-text': theme.text, '--slide-muted': theme.muted, '--slide-line': theme.line }}>
                <div className="slide-topline"><span>CARROSSEL STUDIO</span><span className="slide-symbol">✳</span></div>
                <div className="slide-rule"/>
                <div className="slide-kicker">{current?.kicker || 'IDEIA PRINCIPAL'}</div>
                <h2>{current?.title || 'O teu próximo carrossel começa aqui.'}</h2>
                {current?.body && <p className="slide-body">{current.body}</p>}
                <div className="slide-decoration"/>
                <div className="slide-footer"><span>IDEIAS QUE FICAM</span><span><b>{String(active + 1).padStart(2, '0')}</b> / {String(slides.length).padStart(2, '0')}</span></div>
              </article>
            </div>
          </div>
          <div className="slide-navigation">
            <button className="nav-arrow" onClick={() => setActive(Math.max(0, active - 1))} disabled={active === 0}><ArrowLeft size={17}/></button>
            <div className="slide-track"><div className="slide-track-fill" style={{ width: progress + '%' }}/></div>
            <span className="slide-count">{String(active + 1).padStart(2, '0')} <span>/ {String(slides.length).padStart(2, '0')}</span></span>
            <button className="nav-arrow" onClick={() => setActive(Math.min(slides.length - 1, active + 1))} disabled={active === slides.length - 1}><ArrowRight size={17}/></button>
          </div>
          <div className="thumbnail-strip">
            {slides.map((slide, i) => <button key={slide.id} className={`thumbnail ${active === i ? 'active' : ''}`} onClick={() => setActive(i)}><span>{String(i + 1).padStart(2, '0')}</span><strong>{slide.title || 'Slide sem título'}</strong></button>)}
          </div>
        </section>

        <aside className="right-panel">
          <div className="right-heading"><div><span className="eyebrow">04 / PERSONALIZAR</span><h2>Editar slide</h2></div><span className="edit-icon"><Type size={18}/></span></div>
          {current ? <>
            <div className="editing-indicator"><span className="live-dot"/> A editar o slide {active + 1}</div>
            <label className="field-label" htmlFor="slide-kicker">Etiqueta superior</label>
            <input id="slide-kicker" className="edit-input" value={current.kicker} onChange={e => updateCurrent('kicker', e.target.value)} maxLength={32}/>
            <label className="field-label" htmlFor="slide-title">Título</label>
            <textarea id="slide-title" className="edit-textarea title-edit" value={current.title} onChange={e => updateCurrent('title', e.target.value)} rows={4}/>
            <label className="field-label" htmlFor="slide-body">Texto de apoio</label>
            <textarea id="slide-body" className="edit-textarea" value={current.body} onChange={e => updateCurrent('body', e.target.value)} rows={7} placeholder="Texto complementar (opcional)"/>
            <div className="edit-actions">
              <button className="button button-secondary" onClick={() => moveSlide(-1)} disabled={active === 0}><ArrowUp size={15}/> Subir</button>
              <button className="button button-secondary" onClick={() => moveSlide(1)} disabled={active === slides.length - 1}><ArrowDown size={15}/> Descer</button>
            </div>
            <button className="delete-button" onClick={removeSlide} disabled={slides.length === 1}><Trash2 size={15}/> Remover este slide</button>
          </> : <div className="empty-state">Gera os teus slides para começar a editar.</div>}
          <div className="right-tip"><Sparkles size={16}/><p><strong>Dica de composição</strong> Mantém uma ideia principal por slide. Textos curtos tornam o carrossel mais fácil de ler.</p></div>
        </aside>
      </main>

      <footer className="app-footer">
        <span>CARROSSEL STUDIO <span className="footer-muted">· Feito para transformar ideias em histórias visuais.</span></span>
        <span className="footer-right"><span className="privacy-dot"/> Sem conta · Sem API · Sem limites</span>
      </footer>
      {notice && <div className="toast" role="status"><Check size={15}/>{notice}<button onClick={() => setNotice('')} aria-label="Fechar aviso"><X size={14}/></button></div>}
    </div>
  )
}