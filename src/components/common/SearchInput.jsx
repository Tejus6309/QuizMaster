import { X } from '../icons/Icons.jsx'

// Simple SVG Search Icon
function SearchIcon({ className = '' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  )
}

/**
 * Controlled search input; parent applies debounce
 * Practical topics: Search patterns & Debounce
 */
export default function SearchInput({ value, onChange, placeholder = 'Search...', className = '', id = 'search-input' }) {
  return (
    <div className={`qm-search-wrapper ${className}`}>
      <span className="qm-search-icon"><SearchIcon /></span>
      <input
        id={id}
        type="search"
        aria-label={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="qm-search-input"
      />
      {value && (
        <button type="button" className="qm-search-clear" onClick={() => onChange('')} aria-label="Clear search">
          <X />
        </button>
      )}
    </div>
  )
}
