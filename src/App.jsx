import React from 'react';
import './App.css';
import './Auth.css';
import Login from './components/FirstPage/Login';
import Registration from './components/FirstPage/Registration';
import { LanguageProvider } from './components/FirstPage/LanguageContext';
import LanguageChanger from './components/FirstPage/LanguageChanger';

function App() {
  return (
    <LanguageProvider> 
     <div>
        <LanguageChanger />
        <Login />
        <Registration />
      </div>
    </LanguageProvider>
  );
}

export default App;