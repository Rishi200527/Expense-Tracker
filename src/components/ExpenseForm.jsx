import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useCurrency } from '../context/CurrencyContext';
import { createExpense, updateExpense } from '../services/api';

const ExpenseForm = ({ onAdd, onUpdate, existingExpense, onCancel, initialType, initialGroup }) => {
    const { getCurrencySymbol } = useCurrency();
    const [formData, setFormData] = useState({
        description: '',
        amount: '',
        category: 'Food',
        date: new Date().toISOString().split('T')[0],
        type: initialType || 'personal',
        group: initialGroup || null,
        transactionType: 'expense'
    });
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    useEffect(() => {
        if (existingExpense) {
            setFormData(existingExpense);
        } else {
            setFormData(prev => ({
                ...prev,
                type: initialType,
                group: initialGroup
            }));
        }
    }, [existingExpense, initialType, initialGroup]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (error) setError('');
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        if (!formData.description.trim() || !formData.amount || !formData.date) {
            setError('Please fill in all fields');
            return;
        }

        try {
            if (existingExpense) {
                await updateExpense(formData._id, formData);
                onUpdate();
                setSuccessMsg('Expense updated!');
            } else {
                await createExpense(formData);
                onAdd();
                setSuccessMsg('Expense added!');
                setFormData({
                    description: '',
                    amount: '',
                    category: 'Food',
                    date: new Date().toISOString().split('T')[0],
                    type: initialType,
                    group: initialGroup
                });
            }
        } catch (err) {
            setError(err.response?.data?.message || 'Failed to save expense');
        }

        setTimeout(() => setSuccessMsg(''), 3000);
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/70 backdrop-blur-2xl p-8 rounded-3xl border border-white/50 shadow-xl relative overflow-hidden group hover:shadow-2xl transition-all duration-300"
        >
            <h2 className="text-xl font-semibold mb-4 text-gray-800">
                {existingExpense ? 'Edit Expense' : 'Add New Expense'}
            </h2>

            <AnimatePresence>
                {error && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 p-3 bg-red-50 text-red-600 text-sm rounded-xl">
                        {error}
                    </motion.div>
                )}
                {successMsg && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mb-4 p-3 bg-green-50 text-green-600 text-sm rounded-xl">
                        {successMsg}
                    </motion.div>
                )}
            </AnimatePresence>

            <div className="flex bg-gray-100 p-1 rounded-xl mb-6">
                <button
                    type="button"
                    onClick={() => setFormData(p => ({ ...p, transactionType: 'expense' }))}
                    className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${formData.transactionType === 'expense' ? 'bg-white shadow-sm text-red-600' : 'text-gray-500'}`}
                >
                    Expense
                </button>
                <button
                    type="button"
                    onClick={() => setFormData(p => ({ ...p, transactionType: 'income' }))}
                    className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${formData.transactionType === 'income' ? 'bg-white shadow-sm text-green-600' : 'text-gray-500'}`}
                >
                    Income
                </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                    <input
                        type="text"
                        name="description"
                        value={formData.description}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-gray-50/50 border border-transparent focus:border-blue-500 rounded-xl focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                        placeholder="What was it for?"
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
                        <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 font-medium">
                                {getCurrencySymbol()}
                            </span>
                            <input
                                type="number"
                                name="amount"
                                value={formData.amount}
                                onChange={handleChange}
                                className="w-full pl-8 pr-4 py-3 bg-gray-50/50 border border-transparent focus:border-blue-500 rounded-xl focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                                placeholder="0.00"
                            />
                        </div>
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                        <select
                            name="category"
                            value={formData.category}
                            onChange={handleChange}
                            className="w-full px-4 py-3 bg-gray-50/50 border border-transparent focus:border-blue-500 rounded-xl outline-none transition-all"
                        >
                            <option value="Food">Food & Dining</option>
                            <option value="Transport">Transport</option>
                            <option value="Entertainment">Entertainment</option>
                            <option value="Bills">Bills & Utilities</option>
                            <option value="Shopping">Shopping</option>
                            <option value="Salary">Salary (Income)</option>
                            <option value="Freelance">Freelance (Income)</option>
                            <option value="Investments">Investments</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                    <input
                        type="date"
                        name="date"
                        value={formData.date}
                        onChange={handleChange}
                        className="w-full px-4 py-3 bg-gray-50/50 border border-transparent focus:border-blue-500 rounded-xl outline-none"
                    />
                </div>

                <button
                    type="submit"
                    className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-xl font-semibold shadow-md active:scale-95 transition-all"
                >
                    {existingExpense ? 'Update Expense' : 'Add Expense'}
                </button>
            </form>
        </motion.div>
    );
};

export default ExpenseForm;
