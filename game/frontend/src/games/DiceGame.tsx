import { useState, useEffect } from 'react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

interface GameState {
  sessionId: string | null;
  balance: number;
  currency: string;
  isLoading: boolean;
  error: string | null;
}

interface PlayResult {
  result: number;
  win: boolean;
  winAmount: number;
  roundId: string;
}

interface HistoryItem {
  result: number;
  win: boolean;
  bet: number;
  winAmount: number;
}

function DiceGame() {
  const [gameState, setGameState] = useState<GameState>({
    sessionId: null,
    balance: 0,
    currency: 'USD',
    isLoading: true,
    error: null,
  });
  const [selectedBet, setSelectedBet] = useState<number>(10);
  const [lastResult, setLastResult] = useState<PlayResult | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const availableBets = [10, 25, 50, 100];

  useEffect(() => {
    initGame();
  }, []);

  const initGame = async () => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    const operator = params.get('operator') || 'demo';

    if (!token) {
      setGameState((prev) => ({
        ...prev,
        isLoading: false,
        error: 'No token provided',
      }));
      return;
    }

    try {
      const response = await fetch(`${API_URL}/game/dice/init`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, operator }),
      });

      if (!response.ok) {
        throw new Error('Failed to initialize game');
      }

      const data = await response.json();
      setGameState({
        sessionId: data.sessionId,
        balance: data.balance,
        currency: data.currency,
        isLoading: false,
        error: null,
      });
    } catch (error) {
      setGameState((prev) => ({
        ...prev,
        isLoading: false,
        error: error instanceof Error ? error.message : 'Failed to initialize',
      }));
    }
  };

  const play = async (choice: 'high' | 'low') => {
    if (!gameState.sessionId || isPlaying) return;

    if (gameState.balance < selectedBet) {
      setGameState((prev) => ({ ...prev, error: 'Insufficient balance' }));
      return;
    }

    setIsPlaying(true);
    setLastResult(null);
    setGameState((prev) => ({ ...prev, error: null }));

    try {
      const response = await fetch(`${API_URL}/game/dice/play`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: gameState.sessionId,
          betAmount: selectedBet,
          choice,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || 'Play failed');
      }

      const data = await response.json();
      setLastResult(data);
      setGameState((prev) => ({ ...prev, balance: data.balance }));

      setHistory((prev) => [
        {
          result: data.result,
          win: data.win,
          bet: selectedBet,
          winAmount: data.winAmount,
        },
        ...prev.slice(0, 9),
      ]);

      if (window.parent !== window) {
        window.parent.postMessage(
          { type: 'BALANCE_UPDATE', balance: data.balance },
          '*',
        );
      }
    } catch (error) {
      setGameState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Play failed',
      }));
    } finally {
      setIsPlaying(false);
    }
  };

  if (gameState.isLoading) {
    return (
      <div className="game-container">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading game...</p>
        </div>
      </div>
    );
  }

  if (gameState.error && !gameState.sessionId) {
    return (
      <div className="game-container">
        <div className="error-message">{gameState.error}</div>
      </div>
    );
  }

  return (
    <div className="game-container">
      <div className="game-header">
        <div className="icon">🎲</div>
        <h1>DICE GAME</h1>
        <p>Choose High or Low!</p>
      </div>

      <div className="balance-display">
        <div className="label">Balance</div>
        <div className="amount">
          {gameState.balance.toFixed(2)} {gameState.currency}
        </div>
      </div>

      {gameState.error && <div className="error-message">{gameState.error}</div>}

      <div className="bet-section">
        <h3>Select Bet Amount</h3>
        <div className="bet-options">
          {availableBets.map((bet) => (
            <button
              key={bet}
              className={`bet-btn ${selectedBet === bet ? 'selected' : ''}`}
              onClick={() => setSelectedBet(bet)}
              disabled={isPlaying}
            >
              {bet}
            </button>
          ))}
        </div>
      </div>

      <div className="choice-section">
        <button
          className="choice-btn low"
          onClick={() => play('low')}
          disabled={isPlaying || gameState.balance < selectedBet}
        >
          <span>LOW</span>
          <span style={{ fontSize: '1rem' }}>1-50</span>
        </button>
        <button
          className="choice-btn high"
          onClick={() => play('high')}
          disabled={isPlaying || gameState.balance < selectedBet}
        >
          <span>HIGH</span>
          <span style={{ fontSize: '1rem' }}>51-100</span>
        </button>
      </div>

      {isPlaying && (
        <div className="result-section">
          <div className="spinner"></div>
          <p>Rolling...</p>
        </div>
      )}

      {lastResult && !isPlaying && (
        <div className={`result-section ${lastResult.win ? 'win' : 'lose'}`}>
          <div className="result-number">{lastResult.result}</div>
          <div className="result-text">
            {lastResult.result > 50 ? 'HIGH' : 'LOW'} -{' '}
            {lastResult.win ? 'YOU WIN!' : 'YOU LOSE'}
          </div>
          <div className={`result-amount ${lastResult.win ? 'win' : 'lose'}`}>
            {lastResult.win ? `+${lastResult.winAmount}` : `-${selectedBet}`}
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="history-section">
          <h4>Recent Results</h4>
          <div className="history-list">
            {history.map((item, i) => (
              <span key={i} className={`history-item ${item.win ? 'win' : 'lose'}`}>
                {item.result}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default DiceGame;
