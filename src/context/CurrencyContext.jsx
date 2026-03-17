import React, { createContext, useState, useContext, useEffect } from 'react';

const CurrencyContext = createContext();

export const currencies = {
    INR: { code: 'INR', locale: 'en-IN', symbol: '₹', name: 'Indian Rupee' },
    USD: { code: 'USD', locale: 'en-US', symbol: '$', name: 'US Dollar' },
    EUR: { code: 'EUR', locale: 'de-DE', symbol: '€', name: 'Euro' },
    GBP: { code: 'GBP', locale: 'en-GB', symbol: '£', name: 'British Pound' }
};

export const CurrencyProvider = ({ children }) => {
    // Maintain selected currency in state, default to INR
    // Persist selected currency in localStorage
    const [currency, setCurrency] = useState(() => {
        return localStorage.getItem('selectedCurrency') || 'INR';
    });

    useEffect(() => {
        localStorage.setItem('selectedCurrency', currency);
    }, [currency]);

    const formatAmount = (amount) => {
        const config = currencies[currency] || currencies.INR;
        try {
            return new Intl.NumberFormat(config.locale, {
                style: 'currency',
                currency: config.code
            }).format(amount);
        } catch (error) {
            console.error("Currency formatting error:", error);
            // Fallback formatting
            return `${config.symbol}${Number(amount).toFixed(2)}`;
        }
    };

    const getCurrencySymbol = () => {
        return currencies[currency]?.symbol || '₹';
    };

    return (
        <CurrencyContext.Provider value={{ currency, setCurrency, formatAmount, getCurrencySymbol, currencies }}>
            {children}
        </CurrencyContext.Provider>
    );
};

export const useCurrency = () => {
    const context = useContext(CurrencyContext);
    if (!context) {
        throw new Error('useCurrency must be used within a CurrencyProvider');
    }
    return context;
};
