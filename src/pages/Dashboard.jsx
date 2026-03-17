import React, { useMemo, useState, useEffect } from 'react';
import ExpenseForm from '../components/ExpenseForm';
import ExpenseList from '../components/ExpenseList';
import TiltCard from '../components/TiltCard';
import MonthlyExpense from '../components/MonthlyExpense';
import WeeklyExpense from '../components/WeeklyExpense';
import { useCurrency } from '../context/CurrencyContext';
import { getBalance, exportExcel, exportPDF } from '../services/api';

const Dashboard = ({ expenses, mode, selectedGroup, filterDate, onUpdate, isLoading, error }) => {
    const { formatAmount } = useCurrency();
    const [balanceData, setBalanceData] = useState({ income: 0, expense: 0, balance: 0 });
    // Use a timestamp to trigger refreshes in child components
    const [lastUpdated, setLastUpdated] = useState(Date.now());

    // Update lastUpdated when expenses change (indicating an add/edit/delete)
    useEffect(() => {
        setLastUpdated(Date.now());
    }, [expenses]);

    // Derived Stats from current filtered list
    const totals = useMemo(() => {
        const incomeOnly = expenses.filter(e => e.transactionType === 'income');
        const expenseOnly = expenses.filter(e => e.transactionType === 'expense');

        const totalIncome = incomeOnly.reduce((sum, item) => sum + Number(item.amount), 0);
        const totalExpense = expenseOnly.reduce((sum, item) => sum + Number(item.amount), 0);

        const categoryTotals = {};
        expenses.forEach(item => {
            categoryTotals[item.category] = (categoryTotals[item.category] || 0) + Number(item.amount);
        });
        const sortedCats = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
        const topCat = sortedCats.length > 0 ? sortedCats[0] : null;

        return {
            total: totalExpense,
            income: totalIncome,
            balance: totalIncome - totalExpense,
            topCategoryName: topCat ? topCat[0] : 'N/A',
            topCategoryAmount: topCat ? topCat[1] : 0
        };
    }, [expenses]);

    useEffect(() => {
        fetchStats();
    }, [expenses]); // Re-fetch balance when expenses change

    const fetchStats = async () => {
        try {
            const balance = await getBalance();
            setBalanceData(balance.data);
        } catch (err) {
            console.error("Failed to fetch balance:", err);
        }
    };

    const handleExport = async () => {
        try {
            const response = await exportExcel();
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'expenses_report.xlsx');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error("Export failed:", error);
        }
    };

    const handleExportPDF = async () => {
        try {
            const response = await exportPDF();
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'expenses_report.pdf');
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (error) {
            console.error("PDF Export failed:", error);
        }
    };

    return (
        <div className="space-y-8">
            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <TiltCard color="blue">
                    <div className="p-6">
                        <h3 className="text-sm font-medium uppercase tracking-wider opacity-80 text-blue-900">Total Balance</h3>
                        <p className={`text-3xl font-bold mt-2 ${totals.balance >= 0 ? 'text-blue-700' : 'text-red-600'}`}>
                            {formatAmount(totals.balance)}
                        </p>
                        <div className="flex gap-4 mt-2 text-xs font-semibold">
                            <span className="text-green-600">IN: {formatAmount(totals.income)}</span>
                            <span className="text-red-500">OUT: {formatAmount(totals.total)}</span>
                        </div>
                    </div>
                </TiltCard>
                <TiltCard color="purple">
                    <div className="p-6">
                        <div className="flex justify-between items-start">
                            <h3 className="text-sm font-medium uppercase tracking-wider opacity-80 text-purple-900">Top Category</h3>
                            <div className="flex gap-2">
                                <button onClick={handleExport} className="text-[10px] bg-purple-100 text-purple-700 px-2 py-1 rounded-md hover:bg-purple-200 transition-colors">
                                    EXCEL
                                </button>
                                <button onClick={handleExportPDF} className="text-[10px] bg-red-100 text-red-700 px-2 py-1 rounded-md hover:bg-red-200 transition-colors">
                                    PDF
                                </button>
                            </div>
                        </div>
                        <p className="text-3xl font-bold mt-2 text-purple-700">{totals.topCategoryName}</p>
                    </div>
                </TiltCard>
                <TiltCard color="green">
                    <div className="p-6">
                        <h3 className="text-sm font-medium uppercase tracking-wider opacity-80 text-green-900">Active Month</h3>
                        <p className="text-2xl font-bold mt-2 text-green-700">
                            {new Date().toLocaleString('default', { month: 'long', year: 'numeric' })}
                        </p>
                    </div>
                </TiltCard>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Left Column: Form & Monthly Stats */}
                <div className="lg:col-span-1 space-y-6">
                    <ExpenseForm
                        onAdd={onUpdate}
                        initialType={mode}
                        initialGroup={selectedGroup}
                    />

                    {/* Monthly Expense Component replaces Yearly Pie Chart */}
                    <MonthlyExpense lastUpdated={lastUpdated} />
                </div>

                {/* Right Column: Weekly Stats & List */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Weekly Expense Component replaces old legacy charts */}
                    <WeeklyExpense lastUpdated={lastUpdated} />

                    <ExpenseList
                        expenses={expenses}
                        onDelete={onUpdate}
                        onEdit={() => { }} // TODO: Implement edit if needed
                    />
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
