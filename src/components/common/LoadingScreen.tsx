// LoadingScreen - Loading state UI
// BELENTANI project

export const LoadingScreen = ({ text }: { text: string }) => {
  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'rgba(10,10,15,0.9)',
      color: '#fff'
    }}>
      <p>{text}</p>
    </div>
  );
};