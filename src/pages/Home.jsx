import { useState, useEffect } from 'react';
import { getExpenses, getMyGroups } from '../services/api';
import SettingsModal from '../components/SettingsModal';
import GroupModal from '../components/GroupModal';
import ModeSelector from '../components/ModeSelector';
import CurrencySelector from '../components/CurrencySelector';
import ExpenseForm from '../components/ExpenseForm'; // Direct import
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { useNavigate } from 'react-router-dom';

function Home() {
    const [groups, setGroups] = useState([]);
    const [selectedGroup, setSelectedGroup] = useState('');
    const [mode, setMode] = useState('personal'); // 'personal' or 'group'
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
    const [totals, setTotals] = useState({ monthly: 0, weekly: 0, yearly: 0 });
    const [refreshTrigger, setRefreshTrigger] = useState(0); // To trigger updates on add

    const { logout, user } = useAuth();
    const { formatAmount } = useCurrency();
    const navigate = useNavigate();

    useEffect(() => {
        if (mode === 'group') fetchGroups();
        fetchTotals();
    }, [mode, selectedGroup, refreshTrigger]);

    const fetchTotals = async () => {
        try {
            const now = new Date();
            const currentMonth = now.getMonth() + 1;
            const currentYear = now.getFullYear();

            // Fetch Monthly
            const monthlyRes = await getExpenses({
                type: mode,
                group: mode === 'group' ? selectedGroup : undefined,
                filter: 'monthly',
                month: currentMonth,
                year: currentYear
            });
            const monthlyTotal = calculateTotal(monthlyRes.data);

            // Fetch Weekly
            const weeklyRes = await getExpenses({
                type: mode,
                group: mode === 'group' ? selectedGroup : undefined,
                filter: 'weekly',
                month: currentMonth,
                year: currentYear
            });
            const weeklyTotal = calculateTotal(weeklyRes.data);

            // Fetch Yearly
            const yearlyRes = await getExpenses({
                type: mode,
                group: mode === 'group' ? selectedGroup : undefined,
                filter: 'yearly',
                month: currentMonth,
                year: currentYear
            });
            const yearlyTotal = calculateTotal(yearlyRes.data);

            setTotals({ monthly: monthlyTotal, weekly: weeklyTotal, yearly: yearlyTotal });

        } catch (err) {
            console.error("Failed to fetch totals:", err);
        }
    };

    const calculateTotal = (expenses) => {
        return expenses
            .filter(e => e.transactionType !== 'income')
            .reduce((sum, e) => sum + Number(e.amount), 0);
    };

    const fetchGroups = async () => {
        try {
            const { data } = await getMyGroups();
            setGroups(data);
            if (data.length > 0 && !selectedGroup) {
                setSelectedGroup(data[0]._id);
            }
        } catch (err) {
            console.error("Failed to fetch groups:", err);
        }
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const handleUpdate = () => {
        setRefreshTrigger(prev => prev + 1);
    }

    return (
        <div className="min-h-screen bg-gray-50 text-gray-900 font-sans selection:bg-blue-100 selection:text-blue-900 overflow-x-hidden relative">
            <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] rounded-full bg-blue-400/10 blur-[120px]" />
                <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-purple-400/10 blur-[120px]" />
            </div>

            <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-xl border-b border-white/20 shadow-sm transition-all duration-300 supports-[backdrop-filter]:bg-white/60">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
                    <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-purple-600 flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity">
                        <span className="text-3xl">💰</span> ExpenseTracker
                    </h1>

                    <div className="hidden md:block">
                        <ModeSelector mode={mode} setMode={setMode} />
                    </div>

                    <div className="flex items-center gap-4">
                        <div className="flex items-center gap-4 bg-gray-50/50 p-1.5 rounded-xl border border-gray-200/50 hover:bg-white hover:shadow-md transition-all duration-300 px-3">
                            <span className="text-sm font-medium text-gray-600 hidden sm:block">
                                {user?.name}
                            </span>
                            <div className="h-4 w-px bg-gray-300 hidden sm:block"></div>
                            <CurrencySelector />
                        </div>
                        <button
                            onClick={() => setIsSettingsOpen(true)}
                            className="p-3 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all duration-200"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                        </button>
                        <button onClick={handleLogout} className="p-3 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all duration-200">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                        </button>
                    </div>
                </div>
            </header>

            <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
                {/* Mobile Mode Selector */}
                <div className="md:hidden">
                    <ModeSelector mode={mode} setMode={setMode} />
                </div>

                {mode === 'group' && (
                    <div className="flex justify-end">
                        <div className="flex items-center gap-2">
                            <select
                                value={selectedGroup}
                                onChange={(e) => setSelectedGroup(e.target.value)}
                                className="min-w-[200px] px-4 py-2 rounded-xl border border-gray-200 bg-white shadow-sm focus:ring-2 focus:ring-blue-500 outline-none transition-all"
                            >
                                <option value="">Select Group</option>
                                {groups.map(g => (
                                    <option key={g._id} value={g._id}>{g.name}</option>
                                ))}
                            </select>
                            <button
                                onClick={() => setIsGroupModalOpen(true)}
                                className="p-2 text-blue-600 bg-blue-50 rounded-xl hover:bg-blue-100 transition-all shadow-sm"
                            >
                                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                            </button>
                        </div>
                    </div>
                )}

                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                        { title: 'Monthly Expense', amount: totals.monthly, type: 'monthly', color: 'blue' },
                        { title: 'Weekly Expense', amount: totals.weekly, type: 'weekly', color: 'purple' },
                        { title: 'Yearly Expense', amount: totals.yearly, type: 'yearly', color: 'green' }
                    ].map((card) => (
                        <div key={card.type} className={`bg-white rounded-2xl p-6 shadow-sm border border-${card.color}-100 hover:shadow-md transition-all`}>
                            <h3 className={`text-sm font-medium uppercase tracking-wider opacity-80 text-${card.color}-900`}>
                                {card.title}
                            </h3>
                            <p className={`text-3xl font-bold mt-2 text-${card.color}-700`}>
                                {formatAmount(card.amount)}
                            </p>
                            <button
                                onClick={() => navigate(`/analytics/${card.type}`)}
                                className={`mt-4 w-full py-2 rounded-xl bg-${card.color}-50 text-${card.color}-600 font-medium hover:bg-${card.color}-100 transition-colors`}
                            >
                                View Details
                            </button>
                        </div>
                    ))}
                </div>

                {/* Expense Form */}
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h2 className="text-xl font-bold text-gray-800 mb-6">Add New Expense</h2>
                    <ExpenseForm
                        onAdd={handleUpdate}
                        initialType={mode}
                        initialGroup={selectedGroup}
                    />
                </div>
            </main>

            <SettingsModal
                isOpen={isSettingsOpen}
                onClose={() => setIsSettingsOpen(false)}
                onExport={() => { }}
                onClear={() => { }}
            />

            <GroupModal
                isOpen={isGroupModalOpen}
                onClose={() => setIsGroupModalOpen(false)}
                onGroupCreated={fetchGroups}
            />
        </div>
    );
}

export default Home;
