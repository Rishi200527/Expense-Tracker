import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getGroupDetails, addGroupExpense } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import moment from 'moment';

const GroupDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { formatAmount } = useCurrency();

    const [group, setGroup] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadingExpense, setLoadingExpense] = useState(false);

    // Expense Form State
    const [description, setDescription] = useState('');
    const [amount, setAmount] = useState('');
    const [myContribution, setMyContribution] = useState('');
    const [paidBy, setPaidBy] = useState('');
    const [category, setCategory] = useState('Food'); // Default
    const [filter, setFilter] = useState('today'); // 'today', 'week', 'month'

    // Constants
    const COLORS = ['#8b5cf6', '#ec4899', '#3b82f6', '#10b981', '#f59e0b', '#ef4444'];
    const CATEGORIES = ['Food', 'Travel', 'Shopping', 'Bills', 'Entertainment', 'Others'];

    useEffect(() => {
        fetchGroupDetails();
    }, [id]);

    const fetchGroupDetails = async () => {
        try {
            const { data } = await getGroupDetails(id);
            setGroup(data);

            // Set default paidBy to current user if they are in the group (finding member id)
            if (data && user) {
                const me = data.members.find(m => (m.userId === user._id) || (m.email === user.email));
                if (me) {
                    setPaidBy(me._id);
                }
            }
        } catch (err) {
            console.error("Failed to fetch group:", err);
        } finally {
            setLoading(false);
        }
    };

    const handleAddExpense = async (e) => {
        e.preventDefault();
        try {
            setLoadingExpense(true);

            // GPay Style Logic
            // 1. Total Amount
            // 2. My Contribution (what I consumed)
            // 3. Remaining = Total - MyContribution
            // 4. Remaining is split among ALL OTHER members equally

            const totalAmount = Number(amount);
            const myContr = Number(myContribution || 0);
            const remaining = totalAmount - myContr;

            const otherMembers = group.members.filter(m => m._id !== paidBy); // Everyone except payer
            // Note: paidBy is defaulting to ME (the logged in user). If paidBy is selected as someone else, the logic 'myContribution' essentially means 'payerContribution'

            const splits = [];

            // Add Payer's share (My Contribution)
            splits.push({
                memberId: paidBy,
                name: group.members.find(m => m._id === paidBy)?.name,
                amount: myContr
            });

            // Split remaining among others
            if (otherMembers.length > 0 && remaining > 0) {
                const perPerson = remaining / otherMembers.length;
                otherMembers.forEach(m => {
                    splits.push({
                        memberId: m._id,
                        name: m.name,
                        amount: perPerson
                    });
                });
            }

            await addGroupExpense(id, {
                description,
                amount: totalAmount,
                myContribution: myContr,
                category,
                paidBy,
                splits
            });

            // Reset form
            setDescription('');
            setAmount('');
            setMyContribution('');

            // Refresh Data
            fetchGroupDetails();
        } catch (err) {
            console.error("Failed to add expense:", err);
            alert("Failed to add expense");
        } finally {
            setLoadingExpense(false);
        }
    };



    // Calculate Settlements & Stats
    const stats = useMemo(() => {
        if (!group || !user) return { settlements: [], myTotalSpent: 0, myTotalShare: 0, myBalance: 0, chartData: [] };

        const me = group.members.find(m => (m.userId === user._id) || (m.email === user.email));
        if (!me) return { settlements: [], myTotalSpent: 0, myTotalShare: 0, myBalance: 0, chartData: [] };

        const myId = me._id;

        // Debt Graph: who paid how much, who consumed how much
        const balances = {}; // { memberId: balance } (+ve means receive, -ve means pay)

        group.members.forEach(m => balances[m._id] = 0);

        let mySpent = 0;
        let myShare = 0;
        const myCategoryMap = {};

        // Filtering Logic
        const now = moment();
        const filteredExpenses = group.expenses.filter(e => {
            const expenseDate = moment(e.date);
            if (filter === 'today') return expenseDate.isSame(now, 'day');
            if (filter === 'week') return expenseDate.isSame(now, 'week');
            if (filter === 'month') return expenseDate.isSame(now, 'month');
            return true;
        });

        // 1. Calculate Balances based on ALL expenses (Settlement needs history)
        // 2. Calculate My Stats based on FILTERED expenses

        // For settlements, use ALL expenses
        group.expenses.forEach(e => {
            const amount = e.amount;
            const payer = e.paidBy;
            const splits = e.splits || [];

            // New Logic with Splits
            if (splits.length > 0) {
                splits.forEach(split => {
                    const consumer = split.memberId;
                    const amountConsumed = split.amount;

                    // Payer paid 'amount', but we need to see the delta
                    // Ideally: Payer paid Total. Consumer 'owes' Payer 'amountConsumed'.
                    // If Payer == Consumer, they owe themselves (net 0 for that part).

                    if (consumer !== payer) {
                        // Consumer owes Payer
                        if (balances[consumer] !== undefined) balances[consumer] -= amountConsumed;
                        if (balances[payer] !== undefined) balances[payer] += amountConsumed;
                    }
                });
            } else {
                // Fallback for old data without splits (Legacy support)
                const splitters = e.splitBetween || [];
                if (splitters.length > 0) {
                    const splitAmount = amount / splitters.length;
                    if (balances[payer] !== undefined) balances[payer] += amount;
                    splitters.forEach(memberId => {
                        if (balances[memberId] !== undefined) balances[memberId] -= splitAmount;
                    });
                }
            }
        });

        // For Charts & Totals, use FILTERED expenses
        filteredExpenses.forEach(e => {
            const splits = e.splits || [];

            // My Total Spent (I paid)
            if (e.paidBy === myId) {
                mySpent += e.amount;
            }

            // My Share (I consumed)
            if (splits.length > 0) {
                const mySplit = splits.find(s => s.memberId === myId);
                if (mySplit) {
                    myShare += mySplit.amount;
                    myCategoryMap[e.category] = (myCategoryMap[e.category] || 0) + mySplit.amount;
                }
            } else {
                // Fallback
                if (e.splitBetween && e.splitBetween.includes(myId)) {
                    const splitAmount = e.amount / e.splitBetween.length;
                    myShare += splitAmount;
                    myCategoryMap[e.category] = (myCategoryMap[e.category] || 0) + splitAmount;
                }
            }
        });

        // Simplify Debts (Basic Algorithm)
        // Separate creditors (+ve balance) and debtors (-ve balance)
        const debtors = [];
        const creditors = [];

        Object.keys(balances).forEach(mId => {
            if (balances[mId] < -0.01) debtors.push({ id: mId, amount: -balances[mId] });
            if (balances[mId] > 0.01) creditors.push({ id: mId, amount: balances[mId] });
        });

        const settlements = []; // "X owes Y Z"

        let i = 0; // debtor index
        let j = 0; // creditor index

        while (i < debtors.length && j < creditors.length) {
            const debtor = debtors[i];
            const creditor = creditors[j];

            const amount = Math.min(debtor.amount, creditor.amount);

            // Find names
            const debtorName = group.members.find(m => m._id === debtor.id)?.name || 'Unknown';
            const creditorName = group.members.find(m => m._id === creditor.id)?.name || 'Unknown';

            // Only show relevant settlements involving ME
            if (debtor.id === myId || creditor.id === myId) {
                if (debtor.id === myId) {
                    settlements.push(`You owe ${formatAmount(amount)} to ${creditorName}`);
                } else {
                    settlements.push(`${debtorName} owes you ${formatAmount(amount)}`);
                }
            } else {
                settlements.push(`${debtorName} owes ${formatAmount(amount)} to ${creditorName}`);
            }

            debtor.amount -= amount;
            creditor.amount -= amount;

            if (debtor.amount < 0.01) i++;
            if (creditor.amount < 0.01) j++;
        }

        const chartData = Object.entries(myCategoryMap).map(([name, value]) => ({ name, value }));

        return {
            settlements: settlements.length > 0 ? settlements : ['All settled up!'],
            myTotalSpent: mySpent,
            myTotalShare: myShare,
            myBalance: balances[myId], // Cumulative balance (all time)
            chartData
        };

    }, [group, user, filter]);


    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
    );

    if (!group) return <div>Group not found</div>;

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('/groups')}
                        className="p-2 hover:bg-gray-200 rounded-full transition-colors"
                    >
                        <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                    </button>
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">{group.name}</h1>
                        <div className="flex gap-2 text-sm text-gray-500 mt-1">
                            {group.members.map((m, i) => (
                                <span key={m._id}>{m.name}{i < group.members.length - 1 ? ',' : ''}</span>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column: Stats & Add Expense */}
                    <div className="lg:col-span-1 space-y-6">

                        {/* My Stats Card */}
                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                            <h2 className="font-bold text-gray-800 mb-4">My Summary ({filter})</h2>

                            <div className="flex gap-2 mb-4">
                                {['today', 'week', 'month'].map(f => (
                                    <button
                                        key={f}
                                        onClick={() => setFilter(f)}
                                        className={`px-3 py-1 text-xs font-semibold rounded-lg capitalize ${filter === f ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-500'}`}
                                    >
                                        {f}
                                    </button>
                                ))}
                            </div>

                            <div className="space-y-4">
                                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-xl">
                                    <span className="text-sm text-blue-700 font-medium">My Share</span>
                                    <span className="text-lg font-bold text-blue-800">{formatAmount(stats.myTotalShare)}</span>
                                </div>
                                <div className="flex justify-between items-center p-3 bg-green-50 rounded-xl">
                                    <span className="text-sm text-green-700 font-medium">I Paid</span>
                                    <span className="text-lg font-bold text-green-800">{formatAmount(stats.myTotalSpent)}</span>
                                </div>
                                <div className={`flex justify-between items-center p-3 rounded-xl border ${stats.myBalance >= 0 ? 'bg-green-100 border-green-200' : 'bg-red-100 border-red-200'}`}>
                                    <span className={`text-sm font-bold ${stats.myBalance >= 0 ? 'text-green-800' : 'text-red-800'}`}>
                                        {stats.myBalance >= 0 ? 'To Receive' : 'To Pay'}
                                    </span>
                                    <span className={`text-lg font-bold ${stats.myBalance >= 0 ? 'text-green-900' : 'text-red-900'}`}>
                                        {formatAmount(Math.abs(stats.myBalance))}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Add Expense Form */}
                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                            <h2 className="font-bold text-gray-800 mb-4">Add Group Expense</h2>
                            <form onSubmit={handleAddExpense} className="space-y-4">
                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Description</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. Dinner at Taj"
                                        value={description}
                                        onChange={(e) => setDescription(e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                                        required
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">Total Bill</label>
                                        <input
                                            type="number"
                                            placeholder="Total Amount"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                                            required
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-sm font-semibold text-gray-700 mb-1">My Share</label>
                                        <input
                                            type="number"
                                            placeholder="I consumed..."
                                            value={myContribution}
                                            onChange={(e) => setMyContribution(e.target.value)}
                                            className="w-full px-4 py-2 rounded-xl border-green-200 bg-green-50 focus:ring-2 focus:ring-green-500 outline-none text-green-800 font-semibold"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-gray-700 mb-1">Category</label>
                                    <select
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500 outline-none"
                                    >
                                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                </div>

                                <div className="p-4 bg-gray-50 rounded-xl space-y-2 border border-dashed border-gray-200">
                                    <h4 className="font-bold text-gray-600 text-sm">Split Breakdown</h4>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-gray-500">Total:</span>
                                        <span className="font-bold">{formatAmount(amount || 0)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-green-600">My Contribution:</span>
                                        <span className="font-bold text-green-700">{formatAmount(myContribution || 0)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm border-t pt-2">
                                        <span className="text-gray-500">Remaining to Split:</span>
                                        <span className="font-bold text-red-500">{formatAmount(Math.max(0, (amount || 0) - (myContribution || 0)))}</span>
                                    </div>
                                    <div className="text-xs text-gray-400 mt-2">
                                        Split equally among {group.members.length - 1} other members ({formatAmount(group.members.length > 1 ? Math.max(0, (amount - myContribution) / (group.members.length - 1)) : 0)} / person)
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={loadingExpense}
                                    className="w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-all shadow-md disabled:opacity-50"
                                >
                                    {loadingExpense ? 'Adding...' : 'Add Expense'}
                                </button>
                            </form>
                        </div>
                    </div>

                    {/* Middle Column: Settlement & Pie Chart */}
                    <div className="lg:col-span-1 space-y-6">
                        {/* Settlement Summary */}
                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                            <h2 className="font-bold text-gray-800 mb-4">Settlement Summary</h2>
                            <div className="space-y-3 max-h-[300px] overflow-auto">
                                {stats.settlements.map((s, i) => (
                                    <div key={i} className={`p-3 rounded-xl text-sm font-medium ${s.includes('All settled') ? 'bg-green-50 text-green-700' : 'bg-gray-50 text-gray-700'}`}>
                                        {s}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* My Chart */}
                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 h-[350px]">
                            <h2 className="font-bold text-gray-800 mb-4">My Share Breakdown</h2>
                            {stats.chartData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={stats.chartData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={60}
                                            outerRadius={80}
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
                                    No data for this period
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Column: Recent Activity (Simple List) */}
                    <div className="lg:col-span-1">
                        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 h-full">
                            <h2 className="font-bold text-gray-800 mb-4">Recent Activity</h2>
                            <div className="space-y-4">
                                {group.expenses.slice().reverse().map((e, i) => {
                                    const payer = group.members.find(m => m._id === e.paidBy);
                                    const payerName = payer?.name || 'Unknown';
                                    const isPayer = e.paidBy === (user?._id || user?.id); // Handle potential user id mismatch

                                    // Find my split
                                    const mySplit = e.splits?.find(s => s.memberId === (user?._id || user?.id));
                                    // If no specific split record, fallback to legacy or assume 0 if not involved? 
                                    // Actually if no splits array, we might use splitBetween logic.
                                    // For now focusing on new structure.

                                    const myShareAmount = mySplit ? mySplit.amount :
                                        (e.splitBetween && e.splitBetween.includes(user?._id) ? e.amount / e.splitBetween.length : 0);

                                    return (
                                        <div key={i} className="flex flex-col border-b border-gray-50 pb-4 last:border-0 last:pb-0 gap-2">
                                            <div className="flex justify-between items-start">
                                                <div>
                                                    <p className="font-bold text-gray-800 text-sm">{e.description}</p>
                                                    <p className="text-xs text-gray-500">
                                                        {isPayer ? 'You paid' : `Paid by ${payerName}`} • {moment(e.date).format('MMM D')}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <span className="font-bold text-gray-800 block">{formatAmount(e.amount)}</span>
                                                    <span className="text-[10px] text-gray-400 uppercase tracking-wide">Total</span>
                                                </div>
                                            </div>

                                            {/* Split Summary Line */}
                                            <div className="flex gap-4 text-xs bg-gray-50 p-2 rounded-lg">
                                                <div className="flex-1">
                                                    <span className="text-gray-500 block mb-1">My Share</span>
                                                    <span className="font-bold text-gray-700">{formatAmount(myShareAmount)}</span>
                                                </div>
                                                <div className="flex-1 text-right border-l pl-4 border-gray-200">
                                                    {isPayer ? (
                                                        <>
                                                            <span className="text-gray-500 block mb-1">You Get Back</span>
                                                            <span className="font-bold text-green-600">
                                                                {formatAmount(e.amount - myShareAmount)}
                                                            </span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <span className="text-gray-500 block mb-1">You Owe</span>
                                                            <span className="font-bold text-red-500">
                                                                {formatAmount(myShareAmount)}
                                                            </span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default GroupDetails;
