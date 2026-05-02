import { useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AppContext } from '../context/AppContext';

const Matches = () => {
  const { matches, setMatches } = useContext(AppContext);
  const navigate = useNavigate();

  useEffect(() => {
    axios.get('http://localhost:5000/api/matches/today')
      .then(res => setMatches(res.data))
      .catch(err => console.log(err));
  }, [setMatches]);

  return (
    <div>
      <h1>Today's Matches</h1>
      {matches.map(match => (
        <div key={match._id}>
          <p>{match.homeTeam} vs {match.awayTeam}</p>
        </div>
      ))}
      <button onClick={() => navigate('/predictions')}>Dalje</button>
    </div>
  );
};

export default Matches;