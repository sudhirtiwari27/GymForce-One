import React, { useState, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { FinancialTransaction, TransactionType, SortConfig, AppSettings } from '../../types';
import { ICONS } from '../../constants';
import Card from '../ui/Card';
import FinancialTransactionModal from './FinancialTransactionModal';
import Toast from '../ui/Toast';
import { formatCurrency } from '../../utils/formatting';
import Pagination from '../ui/Pagination';

const ITEMS_PER_PAGE = 10;

interface FinancialReportsProps {
    transactions: FinancialTransaction[];
    setTransactions: React.Dispatch<React.SetStateAction<FinancialTransaction[]>>;
    appSettings: AppSettings;
    activeGymId?: string;
    onDeleteTransaction: (id: string) => void;
}

const PIE_COLORS = ['#00F5D4', '#FF2D9A', '#00B8D4', '#F9A826', '#8E44AD', '#2ECC71'];


const FinancialReports: React.FC<FinancialReportsProps> = ({ transactions, setTransactions, appSettings, activeGymId, onDeleteTransaction }) => {
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'date', direction: 'descending' });
    
    // Date Filter State
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const [startDate, setStartDate] = useState(firstDayOfMonth.toISOString().split('T')[0]);
    const [endDate, setEndDate] = useState(today.toISOString().split('T')[0]);
    
    // Modal State
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedTransaction, setSelectedTransaction] = useState<FinancialTransaction | null>(null);
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [currentPage, setCurrentPage] = useState(1);


    const setDateFilter = (period: 'month' | 'last_month' | 'year') => {
        const now = new Date();
        let start = new Date();
        let end = new Date();

        if (period === 'month') {
            start = new Date(now.getFullYear(), now.getMonth(), 1);
            end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
        } else if (period === 'last_month') {
            start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            end = new Date(now.getFullYear(), now.getMonth(), 0);
        } else if (period === 'year') {
            start = new Date(now.getFullYear(), 0, 1);
            end = new Date(now.getFullYear(), 11, 31);
        }
        setStartDate(start.toISOString().split('T')[0]);
        setEndDate(end.toISOString().split('T')[0]);
        setCurrentPage(1);
    };
    
    const filteredTransactions = useMemo(() => {
        return transactions
            .filter(t => t.date >= startDate && t.date <= endDate)
            .sort((a, b) => {
                if (!sortConfig.key) return 0;
                const aValue = a[sortConfig.key as keyof FinancialTransaction]!;
                const bValue = b[sortConfig.key as keyof FinancialTransaction]!;
                if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
    }, [transactions, startDate, endDate, sortConfig]);

    const paginatedTransactions = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredTransactions.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredTransactions, currentPage]);


    const { totalIncome, totalExpenses, netProfit } = useMemo(() => {
        const summary = filteredTransactions.reduce((acc, t) => {
            if (t.type === TransactionType.Income) acc.income += t.amount;
            else acc.expense += t.amount;
            return acc;
        }, { income: 0, expense: 0 });
        return {
            totalIncome: summary.income,
            totalExpenses: summary.expense,
            netProfit: summary.income - summary.expense,
        };
    }, [filteredTransactions]);

    const barChartData = useMemo(() => {
        const monthlyData: { [key: string]: { month: string, income: number, expense: number } } = {};
        transactions.forEach(t => {
            const month = new Date(t.date).toLocaleString('default', { month: 'short', year: 'numeric' });
            if (!monthlyData[month]) {
                monthlyData[month] = { month, income: 0, expense: 0 };
            }
            if (t.type === TransactionType.Income) monthlyData[month].income += t.amount;
            else monthlyData[month].expense += t.amount;
        });
        return Object.values(monthlyData).sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime());
    }, [transactions]);

    const expensePieData = useMemo(() => {
        const expenseByCategory = filteredTransactions
            .filter(t => t.type === TransactionType.Expense)
            .reduce((acc, t) => {
                const category = t.category;
                acc[category] = (acc[category] || 0) + t.amount;
                return acc;
            }, {} as { [key: string]: number });
        return Object.entries(expenseByCategory).map(([name, value]) => ({ name, value }));
    }, [filteredTransactions]);

    const incomePieData = useMemo(() => {
        const incomeByCategory = filteredTransactions
            .filter(t => t.type === TransactionType.Income)
            .reduce((acc, t) => {
                const category = t.category;
                acc[category] = (acc[category] || 0) + t.amount;
                return acc;
            }, {} as { [key: string]: number });
        return Object.entries(incomeByCategory).map(([name, value]) => ({ name, value }));
    }, [filteredTransactions]);

    const handleAddTransaction = () => {
        setSelectedTransaction(null);
        setIsModalOpen(true);
    };

    const handleEditTransaction = (transaction: FinancialTransaction) => {
        setSelectedTransaction(transaction);
        setIsModalOpen(true);
    };

    const handleSaveTransaction = (transactionData: FinancialTransaction) => {
        const isEditing = 'id' in transactionData && transactionData.id;
        if (isEditing) {
            setTransactions(prev => prev.map(t => t.id === transactionData.id ? transactionData : t));
        } else {
            setTransactions(prev => [{...transactionData, id: `t${Date.now()}`}, ...prev]);
        }
        setIsModalOpen(false);
        setToast({ type: 'success', message: `Transaction ${isEditing ? 'updated' : 'added'} successfully.` });
    };
    
    const handleDownloadReport = () => {
        if (filteredTransactions.length === 0) {
            setToast({ type: 'error', message: 'No transactions to download for the selected period.' });
            return;
        }
        const escapeCSV = (value: any): string => `"${String(value ?? '').replace(/"/g, '""')}"`;
        const headers = ['ID', 'Date', 'Type', 'Category', 'Description', 'Amount'];
        const csvContent = [
            headers.join(','),
            ...filteredTransactions.map(t => [escapeCSV(t.id), escapeCSV(t.date), escapeCSV(t.type), escapeCSV(t.category), escapeCSV(t.description), escapeCSV(t.amount)].join(','))
        ].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `financial_report_${startDate}_to_${endDate}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    return (
        <div className="space-y-8">
            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">Financial Reports</h2>
                 <button onClick={handleAddTransaction} className="bg-brand-primary text-dark-1 hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg flex items-center justify-center">
                    {ICONS.plus}<span className="ml-2">Add New Transaction</span>
                </button>
            </div>

            {/* Filters */}
            <Card title="Filters" icon={ICONS.filter}>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end mt-2">
                    <div className="lg:col-span-2 flex flex-col sm:flex-row gap-2">
                        <button onClick={() => setDateFilter('month')} className="flex-1 bg-dark-3 text-white py-2 px-4 rounded-lg hover:bg-brand-secondary transition-colors">This Month</button>
                        <button onClick={() => setDateFilter('last_month')} className="flex-1 bg-dark-3 text-white py-2 px-4 rounded-lg hover:bg-brand-secondary transition-colors">Last Month</button>
                        <button onClick={() => setDateFilter('year')} className="flex-1 bg-dark-3 text-white py-2 px-4 rounded-lg hover:bg-brand-secondary transition-colors">This Year</button>
                    </div>
                    <div>
                        <label htmlFor="startDate" className="block text-sm font-medium text-gray-400 mb-1">Start Date</label>
                        <input type="date" id="startDate" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full bg-dark-3 border-dark-1 rounded-lg p-2 text-white" />
                    </div>
                    <div>
                        <label htmlFor="endDate" className="block text-sm font-medium text-gray-400 mb-1">End Date</label>
                        <input type="date" id="endDate" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full bg-dark-3 border-dark-1 rounded-lg p-2 text-white" />
                    </div>
                     <div className="sm:col-span-2 lg:col-span-1">
                        <button onClick={handleDownloadReport} disabled={filteredTransactions.length === 0} className="w-full bg-brand-secondary text-white hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg flex items-center justify-center disabled:bg-dark-3 disabled:cursor-not-allowed">
                            {ICONS.download}<span className="ml-2">Download Report</span>
                        </button>
                    </div>
                </div>
            </Card>

            {/* Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Card title="Total Income" value={formatCurrency(totalIncome, appSettings.currency)} icon={ICONS.arrowUpCircle} iconColorClass="text-green-400" />
                <Card title="Total Expenses" value={formatCurrency(totalExpenses, appSettings.currency)} icon={ICONS.arrowDownCircle} iconColorClass="text-red-400" />
                <Card title="Net Profit / Loss" value={formatCurrency(netProfit, appSettings.currency)} icon={ICONS.revenue} iconColorClass={netProfit >= 0 ? "text-brand-primary" : "text-brand-accent"} />
            </div>
            
            <Card title="Monthly Overview" icon={ICONS.chartBar}>
                <div className="h-96 -ml-4 mt-4">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={barChartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
                            <XAxis dataKey="month" stroke="#9CA3AF" />
                            <YAxis stroke="#9CA3AF" tickFormatter={(value) => formatCurrency(value, appSettings.currency, 'compact')} />
                            <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151' }} formatter={(value: number) => formatCurrency(value, appSettings.currency)}/>
                            <Legend />
                            <Bar dataKey="income" fill="#00F5D4" name="Income" />
                            <Bar dataKey="expense" fill="#FF2D9A" name="Expense" />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </Card>
            
             {/* Pie Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <Card title="Expense Breakdown" icon={ICONS.chartBar}>
                    <div className="h-80 w-full">
                        {expensePieData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={expensePieData} cx="50%" cy="50%" labelLine={false} outerRadius={100} fill="#8884d8" dataKey="value" nameKey="name">
                                        {expensePieData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151' }} formatter={(value: number) => formatCurrency(value, appSettings.currency)} />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-full text-gray-400">No expense data for this period.</div>
                        )}
                    </div>
                </Card>
                <Card title="Income Sources" icon={ICONS.chartBar}>
                     <div className="h-80 w-full">
                        {incomePieData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={incomePieData} cx="50%" cy="50%" labelLine={false} outerRadius={100} fill="#8884d8" dataKey="value" nameKey="name">
                                        {incomePieData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151' }} formatter={(value: number) => formatCurrency(value, appSettings.currency)} />
                                    <Legend />
                                </PieChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-full text-gray-400">No income data for this period.</div>
                        )}
                    </div>
                </Card>
            </div>


            {/* Recent Transactions Table */}
            <Card title="Recent Transactions" icon={ICONS.creditCard}>
                <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full">
                         <thead className="bg-dark-3">
                            <tr>
                                <th scope="col" className="py-3.5 pl-6 pr-3 text-left text-sm font-semibold text-white">Type</th>
                                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-white">Date</th>
                                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-white">Description</th>
                                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-white">Category</th>
                                <th scope="col" className="px-3 py-3.5 text-right text-sm font-semibold text-white">Amount</th>
                                <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6"><span className="sr-only">Actions</span></th>
                            </tr>
                        </thead>
                         <tbody className="divide-y divide-dark-3">
                            {paginatedTransactions.map(t => (
                                <tr key={t.id}>
                                    <td className="whitespace-nowrap py-4 pl-6 pr-3 text-sm">
                                        <div className={`flex items-center gap-2 font-medium ${t.type === TransactionType.Income ? 'text-green-400' : 'text-red-400'}`}>
                                            {t.type === TransactionType.Income ? ICONS.arrowUpCircle : ICONS.arrowDownCircle}
                                            <span>{t.type}</span>
                                        </div>
                                    </td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300">{t.date}</td>
                                    <td className="px-3 py-4 text-sm text-white max-w-xs truncate" title={t.description}>{t.description}</td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300">{t.category}</td>
                                    <td className={`whitespace-nowrap py-4 pr-3 pl-3 text-right text-sm font-semibold ${t.type === TransactionType.Income ? 'text-green-400' : 'text-red-400'}`}>
                                        {formatCurrency(t.amount, appSettings.currency)}
                                    </td>
                                     <td className="whitespace-nowrap py-4 pr-4 text-right text-sm font-medium sm:pr-6 space-x-2">
                                        <button onClick={() => handleEditTransaction(t)} className="text-brand-secondary hover:text-brand-primary p-1">{ICONS.edit}</button>
                                        <button onClick={() => onDeleteTransaction(t.id)} className="text-gray-400 hover:text-brand-accent p-1">{ICONS.trash}</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                     {filteredTransactions.length === 0 && (
                        <div className="text-center py-10">
                            <p className="text-gray-400">No transactions found for the selected period.</p>
                        </div>
                    )}
                </div>
                 <Pagination 
                    totalItems={filteredTransactions.length}
                    itemsPerPage={ITEMS_PER_PAGE}
                    currentPage={currentPage}
                    onPageChange={setCurrentPage}
                />
            </Card>

            <FinancialTransactionModal 
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSaveTransaction}
                transaction={selectedTransaction}
                activeGymId={activeGymId}
            />

        </div>
    );
};

export default FinancialReports;