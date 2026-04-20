import { useEffect, useMemo, useState } from 'react'
import './App.css'

const QUOTE_API_URL = 'https://api.quotable.io/random'
const BACKUP_QUOTE_API_URL = 'https://dummyjson.com/quotes/random'
const LIKED_QUOTES_STORAGE_KEY = 'likedQuotes'
const LOCAL_FALLBACK_QUOTES = [
  {
    id: 'local-1',
    content: 'Small progress each day adds up to big results.',
    author: 'Satya Nani',
  },
  {
    id: 'local-2',
    content: 'Discipline is choosing between what you want now and what you want most.',
    author: 'Abraham Lincoln',
  },
  {
    id: 'local-3',
    content: 'Success is the sum of small efforts repeated day in and day out.',
    author: 'Robert Collier',
  },
  {
    id: 'local-4',
    content: 'You do not have to be extreme, just consistent.',
    author: 'Unknown',
  },
]

function getStoredLikedQuotes() {
  try {
    const rawData = localStorage.getItem(LIKED_QUOTES_STORAGE_KEY)
    if (!rawData) return []

    const parsedData = JSON.parse(rawData)
    return Array.isArray(parsedData) ? parsedData : []
  } catch {
    return []
  }
}

function App() {
  const [quoteId, setQuoteId] = useState('')
  const [quote, setQuote] = useState('')
  const [author, setAuthor] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [likedQuotes, setLikedQuotes] = useState(() => getStoredLikedQuotes())

  const isCurrentQuoteLiked = useMemo(
    () => likedQuotes.some((likedQuote) => likedQuote.id === quoteId),
    [likedQuotes, quoteId],
  )

  const fetchQuote = async () => {
    setLoading(true)
    setError('')

    try {
      let data

      try {
        const primaryResponse = await fetch(QUOTE_API_URL)
        if (!primaryResponse.ok) {
          throw new Error('Primary quote API failed')
        }

        data = await primaryResponse.json()
        setQuoteId(data._id)
        setQuote(data.content)
        setAuthor(data.author)
      } catch {
        const backupResponse = await fetch(BACKUP_QUOTE_API_URL)
        if (!backupResponse.ok) {
          throw new Error('Backup quote API failed')
        }

        data = await backupResponse.json()
        setQuoteId(String(data.id))
        setQuote(data.quote)
        setAuthor(data.author)
        setError('Primary quote API is unavailable, using backup source.')
      }
    } catch {
      const randomIndex = Math.floor(Math.random() * LOCAL_FALLBACK_QUOTES.length)
      const fallbackQuote = LOCAL_FALLBACK_QUOTES[randomIndex]

      setQuoteId(fallbackQuote.id)
      setQuote(fallbackQuote.content)
      setAuthor(fallbackQuote.author)
      setError('Online quote APIs are unavailable, using local fallback quotes.')
    } finally {
      setLoading(false)
    }
  }

  const handleToggleLike = () => {
    if (!quoteId || !quote || !author) return

    setLikedQuotes((previousLikedQuotes) => {
      const alreadyLiked = previousLikedQuotes.some(
        (likedQuote) => likedQuote.id === quoteId,
      )

      if (alreadyLiked) {
        return previousLikedQuotes.filter((likedQuote) => likedQuote.id !== quoteId)
      }

      return [
        ...previousLikedQuotes,
        {
          id: quoteId,
          content: quote,
          author,
        },
      ]
    })
  }

  const removeLikedQuote = (quoteIdToRemove) => {
    setLikedQuotes((previousLikedQuotes) =>
      previousLikedQuotes.filter((likedQuote) => likedQuote.id !== quoteIdToRemove),
    )
  }

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      fetchQuote()
    }, 0)

    return () => clearTimeout(timeoutId)
  }, [])

  useEffect(() => {
    localStorage.setItem(LIKED_QUOTES_STORAGE_KEY, JSON.stringify(likedQuotes))
  }, [likedQuotes])

  return (
    <main className="app">
      <section className="quote-card" aria-live="polite">
        <p className="quote-label">Daily Motivation</p>
        <p className="quote-content">
          {loading ? 'Loading...' : `"${quote}"`}
        </p>
        <p className="quote-author">{loading ? '' : `- ${author}`}</p>
        {!loading && error ? <p className="quote-error">{error}</p> : null}

        <div className="actions">
          <button
            className="button button-primary"
            onClick={fetchQuote}
            disabled={loading}
            type="button"
          >
            {loading ? 'Loading...' : 'New Quote'}
          </button>
          <button
            className={`button button-like ${isCurrentQuoteLiked ? 'liked' : ''}`}
            onClick={handleToggleLike}
            type="button"
            disabled={loading}
          >
            {isCurrentQuoteLiked ? 'Unlike ❤️' : 'Like ❤️'}
          </button>
        </div>
      </section>

      <section className="liked-section">
        <h2 className="liked-title">Liked Quotes ({likedQuotes.length})</h2>
        {likedQuotes.length === 0 ? (
          <p className="empty-state">No liked quotes yet</p>
        ) : (
          <ul className="liked-list">
            {likedQuotes.map((likedQuote) => (
              <li key={likedQuote.id} className="liked-item">
                <p className="liked-content">"{likedQuote.content}"</p>
                <div className="liked-footer">
                  <span className="liked-author">- {likedQuote.author}</span>
                  <button
                    className="button button-remove"
                    type="button"
                    onClick={() => removeLikedQuote(likedQuote.id)}
                  >
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}

export default App
