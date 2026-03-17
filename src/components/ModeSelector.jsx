import React from 'react';
import { motion } from 'framer-motion';

const ModeSelector = ({ mode, setMode }) => {
    return (
        <div className="flex bg-gray-100/50 p-1 rounded-2xl border border-gray-200/50 backdrop-blur-sm relative">
            <motion.div
                className="absolute inset-y-1 bg-white rounded-xl shadow-sm z-0"
                initial={false}
                animate={{
                    x: mode === 'personal' ? 0 : '100%',
                    width: '50%'
                }}
                transition={{ type: "spring", stiffness: 400, damping: 30 }}
            />
            <button
                onClick={() => setMode('personal')}
                className={`flex-1 py-2 px-6 rounded-xl text-sm font-semibold relative z-10 transition-colors ${mode === 'personal' ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'
                    }`}
            >
                Personal
            </button>
            <button
                onClick={() => setMode('group')}
                className={`flex-1 py-2 px-6 rounded-xl text-sm font-semibold relative z-10 transition-colors ${mode === 'group' ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'
                    }`}
            >
                Group
            </button>
        </div>
    );
};

export default ModeSelector;
