import React, { useState, useEffect } from 'react';
import { FinancialTransaction, TransactionType, IncomeCategory, ExpenseCategory } from '../../types';

interface FinancialTransactionModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (transaction: FinancialTransaction) => void;
    transaction: FinancialTransaction | null;
    activeGymId?: string;
}

const emptyTransaction: Omit<FinancialTransaction, 'id'> = {
    type: TransactionType.Expense,
    category: ExpenseCategory.Other,
    description: '',
    amount: 0,
    date: new Date().toISOString().split('T')[0],
};

const FinancialTransactionModal: React.FC<FinancialTransactionModalProps> = ({ isOpen, onClose, onSave, transaction, activeGymId }) => {
    const [formData, setFormData] = useState<Omit<FinancialTransaction, 'id'> | FinancialTransaction>(emptyTransaction);

    useEffect(() => {
        if (isOpen) {
            if (transaction) {
                setFormData(transaction);
            } else {
                setFormData({
                    ...emptyTransaction,
                    date: new Date().toISOString().split('T')[0],
                });
            }
        }
    }, [transaction, isOpen]);

    if (!isOpen) return null;

    const handleTypeChange = (type: TransactionType) => {
        const newCategory = type === TransactionType.Income ? IncomeCategory.Membership : ExpenseCategory.Rent;
        setFormData(prev => ({ ...prev, type, category: newCategory }));
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: name === 'amount' ? parseFloat(value) || 0 : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.amount || formData.amount <= 0) {
            alert('Please enter a valid amount greater than zero.');
            return;
        }
         if (!formData.description.trim()) {
            alert('Please enter a description for the transaction.');
            return;
        }
        
        onSave({
            ...formData,
            id: 'id' in formData ? formData.id : '', // Pass original ID or empty for new
            gymId: transaction?.gymId || activeGymId,
        });
    };
    
    const categoryOptions = formData.type === TransactionType.Income ? Object.values(IncomeCategory) : Object.values(ExpenseCategory);

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-lg border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-2xl font-bold text-white">{transaction ? 'Edit Transaction' : 'Add New Transaction'}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Transaction Type</label>
                            <div className="flex bg-dark-3 p-1 rounded-full">
                                <button type="button" onClick={() => handleTypeChange(TransactionType.Income)} className={`flex-1 py-2 text-sm font-semibold rounded-full ${formData.type === TransactionType.Income ? 'bg-green-500/80 text-white' : 'text-gray-300'}`}>Income</button>
                                <button type="button" onClick={() => handleTypeChange(TransactionType.Expense)} className={`flex-1 py-2 text-sm font-semibold rounded-full ${formData.type === TransactionType.Expense ? 'bg-red-500/80 text-white' : 'text-gray-300'}`}>Expense</button>
                            </div>
                        </div>
                        <div>
                            <label htmlFor="category" className="block text-sm font-medium text-gray-300 mb-1">Category</label>
                            <select id="category" name="category" value={formData.category} onChange={handleChange} className="w-full bg-dark-3 border border-dark-1 rounded-lg px-3 py-2 text-white">
                                {categoryOptions.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                            </select>
                        </div>
                         <div>
                            <label htmlFor="amount" className="block text-sm font-medium text-gray-300 mb-1">Amount</label>
                            <input type="number" id="amount" name="amount" value={formData.amount || ''} onChange={handleChange} required min="0.01" step="0.01" className="w-full bg-dark-3 border-dark-1 rounded-lg px-3 py-2 text-white" />
                        </div>
                        <div>
                            <label htmlFor="date" className="block text-sm font-medium text-gray-300 mb-1">Date</label>
                            <input type="date" id="date" name="date" value={formData.date} onChange={handleChange} required className="w-full bg-dark-3 border-dark-1 rounded-lg px-3 py-2 text-white" />
                        </div>
                        <div>
                            <label htmlFor="description" className="block text-sm font-medium text-gray-300 mb-1">Description</label>
                            <textarea id="description" name="description" value={formData.description} onChange={handleChange} required rows={3} className="w-full bg-dark-3 border-dark-1 rounded-lg px-3 py-2 text-white"></textarea>
                        </div>
                    </div>

                    <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                        <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">Cancel</button>
                        <button type="submit" className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg transition-colors">Save Transaction</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default FinancialTransactionModal;