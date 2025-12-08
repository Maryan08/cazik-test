import { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5555';
const GAME_URL = import.meta.env.VITE_GAME_URL || 'http://localhost:4001';

interface Player {
  id: string;
  username: string;
  balance: number;
  currency: string;
}

interface Game {
  code: string;
  name: string;
  icon: string;
  description: string;
}

const games: Game[] = [
  {
    code: 'dice',
    name: 'Dice',
    icon: '🎲',
    description: 'Guess high or low!',
  },
  {
    code: 'coinflip',
    name: 'Coin Flip',
    icon: '🪙',
    description: 'Heads or Tails?',
  },
];

function App() {
  const [player, setPlayer] = useState<Player | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [activeGame, setActiveGame] = useState<Game | null>(null);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);

  useEffect(() => {
    const savedToken = localStorage.getItem('casino_token');
    if (savedToken) {
      validateToken(savedToken);
    }
  }, []);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.data.type === 'BALANCE_UPDATE') {
        setPlayer((prev) =>
          prev ? { ...prev, balance: event.data.balance } : null,
        );
      } else if (event.data.type === 'GAME_CLOSE') {
        closeGame();
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  const validateToken = async (savedToken: string) => {
    try {
      const response = await fetch(`${API_URL}/api/players/token/${savedToken}`);
      const data = await response.json();
      if (data.success) {
        setPlayer(data.player);
        setToken(savedToken);
      } else {
        localStorage.removeItem('casino_token');
      }
    } catch {
      localStorage.removeItem('casino_token');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/players/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();

      if (data.success) {
        setPlayer(data.player);
        setToken(data.token);
        localStorage.setItem('casino_token', data.token);
      } else {
        setError(data.error || 'Login failed');
      }
    } catch {
      setError('Connection error');
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    try {
      const response = await fetch(`${API_URL}/api/players/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();

      if (data.success) {
        setIsRegistering(false);
        setError('');
        const loginResponse = await fetch(`${API_URL}/api/players/login`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        const loginData = await loginResponse.json();
        if (loginData.success) {
          setPlayer(loginData.player);
          setToken(loginData.token);
          localStorage.setItem('casino_token', loginData.token);
        }
      } else {
        setError(data.error || 'Registration failed');
      }
    } catch {
      setError('Connection error');
    }
  };

  const handleLogout = () => {
    setPlayer(null);
    setToken(null);
    localStorage.removeItem('casino_token');
  };

  const openGame = (game: Game) => {
    setActiveGame(game);
  };

  const closeGame = async () => {
    setActiveGame(null);
    if (token) {
      await validateToken(token);
    }
  };

  const getGameUrl = () => {
    if (!activeGame || !token) return '';
    return `${GAME_URL}/${activeGame.code}?token=${token}&operator=demo`;
  };

  if (!player) {
    return (
      <div className="container">
        <div className="login-form">
          <h2>{isRegistering ? 'Register' : 'Login'}</h2>
          <form onSubmit={isRegistering ? handleRegister : handleLogin}>
            <div className="form-group">
              <label>Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary">
              {isRegistering ? 'Register' : 'Login'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setIsRegistering(!isRegistering)}
            >
              {isRegistering ? 'Back to Login' : 'Create Account'}
            </button>
            {error && <p className="error">{error}</p>}
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="casino-header">
        <h1>🎰 DEMO CASINO</h1>
        <p>Welcome to the best gaming experience!</p>
      </div>

      <div className="player-info">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <div>
            <p>
              Player: <strong>{player.username}</strong>
            </p>
            <p className="balance">
              Balance: {player.balance.toFixed(2)} {player.currency}
            </p>
          </div>
          <button onClick={handleLogout} className="btn btn-secondary" style={{ width: 'auto' }}>
            Logout
          </button>
        </div>
      </div>

      <h2>Available Games:</h2>
      <div className="games-grid">
        {games.map((game) => (
          <div key={game.code} className="game-card" onClick={() => openGame(game)}>
            <div className="icon">{game.icon}</div>
            <h3>{game.name}</h3>
            <p>{game.description}</p>
          </div>
        ))}
      </div>

      {activeGame && (
        <div className="game-iframe-container">
          <div className="game-iframe-header">
            <h3>
              {activeGame.icon} {activeGame.name}
            </h3>
            <button className="close-btn" onClick={closeGame}>
              Close Game
            </button>
          </div>
          <iframe src={getGameUrl()} className="game-iframe" title={activeGame.name} />
        </div>
      )}
    </div>
  );
}

export default App;
