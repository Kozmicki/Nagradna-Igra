import { createContext, useState } from 'react';

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [email, setEmail] = useState('');
  const [predictions, setPredictions] = useState([]);
  const [matches, setMatches] = useState([]);

  return (
    <AppContext.Provider value={{ email, setEmail, predictions, setPredictions, matches, setMatches }}>
      {children}
    </AppContext.Provider>
  );
};