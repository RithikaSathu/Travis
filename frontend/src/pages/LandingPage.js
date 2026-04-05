import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

const LandingPage = () => {
  const [spaceCount, setSpaceCount] = useState(0);
  const navigate = useNavigate();

  // ✅ Navigate to customer register page
  const handleCustomerLogin = () => {
    navigate('/register'); // ⬅ Redirect to registration first
  };

  // ✅ Handle spacebar press for agent login
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space') {
        setSpaceCount((prev) => prev + 1);
      } else {
        setSpaceCount(0); // Reset if other key is pressed
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // ✅ Trigger beep + open agent dashboard
  useEffect(() => {
    if (spaceCount === 4) {
      playBeep();
      setTimeout(() => {
        window.open('http://127.0.0.1:5500/backend/agent/chat.html', '_blank');
        setSpaceCount(0);
      }, 300); // Give a slight delay after beep
    }
  }, [spaceCount]);

  // ✅ Beep function
  const playBeep = () => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(600, ctx.currentTime);
    oscillator.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.2);
  };

  return (
    <div className="landing-page" style={{ textAlign: 'center', marginTop: '100px' }}>
      <h1>🏦 Welcome to VISTA Banking Assistant</h1>
      <p>
        Press <strong>Spacebar</strong> 4 times to open the <em>Agent Dashboard</em><br />
        or click the button below to log in as a <strong>Customer</strong>.
      </p>

      <button
        onClick={handleCustomerLogin}
        style={{
          marginTop: '40px',
          padding: '12px 28px',
          fontSize: '16px',
          backgroundColor: '#0077cc',
          color: '#fff',
          border: 'none',
          borderRadius: '8px',
          cursor: 'pointer'
        }}
      >
        👤 Customer Login
      </button>
    </div>
  );
};

export default LandingPage;
