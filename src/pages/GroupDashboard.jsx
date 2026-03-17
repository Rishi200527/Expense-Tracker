import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyGroups } from '../services/api';
import moment from 'moment';

import { useAuth } from '../context/AuthContext';

const GroupDashboard = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [groups, setGroups] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchGroups();
    }, []);

    const fetchGroups = async () => {
        try {
            const { data } = await getMyGroups();
            setGroups(data);
        } catch (err) {
            console.error("Failed to fetch groups:", err);
        } finally {
            setLoading(false);
        }
    };

    // Helper to calculate balance
    const calculateBalance = (group) => {
        if (!user || !group) return 0;
        const me = group.members.find(m => (m.userId === user._id) || (m.email === user.email));
        if (!me) return 0;
        const myId = me._id;

        let balance = 0;

        group.expenses.forEach(e => {
            const paidBy = e.paidBy;
            const splits = e.splits || [];

            // Legacy fallbacks
            if (!splits.length && e.splitBetween) {
                const splitAmount = e.amount / e.splitBetween.length;
                if (paidBy === myId) balance += e.amount;
                if (e.splitBetween.includes(myId)) balance -= splitAmount;
                return;
            }

            splits.forEach(s => {
                if (s.memberId === myId && paidBy !== myId) {
                    // I consumed, someone else paid -> I owe -> balance decreases
                    balance -= s.amount;
                }
                if (paidBy === myId && s.memberId !== myId) {
                    // I paid, someone else consumed -> They owe me -> balance increases
                    balance += s.amount;
                }
            });
        });
        return balance;
    };

    return (
        <div className="min-h-screen bg-gray-50 p-6">
            <div className="max-w-7xl mx-auto space-y-8">
                {/* Header */}
                <div className="flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-800">My Groups</h1>
                        <p className="text-gray-500 mt-1">Manage shared expenses with friends and family</p>
                    </div>
                    <button
                        onClick={() => navigate('/groups/create')}
                        className="bg-blue-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:bg-blue-700 transition-all transform hover:scale-105 flex items-center gap-2"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                        Create New Group
                    </button>
                </div>

                {loading ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="h-48 bg-white rounded-2xl animate-pulse shadow-sm"></div>
                        ))}
                    </div>
                ) : groups.length === 0 ? (
                    <div className="text-center py-20 bg-white rounded-3xl shadow-sm border border-dashed border-gray-300">
                        <div className="bg-blue-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6">
                            <span className="text-4xl">👥</span>
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">No Groups Yet</h3>
                        <p className="text-gray-500 mb-8 max-w-md mx-auto">Create a group to start tracking shared expenses for trips, dinners, or flatmates.</p>
                        <button
                            onClick={() => navigate('/groups/create')}
                            className="text-blue-600 font-semibold hover:text-blue-700 hover:underline"
                        >
                            Create your first group &rarr;
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {groups.map(group => (
                            <div key={group._id} className="bg-white p-6 rounded-2xl shadow-sm hover:shadow-md transition-all border border-gray-100 group">
                                <div className="flex justify-between items-start mb-4">
                                    <div className="bg-blue-100 w-12 h-12 rounded-xl flex items-center justify-center text-xl text-blue-600 font-bold">
                                        {group.name.charAt(0).toUpperCase()}
                                    </div>
                                    <span className="text-xs font-medium text-gray-400 bg-gray-50 px-2 py-1 rounded-md">
                                        {moment(group.createdAt).format('MMM YYYY')}
                                    </span>
                                </div>
                                <h3 className="text-xl font-bold text-gray-800 mb-0 group-hover:text-blue-600 transition-colors">
                                    {group.name}
                                </h3>

                                {(() => {
                                    const bal = calculateBalance(group);
                                    if (Math.abs(bal) < 1) return <p className="text-sm text-gray-400 mb-6 mt-1">All settled down</p>;
                                    return (
                                        <p className={`text-sm font-bold mb-6 mt-1 ${bal > 0 ? 'text-green-600' : 'text-red-500'}`}>
                                            {bal > 0 ? `You get ₹${bal.toFixed(0)}` : `You owe ₹${Math.abs(bal).toFixed(0)}`}
                                        </p>
                                    );
                                })()}

                                <div className="flex items-center justify-between border-t border-gray-50 pt-4">
                                    <div className="flex -space-x-2 overflow-hidden">
                                        {group.members.slice(0, 3).map((m, i) => (
                                            <div key={i} className="inline-block h-8 w-8 rounded-full ring-2 ring-white bg-gray-200 flex items-center justify-center text-xs font-bold text-gray-600" title={m.name}>
                                                {m.name.charAt(0)}
                                            </div>
                                        ))}
                                        {group.members.length > 3 && (
                                            <div className="inline-block h-8 w-8 rounded-full ring-2 ring-white bg-gray-100 flex items-center justify-center text-xs text-gray-500">
                                                +{group.members.length - 3}
                                            </div>
                                        )}
                                    </div>
                                    <button
                                        onClick={() => navigate(`/groups/${group._id}`)}
                                        className="text-blue-600 text-sm font-semibold hover:bg-blue-50 px-4 py-2 rounded-lg transition-colors"
                                    >
                                        Open Group
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default GroupDashboard;
