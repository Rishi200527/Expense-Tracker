import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { getWeeklyDetails } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const WeeklyDetails = () => {
    const { year, month, week } = useParams();
    const navigate = useNavigate();
    const { formatAmount } = useCurrency();
    const [data, setData] = useState({ weekInfo: {}, dailyStats: [], transactions: [] });
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        fetchWeeklyDetails();
    }, [year, month, week]);

    const fetchWeeklyDetails = async () => {
        try {
            setIsLoading(true);
            const response = await getWeeklyDetails({ year, month, week });
            setData(response.data);
        } catch (error) {
            console.error('Failed to fetch weekly details:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const totalExpenses = data.transactions.reduce((sum, t) => sum + t.amount, 0);
    const avgDaily = data.dailyStats.length > 0
        ? data.dailyStats.reduce((sum, d) => sum + d.amount, 0) / data.dailyStats.length
        : 0;

    const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const getCategoryColor = (category) => {
        const colors = {
            'Food': 'bg-orange-100 text-orange-700 border-orange-200',
            'Transport': 'bg-blue-100 text-blue-700 border-blue-200',
            'Entertainment': 'bg-purple-100 text-purple-700 border-purple-200',
            'Shopping': 'bg-pink-100 text-pink-700 border-pink-200',
            'Bills': 'bg-red-100 text-red-700 border-red-200',
            'Health': 'bg-green-100 text-green-700 border-green-200',
            'Other': 'bg-gray-100 text-gray-700 border-gray-200'
        };
        return colors[category] || colors['Other'];
    };

    const formatDateTime = (dateString) => {
        const date = new Date(dateString);
        return {
            date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
            time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        };
    };

    if (isLoading) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 text-gray-900">
            {/* Background Blobs */}
            <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-400/10 blur-[120px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-purple-400/10 blur-[120px]" />
            </div>

            {/* Header */}
            <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-white/20 shadow-sm">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => navigate('/')}
                            className="p-2 hover:bg-gray-100 rounded-xl transition-all"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" />
                            </svg>
                        </button>
                        <div>
                            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600">
                                Week {week} - {monthNames[parseInt(month) - 1]} {year}
                            </h1>
                            <p className="text-sm text-gray-500">
                                {data.weekInfo.startDate} to {data.weekInfo.endDate}
                            </p>
                        </div>
                    </div>
                </div>
            </header>

            {/* Main Content */}
            <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="bg-gradient-to-br from-blue-50 to-indigo-100 p-6 rounded-3xl border border-blue-200 shadow-sm"
                    >
                        <h3 className="text-sm font-medium uppercase tracking-wider text-blue-700">Total Expenses</h3>
                        <p className="text-3xl font-bold text-blue-900 mt-2">{formatAmount(totalExpenses)}</p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                        className="bg-gradient-to-br from-purple-50 to-pink-100 p-6 rounded-3xl border border-purple-200 shadow-sm"
                    >
                        <h3 className="text-sm font-medium uppercase tracking-wider text-purple-700">Transactions</h3>
                        <p className="text-3xl font-bold text-purple-900 mt-2">{data.transactions.length}</p>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                        className="bg-gradient-to-br from-green-50 to-emerald-100 p-6 rounded-3xl border border-green-200 shadow-sm"
                    >
                        <h3 className="text-sm font-medium uppercase tracking-wider text-green-700">Daily Average</h3>
                        <p className="text-3xl font-bold text-green-900 mt-2">{formatAmount(avgDaily)}</p>
                    </motion.div>
                </div>

                {/* Daily Expense Chart */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm"
                >
                    <h3 className="text-lg font-bold text-gray-800 mb-6">Daily Expense Trend</h3>
                    <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={data.dailyStats}>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                                <XAxis
                                    dataKey="day"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fontSize: 12 }}
                                    label={{ value: 'Day of Month', position: 'insideBottom', offset: -5 }}
                                />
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
                                <Line
                                    type="monotone"
                                    dataKey="amount"
                                    stroke="#3B82F6"
                                    strokeWidth={3}
                                    dot={{ r: 5, fill: '#3B82F6' }}
                                    animationDuration={1500}
                                    animationEasing="ease-in-out"
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                </motion.div>

                {/* Transactions Table */}
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.5 }}
                    className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm"
                >
                    <h3 className="text-lg font-bold text-gray-800 mb-6">All Transactions</h3>

                    {data.transactions.length === 0 ? (
                        <div className="text-center py-12">
                            <p className="text-gray-500">No transactions found for this week</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full">
                                <thead>
                                    <tr className="border-b border-gray-200">
                                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Description</th>
                                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Category</th>
                                        <th className="text-left py-3 px-4 text-sm font-semibold text-gray-600">Date & Time</th>
                                        <th className="text-right py-3 px-4 text-sm font-semibold text-gray-600">Amount</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {data.transactions.map((transaction, idx) => {
                                        const { date, time } = formatDateTime(transaction.date);
                                        const isIncome = transaction.transactionType === 'income';

                                        return (
                                            <motion.tr
                                                key={transaction._id}
                                                initial={{ opacity: 0, x: -20 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: 0.05 * idx }}
                                                className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                                            >
                                                <td className="py-4 px-4">
                                                    <p className="font-medium text-gray-900">{transaction.description}</p>
                                                </td>
                                                <td className="py-4 px-4">
                                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getCategoryColor(transaction.category)}`}>
                                                        {transaction.category}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-4">
                                                    <div className="text-sm">
                                                        <p className="font-medium text-gray-900">{date}</p>
                                                        <p className="text-gray-500">{time}</p>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-4 text-right">
                                                    <p className={`font-bold text-lg ${isIncome ? 'text-green-600' : 'text-red-600'}`}>
                                                        {isIncome ? '+' : '-'}{formatAmount(transaction.amount)}
                                                    </p>
                                                </td>
                                            </motion.tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </motion.div>
            </main>
        </div>
    );
};

export default WeeklyDetails;
