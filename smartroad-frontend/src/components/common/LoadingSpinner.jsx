export default function LoadingSpinner({ size = 40, message = '' }) {
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 16,
      padding: 40,
    }}>
      <div
        style={{
          width: size,
          height: size,
          border: '3px solid rgba(140, 176, 102, 0.2)',
          borderTopColor: '#8CB066',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
          boxShadow: '0 0 15px rgba(140, 176, 102, 0.5)',
        }}
      />
      {message && (
        <span style={{ fontSize: 14, color: '#A9B8A5', fontWeight: 500 }}>
          {message}
        </span>
      )}
    </div>
  );
}
