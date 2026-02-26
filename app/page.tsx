'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from '@/components/ui/sheet'
import {
  FiSearch,
  FiBookmark,
  FiExternalLink,
  FiChevronDown,
  FiChevronUp,
  FiCheckCircle,
  FiLayers,
  FiAlertCircle,
  FiLoader,
  FiX,
  FiClock,
  FiStar,
  FiActivity,
} from 'react-icons/fi'

// ─── Constants ───────────────────────────────────────────────────────────────

const MANAGER_AGENT_ID = '69a0151ec083fda5b47d1dea'

const AGENTS = [
  { id: '69a0151ec083fda5b47d1dea', name: 'Research Coordinator', purpose: 'Orchestrates search and analysis' },
  { id: '69a0150dc083fda5b47d1de8', name: 'ArXiv Search Agent', purpose: 'Searches arXiv papers' },
  { id: '69a014fa8b888baee3576bc5', name: 'Paper Analysis Agent', purpose: 'Analyzes paper content' },
]

// ─── Interfaces ──────────────────────────────────────────────────────────────

interface Paper {
  title: string
  authors: string[]
  abstract: string
  publication_date: string
  arxiv_url: string
  categories: string[]
  key_findings: string[]
  methodology: string
  relevance_score: number
  relevance_explanation: string
}

interface SearchResult {
  papers: Paper[]
  total_found: number
  query_used: string
  overall_summary: string
}

// ─── Sample Data ─────────────────────────────────────────────────────────────

const SAMPLE_DATA: SearchResult = {
  papers: [
    {
      title: 'Attention Is All You Need',
      authors: ['Ashish Vaswani', 'Noam Shazeer', 'Niki Parmar', 'Jakob Uszkoreit', 'Llion Jones'],
      abstract: 'The dominant sequence transduction models are based on complex recurrent or convolutional neural networks that include an encoder and a decoder. The best performing models also connect the encoder and decoder through an attention mechanism. We propose a new simple network architecture, the Transformer, based solely on attention mechanisms, dispensing with recurrence and convolutions entirely.',
      publication_date: '2017-06-12',
      arxiv_url: 'https://arxiv.org/abs/1706.03762',
      categories: ['cs.CL', 'cs.LG'],
      key_findings: [
        'Transformer architecture achieves state-of-the-art translation quality',
        'Self-attention mechanism replaces recurrence entirely',
        'Training is significantly more parallelizable',
        'Achieves 28.4 BLEU on WMT 2014 English-to-German translation',
      ],
      methodology: 'Multi-head self-attention with positional encoding, trained on WMT 2014 English-German and English-French translation tasks with label smoothing and Adam optimizer.',
      relevance_score: 9,
      relevance_explanation: 'Foundational paper for modern transformer-based models across NLP and beyond.',
    },
    {
      title: 'BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding',
      authors: ['Jacob Devlin', 'Ming-Wei Chang', 'Kenton Lee', 'Kristina Toutanova'],
      abstract: 'We introduce a new language representation model called BERT, which stands for Bidirectional Encoder Representations from Transformers. Unlike recent language representation models, BERT is designed to pre-train deep bidirectional representations from unlabeled text by jointly conditioning on both left and right context.',
      publication_date: '2018-10-11',
      arxiv_url: 'https://arxiv.org/abs/1810.04805',
      categories: ['cs.CL'],
      key_findings: [
        'Bidirectional pre-training significantly outperforms unidirectional approaches',
        'Achieves new state-of-the-art on 11 NLP tasks',
        'Masked language model enables true bidirectional training',
      ],
      methodology: 'Masked language model (MLM) and next sentence prediction (NSP) pre-training on BooksCorpus and English Wikipedia, followed by task-specific fine-tuning.',
      relevance_score: 8,
      relevance_explanation: 'Pioneered the pre-train then fine-tune paradigm used universally in modern NLP.',
    },
    {
      title: 'Generative Adversarial Networks',
      authors: ['Ian Goodfellow', 'Jean Pouget-Abadie', 'Mehdi Mirza', 'Bing Xu'],
      abstract: 'We propose a new framework for estimating generative models via an adversarial process, in which we simultaneously train two models: a generative model G that captures the data distribution, and a discriminative model D that estimates the probability that a sample came from the training data rather than G.',
      publication_date: '2014-06-10',
      arxiv_url: 'https://arxiv.org/abs/1406.2661',
      categories: ['stat.ML', 'cs.LG'],
      key_findings: [
        'Adversarial training produces realistic synthetic samples',
        'No need for Markov chains or approximate inference',
        'Generator and discriminator converge to Nash equilibrium',
      ],
      methodology: 'Two-player minimax game between generator and discriminator neural networks, trained with stochastic gradient descent on MNIST, TFD, and CIFAR-10 datasets.',
      relevance_score: 7,
      relevance_explanation: 'Seminal work in generative modeling, foundational for image synthesis and creative AI.',
    },
  ],
  total_found: 3,
  query_used: 'transformer neural network architectures',
  overall_summary: 'The search reveals three foundational papers in deep learning. The Transformer paper (2017) introduced the self-attention mechanism that powers modern AI. BERT (2018) demonstrated the effectiveness of bidirectional pre-training. GANs (2014) established adversarial training as a core technique in generative modeling. Together, these works represent major paradigm shifts in how neural networks process and generate data.',
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      part
    )
  )
}

function getScoreColor(score: number): string {
  if (score >= 8) return 'bg-green-100 text-green-800 border-green-200'
  if (score >= 5) return 'bg-amber-100 text-amber-800 border-amber-200'
  return 'bg-red-100 text-red-800 border-red-200'
}

function getScoreLabel(score: number): string {
  if (score >= 8) return 'Highly Relevant'
  if (score >= 5) return 'Relevant'
  return 'Low Relevance'
}

// ─── ErrorBoundary ───────────────────────────────────────────────────────────

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Sub-Components ──────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="bg-card border border-border rounded-lg p-5 space-y-4" style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <div className="space-y-2">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-4/5" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
      <div className="flex justify-between items-center">
        <Skeleton className="h-6 w-24 rounded-full" />
        <Skeleton className="h-8 w-28 rounded-md" />
      </div>
    </div>
  )
}

function PaperCard({
  paper,
  index,
  isExpanded,
  isBookmarked,
  onToggleExpand,
  onToggleBookmark,
}: {
  paper: Paper
  index: number
  isExpanded: boolean
  isBookmarked: boolean
  onToggleExpand: () => void
  onToggleBookmark: () => void
}) {
  const title = paper?.title ?? 'Untitled Paper'
  const authors = Array.isArray(paper?.authors) ? paper.authors : []
  const abstract = paper?.abstract ?? ''
  const publicationDate = paper?.publication_date ?? ''
  const arxivUrl = paper?.arxiv_url ?? ''
  const categories = Array.isArray(paper?.categories) ? paper.categories : []
  const keyFindings = Array.isArray(paper?.key_findings) ? paper.key_findings : []
  const methodology = paper?.methodology ?? ''
  const relevanceScore = typeof paper?.relevance_score === 'number' ? paper.relevance_score : 0
  const relevanceExplanation = paper?.relevance_explanation ?? ''

  const truncatedAbstract = abstract.length > 250 ? abstract.slice(0, 250) + '...' : abstract

  return (
    <div className="bg-card border border-border rounded-lg transition-all duration-200 hover:border-primary/40 hover:shadow-md" style={{ boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
      <div className="p-5 space-y-3">
        {/* Title Row */}
        <div className="flex items-start justify-between gap-3">
          <h3
            className="font-serif font-semibold text-lg leading-snug text-foreground cursor-pointer hover:text-primary transition-colors flex-1"
            onClick={() => {
              if (arxivUrl) window.open(arxivUrl, '_blank')
            }}
          >
            {title}
          </h3>
          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              onClick={onToggleBookmark}
              className="p-1.5 rounded-md hover:bg-muted transition-colors"
              aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
            >
              <FiBookmark
                className={`w-4 h-4 ${isBookmarked ? 'fill-primary text-primary' : 'text-muted-foreground'}`}
              />
            </button>
          </div>
        </div>

        {/* Authors & Date */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
          {authors.length > 0 && (
            <span className="font-medium">{authors.join(', ')}</span>
          )}
          {publicationDate && (
            <span className="flex items-center gap-1">
              <FiClock className="w-3 h-3" />
              {publicationDate}
            </span>
          )}
        </div>

        {/* Categories */}
        {categories.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat, ci) => (
              <Badge key={ci} variant="secondary" className="text-xs font-normal px-2 py-0.5">
                {cat}
              </Badge>
            ))}
          </div>
        )}

        {/* Abstract */}
        {abstract && (
          <p className="text-sm text-foreground/80 leading-relaxed">
            {isExpanded ? abstract : truncatedAbstract}
          </p>
        )}

        {/* Expanded Sections */}
        {isExpanded && (
          <div className="space-y-4 pt-2 border-t border-border/60">
            {/* Key Findings */}
            {keyFindings.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold flex items-center gap-1.5 text-foreground">
                  <FiCheckCircle className="w-4 h-4 text-green-600" />
                  Key Findings
                </h4>
                <ul className="space-y-1.5 ml-1">
                  {keyFindings.map((finding, fi) => (
                    <li key={fi} className="text-sm text-foreground/80 flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-primary/60 mt-1.5 flex-shrink-0" />
                      {finding}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Methodology */}
            {methodology && (
              <div className="space-y-2">
                <h4 className="text-sm font-semibold flex items-center gap-1.5 text-foreground">
                  <FiLayers className="w-4 h-4 text-accent" />
                  Methodology
                </h4>
                <div className="text-sm text-foreground/80 leading-relaxed">
                  {renderMarkdown(methodology)}
                </div>
              </div>
            )}

            {/* Relevance Explanation */}
            {relevanceExplanation && (
              <div className="space-y-1.5">
                <h4 className="text-sm font-semibold flex items-center gap-1.5 text-foreground">
                  <FiStar className="w-4 h-4 text-amber-500" />
                  Relevance
                </h4>
                <p className="text-sm text-foreground/80">{relevanceExplanation}</p>
              </div>
            )}
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-2">
            {/* Relevance Score */}
            <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border ${getScoreColor(relevanceScore)}`}>
              {relevanceScore}/10 &middot; {getScoreLabel(relevanceScore)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {arxivUrl && (
              <Button
                variant="outline"
                size="sm"
                className="text-xs gap-1.5"
                onClick={() => window.open(arxivUrl, '_blank')}
              >
                <FiExternalLink className="w-3.5 h-3.5" />
                Open on arXiv
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="text-xs gap-1"
              onClick={onToggleExpand}
            >
              {isExpanded ? (
                <>
                  Collapse <FiChevronUp className="w-3.5 h-3.5" />
                </>
              ) : (
                <>
                  View Details <FiChevronDown className="w-3.5 h-3.5" />
                </>
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function AgentStatusPanel({ activeAgentId }: { activeAgentId: string | null }) {
  return (
    <div className="bg-card border border-border rounded-lg p-4" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.04)' }}>
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-1.5">
        <FiActivity className="w-3.5 h-3.5" />
        Agent Status
      </h3>
      <div className="space-y-2">
        {AGENTS.map((agent) => {
          const isActive = activeAgentId === agent.id
          return (
            <div
              key={agent.id}
              className={`flex items-center gap-2 text-xs px-2.5 py-1.5 rounded-md transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground'}`}
            >
              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isActive ? 'bg-primary animate-pulse' : 'bg-muted-foreground/30'}`} />
              <span className="font-medium">{agent.name}</span>
              <span className="hidden sm:inline text-muted-foreground/70">&middot; {agent.purpose}</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ─── Main Page ───────────────────────────────────────────────────────────────

export default function Page() {
  const [query, setQuery] = useState('')
  const [searchResult, setSearchResult] = useState<SearchResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expandedPapers, setExpandedPapers] = useState<Set<number>>(new Set())
  const [bookmarks, setBookmarks] = useState<Paper[]>([])
  const [bookmarksPanelOpen, setBookmarksPanelOpen] = useState(false)
  const [hasSearched, setHasSearched] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const [sampleMode, setSampleMode] = useState(false)
  const [bookmarksLoaded, setBookmarksLoaded] = useState(false)
  const searchInputRef = useRef<HTMLInputElement>(null)

  // Load bookmarks from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('arxiv-bookmarks')
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed)) {
          setBookmarks(parsed)
        }
      } catch {
        // ignore
      }
    }
    setBookmarksLoaded(true)
  }, [])

  // Persist bookmarks
  useEffect(() => {
    if (bookmarksLoaded) {
      localStorage.setItem('arxiv-bookmarks', JSON.stringify(bookmarks))
    }
  }, [bookmarks, bookmarksLoaded])

  // Toggle sample mode
  useEffect(() => {
    if (sampleMode) {
      setSearchResult(SAMPLE_DATA)
      setQuery(SAMPLE_DATA.query_used)
      setHasSearched(true)
      setError(null)
    } else {
      setSearchResult(null)
      setQuery('')
      setHasSearched(false)
      setExpandedPapers(new Set())
      setError(null)
    }
  }, [sampleMode])

  const handleSearch = useCallback(async () => {
    const trimmedQuery = query.trim()
    if (!trimmedQuery) return
    if (sampleMode) return

    setLoading(true)
    setError(null)
    setHasSearched(true)
    setExpandedPapers(new Set())
    setActiveAgentId(MANAGER_AGENT_ID)

    try {
      const result = await callAIAgent(trimmedQuery, MANAGER_AGENT_ID)

      if (result.success) {
        let parsed: any = result?.response?.result

        // Handle double-stringified JSON
        if (typeof parsed === 'string') {
          try {
            parsed = JSON.parse(parsed)
          } catch {
            // not JSON string
          }
        }

        // Handle nested text field
        if (parsed?.text && typeof parsed.text === 'string') {
          try {
            parsed = JSON.parse(parsed.text)
          } catch {
            // not JSON in text
          }
        }

        // Handle message field fallback
        if (!parsed?.papers && result?.response?.message) {
          try {
            parsed = JSON.parse(result.response.message)
          } catch {
            // not JSON in message
          }
        }

        // If parsed is still a string, try one more parse
        if (typeof parsed === 'string') {
          try {
            parsed = JSON.parse(parsed)
          } catch {
            // give up
          }
        }

        const papers = Array.isArray(parsed?.papers) ? parsed.papers : []
        const totalFound = typeof parsed?.total_found === 'number' ? parsed.total_found : papers.length
        const queryUsed = parsed?.query_used ?? trimmedQuery
        const overallSummary = parsed?.overall_summary ?? ''

        setSearchResult({
          papers,
          total_found: totalFound,
          query_used: queryUsed,
          overall_summary: overallSummary,
        })
      } else {
        setError(result?.error ?? 'An unexpected error occurred. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Network error. Please check your connection and try again.')
    } finally {
      setLoading(false)
      setActiveAgentId(null)
    }
  }, [query, sampleMode])

  const toggleExpand = useCallback((index: number) => {
    setExpandedPapers((prev) => {
      const next = new Set(prev)
      if (next.has(index)) {
        next.delete(index)
      } else {
        next.add(index)
      }
      return next
    })
  }, [])

  const toggleBookmark = useCallback((paper: Paper) => {
    setBookmarks((prev) => {
      const exists = prev.some((p) => p.title === paper.title && p.arxiv_url === paper.arxiv_url)
      if (exists) {
        return prev.filter((p) => !(p.title === paper.title && p.arxiv_url === paper.arxiv_url))
      }
      return [...prev, paper]
    })
  }, [])

  const isBookmarked = useCallback(
    (paper: Paper) => {
      return bookmarks.some((p) => p.title === paper.title && p.arxiv_url === paper.arxiv_url)
    },
    [bookmarks]
  )

  const removeBookmark = useCallback((paper: Paper) => {
    setBookmarks((prev) =>
      prev.filter((p) => !(p.title === paper.title && p.arxiv_url === paper.arxiv_url))
    )
  }, [])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        handleSearch()
      }
    },
    [handleSearch]
  )

  const papers = Array.isArray(searchResult?.papers) ? searchResult.papers : []
  const totalFound = searchResult?.total_found ?? papers.length
  const overallSummary = searchResult?.overall_summary ?? ''
  const queryUsed = searchResult?.query_used ?? query

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-sans" style={{ lineHeight: '1.65' }}>
        {/* ─── Header ─── */}
        <header className="fixed top-0 left-0 right-0 z-40 bg-card border-b border-border" style={{ boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
          <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between">
            <h1 className="font-serif font-semibold text-lg tracking-tight text-foreground">
              ArXiv Research Explorer
            </h1>
            <div className="flex items-center gap-3">
              {/* Sample Data Toggle */}
              <div className="flex items-center gap-2">
                <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none">
                  Sample Data
                </Label>
                <Switch
                  id="sample-toggle"
                  checked={sampleMode}
                  onCheckedChange={setSampleMode}
                  disabled={loading}
                />
              </div>
              {/* Bookmarks */}
              <button
                onClick={() => setBookmarksPanelOpen(true)}
                className="relative p-2 rounded-md hover:bg-muted transition-colors"
                aria-label="Open bookmarks"
              >
                <FiBookmark className="w-5 h-5 text-foreground" />
                {bookmarks.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-accent text-accent-foreground rounded-full text-[10px] font-bold flex items-center justify-center">
                    {bookmarks.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        {/* ─── Bookmarks Sheet ─── */}
        <Sheet open={bookmarksPanelOpen} onOpenChange={setBookmarksPanelOpen}>
          <SheetContent className="bg-card">
            <SheetHeader>
              <SheetTitle className="font-serif">Saved Papers</SheetTitle>
              <SheetDescription>
                {bookmarks.length === 0
                  ? 'No saved papers yet. Bookmark papers from search results to save them here.'
                  : `${bookmarks.length} paper${bookmarks.length === 1 ? '' : 's'} saved`}
              </SheetDescription>
            </SheetHeader>
            <ScrollArea className="h-[calc(100vh-120px)] mt-4">
              <div className="space-y-3 pr-2">
                {bookmarks.map((paper, idx) => (
                  <div
                    key={idx}
                    className="border border-border rounded-md p-3 bg-background/50 space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4
                        className="font-serif font-medium text-sm leading-snug text-foreground cursor-pointer hover:text-primary transition-colors"
                        onClick={() => {
                          if (paper?.arxiv_url) window.open(paper.arxiv_url, '_blank')
                        }}
                      >
                        {paper?.title ?? 'Untitled'}
                      </h4>
                      <button
                        onClick={() => removeBookmark(paper)}
                        className="p-1 rounded hover:bg-muted transition-colors flex-shrink-0"
                        aria-label="Remove bookmark"
                      >
                        <FiX className="w-3.5 h-3.5 text-muted-foreground" />
                      </button>
                    </div>
                    {paper?.publication_date && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <FiClock className="w-3 h-3" />
                        {paper.publication_date}
                      </p>
                    )}
                    {Array.isArray(paper?.authors) && paper.authors.length > 0 && (
                      <p className="text-xs text-muted-foreground truncate">
                        {paper.authors.join(', ')}
                      </p>
                    )}
                    {paper?.arxiv_url && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs gap-1 h-7 px-2 mt-1"
                        onClick={() => window.open(paper.arxiv_url, '_blank')}
                      >
                        <FiExternalLink className="w-3 h-3" />
                        Open on arXiv
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </SheetContent>
        </Sheet>

        {/* ─── Main Content ─── */}
        <main className="pt-14">
          {/* Search / Home (initial state) */}
          {!hasSearched && !loading && (
            <div className="min-h-[calc(100vh-56px)] flex flex-col items-center justify-center px-4">
              <div className="max-w-xl w-full text-center space-y-6">
                <div className="space-y-2">
                  <h2 className="font-serif text-4xl font-semibold tracking-tight text-foreground">
                    ArXiv Research Explorer
                  </h2>
                  <p className="text-muted-foreground text-base">
                    Discover and understand academic research, faster
                  </p>
                </div>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      ref={searchInputRef}
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Enter your research idea or topic..."
                      className="pl-10 h-12 text-base bg-card border-border"
                    />
                  </div>
                  <Button
                    onClick={handleSearch}
                    disabled={!query.trim() || loading}
                    className="h-12 px-6 font-medium"
                  >
                    Explore Research
                  </Button>
                </div>
                {/* Bookmarked chips */}
                {bookmarks.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">
                      Saved Papers
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {bookmarks.map((paper, idx) => (
                        <Badge
                          key={idx}
                          variant="secondary"
                          className="text-xs cursor-pointer hover:bg-muted font-normal"
                          onClick={() => {
                            if (paper?.arxiv_url) window.open(paper.arxiv_url, '_blank')
                          }}
                        >
                          <FiBookmark className="w-3 h-3 mr-1 fill-primary text-primary" />
                          {(paper?.title ?? 'Untitled').slice(0, 40)}
                          {(paper?.title ?? '').length > 40 ? '...' : ''}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Results View */}
          {(hasSearched || loading) && (
            <div className="max-w-4xl mx-auto px-4 py-6 space-y-5">
              {/* Compact search bar */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Search for research topics..."
                    className="pl-10 h-10 bg-card border-border"
                    disabled={loading}
                  />
                </div>
                <Button
                  onClick={handleSearch}
                  disabled={!query.trim() || loading || sampleMode}
                  className="h-10 px-5 font-medium"
                >
                  {loading ? (
                    <>
                      <FiLoader className="w-4 h-4 mr-1.5 animate-spin" />
                      Searching...
                    </>
                  ) : (
                    'Search'
                  )}
                </Button>
              </div>

              {/* Loading State */}
              {loading && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FiLoader className="w-4 h-4 animate-spin" />
                    <span>Searching arXiv and analyzing papers... This may take a moment.</span>
                  </div>
                  <SkeletonCard />
                  <SkeletonCard />
                  <SkeletonCard />
                </div>
              )}

              {/* Error State */}
              {error && !loading && (
                <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-5 flex items-start gap-3">
                  <FiAlertCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-destructive">Something went wrong</p>
                    <p className="text-sm text-foreground/70">{error}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleSearch}
                      className="mt-1"
                    >
                      Try Again
                    </Button>
                  </div>
                </div>
              )}

              {/* Results */}
              {!loading && !error && searchResult && (
                <div className="space-y-5">
                  {/* Summary Section */}
                  <div className="space-y-3">
                    <div className="flex items-baseline justify-between flex-wrap gap-2">
                      <h2 className="font-serif text-xl font-semibold text-foreground">
                        Found {totalFound} paper{totalFound === 1 ? '' : 's'} for &ldquo;{queryUsed}&rdquo;
                      </h2>
                    </div>
                    {overallSummary && (
                      <div className="bg-secondary/50 border border-border rounded-lg p-4">
                        <div className="text-sm text-foreground/80 leading-relaxed">
                          {renderMarkdown(overallSummary)}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Paper Cards */}
                  {papers.length > 0 ? (
                    <div className="space-y-4">
                      {papers.map((paper, index) => (
                        <PaperCard
                          key={index}
                          paper={paper}
                          index={index}
                          isExpanded={expandedPapers.has(index)}
                          isBookmarked={isBookmarked(paper)}
                          onToggleExpand={() => toggleExpand(index)}
                          onToggleBookmark={() => toggleBookmark(paper)}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="text-center py-16 space-y-3">
                      <FiSearch className="w-10 h-10 text-muted-foreground/40 mx-auto" />
                      <p className="text-muted-foreground font-medium">No papers found for your query</p>
                      <p className="text-sm text-muted-foreground/70">
                        Try a broader or different topic to discover more research.
                      </p>
                    </div>
                  )}

                  {/* Agent Status */}
                  <AgentStatusPanel activeAgentId={activeAgentId} />
                </div>
              )}

              {/* Empty state after search with no results and no error */}
              {!loading && !error && !searchResult && hasSearched && (
                <div className="text-center py-16 space-y-3">
                  <FiSearch className="w-10 h-10 text-muted-foreground/40 mx-auto" />
                  <p className="text-muted-foreground font-medium">No results yet</p>
                  <p className="text-sm text-muted-foreground/70">
                    Enter a research topic and click Search to get started.
                  </p>
                </div>
              )}
            </div>
          )}
        </main>
      </div>
    </ErrorBoundary>
  )
}
