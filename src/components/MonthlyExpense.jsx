import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { getMonthlyStats } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const MonthlyExpense = ({ className = '', lastUpdated }) => {
    const { formatAmount } = useCurrency();
    const currentDate = new Date();
    const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
    const [stats, setStats] = useState({ total: 0, count: 0 });
    const [isLoading, setIsLoading] = useState(false);

    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const years = Array.from({ length: 5 }, (_, i) => currentDate.getFullYear() - i);

    useEffect(() => {
        fetchMonthlyStats();
    }, [selectedMonth, selectedYear, lastUpdated]);

    const fetchMonthlyStats = async () => {
        try {
            setIsLoading(true);
            const { data } = await getMonthlyStats({ month: selectedMonth, year: selectedYear });
            setStats(data);
        } catch (error) {
            console.error('Failed to fetch monthly stats:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const chartData = [
        {
            name: months[selectedMonth - 1],
            amount: stats.total,
            count: stats.count
        }
    ];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`bg-white p-6 rounded-3xl border border-gray-100 shadow-sm ${className}`}
        >
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-gray-800">Monthly Expense</h3>
                <div className="flex gap-2">
                    <select
                        value={selectedMonth}
                        onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                        className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    >
                        {months.map((month, idx) => (
                            <option key={idx} value={idx + 1}>{month}</option>
                        ))}
                    </select>
                    <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                        className="px-3 py-1.5 text-sm rounded-lg border border-gray-200 bg-white focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                    >
                        {years.map(year => (
                            <option key={year} value={year}>{year}</option>
                        ))}
                    </select>
                </div>
            </div>

            {isLoading ? (
                <div className="h-[200px] flex items-center justify-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
            ) : (
                <>
                    <div className="h-[200px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData}>
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12 }} />
                                <YAxis hide />
                                <Tooltip
                                    formatter={(value) => formatAmount(value)}
                                    contentStyle={{
                                        backgroundColor: 'white',
                                        border: '1px solid #e5e7eb',
                                        borderRadius: '12px',
                                        padding: '8px 12px'
                                    }}
                                />
                                <Bar dataKey="amount" radius={[8, 8, 0, 0]}>
                                    <Cell fill="#10B981" />
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="mt-6 p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl border border-green-100">
                        <div className="flex items-center justify-between">
                            <div>
                                <p className="text-xs font-medium text-green-700 uppercase tracking-wider">Total Expenses</p>
                                <p className="text-2xl font-bold text-green-800 mt-1">{formatAmount(stats.total)}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs font-medium text-green-700 uppercase tracking-wider">Transactions</p>
                                <p className="text-2xl font-bold text-green-800 mt-1">{stats.count}</p>
                            </div>
                        </div>
                    </div>
                </>
            )}
        </motion.div>
    );
};

export default MonthlyExpense;
