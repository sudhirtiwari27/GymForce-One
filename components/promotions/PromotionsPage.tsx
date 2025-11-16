import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { ICONS } from '../../constants';
import Card from '../ui/Card';
import { Member, Visitor, PromotionRecipient, SortConfig, SortDirection, PromotionSettings, MembershipPlan, PlanType, MessageLog } from '../../types';
import Toast from '../ui/Toast';

interface PromotionsPageProps {
    members: Member[];
    visitors: Visitor[];
    promotionSettings: PromotionSettings;
    plans: MembershipPlan[];
    setMessageLogs: React.Dispatch<React.SetStateAction<MessageLog[]>>;
    activeGymId?: string;
}

const getStatusChip = (status: 'Active' | 'Inactive' | 'Hold') => {
    const baseClasses = "px-2 py-0.5 inline-flex text-xs leading-5 font-semibold rounded-full";
    switch (status) {
        case 'Active': return `${baseClasses} bg-green-500/20 text-green-300`;
        case 'Inactive': return `${baseClasses} bg-red-500/20 text-red-300`;
        case 'Hold': return `${baseClasses} bg-yellow-500/20 text-yellow-300`;
        default: return ``;
    }
}

const PromotionsPage: React.FC<PromotionsPageProps> = ({ members, visitors, promotionSettings, plans, setMessageLogs, activeGymId }) => {
    const [message, setMessage] = useState('');
    const [isSending, setIsSending] = useState(false);
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [filters, setFilters] = useState({
        profileType: 'all',
        plan: 'all',
        memberStatus: 'all',
        birthDateStart: '',
        birthDateEnd: '',
        anniversaryDateStart: '',
        anniversaryDateEnd: '',
    });
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'name', direction: 'ascending' });
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

    useEffect(() => {
        if (toast) {
            const timer = setTimeout(() => {
                setToast(null);
            }, 5000);
            return () => clearTimeout(timer);
        }
    }, [toast]);

    const allRecipients = useMemo((): PromotionRecipient[] => {
        const membersFormatted: PromotionRecipient[] = members.map(m => {
            const membershipPlan = plans.find(p => p.name === m.membershipPlan && p.planType === PlanType.Membership);
            const hasPt = !!m.ptPlan || (!!membershipPlan && !!membershipPlan.includesPt);

            return {
                id: `member-${m.id}`,
                name: m.name,
                gender: m.gender,
                profileType: 'Member',
                membershipPlan: m.membershipPlan,
                memberStatus: m.memberStatus,
                ptStatus: hasPt ? 'Active' : 'Inactive',
                dob: m.dob,
                anniversaryDate: m.anniversaryDate,
                mobile: m.mobile,
                email: m.email,
            };
        });
        const visitorsFormatted: PromotionRecipient[] = visitors.map(v => ({
            id: `visitor-${v.id}`,
            name: v.name,
            gender: v.gender,
            profileType: 'Visitor',
            dob: v.dob,
            mobile: v.mobile,
            email: v.email,
        }));
        return [...membersFormatted, ...visitorsFormatted];
    }, [members, visitors, plans]);

    const handleClearFilters = () => {
        setSearchTerm('');
        setFilters({
            profileType: 'all',
            plan: 'all',
            memberStatus: 'all',
            birthDateStart: '',
            birthDateEnd: '',
            anniversaryDateStart: '',
            anniversaryDateEnd: '',
        });
    };

    const filteredAndSortedRecipients = useMemo(() => {
        let processedData = [...allRecipients];

        if (searchTerm) {
            processedData = processedData.filter(p => 
                p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                p.mobile.includes(searchTerm) ||
                (p.email && p.email.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }
        if (filters.profileType !== 'all') {
            processedData = processedData.filter(p => p.profileType === filters.profileType);
        }
        if (filters.plan !== 'all') {
            processedData = processedData.filter(p => p.membershipPlan === filters.plan);
        }
        if (filters.memberStatus !== 'all') {
            processedData = processedData.filter(p => p.memberStatus === filters.memberStatus);
        }

        const isDateInRange = (dateStr: string | undefined, startDateStr: string, endDateStr: string): boolean => {
            if (!dateStr || !startDateStr || !endDateStr) return false;
    
            const recipientDate = new Date(dateStr);
            const startDate = new Date(startDateStr);
            const endDate = new Date(endDateStr);
    
            if (isNaN(recipientDate.getTime()) || isNaN(startDate.getTime()) || isNaN(endDate.getTime())) return false;
    
            const recipientMMDD = (recipientDate.getMonth() + 1) * 100 + recipientDate.getDate();
            const startMMDD = (startDate.getMonth() + 1) * 100 + startDate.getDate();
            const endMMDD = (endDate.getMonth() + 1) * 100 + endDate.getDate();
    
            if (startMMDD <= endMMDD) {
                return recipientMMDD >= startMMDD && recipientMMDD <= endMMDD;
            } else { // Handles ranges like Dec 15 to Jan 20
                return recipientMMDD >= startMMDD || recipientMMDD <= endMMDD;
            }
        };
    
        if (filters.birthDateStart && filters.birthDateEnd) {
            processedData = processedData.filter(p => isDateInRange(p.dob, filters.birthDateStart, filters.birthDateEnd));
        }
        
        if (filters.anniversaryDateStart && filters.anniversaryDateEnd) {
            processedData = processedData.filter(p => isDateInRange(p.anniversaryDate, filters.anniversaryDateStart, filters.anniversaryDateEnd));
        }

        if (sortConfig.key) {
            processedData.sort((a, b) => {
                const aValue = a[sortConfig.key as keyof PromotionRecipient];
                const bValue = b[sortConfig.key as keyof PromotionRecipient];
                if (aValue === undefined || aValue === null) return 1;
                if (bValue === undefined || bValue === null) return -1;
                if (aValue! < bValue!) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue! > bValue!) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return processedData;
    }, [allRecipients, searchTerm, filters, sortConfig]);

    const handleSort = (key: keyof PromotionRecipient) => {
        let direction: SortDirection = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.checked) {
            const allVisibleIds = new Set(filteredAndSortedRecipients.map(p => p.id));
            setSelectedIds(allVisibleIds);
        } else {
            setSelectedIds(new Set());
        }
    };

    const handleSelectOne = (id: string) => {
        const newSelection = new Set(selectedIds);
        if (newSelection.has(id)) {
            newSelection.delete(id);
        } else {
            newSelection.add(id);
        }
        setSelectedIds(newSelection);
    };

    const handleSendMessage = useCallback((channel: 'Email' | 'WhatsApp') => {
        if (isSending || !message.trim() || selectedIds.size === 0) {
            return;
        }

        const selectedRecipients = allRecipients.filter(p => selectedIds.has(p.id));
        setIsSending(true);

        const logMessage = (recipientText: string) => {
            const newLog: MessageLog = {
                id: `msg-${Date.now()}`,
                timestamp: new Date().toISOString(),
                type: channel,
                recipient: recipientText,
                content: message,
                status: 'Sent',
                gymId: activeGymId,
            };
            setMessageLogs(prev => [newLog, ...prev]);
        };

        if (channel === 'Email') {
            if (!promotionSettings.emailAddress) {
                setToast({ type: 'error', message: 'Please configure a "From" email in Admin Settings first.' });
                setIsSending(false);
                return;
            }
            const validRecipients = selectedRecipients.filter(p => p.email && p.email.includes('@'));
            if (validRecipients.length === 0) {
                setToast({ type: 'error', message: 'No selected recipients have a valid email address.' });
                setIsSending(false);
                return;
            }

            const bccEmails = validRecipients.map(p => p.email).join(',');
            const subject = 'A Special Promotion from GymForce One';
            const mailtoLink = `mailto:${promotionSettings.emailAddress}?bcc=${bccEmails}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;

            if (mailtoLink.length > 2000) {
                setToast({ type: 'error', message: `Too many recipients for email. Please try a smaller batch.` });
                setIsSending(false);
                return;
            }

            window.location.href = mailtoLink;
            setTimeout(() => {
                setIsSending(false);
                setToast({ type: 'success', message: 'Your email client is opening to send the message!' });
                logMessage(`Bulk (${validRecipients.length} recipients)`);
            }, 500);

        } else { // WhatsApp
            if (!promotionSettings.whatsappNumber) {
                setToast({ type: 'error', message: 'Please configure a WhatsApp number in Admin Settings first.' });
                setIsSending(false);
                return;
            }
            const validRecipients = selectedRecipients.filter(p => p.mobile && p.mobile.length > 5);
            if (validRecipients.length === 0) {
                setToast({ type: 'error', message: 'No selected recipients have valid mobile numbers.' });
                setIsSending(false);
                return;
            }

            const fullMessage = `Message from GymForce One (Contact: ${promotionSettings.whatsappNumber}):\n\n${message}`;
            const whatsappLink = `https://wa.me/?text=${encodeURIComponent(fullMessage)}`;
            window.open(whatsappLink, '_blank');

            setTimeout(() => {
                setIsSending(false);
                setToast({ type: 'success', message: 'WhatsApp opened. Select a contact to send your message.' });
                logMessage(`Bulk (${validRecipients.length} recipients)`);
            }, 500);
        }
    }, [message, selectedIds, allRecipients, isSending, promotionSettings, setMessageLogs, activeGymId]);
    
    const isSendDisabled = isSending || selectedIds.size === 0 || !message.trim();


    const SortIndicator = ({ columnKey }: { columnKey: keyof PromotionRecipient }) => {
        if (sortConfig.key !== columnKey) return null;
        return <span className="ml-1 text-xs">{sortConfig.direction === 'ascending' ? '▲' : '▼'}</span>;
    };
    
    return (
        <div className="space-y-8 animate-fade-in">
            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Promotions & Announcements</h2>

            <Card title="Compose Promotion" icon={ICONS.mail}>
                <div className="mt-4 space-y-4">
                    <textarea
                        rows={5}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Craft your offer message here..."
                        className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"
                    />
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
                         <p className="text-sm text-gray-300 font-semibold">
                            <span className="text-brand-primary">{selectedIds.size}</span> recipient(s) selected.
                        </p>
                        <div className="flex items-center gap-3">
                            <button 
                                onClick={() => handleSendMessage('Email')} 
                                disabled={isSendDisabled} 
                                className="bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg hover:bg-opacity-90 transition-all disabled:bg-dark-3 disabled:cursor-not-allowed disabled:text-gray-500"
                            >
                                {isSending ? 'Sending...' : 'Send via Email'}
                            </button>
                            <button 
                                onClick={() => handleSendMessage('WhatsApp')} 
                                disabled={isSendDisabled} 
                                className="bg-green-600 text-white font-bold py-2 px-4 rounded-lg hover:bg-opacity-90 transition-all disabled:bg-dark-3 disabled:cursor-not-allowed disabled:text-gray-500"
                            >
                                {isSending ? 'Sending...' : 'Send via WhatsApp'}
                            </button>
                        </div>
                    </div>
                </div>
            </Card>

            <Card title="Select Recipients" icon={ICONS.users}>
                <div className="my-4 space-y-4">
                    <div className="flex flex-wrap items-end gap-4">
                        <div className="relative flex-grow">
                            <label htmlFor="search-input" className="sr-only">Search</label>
                            <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">{ICONS.search}</span>
                            <input type="text" id="search-input" placeholder="Search by name, mobile, or email..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg pl-10 pr-4 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                        </div>
                        <select name="profileType" value={filters.profileType} onChange={handleFilterChange} className="bg-dark-3 border-dark-1 rounded-lg p-2 text-white">
                            <option value="all">All Profile Types</option>
                            <option value="Member">Members</option>
                            <option value="Visitor">Visitors</option>
                        </select>
                        <select name="memberStatus" value={filters.memberStatus} onChange={handleFilterChange} className="bg-dark-3 border-dark-1 rounded-lg p-2 text-white">
                            <option value="all">All Member Status</option>
                            <option value="Active">Active</option>
                            <option value="Inactive">Inactive</option>
                            <option value="Hold">On Hold</option>
                        </select>
                    </div>
                     <div className="flex flex-wrap items-end gap-4">
                        <div className="flex-grow">
                            <label className="block text-xs text-gray-400 mb-1">Birthday Range</label>
                            <div className="flex items-center gap-2">
                                <input type="date" name="birthDateStart" value={filters.birthDateStart} onChange={handleFilterChange} className="w-full bg-dark-3 border-dark-1 rounded-lg p-2 text-white text-sm" />
                                <span className="text-gray-400">to</span>
                                <input type="date" name="birthDateEnd" value={filters.birthDateEnd} onChange={handleFilterChange} className="w-full bg-dark-3 border-dark-1 rounded-lg p-2 text-white text-sm" />
                            </div>
                        </div>
                        <div className="flex-grow">
                            <label className="block text-xs text-gray-400 mb-1">Anniversary Range</label>
                            <div className="flex items-center gap-2">
                                <input type="date" name="anniversaryDateStart" value={filters.anniversaryDateStart} onChange={handleFilterChange} className="w-full bg-dark-3 border-dark-1 rounded-lg p-2 text-white text-sm" />
                                <span className="text-gray-400">to</span>
                                <input type="date" name="anniversaryDateEnd" value={filters.anniversaryDateEnd} onChange={handleFilterChange} className="w-full bg-dark-3 border-dark-1 rounded-lg p-2 text-white text-sm" />
                            </div>
                        </div>
                        <button onClick={handleClearFilters} className="w-full sm:w-auto flex items-center justify-center bg-dark-3 border border-dark-1 text-gray-300 font-bold py-2 px-3 rounded-lg hover:bg-dark-1 hover:text-white transition-colors">
                            {ICONS.clear}<span className="ml-2">Clear All Filters</span>
                        </button>
                    </div>
                </div>
                <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead className="bg-dark-3">
                            <tr>
                                <th scope="col" className="p-3 text-left w-10"><input type="checkbox" onChange={handleSelectAll} checked={selectedIds.size === filteredAndSortedRecipients.length && filteredAndSortedRecipients.length > 0} className="form-checkbox h-4 w-4 bg-dark-3 border-dark-1 text-brand-primary focus:ring-brand-primary"/></th>
                                {([
                                    { key: 'name', label: 'Name' }, { key: 'gender', label: 'Gender' }, { key: 'profileType', label: 'Profile Type' },
                                    { key: 'membershipPlan', label: 'Membership Plan' }, { key: 'memberStatus', label: 'Member Status' }, { key: 'ptStatus', label: 'PT Status' },
                                    { key: 'dob', label: 'Date of Birth' }, { key: 'anniversaryDate', label: 'Anniversary' },
                                    { key: 'mobile', label: 'Mobile' }, { key: 'email', label: 'Email' }
                                ] as { key: keyof PromotionRecipient, label: string }[]).map(col => (
                                    <th key={col.key} onClick={() => handleSort(col.key)} className="py-3.5 px-3 text-left font-semibold text-white cursor-pointer">{col.label} <SortIndicator columnKey={col.key}/></th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3">
                            {filteredAndSortedRecipients.map(p => (
                                <tr key={p.id} className={`${selectedIds.has(p.id) ? 'bg-brand-primary/10' : ''}`}>
                                    <td className="p-3"><input type="checkbox" onChange={() => handleSelectOne(p.id)} checked={selectedIds.has(p.id)} className="form-checkbox h-4 w-4 bg-dark-3 border-dark-1 text-brand-primary focus:ring-brand-primary"/></td>
                                    <td className="px-3 py-4 font-medium text-white">{p.name}</td>
                                    <td className="px-3 py-4 text-gray-300">{p.gender}</td>
                                    <td className="px-3 py-4 text-gray-300">{p.profileType}</td>
                                    <td className="px-3 py-4 text-gray-300">{p.membershipPlan || 'N/A'}</td>
                                    <td className="px-3 py-4 text-gray-300">{p.memberStatus ? <span className={getStatusChip(p.memberStatus)}>{p.memberStatus}</span> : 'N/A'}</td>
                                    <td className="px-3 py-4 text-gray-300">{p.ptStatus ? <span className={getStatusChip(p.ptStatus === 'Active' ? 'Active' : 'Inactive')}>{p.ptStatus}</span> : 'N/A'}</td>
                                    <td className="px-3 py-4 text-gray-300">{p.dob || 'N/A'}</td>
                                    <td className="px-3 py-4 text-gray-300">{p.anniversaryDate || 'N/A'}</td>
                                    <td className="px-3 py-4 text-gray-300">{p.mobile}</td>
                                    <td className="px-3 py-4 text-gray-300">{p.email || 'N/A'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                     {filteredAndSortedRecipients.length === 0 && (
                        <div className="text-center py-10"><p className="text-gray-400">No recipients found for the selected criteria.</p></div>
                    )}
                </div>
            </Card>
        </div>
    );
};

export default PromotionsPage;
