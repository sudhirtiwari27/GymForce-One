import React, { useState, useMemo, useEffect } from 'react';
import { Member, Employee, LoginStatus, SortConfig, SortDirection, Role, Gym, EmploymentStatus, AppSettings, User } from '../../types';
import { ICONS } from '../../constants';
import Card from '../ui/Card';
import AppAdminFormModal from '../appadmin/AppAdminFormModal';
import Pagination from '../ui/Pagination';

const ITEMS_PER_PAGE = 10;

interface UserManagementPageProps {
    members: Member[];
    employees: Employee[];
    setEmployees: React.Dispatch<React.SetStateAction<Employee[]>>;
    users: User[];
    setUsers: React.Dispatch<React.SetStateAction<User[]>>;
    activeRole: Role;
    gyms: Gym[];
    setGyms: React.Dispatch<React.SetStateAction<Gym[]>>;
    initialFilter: { gymId: string; role: 'Member' | 'Employee' } | null;
    clearInitialFilter: () => void;
    activeGymId?: string;
    appSettings: AppSettings;
    setToast: (toast: { type: 'success' | 'error'; message: string } | null) => void;
}

interface UserDisplayData {
    id: string; // Composite key like 'member-m1'
    userId: string;
    profileId: string;
    name: string;
    role: Role;
    loginid: string;
    accountStatus: LoginStatus;
    gymId?: string;
    gymName?: string;
}

// New Modal Component for Editing Passwords (for Gym Admin view)
interface PasswordEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (userId: string, newPassword: string) => void;
    user: UserDisplayData | null;
}

const PasswordEditModal: React.FC<PasswordEditModalProps> = ({ isOpen, onClose, onSave, user }) => {
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    useEffect(() => {
        if (!isOpen) {
            setPassword('');
            setConfirmPassword('');
        }
    }, [isOpen]);

    if (!isOpen || !user) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!password) {
            alert("Password cannot be empty.");
            return;
        }
        if (password !== confirmPassword) {
            alert("Passwords do not match.");
            return;
        }
        onSave(user.userId, password);
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-md border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-xl font-bold text-white">Reset Password for {user.name}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal">
                         <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-4">
                        <div>
                            <label htmlFor="new-password"  className="block text-sm font-medium text-gray-300 mb-1">New Password</label>
                            <input type="password" id="new-password" value={password} onChange={e => setPassword(e.target.value)} required className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                        </div>
                         <div>
                            <label htmlFor="confirm-password"  className="block text-sm font-medium text-gray-300 mb-1">Confirm New Password</label>
                            <input type="password" id="confirm-password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                        </div>
                    </div>
                    <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                        <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">Cancel</button>
                        <button type="submit" className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg transition-colors">Save Password</button>
                    </div>
                </form>
            </div>
        </div>
    );
};


// New Modal Component for Assigning/Editing Gym Administrators
interface AssignAdminModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (adminData: { name: string; loginid: string; mobile: string; email: string; password?: string }) => void;
    gym: Gym | null;
    admin: Employee | null;
    user: User | null;
}

const AssignAdminModal: React.FC<AssignAdminModalProps> = ({ isOpen, onClose, onSave, gym, admin, user }) => {
    const [formData, setFormData] = useState({
        name: '',
        loginid: '',
        mobile: '',
        email: '',
        password: '',
        confirmPassword: '',
    });

    useEffect(() => {
        if (isOpen) {
            if (admin && user) {
                setFormData({
                    name: admin.name,
                    loginid: user.loginid,
                    mobile: admin.mobile,
                    email: admin.email || '',
                    password: '',
                    confirmPassword: '',
                });
            } else if (gym) {
                setFormData({
                    name: gym.adminName,
                    loginid: gym.adminName.replace(/\s+/g, '').toLowerCase(),
                    mobile: gym.adminMobile,
                    email: gym.adminEmail,
                    password: '',
                    confirmPassword: '',
                });
            } else {
                setFormData({ name: '', loginid: '', mobile: '', email: '', password: '', confirmPassword: '' });
            }
        }
    }, [gym, admin, user, isOpen]);

    if (!isOpen || !gym) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.password !== formData.confirmPassword) {
            alert("Passwords do not match.");
            return;
        }
        if (!admin && !formData.password) {
            alert("Password is required for a new administrator.");
            return;
        }
        onSave({
            name: formData.name,
            loginid: formData.loginid,
            mobile: formData.mobile,
            email: formData.email,
            password: formData.password || undefined,
        });
    };

    const renderInput = (label: string, name: keyof typeof formData, type: string = 'text', required: boolean = false) => (
        <div>
            <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-1">{label}{required && <span className="text-brand-accent">*</span>}</label>
            <input 
                type={type} 
                id={name} 
                name={name} 
                value={formData[name]} 
                onChange={handleChange} 
                required={required} 
                className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" 
            />
        </div>
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-lg border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-2xl font-bold text-white">{admin ? 'Edit Admin for' : 'Assign Admin to'} {gym.name}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
                        {renderInput('Admin Name', 'name', 'text', true)}
                        {renderInput('Admin Login ID', 'loginid', 'text', true)}
                        {renderInput('Admin Mobile No.', 'mobile', 'tel', true)}
                        {renderInput('Admin Email ID', 'email', 'email', true)}
                        <div className="pt-2">
                            {renderInput('Password', 'password', 'password', !admin)}
                             <p className="text-xs text-gray-400 mt-1">
                                {admin ? 'Leave blank to keep current password.' : 'Password is required for new administrators.'}
                            </p>
                        </div>
                        {renderInput('Confirm Password', 'confirmPassword', 'password', !admin && !!formData.password)}
                    </div>

                    <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                        <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">Cancel</button>
                        <button type="submit" className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg transition-colors">Save Admin</button>
                    </div>
                </form>
            </div>
        </div>
    );
};


const getLoginStatusChip = (status: LoginStatus) => {
    const baseClasses = "px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full cursor-help";
    const title = status === LoginStatus.Active 
        ? "User can log in to the application." 
        : "User cannot log in. Click 'Activate' to grant access.";

    const typeClasses = {
        [LoginStatus.Active]: 'bg-green-500/20 text-green-300',
        [LoginStatus.Inactive]: 'bg-red-500/20 text-red-300',
    };

    return (
        <span className={`${baseClasses} ${typeClasses[status] || 'bg-gray-500/20 text-gray-300'}`} title={title}>
            {status}
        </span>
    );
}

const GymManagementTab: React.FC<Pick<UserManagementPageProps, 'gyms' | 'setGyms' | 'users' | 'setUsers' | 'employees' | 'setEmployees'>> = ({ gyms, setGyms, users, setUsers, employees, setEmployees }) => {
    const [isAssignAdminModalOpen, setIsAssignAdminModalOpen] = useState(false);
    const [gymToAssign, setGymToAssign] = useState<Gym | null>(null);
    const [adminToAssign, setAdminToAssign] = useState<Employee | null>(null);
    const [userToAssign, setUserToAssign] = useState<User | null>(null);

    const handleOpenAssignAdminModal = (gym: Gym, admin: Employee | null, user: User | null) => {
        setGymToAssign(gym);
        setAdminToAssign(admin);
        setUserToAssign(user);
        setIsAssignAdminModalOpen(true);
    };

    const handleSaveAdminAssignment = (adminData: { name: string; loginid: string; mobile: string; email: string; password?: string }) => {
        if (!gymToAssign) return;
        const now = new Date().toISOString();

        // Sync gym data with new admin details
        setGyms(prevGyms => prevGyms.map(g => g.id === gymToAssign.id ? { ...g, adminName: adminData.name, adminMobile: adminData.mobile, adminEmail: adminData.email } : g));

        if (adminToAssign && userToAssign) { // Update existing admin
            setUsers(prev => prev.map(u => u.id === userToAssign.id ? { ...u, loginid: adminData.loginid, ...(adminData.password && { password: adminData.password }), lastUpdatedAt: now } : u));
            setEmployees(prev => prev.map(e => e.id === adminToAssign.id ? { ...e, name: adminData.name, mobile: adminData.mobile, email: adminData.email } : e));
        } else { // Create new admin user and profile
            const userId = `user_emp_${Date.now()}`;
            const newUser: User = {
                id: userId, gymId: gymToAssign.id, role: Role.Admin, loginid: adminData.loginid,
                password: adminData.password, accountStatus: LoginStatus.Active, createdAt: now, lastUpdatedAt: now,
            };
            const newAdmin: Employee = {
                id: `emp_${Date.now()}`, userId: userId, name: adminData.name, gender: 'Other', mobile: adminData.mobile,
                shiftTimings: 'N/A', employmentStatus: EmploymentStatus.Active, joiningDate: now.split('T')[0],
                email: adminData.email, gymId: gymToAssign.id,
            };
            setUsers(prev => [...prev, newUser]);
            setEmployees(prev => [...prev, newAdmin]);
        }

        setIsAssignAdminModalOpen(false);
    };

    const gymAdminData = useMemo(() => {
        return gyms.map(gym => {
            const adminUser = users.find(u => u.gymId === gym.id && u.role === Role.Admin);
            const adminProfile = adminUser ? employees.find(e => e.userId === adminUser.id) : null;
            return { gym, admin: adminProfile, user: adminUser };
        });
    }, [gyms, users, employees]);

    return (
        <div className="space-y-6">
            <Card title="Registered Gyms & Administrators" icon={ICONS.briefcase}>
                 <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full text-sm">
                        <thead className="bg-dark-3">
                            <tr>
                                <th className="py-3.5 pl-4 pr-3 text-left font-semibold text-white sm:pl-6">Gym Name</th>
                                <th className="px-3 py-3.5 text-left font-semibold text-white">Admin Name</th>
                                <th className="px-3 py-3.5 text-left font-semibold text-white">Admin Login ID</th>
                                <th className="px-3 py-3.5 text-center font-semibold text-white">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3">
                            {gymAdminData.map(({ gym, admin, user }) => (
                                    <tr key={gym.id}>
                                        <td className="py-4 pl-4 pr-3 sm:pl-6">
                                            <div className="font-medium text-white">{gym.name}</div>
                                            <div className="text-xs text-gray-400">Created: {gym.creationDate}</div>
                                        </td>
                                        <td className="px-3 py-4 text-gray-300">{admin ? admin.name : <span className="text-yellow-400">Not Assigned</span>}</td>
                                        <td className="px-3 py-4 text-gray-300">{user ? user.loginid : 'N/A'}</td>
                                        <td className="whitespace-nowrap px-3 py-4 text-center">
                                            <button onClick={() => handleOpenAssignAdminModal(gym, admin || null, user || null)} className="bg-dark-3 text-white hover:bg-dark-1 font-bold py-1 px-3 rounded-lg transition-colors duration-300 text-xs">{admin ? 'Edit Admin' : 'Assign Admin'}</button>
                                        </td>
                                    </tr>
                                )
                            )}
                        </tbody>
                    </table>
                     {gymAdminData.length === 0 && (
                        <div className="text-center py-10"><p className="text-gray-400">No gyms found. Please create one from the Home dashboard.</p></div>
                    )}
                </div>
            </Card>
             <AssignAdminModal 
                isOpen={isAssignAdminModalOpen}
                onClose={() => setIsAssignAdminModalOpen(false)}
                onSave={handleSaveAdminAssignment}
                gym={gymToAssign}
                admin={adminToAssign}
                user={userToAssign}
            />
        </div>
    );
};

const AllUsersTab: React.FC<Pick<UserManagementPageProps, 'users' | 'setUsers' | 'members' | 'employees' | 'gyms' | 'initialFilter' | 'clearInitialFilter' | 'setToast'>> = ({ users, setUsers, members, employees, gyms, initialFilter, clearInitialFilter, setToast }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filters, setFilters] = useState({ role: 'all', status: 'all', gymId: 'all' });
    const [sortConfig, setSortConfig] = useState<{ key: keyof UserDisplayData | null; direction: SortDirection }>({ key: 'name', direction: 'ascending' });
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [userToEdit, setUserToEdit] = useState<UserDisplayData | null>(null);
    const [currentPage, setCurrentPage] = useState(1);


    useEffect(() => {
        if (initialFilter) {
            setFilters({ role: initialFilter.role as Role | 'all', status: 'all', gymId: initialFilter.gymId });
            clearInitialFilter();
        }
    }, [initialFilter, clearInitialFilter]);
    
    const handleClearFilters = () => {
        setSearchTerm('');
        setFilters({ role: 'all', status: 'all', gymId: 'all' });
        setCurrentPage(1);
    };

    const combinedUsers: UserDisplayData[] = useMemo(() => {
        const memberProfiles = new Map<string, Member>(members.map(m => [m.userId, m]));
        const employeeProfiles = new Map<string, Employee>(employees.map(e => [e.userId, e]));
        const gymNameMap = new Map(gyms.map(g => [g.id, g.name]));

        return users.map(user => {
            let profile: Member | Employee | undefined;
            if (user.role === Role.Member) {
                profile = memberProfiles.get(user.id);
            } else {
                profile = employeeProfiles.get(user.id);
            }
            return {
                id: `${user.role}-${user.id}`, userId: user.id, profileId: profile?.id || '',
                name: profile?.name || user.loginid,
                role: user.role, loginid: user.loginid, accountStatus: user.accountStatus,
                gymId: user.gymId, gymName: user.gymId ? gymNameMap.get(user.gymId) : 'N/A (App Admin)',
            };
        });
    }, [users, members, employees, gyms]);

    const filteredAndSortedUsers = useMemo(() => {
        let processedUsers = [...combinedUsers];
        if (searchTerm) processedUsers = processedUsers.filter(u => u.name.toLowerCase().includes(searchTerm.toLowerCase()) || u.loginid.toLowerCase().includes(searchTerm.toLowerCase()));
        if (filters.role !== 'all') processedUsers = processedUsers.filter(u => u.role === filters.role);
        if (filters.status !== 'all') processedUsers = processedUsers.filter(u => u.accountStatus === filters.status);
        if (filters.gymId !== 'all') processedUsers = processedUsers.filter(u => u.gymId === filters.gymId);

        if (sortConfig.key) {
            const sortKey = sortConfig.key;
            processedUsers.sort((a, b) => {
                const aValue = a[sortKey];
                const bValue = b[sortKey];

                if (aValue == null && bValue == null) return 0;
                if (aValue == null) return 1;
                if (bValue == null) return -1;
                
                const strA = String(aValue);
                const strB = String(bValue);

                const comparison = strA.localeCompare(strB, undefined, { numeric: true, sensitivity: 'base' });

                return sortConfig.direction === 'ascending' ? comparison : -comparison;
            });
        }
        return processedUsers;
    }, [combinedUsers, searchTerm, filters, sortConfig]);

    const paginatedUsers = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredAndSortedUsers.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredAndSortedUsers, currentPage]);

    
    const handleSort = (key: keyof UserDisplayData) => {
        setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'ascending' ? 'descending' : 'ascending' }));
    };

    const handleToggleStatus = (user: UserDisplayData) => {
        const newStatus = user.accountStatus === LoginStatus.Active ? LoginStatus.Inactive : LoginStatus.Active;
        setUsers(prev => prev.map(u => u.id === user.userId ? { ...u, accountStatus: newStatus, lastUpdatedAt: new Date().toISOString() } : u));
        setToast({ type: 'success', message: `${user.name}'s account has been ${newStatus.toLowerCase()}.` });
    };

    const handleOpenPasswordModal = (user: UserDisplayData) => {
        setUserToEdit(user);
        setIsPasswordModalOpen(true);
    };

    const handleSavePassword = (userId: string, newPassword: string) => {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, password: newPassword, lastUpdatedAt: new Date().toISOString() } : u));
        setIsPasswordModalOpen(false);
        setToast({ type: 'success', message: `Password for ${userToEdit?.name} has been reset.` });
    };

    const SortIndicator = ({ columnKey }: { columnKey: keyof UserDisplayData }) => sortConfig.key === columnKey ? <span className="ml-1 text-xs">{sortConfig.direction === 'ascending' ? '▲' : '▼'}</span> : null;

    return (
        <Card title="All User Accounts" icon={ICONS.users}>
            <div className="my-4 flex flex-wrap gap-4 items-center">
                <div className="relative flex-grow">
                    <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">{ICONS.search}</span>
                    <input type="text" placeholder="Search by name or login ID..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg pl-10 pr-4 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                </div>
                <select value={filters.gymId} onChange={e => setFilters(prev => ({...prev, gymId: e.target.value}))} className="bg-dark-3 border-dark-1 rounded-lg p-2 text-white">
                    <option value="all">All Gyms</option>
                    {gyms.map(gym => <option key={gym.id} value={gym.id}>{gym.name}</option>)}
                </select>
                <select value={filters.role} onChange={e => setFilters(prev => ({...prev, role: e.target.value}))} className="bg-dark-3 border-dark-1 rounded-lg p-2 text-white">
                    <option value="all">All Roles</option>
                    {Object.values(Role).map(r => <option key={r} value={r}>{r}</option>)}
                </select>
                <select value={filters.status} onChange={e => setFilters(prev => ({...prev, status: e.target.value}))} className="bg-dark-3 border-dark-1 rounded-lg p-2 text-white">
                    <option value="all">All Statuses</option>
                    <option value={LoginStatus.Active}>Active</option>
                    <option value={LoginStatus.Inactive}>Inactive</option>
                </select>
                <button onClick={handleClearFilters} className="w-full sm:w-auto flex items-center justify-center bg-dark-3 border border-dark-1 text-gray-300 rounded-lg px-3 py-2 hover:bg-dark-1 hover:text-white focus:ring-2 focus:ring-brand-primary focus:outline-none">
                    {ICONS.clear} <span className="ml-2">Clear</span>
                </button>
            </div>
            <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                <table className="min-w-full text-sm">
                    <thead className="bg-dark-3">
                        <tr>
                            <th className="py-3.5 px-3 text-left font-semibold text-white first:pl-6 cursor-pointer" onClick={() => handleSort('name')}>Name <SortIndicator columnKey='name'/></th>
                            <th className="py-3.5 px-3 text-left font-semibold text-white">Gym</th>
                            <th className="py-3.5 px-3 text-left font-semibold text-white">Role</th>
                            <th className="py-3.5 px-3 text-left font-semibold text-white">Login ID</th>
                            <th className="py-3.5 px-3 text-left font-semibold text-white">Account Status</th>
                            <th className="py-3.5 px-3 text-center font-semibold text-white pr-6">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-dark-3">
                        {paginatedUsers.map(user => (
                            <tr key={user.id}>
                                <td className="px-3 py-4 font-medium text-white first:pl-6">{user.name}</td>
                                <td className="px-3 py-4 text-gray-300">{user.gymName}</td>
                                <td className="px-3 py-4 text-gray-300">{user.role}</td>
                                <td className="px-3 py-4 text-gray-300">{user.loginid}</td>
                                <td className="px-3 py-4">{getLoginStatusChip(user.accountStatus)}</td>
                                <td className="whitespace-nowrap py-4 pr-6 pl-3 text-center space-x-2">
                                    <button 
                                        onClick={() => handleToggleStatus(user)}
                                        disabled={user.userId === 'user_appadmin_default_sudhir'}
                                        title={user.userId === 'user_appadmin_default_sudhir' ? 'The default application administrator cannot be deactivated.' : ''}
                                        className={`font-bold py-1 px-3 rounded-lg transition-colors text-xs ${user.accountStatus === LoginStatus.Active ? 'bg-yellow-500/20 text-yellow-300 hover:bg-yellow-500/40' : 'bg-green-500/20 text-green-300 hover:bg-green-500/40'} disabled:bg-dark-3 disabled:text-gray-500 disabled:cursor-not-allowed`}
                                    >
                                        {user.accountStatus === LoginStatus.Active ? 'Deactivate' : 'Activate'}
                                    </button>
                                    <button onClick={() => handleOpenPasswordModal(user)} className="bg-brand-secondary/80 text-white hover:bg-brand-secondary font-bold py-1 px-3 rounded-lg transition-colors text-xs">Reset Password</button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                 {filteredAndSortedUsers.length === 0 && <div className="text-center py-10"><p className="text-gray-400">No users found for the selected criteria.</p></div>}
            </div>
             <Pagination 
                totalItems={filteredAndSortedUsers.length}
                itemsPerPage={ITEMS_PER_PAGE}
                currentPage={currentPage}
                onPageChange={setCurrentPage}
            />
             <PasswordEditModal
                isOpen={isPasswordModalOpen}
                onClose={() => setIsPasswordModalOpen(false)}
                onSave={handleSavePassword}
                user={userToEdit}
            />
        </Card>
    );
};

const AppAdminView: React.FC<UserManagementPageProps> = (props) => {
    const { setUsers, setEmployees, appSettings } = props;
    const [activeTab, setActiveTab] = useState<'allUsers' | 'gymManagement'>('allUsers');
    const [isAppAdminModalOpen, setIsAppAdminModalOpen] = useState(false);

    useEffect(() => {
        if (props.initialFilter) {
            setActiveTab('allUsers');
        }
    }, [props.initialFilter]);

    const handleSaveAppAdmin = (adminData: { name: string; loginid: string; mobile: string; email: string; password?: string }) => {
        const now = new Date().toISOString();
        const userId = `user_appadmin_${Date.now()}`;
        const newUser: User = {
            id: userId,
            role: Role.AppAdmin,
            loginid: adminData.loginid,
            password: adminData.password,
            accountStatus: LoginStatus.Active,
            createdAt: now,
            lastUpdatedAt: now,
        };
        const newAdminProfile: Employee = {
            id: `e-appadmin-${Date.now()}`,
            userId: userId,
            name: adminData.name,
            gender: 'Other',
            mobile: adminData.mobile,
            shiftTimings: 'N/A',
            employmentStatus: EmploymentStatus.Active,
            joiningDate: now.split('T')[0],
            email: adminData.email,
        };
        setUsers(prev => [newUser, ...prev]);
        setEmployees(prev => [newAdminProfile, ...prev]);
        setIsAppAdminModalOpen(false);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">Application User Management</h2>
                <button
                    onClick={() => setIsAppAdminModalOpen(true)}
                    className="bg-brand-primary text-dark-1 hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center justify-center sm:w-auto w-full"
                >
                    {ICONS.plus}
                    <span className="ml-2">Add Application Administrator</span>
                </button>
            </div>
            <div className="border-b border-dark-3">
                <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                    <button onClick={() => setActiveTab('allUsers')} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${activeTab === 'allUsers' ? 'border-brand-primary text-brand-primary' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'}`}>All Users</button>
                    <button onClick={() => setActiveTab('gymManagement')} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${activeTab === 'gymManagement' ? 'border-brand-primary text-brand-primary' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'}`}>Gym Management</button>
                </nav>
            </div>
            {activeTab === 'allUsers' && <AllUsersTab {...props} />}
            {activeTab === 'gymManagement' && <GymManagementTab {...props} />}
            <AppAdminFormModal
                isOpen={isAppAdminModalOpen}
                onClose={() => setIsAppAdminModalOpen(false)}
                onSave={handleSaveAppAdmin}
                appSettings={appSettings}
            />
        </div>
    );
};

const GymAdminUserManagementView: React.FC<UserManagementPageProps> = (props) => {
    const { users, setUsers, members, employees, activeGymId, setToast } = props;
    const [searchTerm, setSearchTerm] = useState('');
    const [filters, setFilters] = useState({ role: 'all', status: 'all' });
    const [sortConfig, setSortConfig] = useState<{ key: keyof UserDisplayData | null; direction: SortDirection }>({ key: 'name', direction: 'ascending' });
    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [userToEdit, setUserToEdit] = useState<UserDisplayData | null>(null);
    const [currentPage, setCurrentPage] = useState(1);

    const handleClearFilters = () => {
        setSearchTerm('');
        setFilters({ role: 'all', status: 'all' });
        setCurrentPage(1);
    };

    const combinedUsers: UserDisplayData[] = useMemo(() => {
        const memberProfiles = new Map<string, Member>(members.map(m => [m.userId, m]));
        const employeeProfiles = new Map<string, Employee>(employees.map(e => [e.userId, e]));
        
        return users
            .filter(user => user.gymId === activeGymId && user.role !== Role.Admin) // Gym Admins shouldn't manage other admins
            .map(user => {
                let profile: Member | Employee | undefined;
                if (user.role === Role.Member) {
                    profile = memberProfiles.get(user.id);
                } else {
                    profile = employeeProfiles.get(user.id);
                }
                return {
                    id: `${user.role}-${user.id}`, userId: user.id, profileId: profile?.id || '',
                    name: profile?.name || user.loginid,
                    role: user.role, loginid: user.loginid, accountStatus: user.accountStatus,
                    gymId: user.gymId
                };
            });
    }, [users, members, employees, activeGymId]);

    const filteredAndSortedUsers = useMemo(() => {
        let processedUsers = [...combinedUsers];
        if (searchTerm) processedUsers = processedUsers.filter(u => u.name.toLowerCase().includes(searchTerm.toLowerCase()) || u.loginid.toLowerCase().includes(searchTerm.toLowerCase()));
        if (filters.role !== 'all') processedUsers = processedUsers.filter(u => u.role === filters.role);
        if (filters.status !== 'all') processedUsers = processedUsers.filter(u => u.accountStatus === filters.status);

        if (sortConfig.key) {
            const sortKey = sortConfig.key;
            processedUsers.sort((a, b) => {
                const aValue = a[sortKey];
                const bValue = b[sortKey];

                if (aValue == null && bValue == null) return 0;
                if (aValue == null) return 1;
                if (bValue == null) return -1;
                
                const strA = String(aValue);
                const strB = String(bValue);

                const comparison = strA.localeCompare(strB, undefined, { numeric: true, sensitivity: 'base' });

                return sortConfig.direction === 'ascending' ? comparison : -comparison;
            });
        }
        return processedUsers;
    }, [combinedUsers, searchTerm, filters, sortConfig]);

    const paginatedUsers = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredAndSortedUsers.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredAndSortedUsers, currentPage]);

    
    const handleSort = (key: keyof UserDisplayData) => {
        setSortConfig(prev => ({ key, direction: prev.key === key && prev.direction === 'ascending' ? 'descending' : 'ascending' }));
    };
    
    const handleToggleStatus = (user: UserDisplayData) => {
        const newStatus = user.accountStatus === LoginStatus.Active ? LoginStatus.Inactive : LoginStatus.Active;
        setUsers(prev => prev.map(u => u.id === user.userId ? { ...u, accountStatus: newStatus, lastUpdatedAt: new Date().toISOString() } : u));
        setToast({ type: 'success', message: `${user.name}'s account has been ${newStatus.toLowerCase()}.` });
    };

    const handleOpenPasswordModal = (user: UserDisplayData) => {
        setUserToEdit(user);
        setIsPasswordModalOpen(true);
    };

    const handleSavePassword = (userId: string, newPassword: string) => {
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, password: newPassword, lastUpdatedAt: new Date().toISOString() } : u));
        setIsPasswordModalOpen(false);
        setToast({ type: 'success', message: `Password for ${userToEdit?.name} has been reset.` });
    };
    
    const SortIndicator = ({ columnKey }: { columnKey: keyof UserDisplayData }) => sortConfig.key === columnKey ? <span className="ml-1 text-xs">{sortConfig.direction === 'ascending' ? '▲' : '▼'}</span> : null;

    return (
        <div className="space-y-6">
            <h2 className="text-2xl sm:text-3xl font-bold text-white">User Account Management</h2>
            <Card title="User Accounts for this Gym" icon={ICONS.settings}>
                <div className="my-4 flex flex-wrap gap-4 items-center">
                    <div className="relative flex-grow">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">{ICONS.search}</span>
                        <input type="text" placeholder="Search by name or login ID..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg pl-10 pr-4 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                    </div>
                    <select value={filters.role} onChange={e => setFilters(prev => ({...prev, role: e.target.value}))} className="bg-dark-3 border-dark-1 rounded-lg p-2 text-white">
                        <option value="all">All Roles</option>
                        <option value={Role.Member}>Member</option>
                        <option value={Role.Employee}>Employee</option>
                    </select>
                    <select value={filters.status} onChange={e => setFilters(prev => ({...prev, status: e.target.value}))} className="bg-dark-3 border-dark-1 rounded-lg p-2 text-white">
                        <option value="all">All Statuses</option>
                        <option value={LoginStatus.Active}>Active</option>
                        <option value={LoginStatus.Inactive}>Inactive</option>
                    </select>
                    <button onClick={handleClearFilters} className="w-full sm:w-auto flex items-center justify-center bg-dark-3 border border-dark-1 text-gray-300 rounded-lg px-3 py-2 hover:bg-dark-1 hover:text-white focus:ring-2 focus:ring-brand-primary focus:outline-none">
                        {ICONS.clear} <span className="ml-2">Clear</span>
                    </button>
                </div>

                <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-dark-3">
                            <tr>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white first:pl-6 cursor-pointer" onClick={() => handleSort('name')}>Name <SortIndicator columnKey='name'/></th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">Role</th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">Login ID</th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">Account Status</th>
                                <th className="py-3.5 px-3 text-center text-sm font-semibold text-white pr-6">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3">
                            {paginatedUsers.map(user => (
                                <tr key={user.id}>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm font-medium text-white first:pl-6">{user.name}</td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300">{user.role}</td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300">{user.loginid}</td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm">{getLoginStatusChip(user.accountStatus)}</td>
                                    <td className="whitespace-nowrap py-4 pr-6 pl-3 text-center text-sm space-x-2">
                                        <button onClick={() => handleToggleStatus(user)} className={`font-bold py-1 px-3 rounded-lg transition-colors duration-300 text-xs ${user.accountStatus === LoginStatus.Active ? 'bg-yellow-500/20 text-yellow-300 hover:bg-yellow-500/40' : 'bg-green-500/20 text-green-300 hover:bg-green-500/40'}`}>
                                            {user.accountStatus === LoginStatus.Active ? 'Deactivate' : 'Activate'}
                                        </button>
                                        <button onClick={() => handleOpenPasswordModal(user)} className="bg-brand-secondary/80 text-white hover:bg-brand-secondary font-bold py-1 px-3 rounded-lg transition-colors duration-300 text-xs">
                                            Reset Password
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filteredAndSortedUsers.length === 0 && <div className="text-center py-10"><p className="text-gray-400">No users found for the selected criteria.</p></div>}
                </div>
                <Pagination 
                    totalItems={filteredAndSortedUsers.length}
                    itemsPerPage={ITEMS_PER_PAGE}
                    currentPage={currentPage}
                    onPageChange={setCurrentPage}
                />
            </Card>
            
            <PasswordEditModal
                isOpen={isPasswordModalOpen}
                onClose={() => setIsPasswordModalOpen(false)}
                onSave={handleSavePassword}
                user={userToEdit}
            />
        </div>
    );
};


const UserManagementPage: React.FC<UserManagementPageProps> = (props) => {
    if (props.activeRole === Role.AppAdmin) {
        return <AppAdminView {...props} />;
    }
    
    return <GymAdminUserManagementView {...props} />;
};

export default UserManagementPage;