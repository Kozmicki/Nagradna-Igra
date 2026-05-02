import React from 'react';
import { useNavigate } from 'react-router-dom';

const Welcome = () => {
  const navigate = useNavigate();

  return (
    <div>
      <h1>Welcome to Nagradna Igra</h1>
      <p>Predict the scores of today's matches and win prizes!</p>
      <button onClick={() => navigate('/matches')}>Dalje</button>
    </div>
  );
};

export default Welcome;