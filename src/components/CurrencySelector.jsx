import React from 'react';
import { useCurrency } from '../context/CurrencyContext';

const CurrencySelector = () => {
    const { currency, setCurrency, currencies } = useCurrency();

    return (
        <div className="relative">
            <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="appearance-none bg-transparent border-none text-gray-700 sm:text-sm font-semibold rounded-lg focus:ring-0 block w-full p-2 pr-8 cursor-pointer focus:outline-none"
                aria-label="Select Currency"
            >
                {Object.values(currencies).map((curr) => (
                    <option key={curr.code} value={curr.code}>
                        {curr.code} ({curr.symbol})
                    </option>
                ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-500">
                <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                    <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z" />
                </svg>
            </div>
        </div>
    );
};

export default CurrencySelector;
