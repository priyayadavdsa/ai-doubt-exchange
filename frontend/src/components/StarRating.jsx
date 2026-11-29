
function StarRating({ value, onChange, disabled = false }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
      }}
    >
      {[1, 2, 3, 4, 5].map(star => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          disabled={disabled}
          aria-label={`Rate ${star} out of 5 stars`}
          style={{
            border: 'none',
            background: 'transparent',
            padding: '2px',
            fontSize: '27px',
            cursor: disabled ? 'not-allowed' : 'pointer',
            color: star <= value ? '#f59e0b' : '#cbd5e1',
            transition: 'color 0.2s',
          }}
        >
          ★
        </button>
      ))}
    </div>
  )
}

export default StarRating
