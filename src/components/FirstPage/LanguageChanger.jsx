import React, { useContext, useState } from 'react';
import { LanguageContext } from './LanguageContext';

const LanguageChanger = () => {
  const { language, setLanguage } = useContext(LanguageContext);
  const [showOptions, setShowOptions] = useState(false);

  const handleChangeLanguage = (newLanguage) => {
    setLanguage(newLanguage);
    setShowOptions(false); // Hide options after selecting a language
  };

  const toggleOptions = () => {
    setShowOptions((prevState) => !prevState);
  };

  return (
    <div className="language-changer">
      <button onClick={toggleOptions} className="toggle-button">
        {language.toUpperCase()}
      </button>
      {showOptions && (
        <div className="options">
          <button onClick={() => handleChangeLanguage('en')}>English</button>
          <button onClick={() => handleChangeLanguage('fr')}>Georgian</button>
          <button onClick={() => handleChangeLanguage('es')}>Russian</button>
          {/* Add more language buttons as needed */}
        </div>
      )}
    </div>
  );
};

export default LanguageChanger;
