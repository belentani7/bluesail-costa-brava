// ErrorFallback - Error boundary fallback UI
// BELENTANI project

export const ErrorFallback = ({ message }: { message: string }) => {
  return (
    <div style={{
      color: '#ff4444',
      padding: '2rem',
      border: '1px solid #ff4444',
      borderRadius: '0.5rem',
      textAlign: 'center'
    }}>
      <p>{message}</p>
    </div>
  );
};