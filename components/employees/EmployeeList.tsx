import React, { useState, useMemo, ReactNode } from 'react';
import { Employee, EmploymentStatus, SortConfig, SortDirection, LoginStatus, AppSettings, User, Role, Member } from '../../types';
import { ICONS } from '../../constants';
import Card from '../ui/Card';
import EmployeeFormModal from './EmployeeFormModal';
import EmployeeUploadModal from './EmployeeUploadModal';
import Toast from '../ui/Toast';
import Pagination from '../ui/Pagination';
import BiometricIdModal from '../users/BiometricIdModal';

const ITEMS_PER_PAGE = 10;

interface EmployeeListProps {
    employees: Employee[];
    setEmployees: React.Dispatch<React.SetStateAction<Employee[]>>;
    users: User[];
    setUsers: React.Dispatch<React.SetStateAction<User[]>>;
    activeGymId?: string;
    appSettings: AppSettings;
    allEmployees: Employee[];
    allMembers: Member[];
    onDeleteEmployee: (employee: Employee) => void;
}

const getStatusChip = (status: EmploymentStatus) => {
    const baseClasses = "px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full";
    switch (status) {
        case EmploymentStatus.Active: return `${baseClasses} bg-green-500/20 text-green-300`;
        case EmploymentStatus.Inactive: return `${baseClasses} bg-red-500/20 text-red-300`;
        default: return `${baseClasses} bg-gray-500/20 text-gray-300`;
    }
}

interface EmployeeColumn {
  key: keyof Employee;
  header: string;
  defaultVisible: boolean;
  render?: (employee: Employee) => ReactNode;
}

const ALL_COLUMNS: EmployeeColumn[] = [
    { key: 'name', header: 'Name', defaultVisible: true },
    { key: 'gender', header: 'Gender', defaultVisible: true },
    { key: 'mobile', header: 'Mobile Number', defaultVisible: true },
    { key: 'shiftTimings', header: 'Shift Timings', defaultVisible: true },
    { key: 'employmentStatus', header: 'Status', defaultVisible: true, render: (e) => <span className={getStatusChip(e.employmentStatus)}>{e.employmentStatus}</span> },
    { key: 'email', header: 'Email ID', defaultVisible: false },
    { key: 'joiningDate', header: 'Joining Date', defaultVisible: false },
    { key: 'address', header: 'Address', defaultVisible: false },
];

const EmployeeList: React.FC<EmployeeListProps> = ({ employees, setEmployees, users, setUsers, activeGymId, appSettings, allEmployees, allMembers, onDeleteEmployee }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filters, setFilters] = useState({ status: 'all' });
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'name', direction: 'ascending' });
    const [visibleColumns, setVisibleColumns] = useState<Array<keyof Employee>>(ALL_COLUMNS.filter(c => c.defaultVisible).map(c => c.key));
    const [isFormModalOpen, setIsFormModalOpen] = useState(false);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
    const [isColumnDropdownOpen, setIsColumnDropdownOpen] = useState(false);
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [isBiometricModalOpen, setIsBiometricModalOpen] = useState(false);
    const [employeeForBiometric, setEmployeeForBiometric] = useState<Employee | null>(null);

    const handleSort = (key: keyof Employee) => {
        let direction: SortDirection = 'ascending';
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
    
    const toggleColumn = (key: keyof Employee) => {
        setVisibleColumns(prev => prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]);
    }

    const filteredAndSortedEmployees = useMemo(() => {
        let processedEmployees = [...employees];
        
        if (searchTerm) {
            processedEmployees = processedEmployees.filter(employee => employee.name.toLowerCase().includes(searchTerm.toLowerCase()));
        }

        if (filters.status !== 'all') {
            processedEmployees = processedEmployees.filter(employee => employee.employmentStatus === filters.status);
        }

        if (sortConfig.key) {
            processedEmployees.sort((a, b) => {
                const aValue = a[sortConfig.key as keyof Employee];
                const bValue = b[sortConfig.key as keyof Employee];
                if (aValue! < bValue!) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue! > bValue!) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }

        return processedEmployees;
    }, [employees, searchTerm, filters, sortConfig]);

    const paginatedEmployees = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredAndSortedEmployees.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredAndSortedEmployees, currentPage]);

    
    const handleAddEmployee = () => {
        setSelectedEmployee(null);
        // FIX: Corrected typo from setIsModalOpen to setIsFormModalOpen
        setIsFormModalOpen(true);
    };

    const handleEditEmployee = (employee: Employee) => {
        setSelectedEmployee(employee);
        // FIX: Corrected typo from setIsModalOpen to setIsFormModalOpen
        setIsFormModalOpen(true);
    };

    const handleSaveEmployee = (employeeData: Employee & { role: Role }) => {
        const isEditing = 'id' in employeeData && employeeData.id;
        if (isEditing) {
            setEmployees(employees.map(e => e.id === employeeData.id ? (employeeData as Employee) : e));
             // Also update the user role if it changed
            const user = users.find(u => u.id === employeeData.userId);
            if (user && user.role !== employeeData.role) {
                setUsers(prevUsers => prevUsers.map(u => u.id === employeeData.userId ? { ...u, role: employeeData.role } : u));
            }
        } else {
            const userId = `user_e${Date.now()}`;
            const role = employeeData.role;
            const now = new Date().toISOString();
            
            const loginid = `${employeeData.name.replace(/\s+/g, '').toLowerCase()}${Math.floor(Math.random() * 1000)}`;

            const newUser: User = {
                id: userId,
                gymId: activeGymId,
                role: role,
                loginid: loginid,
                password: role === Role.Admin ? 'GymAdmin@12345' : 'Employee@12345',
                accountStatus: LoginStatus.Inactive,
                createdAt: now,
                lastUpdatedAt: now,
            };
            setUsers(prev => [...prev, newUser]);
            
            // eslint-disable-next-line @typescript-eslint/no-unused-vars
            const { role: _, ...restOfData } = employeeData;

            const newEmployee: Employee = {
                ...restOfData,
                id: `e${Date.now()}`,
                userId: userId,
                gymId: activeGymId,
                availableLeaves: 12, // Default leaves for new employees
            };

            setEmployees(prev => [...prev, newEmployee]);
        }
        // FIX: Corrected typo from setIsModalOpen to setIsFormModalOpen
        setIsFormModalOpen(false);
        setToast({ type: 'success', message: `Employee ${isEditing ? 'updated' : 'added'} successfully.` });
    };
    
    const handleSaveUpload = (newEmployeesData: Omit<Employee, 'id' | 'userId'>[]) => {
        const now = new Date().toISOString();
        const newUsers: User[] = [];
        const newEmployees: Employee[] = newEmployeesData.map(employeeData => {
            const userId = `user_e_upload_${Date.now()}_${Math.random()}`;
            newUsers.push({
                id: userId,
                gymId: activeGymId,
                role: Role.Employee,
                loginid: employeeData.name.replace(/\s+/g, '').toLowerCase() + Math.floor(Math.random() * 1000),
                password: 'Employee@12345',
                accountStatus: LoginStatus.Inactive,
                createdAt: now,
                lastUpdatedAt: now,
            });
            return {
                ...employeeData,
                id: `e_upload_${Date.now()}_${Math.random()}`,
                userId: userId,
                gymId: activeGymId,
            };
        });

        setUsers(prev => [...newUsers, ...prev]);
        setEmployees(prev => [...newEmployees, ...prev]);
        setToast({ type: 'success', message: `${newEmployees.length} employees uploaded successfully.` });
    };

    const columnsToRender = useMemo(() => {
      return ALL_COLUMNS.filter(c => visibleColumns.includes(c.key));
    }, [visibleColumns]);

    const handleDownloadCSV = () => {
        if (filteredAndSortedEmployees.length === 0) {
            alert("No data to download.");
            return;
        }
    
        const headers = columnsToRender.map(col => col.header);
    
        const escapeCSV = (value: any): string => {
            const str = String(value ?? ''); // Handle null/undefined gracefully
            if (str.includes(',') || str.includes('"') || str.includes('\n')) {
                return `"${str.replace(/"/g, '""')}"`;
            }
            return `"${str}"`;
        };
    
        const csvContent = [
            headers.join(','),
            ...filteredAndSortedEmployees.map(employee => 
                columnsToRender.map(col => 
                    escapeCSV(employee[col.key])
                ).join(',')
            )
        ].join('\n');
    
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        const todayStr = new Date().toISOString().split('T')[0];
        link.setAttribute("href", url);
        link.setAttribute("download", `employee_list_${todayStr}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleViewIdDetails = (employee: Employee) => {
        setEmployeeForBiometric(employee);
        setIsBiometricModalOpen(true);
    };

    const SortIndicator = ({ columnKey }: { columnKey: keyof Employee }) => {
        if (sortConfig.key !== columnKey) return null;
        return (
            <span className="ml-1 text-xs">
                {sortConfig.direction === 'ascending' ? '▲' : '▼'}
            </span>
        );
    };

    return (
        <div className="space-y-6">
            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">Employee List</h2>
                 <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                    <button onClick={() => setIsUploadModalOpen(true)} className="flex-1 bg-dark-3 text-white hover:bg-dark-1 font-bold py-2 px-4 rounded-lg flex items-center justify-center">
                        {ICONS.upload}<span className="ml-2">Upload Employees</span>
                    </button>
                    <button onClick={handleAddEmployee} className="flex-1 bg-brand-primary text-dark-1 hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg flex items-center justify-center">
                        {ICONS.plus}<span className="ml-2">Add New Employee</span>
                    </button>
                </div>
            </div>

            <Card title="All Employees" icon={ICONS.briefcase}>
                {/* Toolbar */}
                <div className="my-4 flex flex-col md:flex-row md:items-center flex-wrap gap-4">
                    <div className="relative flex-grow">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                            {ICONS.search}
                        </span>
                        <input
                            type="text"
                            placeholder="Search by name..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg pl-10 pr-4 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"
                        />
                    </div>
                    <select name="status" onChange={handleFilterChange} className="bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                        <option value="all">All Statuses</option>
                        <option value={EmploymentStatus.Active}>Active</option>
                        <option value={EmploymentStatus.Inactive}>Inactive</option>
                    </select>
                    <div className="relative">
                        <button onClick={() => setIsColumnDropdownOpen(!isColumnDropdownOpen)} className="w-full md:w-auto flex items-center justify-center bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 hover:bg-dark-1 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                            {ICONS.column} <span className="ml-2">Columns</span>
                        </button>
                        {isColumnDropdownOpen && (
                            <div className="absolute top-full right-0 mt-2 w-56 bg-dark-2 border border-dark-3 rounded-lg shadow-xl z-10">
                                {ALL_COLUMNS.map(col => (
                                    <label key={col.key} className="flex items-center px-4 py-2 text-sm text-white hover:bg-dark-3 cursor-pointer">
                                        <input type="checkbox" checked={visibleColumns.includes(col.key)} onChange={() => toggleColumn(col.key)} className="form-checkbox h-4 w-4 bg-dark-3 border-dark-1 text-brand-primary focus:ring-brand-primary" />
                                        <span className="ml-3">{col.header}</span>
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>
                     <button
                        onClick={handleDownloadCSV}
                        disabled={filteredAndSortedEmployees.length === 0}
                        className="w-full md:w-auto flex items-center justify-center bg-brand-secondary text-white hover:bg-opacity-90 font-bold py-2 px-3 rounded-lg transition-colors duration-300 disabled:bg-dark-3 disabled:cursor-not-allowed disabled:text-gray-500"
                    >
                        {ICONS.download}
                        <span className="ml-2">Download</span>
                    </button>
                </div>

                {/* Table */}
                <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-dark-3">
                            <tr>
                                {columnsToRender.map(col => (
                                    <th key={col.key} scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-white first:pl-6 cursor-pointer" onClick={() => handleSort(col.key)}>
                                        <div className="flex items-center">
                                            {col.header}
                                            <SortIndicator columnKey={col.key} />
                                        </div>
                                    </th>
                                ))}
                                 <th scope="col" className="py-3.5 px-3 text-center text-sm font-semibold text-white">Enrollment</th>
                                <th scope="col" className="relative py-3.5 pr-4 sm:pr-6">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3">
                            {paginatedEmployees.map(employee => (
                                <tr key={employee.id}>
                                    {columnsToRender.map(col => (
                                        <td key={`${employee.id}-${String(col.key)}`} className="whitespace-nowrap px-3 py-4 text-sm text-gray-300 first:pl-6">
                                            {col.render ? col.render(employee) : String(employee[col.key] || '')}
                                        </td>
                                    ))}
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-center">
                                         {(employee.idCardCode || employee.fingerprintTemplateId) ? (
                                            <button onClick={() => handleViewIdDetails(employee)} className="px-2 py-1 text-xs font-semibold rounded-full bg-green-500/20 text-green-300 hover:bg-green-500/40 transition-colors">Enrolled</button>
                                        ) : (
                                            <span className="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-500/20 text-yellow-300">Not Enrolled</span>
                                        )}
                                    </td>
                                    <td className="whitespace-nowrap py-4 pr-4 text-right text-sm font-medium sm:pr-6 space-x-2">
                                        <button onClick={() => handleEditEmployee(employee)} className="text-brand-secondary hover:text-brand-primary p-1">{ICONS.edit}</button>
                                        <button onClick={() => onDeleteEmployee(employee)} className="text-gray-400 hover:text-brand-accent p-1">{ICONS.trash}</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                     {filteredAndSortedEmployees.length === 0 && (
                        <div className="text-center py-10">
                            <p className="text-gray-400">No employees found for the selected criteria.</p>
                        </div>
                    )}
                </div>
                <Pagination
                    totalItems={filteredAndSortedEmployees.length}
                    itemsPerPage={ITEMS_PER_PAGE}
                    currentPage={currentPage}
                    onPageChange={setCurrentPage}
                />
            </Card>
            <EmployeeFormModal 
                isOpen={isFormModalOpen}
                onClose={() => setIsFormModalOpen(false)}
                onSave={handleSaveEmployee}
                employee={selectedEmployee}
                appSettings={appSettings}
                allEmployees={allEmployees}
                allMembers={allMembers}
            />
            <EmployeeUploadModal
                isOpen={isUploadModalOpen}
                onClose={() => setIsUploadModalOpen(false)}
                onSave={handleSaveUpload}
                employees={employees}
                appSettings={appSettings}
            />
             {employeeForBiometric && (
                 <BiometricIdModal
                    isOpen={isBiometricModalOpen}
                    onClose={() => setIsBiometricModalOpen(false)}
                    user={employeeForBiometric}
                />
            )}
        </div>
    );
};

export default EmployeeList;