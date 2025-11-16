import React, { useState, useMemo } from 'react';
import { ICONS } from '../../constants';
import Card from '../ui/Card';
import { Member, PaymentTransaction, SortConfig, SortDirection, Role, MembershipPlan, PaymentService, AppSettings } from '../../types';
import PaymentFormModal from './PaymentFormModal';
import Toast from '../ui/Toast';
import { formatCurrency } from '../../utils/formatting';
import Pagination from '../ui/Pagination';

const ITEMS_PER_PAGE = 10;

interface PaymentsPageProps {
    activeRole: Role;
    allPayments: PaymentTransaction[];
    setAllPayments: React.Dispatch<React.SetStateAction<PaymentTransaction[]>>;
    members: Member[];
    setMembers: React.Dispatch<React.SetStateAction<Member[]>>;
    plans: MembershipPlan[];
    loggedInMemberId?: string;
    activeGymId?: string;
    appSettings: AppSettings;
    onDeletePayment: (id: string) => void;
}

const PaymentsPage: React.FC<PaymentsPageProps> = ({ activeRole, allPayments, setAllPayments, members, setMembers, plans, loggedInMemberId, activeGymId, appSettings, onDeletePayment }) => {
    // Modal and selection state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedPayment, setSelectedPayment] = useState<PaymentTransaction | null>(null);
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    
    // History table state
    const today = new Date();
    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const [filters, setFilters] = useState({
        startDate: firstDayOfMonth.toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0],
        memberId: 'all',
    });
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'paymentDate', direction: 'descending' });
    const [currentPage, setCurrentPage] = useState(1);


    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
        setCurrentPage(1);
    };

    const handleClearFilters = () => {
        setFilters({
            startDate: firstDayOfMonth.toISOString().split('T')[0],
            endDate: today.toISOString().split('T')[0],
            memberId: 'all',
        });
        setCurrentPage(1);
    };

    const handleAddNewPayment = () => {
        setSelectedPayment(null);
        setIsModalOpen(true);
    };

    const handleEditPayment = (payment: PaymentTransaction) => {
        setSelectedPayment(payment);
        setIsModalOpen(true);
    };

    const handleDeletePayment = (paymentId: string) => {
        onDeletePayment(paymentId);
    };
    
    const handleSavePayment = (paymentData: PaymentTransaction) => {
        if (paymentData.id) { // Editing existing payment
            setAllPayments(prev => prev.map(p => p.id === paymentData.id ? paymentData : p));
        } else { // Adding new payment
            const newPayment = {
                ...paymentData,
                id: `pay${Date.now()}` // More unique ID
            };
            setAllPayments(prev => [newPayment, ...prev]);
        }
        
        // Update the relevant last payment date on the member's profile
        setMembers(prevMembers => prevMembers.map(member => {
            if (member.id === paymentData.memberId) {
                if (paymentData.service === PaymentService.Membership) {
                    return { ...member, lastMembershipPaymentDate: paymentData.paymentDate };
                } else if (paymentData.service === PaymentService.PersonalTraining) {
                    return { ...member, lastPtPaymentDate: paymentData.paymentDate };
                }
            }
            return member;
        }));

        setIsModalOpen(false);
    };


    const filteredAndSortedPayments = useMemo(() => {
        let processedPayments: PaymentTransaction[];

        if (activeRole === Role.Member) {
            processedPayments = allPayments.filter(p => p.memberId === loggedInMemberId);
        } else {
            processedPayments = [...allPayments];
        }

        processedPayments = processedPayments.filter(p => p.paymentDate >= filters.startDate && p.paymentDate <= filters.endDate);

        if (filters.memberId !== 'all' && activeRole !== Role.Member) {
            processedPayments = processedPayments.filter(p => p.memberId === filters.memberId);
        }

        if (sortConfig.key) {
            processedPayments.sort((a, b) => {
                const aValue = a[sortConfig.key as keyof PaymentTransaction]!;
                const bValue = b[sortConfig.key as keyof PaymentTransaction]!;
                if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return processedPayments;
    }, [allPayments, activeRole, loggedInMemberId, filters, sortConfig]);

     const paginatedPayments = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredAndSortedPayments.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredAndSortedPayments, currentPage]);

    const handleSort = (key: keyof PaymentTransaction) => {
        let direction: SortDirection = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') direction = 'descending';
        setSortConfig({ key, direction });
        setCurrentPage(1);
    };

    const handleDownloadCSV = () => {
        if (filteredAndSortedPayments.length === 0) return;
        const headers = ['Transaction ID', 'Member Name', 'Payment Date', 'Amount', 'Service', 'Payment Method', 'Remarks'];
        const escapeCSV = (value: any) => `"${String(value ?? '').replace(/"/g, '""')}"`;
        const csvContent = [
            headers.join(','),
            ...filteredAndSortedPayments.map(p => [
                escapeCSV(p.id), escapeCSV(p.memberName), escapeCSV(p.paymentDate),
                escapeCSV(p.amount), escapeCSV(p.service), escapeCSV(p.paymentMethod),
                escapeCSV(p.remarks)
            ].join(','))
        ].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        link.setAttribute("href", URL.createObjectURL(blob));
        link.setAttribute("download", `payment_history_${filters.startDate}_to_${filters.endDate}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const SortIndicator = ({ columnKey }: { columnKey: keyof PaymentTransaction }) => {
        if (sortConfig.key !== columnKey) return null;
        return <span className="ml-1 text-xs">{sortConfig.direction === 'ascending' ? '▲' : '▼'}</span>;
    };
    
    const isMemberView = activeRole === Role.Member;

    return (
        <div className="space-y-6 animate-fade-in">
            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
             <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">{isMemberView ? "My Payment History" : "Payments"}</h2>
                 {!isMemberView && (
                    <button
                        onClick={handleAddNewPayment}
                        className="bg-brand-primary text-dark-1 hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center justify-center sm:w-auto w-full"
                    >
                        {ICONS.plus}
                        <span className="ml-2">Record New Payment</span>
                    </button>
                )}
            </div>
            
            <Card title="Payment History" icon={ICONS.cash}>
                {isMemberView && (
                    <div className="my-4 p-3 bg-dark-3 border border-dark-1 rounded-lg text-center text-sm text-gray-300">
                        For plan renewals, new PT packages, or any payment-related queries, please visit the gym reception.
                    </div>
                )}
                <div className="my-4 flex flex-wrap gap-4 items-end">
                    <div className="flex-grow">
                        <label className="text-xs text-gray-400">Date Range</label>
                        <div className="flex items-center gap-2">
                            <input type="date" name="startDate" value={filters.startDate} onChange={handleFilterChange} className="w-full bg-dark-3 border-dark-1 rounded-lg p-2 text-white text-sm" />
                            <span className="text-gray-400">to</span>
                            <input type="date" name="endDate" value={filters.endDate} onChange={handleFilterChange} className="w-full bg-dark-3 border-dark-1 rounded-lg p-2 text-white text-sm" />
                        </div>
                    </div>
                     {!isMemberView && (
                        <div className="flex-grow md:flex-grow-0">
                            <label htmlFor="memberId" className="text-xs text-gray-400">Filter by Member</label>
                            <select 
                                id="memberId" 
                                name="memberId" 
                                value={filters.memberId} 
                                onChange={handleFilterChange} 
                                className="w-full bg-dark-3 border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"
                            >
                                <option value="all">All Members</option>
                                {members.map(member => (
                                    <option key={member.id} value={member.id}>{member.name}</option>
                                ))}
                            </select>
                        </div>
                     )}
                     <button onClick={handleClearFilters} className="flex items-center justify-center bg-dark-3 border border-dark-1 text-gray-300 font-bold py-2 px-3 rounded-lg hover:bg-dark-1 hover:text-white transition-colors">
                        {ICONS.clear}<span className="ml-2">Clear</span>
                    </button>
                    <button onClick={handleDownloadCSV} disabled={filteredAndSortedPayments.length === 0} className="flex items-center justify-center bg-brand-secondary text-white font-bold py-2 px-3 rounded-lg hover:bg-opacity-90 transition-colors disabled:bg-dark-3">
                        {ICONS.download}<span className="ml-2">Download</span>
                    </button>
                </div>

                <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-dark-3">
                            <tr>
                                {!isMemberView && <th className="py-3.5 px-3 text-left text-sm font-semibold text-white first:pl-6 cursor-pointer" onClick={() => handleSort('memberName')}>Member <SortIndicator columnKey='memberName'/></th>}
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white first:pl-6 cursor-pointer" onClick={() => handleSort('paymentDate')}>Date <SortIndicator columnKey='paymentDate'/></th>
                                <th className="py-3.5 px-3 text-right text-sm font-semibold text-white cursor-pointer" onClick={() => handleSort('amount')}>Amount <SortIndicator columnKey='amount'/></th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">Service</th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">Method</th>
                                {!isMemberView && <th className="py-3.5 px-3 text-center text-sm font-semibold text-white pr-6">Actions</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3">
                            {paginatedPayments.map(p => (
                                <tr key={p.id}>
                                    {!isMemberView && <td className="px-3 py-4 text-sm font-medium text-white first:pl-6">{p.memberName}</td>}
                                    <td className="px-3 py-4 text-sm text-gray-300 first:pl-6">{p.paymentDate}</td>
                                    <td className="px-3 py-4 text-sm text-right font-semibold text-brand-primary">{formatCurrency(p.amount, appSettings.currency)}</td>
                                    <td className="px-3 py-4 text-sm text-gray-300">{p.service}</td>
                                    <td className="px-3 py-4 text-sm text-gray-300">{p.paymentMethod}</td>
                                    {!isMemberView && (
                                        <td className="whitespace-nowrap px-3 py-4 text-center text-sm font-medium pr-6">
                                            <button onClick={() => handleEditPayment(p)} className="text-brand-secondary hover:text-brand-primary p-1 mr-2">
                                                {ICONS.edit}
                                            </button>
                                            <button onClick={() => handleDeletePayment(p.id)} className="text-gray-400 hover:text-brand-accent p-1">
                                                {ICONS.trash}
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                     {filteredAndSortedPayments.length === 0 && (
                        <div className="text-center py-10"><p className="text-gray-400">No payments found for the selected criteria.</p></div>
                    )}
                </div>
                 <Pagination
                    totalItems={filteredAndSortedPayments.length}
                    itemsPerPage={ITEMS_PER_PAGE}
                    currentPage={currentPage}
                    onPageChange={setCurrentPage}
                />
            </Card>

            {!isMemberView && (
                <PaymentFormModal 
                    isOpen={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onSave={handleSavePayment}
                    payment={selectedPayment}
                    members={members}
                    plans={plans}
                    activeGymId={activeGymId}
                    appSettings={appSettings}
                />
            )}
        </div>
    );
};

export default PaymentsPage;