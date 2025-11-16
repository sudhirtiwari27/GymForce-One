import React, { useState, useMemo, useCallback } from 'react';
import { Member, MembershipPlan, SortConfig, Column, LoginStatus, PlanType, AppSettings, User, Role, Employee } from '../../types';
import { ICONS } from '../../constants';
import Card from '../ui/Card';
import MemberFormModal from './MemberFormModal';
import MemberUploadModal from './MemberUploadModal';
import Toast from '../ui/Toast';
import Pagination from '../ui/Pagination';
import BiometricIdModal from '../users/BiometricIdModal';

const ITEMS_PER_PAGE = 10;

interface MemberListProps {
    members: Member[];
    setMembers: React.Dispatch<React.SetStateAction<Member[]>>;
    users: User[];
    setUsers: React.Dispatch<React.SetStateAction<User[]>>;
    plans: MembershipPlan[];
    activeGymId?: string;
    appSettings: AppSettings;
    allMembers: Member[]; // All members from all gyms for validation
    allEmployees: Employee[]; // For cross-validation
    onDeleteMember: (member: Member) => void;
}

const getStatusChip = (status: 'Active' | 'Inactive' | 'Hold') => {
    const baseClasses = "px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full";
    switch (status) {
        case 'Active': return `${baseClasses} bg-green-500/20 text-green-300`;
        case 'Inactive': return `${baseClasses} bg-red-500/20 text-red-300`;
        case 'Hold': return `${baseClasses} bg-yellow-500/20 text-yellow-300`;
        default: return `${baseClasses} bg-gray-500/20 text-gray-300`;
    }
}

const ALL_COLUMNS: Column[] = [
    { key: 'name', header: 'Name', defaultVisible: true },
    { key: 'email', header: 'Email ID', defaultVisible: false },
    { key: 'gender', header: 'Gender', defaultVisible: true },
    { key: 'age', header: 'Age', defaultVisible: true },
    { key: 'mobile', header: 'Mobile Number', defaultVisible: true },
    { key: 'membershipPlan', header: 'Membership Plan', defaultVisible: true },
    { key: 'memberStatus', header: 'Member Status', defaultVisible: true, render: (m) => <span className={getStatusChip(m.memberStatus)}>{m.memberStatus}</span> },
    { key: 'ptPlan', header: 'PT Plan', defaultVisible: true, render: (m) => <span className={getStatusChip(m.ptPlan ? 'Active' : 'Inactive')}>{m.ptPlan || 'Inactive'}</span> },
    { key: 'lastMembershipPaymentDate', header: 'Last Payment', defaultVisible: true },
    { key: 'joiningDate', header: 'Joining Date', defaultVisible: false },
    { key: 'dob', header: 'Date of Birth', defaultVisible: false },
    { key: 'anniversaryDate', header: 'Anniversary Date', defaultVisible: false },
    { key: 'address', header: 'Address', defaultVisible: false },
];

const MemberList: React.FC<MemberListProps> = ({ members, setMembers, users, setUsers, plans, activeGymId, appSettings, allMembers, allEmployees, onDeleteMember }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filters, setFilters] = useState({ plan: 'all', status: 'all' });
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'name', direction: 'ascending' });
    const [visibleColumns, setVisibleColumns] = useState<Array<keyof Member>>(ALL_COLUMNS.filter(c => c.defaultVisible).map(c => c.key));
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [selectedMember, setSelectedMember] = useState<Member | null>(null);
    const [isColumnDropdownOpen, setIsColumnDropdownOpen] = useState(false);
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [isBiometricModalOpen, setIsBiometricModalOpen] = useState(false);
    const [memberForBiometric, setMemberForBiometric] = useState<Member | null>(null);


    const handleSort = (key: keyof Member) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
        setCurrentPage(1);
    };

    const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
        setCurrentPage(1);
    };

    const handleClearFilters = () => {
        setSearchTerm('');
        setFilters({ plan: 'all', status: 'all' });
        setCurrentPage(1);
    };
    
    const toggleColumn = (key: keyof Member) => {
        setVisibleColumns(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
    }
    
    const columnsToRender = useMemo(() => ALL_COLUMNS.filter(c => visibleColumns.includes(c.key)), [visibleColumns]);

    const filteredAndSortedMembers = useMemo(() => {
        let processedMembers = [...members];
        
        // Filter by search term
        if (searchTerm) {
            processedMembers = processedMembers.filter(member => member.name.toLowerCase().includes(searchTerm.toLowerCase()));
        }

        // Filter by dropdowns
        if (filters.plan !== 'all') {
            processedMembers = processedMembers.filter(member => member.membershipPlan === filters.plan);
        }
        if (filters.status !== 'all') {
            processedMembers = processedMembers.filter(member => member.memberStatus === filters.status);
        }

        // Sort
        if (sortConfig.key) {
            processedMembers.sort((a, b) => {
                const aValue = a[sortConfig.key!];
                const bValue = b[sortConfig.key!];
                if (aValue! < bValue!) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue! > bValue!) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }

        return processedMembers;
    }, [members, searchTerm, filters, sortConfig]);

     const paginatedMembers = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredAndSortedMembers.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredAndSortedMembers, currentPage]);

    
    const handleAddMember = () => {
        setSelectedMember(null);
        setIsFormModalOpen(true);
    };

    const handleEditMember = (member: Member) => {
        setSelectedMember(member);
        setIsFormModalOpen(true);
    };
    
    const handleDeleteMember = (memberToDelete: Member) => {
        onDeleteMember(memberToDelete);
        setToast({ type: 'success', message: 'Member and all associated data deleted successfully.' });
    };

    const handleSaveMember = (memberData: Omit<Member, 'id'> | Member) => {
        const isEditing = 'id' in memberData && memberData.id;
        if (isEditing) {
            setMembers(prevMembers => prevMembers.map(m => m.id === memberData.id ? (memberData as Member) : m));
        } else {
            const now = new Date().toISOString();
            const userId = `user_m${Date.now()}`;

            const newUser: User = {
                id: userId,
                gymId: activeGymId,
                role: Role.Member,
                loginid: memberData.name.replace(/\s+/g, '').toLowerCase() + Math.floor(Math.random() * 1000),
                accountStatus: LoginStatus.Inactive,
                createdAt: now,
                lastUpdatedAt: now,
            };
            setUsers(prev => [newUser, ...prev]);

            const newMember: Member = {
                ...(memberData as Omit<Member, 'id'>),
                id: `m${Date.now()}`,
                userId: userId,
                gymId: activeGymId,
                lastMembershipPaymentDate: memberData.joiningDate, // First payment is on joining
                lastPtPaymentDate: memberData.ptPlan ? memberData.joiningDate : null, // First PT payment on joining if applicable
            };
            setMembers(prevMembers => [newMember, ...prevMembers]);
        }
        setIsFormModalOpen(false);
        setToast({ type: 'success', message: `Member ${isEditing ? 'updated' : 'added'} successfully.` });
    };

    const handleSaveUpload = (newMembersData: Omit<Member, 'id'>[]) => {
        const now = new Date().toISOString();
        const newUsers: User[] = [];
        const newMembers: Member[] = newMembersData.map(memberData => {
            const userId = `user_m_upload_${Date.now()}_${Math.random()}`;
            newUsers.push({
                id: userId,
                gymId: activeGymId,
                role: Role.Member,
                loginid: memberData.name.replace(/\s+/g, '').toLowerCase() + Math.floor(Math.random() * 1000), // Add random number to avoid collision
                accountStatus: LoginStatus.Inactive,
                createdAt: now,
                lastUpdatedAt: now,
            });
            return {
                ...memberData,
                id: `m_upload_${Date.now()}_${Math.random()}`,
                userId: userId,
                gymId: activeGymId,
            };
        });

        setUsers(prev => [...newUsers, ...prev]);
        setMembers(prev => [...newMembers, ...prev]);
        setToast({ type: 'success', message: `${newMembers.length} members uploaded successfully.` });
    };
    
    const handleDownloadCSV = () => {
        if (filteredAndSortedMembers.length === 0) {
            setToast({ type: 'error', message: 'No data to download.' });
            return;
        }
    
        const headers = columnsToRender.map(col => col.header);
        const escapeCSV = (value: any): string => `"${String(value ?? '').replace(/"/g, '""')}"`;
    
        const csvContent = [
            headers.join(','),
            ...filteredAndSortedMembers.map(member => 
                columnsToRender.map(col => escapeCSV(member[col.key])).join(',')
            )
        ].join('\n');
    
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        const todayStr = new Date().toISOString().split('T')[0];
        link.setAttribute("href", url);
        link.setAttribute("download", `member_list_${todayStr}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleViewIdDetails = (member: Member) => {
        setMemberForBiometric(member);
        setIsBiometricModalOpen(true);
    };

    const SortIndicator = ({ columnKey }: { columnKey: keyof Member }) => sortConfig.key === columnKey ? <span className="ml-1"> {sortConfig.direction === 'ascending' ? '▲' : '▼'}</span> : null;

    return (
        <div className="space-y-6">
            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">Member List</h2>
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                    <button onClick={() => setIsUploadModalOpen(true)} className="flex-1 bg-dark-3 text-white hover:bg-dark-1 font-bold py-2 px-4 rounded-lg flex items-center justify-center">
                        {ICONS.upload}<span className="ml-2">Upload Members</span>
                    </button>
                    <button onClick={handleAddMember} className="flex-1 bg-brand-primary text-dark-1 hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg flex items-center justify-center">
                        {ICONS.plus}<span className="ml-2">Add New Member</span>
                    </button>
                </div>
            </div>

            <Card title="All Members" icon={ICONS.users}>
                <div className="my-4 flex flex-col md:flex-row md:items-center flex-wrap gap-4">
                    <div className="relative flex-grow">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">{ICONS.search}</span>
                        <input type="text" placeholder="Search by name..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg pl-10 pr-4 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" />
                    </div>
                    <select name="plan" value={filters.plan} onChange={handleFilterChange} className="bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                        <option value="all">All Membership Plans</option>
                        {plans.filter(p => p.planType === PlanType.Membership).map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                    </select>
                    <select name="status" value={filters.status} onChange={handleFilterChange} className="bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                        <option value="all">All Statuses</option>
                        <option value="Active">Active</option>
                        <option value="Inactive">Inactive</option>
                        <option value="Hold">Hold</option>
                    </select>
                    <button onClick={handleClearFilters} className="w-full md:w-auto flex items-center justify-center bg-dark-3 border border-dark-1 text-gray-300 rounded-lg px-3 py-2 hover:bg-dark-1 hover:text-white">{ICONS.clear} <span className="ml-2">Clear</span></button>
                    <div className="relative">
                        <button onClick={() => setIsColumnDropdownOpen(!isColumnDropdownOpen)} className="w-full md:w-auto flex items-center justify-center bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 hover:bg-dark-1">{ICONS.column} <span className="ml-2">Columns</span></button>
                        {isColumnDropdownOpen && (
                            <div className="absolute top-full right-0 mt-2 w-56 bg-dark-2 border border-dark-3 rounded-lg shadow-xl z-10">
                                {ALL_COLUMNS.map(col => (
                                    <label key={col.key} className="flex items-center px-4 py-2 text-sm text-white hover:bg-dark-3">
                                        <input type="checkbox" checked={visibleColumns.includes(col.key)} onChange={() => toggleColumn(col.key)} className="form-checkbox h-4 w-4 bg-dark-3 border-dark-1 text-brand-primary focus:ring-brand-primary" />
                                        <span className="ml-3">{col.header}</span>
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>
                    <button onClick={handleDownloadCSV} disabled={filteredAndSortedMembers.length === 0} className="w-full md:w-auto flex items-center justify-center bg-brand-secondary text-white hover:bg-opacity-90 font-bold py-2 px-3 rounded-lg disabled:bg-dark-3 disabled:cursor-not-allowed disabled:text-gray-500">{ICONS.download}<span className="ml-2">Download</span></button>
                </div>

                <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-dark-3">
                            <tr>
                                {columnsToRender.map(col => (
                                    <th key={col.key} scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-white first:pl-6 cursor-pointer" onClick={() => handleSort(col.key)}>
                                        {col.header}<SortIndicator columnKey={col.key} />
                                    </th>
                                ))}
                                <th scope="col" className="py-3.5 px-3 text-center text-sm font-semibold text-white">Enrollment</th>
                                <th scope="col" className="relative py-3.5 pr-4 sm:pr-6">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3">
                            {paginatedMembers.map(member => (
                                <tr key={member.id}>
                                    {columnsToRender.map(col => (
                                        <td key={`${member.id}-${String(col.key)}`} className="whitespace-nowrap px-3 py-4 text-sm text-gray-300 first:pl-6">
                                            {col.render ? col.render(member) : String(member[col.key] || '')}
                                        </td>
                                    ))}
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-center">
                                        {(member.idCardCode || member.fingerprintTemplateId) ? (
                                            <button onClick={() => handleViewIdDetails(member)} className="px-2 py-1 text-xs font-semibold rounded-full bg-green-500/20 text-green-300 hover:bg-green-500/40 transition-colors">Enrolled</button>
                                        ) : (
                                            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-500/20 text-yellow-300">Not Enrolled</span>
                                        )}
                                    </td>
                                    <td className="whitespace-nowrap py-4 pr-4 text-right text-sm font-medium sm:pr-6 space-x-2">
                                        <button onClick={() => handleEditMember(member)} className="text-brand-secondary hover:text-brand-primary p-1">{ICONS.edit}</button>
                                        <button onClick={() => handleDeleteMember(member)} className="text-gray-400 hover:text-brand-accent p-1">{ICONS.trash}</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                     {filteredAndSortedMembers.length === 0 && (
                        <div className="text-center py-10">
                            <p className="text-gray-400">No members found for the selected criteria.</p>
                        </div>
                    )}
                </div>
                <Pagination
                    totalItems={filteredAndSortedMembers.length}
                    itemsPerPage={ITEMS_PER_PAGE}
                    currentPage={currentPage}
                    onPageChange={setCurrentPage}
                />
            </Card>
            <MemberFormModal isOpen={isFormModalOpen} onClose={() => setIsFormModalOpen(false)} onSave={handleSaveMember} member={selectedMember} plans={plans} appSettings={appSettings} allMembers={allMembers} allEmployees={allEmployees} />
            <MemberUploadModal 
                isOpen={isUploadModalOpen} 
                onClose={() => setIsUploadModalOpen(false)} 
                onSave={handleSaveUpload} 
                plans={plans}
                members={members}
                appSettings={appSettings}
            />
            {memberForBiometric && (
                 <BiometricIdModal
                    isOpen={isBiometricModalOpen}
                    onClose={() => setIsBiometricModalOpen(false)}
                    user={memberForBiometric}
                />
            )}
        </div>
    );
};

export default MemberList;