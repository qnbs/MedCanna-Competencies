import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { UI_TRANSLATIONS } from '../data/translations';

type Language = 'en' | 'de';

const LANGUAGE_STORAGE_KEY = 'medcanna-language';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

function getStoredLanguage(): Language {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (stored === 'en' || stored === 'de') return stored;
  } catch {
    /* localStorage unavailable */
  }
  return 'en';
}

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(getStoredLanguage);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, lang);
    } catch {
      /* localStorage unavailable */
    }
  };

  // Sync if localStorage was changed in another tab
  useEffect(() => {
    const handler = (e: StorageEvent) => {
      if (e.key === LANGUAGE_STORAGE_KEY && (e.newValue === 'en' || e.newValue === 'de')) {
        setLanguageState(e.newValue);
      }
    };
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, []);

  const t = (path: string): string => {
    const keys = path.split('.');
    let current: unknown = UI_TRANSLATIONS[language];

    for (const key of keys) {
      if (current == null || typeof current !== 'object' || !(key in current)) {
        console.warn(`Translation missing for key: ${path} in language: ${language}`);
        return path;
      }
      current = (current as Record<string, unknown>)[key];
    }

    return typeof current === 'string' ? current : path;
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};
