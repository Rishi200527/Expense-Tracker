import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getExpenses } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import moment from 'moment';

const Analytics = () => {
    const { type } = useParams(); // monthly, weekly, yearly
    const navigate = useNavigate();
    const { formatAmount } = useCurrency();
    const [expenses, setExpenses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        fetchData();
    }, [type]);

    const fetchData = async () => {
        try {
            setLoading(true);
            const now = new Date();
            const params = {
                filter: type,
                month: now.getMonth() + 1,
                year: now.getFullYear()
            };

            const { data } = await getExpenses(params);
            setExpenses(data);
        } catch (err) {
            console.error("Failed to fetch analytics data:", err);
            setError('Failed to load data');
        } finally {
            setLoading(false);
        }
    };

    const stats = useMemo(() => {
        const expenseOnly = expenses.filter(e => e.transactionType !== 'income');
        const total = expenseOnly.reduce((sum, e) => sum + Number(e.amount), 0);

        const categoryMap = {};
        expenseOnly.forEach(e => {
            if (!categoryMap[e.category]) categoryMap[e.category] = 0;
            categoryMap[e.category] += Number(e.amount);
        });

        const chartData = Object.entries(categoryMap).map(([name, value]) => ({
            name,
            value
        }));

        return { total, chartData };
    }, [expenses]);

    // Vibrant Colors for Pie Chart
    const COLORS = ['#8b5cf6', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#6366f1'];

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
    );

    return (
        <div className="min-h-screen bg-gray-50 p-6 space-y-8">
            <div className="max-w-7xl mx-auto">
                {/* Header */}
                <div className="flex items-center gap-4 mb-8">
                    <button
                        onClick={() => navigate('/')}
                        className="p-2 hover:bg-gray-200 rounded-full transition-colors"
                    >
                        <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                        </svg>
                    </button>
                    <h1 className="text-3xl font-bold text-gray-800 capitalize">
                        {type} Expense Overview
                    </h1>
                </div>

                {/* Total Card */}
                <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 mb-8 max-w-sm">
                    <p className="text-gray-500 font-medium uppercase tracking-wider text-sm mb-2">Total Spent</p>
                    <h2 className="text-4xl font-bold text-blue-600">{formatAmount(stats.total)}</h2>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Chart Section */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <h3 className="text-xl font-semibold text-gray-800 mb-6">Category Breakdown</h3>
                        <div className="h-[300px] w-full">
                            {stats.chartData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={stats.chartData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={100}
                                            fill="#8884d8"
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {stats.chartData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                            ))}
                                        </Pie>
                                        <Tooltip formatter={(value) => formatAmount(value)} />
                                        <Legend />
                                    </PieChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full flex items-center justify-center text-gray-400">
                                    No expense data for this period
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Recent Transactions Table */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                        <h3 className="text-xl font-semibold text-gray-800 mb-6">Recent Transactions</h3>
                        <div className="overflow-auto max-h-[400px]">
                            <table className="w-full text-left">
                                <thead className="text-xs uppercase bg-gray-50 text-gray-500 font-semibold sticky top-0">
                                    <tr>
                                        <th className="px-4 py-3 rounded-l-lg">Date</th>
                                        <th className="px-4 py-3">Category</th>
                                        <th className="px-4 py-3 rounded-r-lg text-right">Amount</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {expenses.length > 0 ? (
                                        expenses.map((expense) => (
                                            <tr key={expense._id} className="hover:bg-gray-50/80 transition-colors">
                                                <td className="px-4 py-3 text-sm text-gray-600">
                                                    {moment(expense.date).format('MMM DD, YYYY')}
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className="px-2 py-1 text-xs font-medium rounded-full bg-blue-50 text-blue-600">
                                                        {expense.category}
                                                    </span>
                                                </td>
                                                <td className={`px-4 py-3 text-sm font-bold text-right ${expense.transactionType === 'income' ? 'text-green-600' : 'text-red-500'}`}>
                                                    {expense.transactionType === 'income' ? '+' : '-'} {formatAmount(expense.amount)}
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="3" className="px-4 py-8 text-center text-gray-400 text-sm">
                                                No transactions found
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Analytics;
