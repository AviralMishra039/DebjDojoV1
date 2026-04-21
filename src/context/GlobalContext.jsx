import { createContext, useContext, useState } from 'react';

const GlobalContext = createContext(null);

export function GlobalProvider({ children }) {
  const [goalType, setGoalType] = useState('');            // e.g. "savings", "debt-payoff", "investment"
  const [targetAmount, setTargetAmount] = useState('');     // string for form binding
  const [stakeAmount, setStakeAmount] = useState('');       // amount user "stakes" for accountability
  const [duration, setDuration] = useState('');             // e.g. "30 days", "3 months"
  const [chatHistory, setChatHistory] = useState([]);       // [{ role, content }]
  const [parsedStatement, setParsedStatement] = useState(''); // markdown from LlamaParse
  const [verdict, setVerdict] = useState(null);             // { passed: bool, summary: string, details: string }
  const [topShameSpends, setTopShameSpends] = useState([]); // [{ merchant, amount, roast }]

  const value = {
    goalType, setGoalType,
    targetAmount, setTargetAmount,
    stakeAmount, setStakeAmount,
    duration, setDuration,
    chatHistory, setChatHistory,
    parsedStatement, setParsedStatement,
    verdict, setVerdict,
    topShameSpends, setTopShameSpends,
  };

  return (
    <GlobalContext.Provider value={value}>
      {children}
    </GlobalContext.Provider>
  );
}

export function useGlobal() {
  const ctx = useContext(GlobalContext);
  if (!ctx) throw new Error('useGlobal must be used within <GlobalProvider>');
  return ctx;
}

export default GlobalContext;
