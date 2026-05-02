import { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AppContext } from '../context/AppContext';

const EmailInput = () => {
  const { predictions } = useContext(AppContext);
  const [inputEmail, setInputEmail] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    // validate email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(inputEmail)) {
      setError('Invalid email format');
      return;
    }
    try {
      await axios.post('http://localhost:5000/api/users/predict', {
        email: inputEmail,
        predictions
      });
      navigate('/thankyou');
    } catch (err) {
      setError(err.response?.data?.error || 'Error submitting predictions');
    }
  };

  return (
    <div>
      <h1>Enter your email</h1>
      <form onSubmit={handleSubmit}>
        <input type="email" value={inputEmail} onChange={(e) => setInputEmail(e.target.value)} required />
        <button type="submit">Dalje</button>
        {error && <p style={{ color: 'red' }}>{error}</p>}
      </form>
    </div>
  );
};

export default EmailInput;