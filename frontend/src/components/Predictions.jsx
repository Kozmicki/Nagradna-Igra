import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AppContext } from '../context/AppContext';

const Predictions = () => {
  const { matches, email, predictions, setPredictions } = useContext(AppContext);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [home, setHome] = useState('');
  const [away, setAway] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();
    const pred = { matchId: matches[currentIndex]._id, home: parseInt(home), away: parseInt(away) };
    setPredictions([...predictions, pred]);
    if (currentIndex < matches.length - 1) {
      setCurrentIndex(currentIndex + 1);
      setHome('');
      setAway('');
    } else {
      navigate('/email');
    }
  };

  if (matches.length === 0) return <div>Loading...</div>;

  const match = matches[currentIndex];

  return (
    <div>
      <h1>Predict the score</h1>
      <p>{match.homeTeam} vs {match.awayTeam}</p>
      <form onSubmit={handleSubmit}>
        <input type="number" placeholder="Home score" value={home} onChange={(e) => setHome(e.target.value)} required min="0" />
        <input type="number" placeholder="Away score" value={away} onChange={(e) => setAway(e.target.value)} required min="0" />
        <button type="submit">Dalje</button>
      </form>
    </div>
  );
};

export default Predictions;