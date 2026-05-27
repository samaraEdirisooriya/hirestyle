import React, { createContext, useContext, useReducer, useEffect } from 'react';
import { getSavedStyles, getMembers, getSessions } from '../utils/storage';

const AppContext = createContext(null);

const initialState = {
  savedStyles: [],
  members: [],
  sessions: [],
  currentUser: { name: 'Designer', role: 'Designer' },
};

function reducer(state, action) {
  switch (action.type) {
    case 'LOAD_DATA':
      return { ...state, ...action.payload };
    case 'ADD_STYLE':
      return { ...state, savedStyles: [action.payload, ...state.savedStyles] };
    case 'DELETE_STYLE':
      return { ...state, savedStyles: state.savedStyles.filter(s => s.id !== action.payload) };
    case 'SET_MEMBERS':
      return { ...state, members: action.payload };
    case 'ADD_SESSION':
      return { ...state, sessions: [action.payload, ...state.sessions] };
    default:
      return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  useEffect(() => {
    dispatch({
      type: 'LOAD_DATA',
      payload: {
        savedStyles: getSavedStyles(),
        members: getMembers(),
        sessions: getSessions(),
      },
    });
  }, []);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
}

export const useApp = () => useContext(AppContext);
