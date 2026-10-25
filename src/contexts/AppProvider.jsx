import { useState } from 'react';
import { AppContext } from './AppContext.js';
import mockData from '../data/mockData.js';

export default function AppProvider({ children }) {
  const [data, setData] = useState(mockData);
  return <AppContext.Provider value={{ data, setData }}>{children}</AppContext.Provider>;
}
