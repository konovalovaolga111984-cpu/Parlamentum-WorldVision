// Это серверный компонент, "use client" здесь НЕЛЬЗЯ
import Link from 'next/link';

export default function HomePage() {
  return (
    <main style={{ 
      minHeight: '100vh', 
      display: 'flex', 
      flexDirection: 'column',
      alignItems: 'center', 
      justifyContent: 'center', 
      background: '#0f172a', 
      color: 'white',
      fontFamily: 'sans-serif',
      textAlign: 'center',
      padding: '20px'
    }}>
      <h1 style={{ fontSize: '3rem', marginBottom: '20px' }}>🌍 Parlamentum WorldVision</h1>
      <p style={{ fontSize: '1.2rem', marginBottom: '40px', color: '#94a3b8' }}>
        Сайт успешно запущен! Главная страница временно упрощена для устранения ошибки 404.
      </p>
      
      <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link 
          href="/login" 
          style={{ 
            padding: '12px 24px', 
            background: '#1a237e', 
            color: 'white', 
            textDecoration: 'none', 
            borderRadius: '8px',
            fontWeight: 'bold'
          }}
        >
          Войти в систему
        </Link>
        
        <Link 
          href="/register" 
          style={{ 
            padding: '12px 24px', 
            background: '#ffd700', 
            color: 'black', 
            textDecoration: 'none', 
            borderRadius: '8px',
            fontWeight: 'bold'
          }}
        >
          Регистрация команды
        </Link>
        
        <Link 
          href="/leaderboard" 
          style={{ 
            padding: '12px 24px', 
            background: 'transparent',
            border: '2px solid #ffd700',
            color: '#ffd700', 
            textDecoration: 'none', 
            borderRadius: '8px',
            fontWeight: 'bold'
          }}
        >
          Рейтинг
        </Link>
      </div>
    </main>
  );
}
