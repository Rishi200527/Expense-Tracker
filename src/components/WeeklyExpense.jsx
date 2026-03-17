import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { getWeeklyBreakdown } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const WeeklyExpense = ({ className = '', lastUpdated }) => {
    const { formatAmount } = useCurrency();
    const navigate = useNavigate();
    const currentDate = new Date();
    const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
    const [weeklyData, setWeeklyData] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
    ];

    const years = Array.from({ length: 5 }, (_, i) => currentDate.getFullYear() - i);

    useEffect(() => {
        fetchWeeklyBreakdown();
    }, [selectedMonth, selectedYear, lastUpdated]);

    const fetchWeeklyBreakdown = async () => {
        try {
            setIsLoading(true);
            const { data } = await getWeeklyBreakdown({ month: selectedMonth, year: selectedYear });
            setWeeklyData(data);
        } catch (error) {
            console.error('Failed to fetch weekly breakdown:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleWeekClick = (weekNum) => {
        navigate(`/weekly-details/${selectedYear}/${selectedMonth}/${weekNum}`);
    };

    const chartData = weeklyData.map(week => ({
        name: `Week ${week.week}`,
        amount: week.total,
        week: week.week,
        count: week.count
    }));

    const weeklyAverage = weeklyData.length > 0
        ? weeklyData.reduce((sum, w) => sum + w.total, 0) / weeklyData.filter(w => w.count > 0).length
        : 0;

    const totalExpenses = weeklyData.reduce((sum, w) => sum + w.total, 0);

    const COLORS = ['#3B82F6', '#10B981', '#8B5CF6', '#EF4444', '#F59E0B'];

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={`bg-white p-6 rounded-3xl border border-gray-100 shadow-sm ${className}`}
        >
            <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-bold text-gray-800">Weekly Breakdown</h3>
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
                                <XAxis
                                    dataKey="name"
                                    axisLine={false}
                                    tickLine={false}
                                    tick={{ fontSize: 12 }}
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
                                <Bar
                                    dataKey="amount"
                                    radius={[8, 8, 0, 0]}
                                    onClick={(data) => handleWeekClick(data.week)}
                                    className="cursor-pointer"
                                >
                                    {chartData.map((entry, index) => (
                                        <Cell
                                            key={`cell-${index}`}
                                            fill={COLORS[index % COLORS.length]}
                                            className="hover:opacity-80 transition-opacity"
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>

                    <div className="mt-6 grid grid-cols-2 gap-4">
                        <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl border border-blue-100">
                            <p className="text-xs font-medium text-blue-700 uppercase tracking-wider">Total This Month</p>
                            <p className="text-2xl font-bold text-blue-800 mt-1">{formatAmount(totalExpenses)}</p>
                        </div>
                        <div className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 rounded-2xl border border-purple-100">
                            <p className="text-xs font-medium text-purple-700 uppercase tracking-wider">Weekly Average</p>
                            <p className="text-2xl font-bold text-purple-800 mt-1">{formatAmount(weeklyAverage)}</p>
                        </div>
                    </div>

                    <p className="text-xs text-gray-500 text-center mt-4">
                        💡 Click on any week bar to view detailed transactions
                    </p>
                </>
            )}
        </motion.div>
    );
};

export default WeeklyExpense;
