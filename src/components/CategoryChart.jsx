import React from 'react';
import { motion } from 'framer-motion';
import { useCurrency } from '../context/CurrencyContext';

const CategoryChart = ({ data }) => {
    const { formatAmount } = useCurrency();
    // data is { "Food": 120, "Transport": 50 }

    const categories = Object.entries(data).sort((a, b) => b[1] - a[1]);
    const total = categories.reduce((sum, [, amount]) => sum + amount, 0);

    if (total === 0) {
        return (
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm flex flex-col items-center justify-center h-full text-center"
            >
                <p className="text-gray-400">No data to display in chart</p>
            </motion.div>
        );
    }

    const colors = ['bg-blue-500', 'bg-purple-500', 'bg-green-500', 'bg-yellow-500', 'bg-red-500', 'bg-indigo-500'];

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white/70 backdrop-blur-xl p-8 rounded-3xl border border-white/50 shadow-xl"
        >
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Spending by Category</h3>
            <div className="space-y-4">
                {categories.map(([category, amount], index) => {
                    const percentage = total > 0 ? (amount / total) * 100 : 0;
                    const colorClass = colors[index % colors.length];

                    return (
                        <div key={category} className="space-y-1">
                            <div className="flex justify-between text-sm font-medium">
                                <span className="text-gray-700">{category}</span>
                                <span className="text-gray-900">{formatAmount(amount)} ({percentage.toFixed(1)}%)</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: `${percentage}%` }}
                                    transition={{ duration: 1, ease: "easeOut" }}
                                    className={`h-2.5 rounded-full ${colorClass}`}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </motion.div>
    );
};

export default CategoryChart;
