import React, { useState, useMemo } from 'react';
import { AttendanceLog, UserType, SortConfig, SortDirection, Role, Member, Employee } from '../../types';
import { ICONS } from '../../constants';
import Card from '../ui/Card';
import ManualAttendanceModal from './ManualAttendanceModal';
import AttendanceUploadModal from './AttendanceUploadModal';
import AddManualAttendanceModal from './AddManualAttendanceModal';
import Toast from '../ui/Toast';

const getStatusChip = (status: 'Present' | 'Absent') => {
    const baseClasses = "px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full";
    switch (status) {
        case 'Present': return `${baseClasses} bg-green-500/20 text-green-300`;
        case 'Absent': return `${baseClasses} bg-red-500/20 text-red-300`;
        default: return `${baseClasses} bg-gray-500/20 text-gray-300`;
    }
}

interface AttendanceListProps {
    activeRole: Role;
    allLogs: AttendanceLog[];
    setAllLogs: React.Dispatch<React.SetStateAction<AttendanceLog[]>>;
    members: Member[];
    employees: Employee[];
    loggedInMemberId?: string;
    activeGymId?: string;
}

const AttendanceList: React.FC<AttendanceListProps> = ({ activeRole, allLogs, setAllLogs, members, employees, loggedInMemberId, activeGymId }) => {
    const [activeView, setActiveView] = useState<UserType>('Member');
    const [searchTerm, setSearchTerm] = useState('');
    const today = new Date();
    const [filters, setFilters] = useState({ 
        status: 'all',
        startDate: new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0],
    });
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'date', direction: 'descending' });
    const [isManualModalOpen, setIsManualModalOpen] = useState(false);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [isAddManualModalOpen, setIsAddManualModalOpen] = useState(false);
    const [selectedLog, setSelectedLog] = useState<AttendanceLog | null>(null);
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    const handleSort = (key: keyof AttendanceLog) => {
        let direction: SortDirection = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
    };

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    const handleClearFilters = () => {
        setSearchTerm('');
        setFilters({
            status: 'all',
            startDate: new Date(today.getFullYear(), today.getMonth(), 1).toISOString().split('T')[0],
            endDate: today.toISOString().split('T')[0],
        });
    };

    const handleManualMark = (log: AttendanceLog) => {
        setSelectedLog(log);
        setIsManualModalOpen(true);
    };

    const handleSaveAttendance = (updatedLog: AttendanceLog) => {
        setAllLogs(logs => logs.map(log => log.id === updatedLog.id ? updatedLog : log));
        setIsManualModalOpen(false);
    };
    
    const handleSaveUpload = (newLogsData: Omit<AttendanceLog, 'id'>[]) => {
        const newLogs: AttendanceLog[] = newLogsData.map(logData => ({
            ...logData,
            id: `att_upload_${Date.now()}_${Math.random()}`,
            gymId: activeGymId,
        }));
        setAllLogs(prev => [...newLogs, ...prev]);
        setToast({ type: 'success', message: `${newLogs.length} attendance records uploaded.` });
    };

    const handleSaveNewAttendance = (newLogData: Omit<AttendanceLog, 'id'>) => {
        const isDuplicate = allLogs.some(log => log.userId === newLogData.userId && log.date === newLogData.date);
        if (isDuplicate) {
            setToast({ type: 'error', message: `Attendance for ${newLogData.name} on ${newLogData.date} has already been recorded.` });
            return;
        }

        const newLog: AttendanceLog = {
            ...newLogData,
            id: `att_manual_${Date.now()}`,
            gymId: activeGymId,
        };

        setAllLogs(prev => [newLog, ...prev]);
        setIsAddManualModalOpen(false);
        setToast({ type: 'success', message: `Attendance for ${newLogData.name} marked successfully.` });
    };

    const handleDownloadCSV = () => {
        if (filteredAndSortedLogs.length === 0) {
            alert("No data to download.");
            return;
        }

        const escapeCSV = (value: string | undefined | null): string => {
            if (value === null || value === undefined) return '""';
            const str = String(value);
            return `"${str.replace(/"/g, '""')}"`;
        };

        const headers = ['Name', 'Date', 'Status', 'Login Time', 'Remarks'];
        const csvContent = [
            headers.join(','),
            ...filteredAndSortedLogs.map(log => [
                escapeCSV(log.name), escapeCSV(log.date), escapeCSV(log.status),
                escapeCSV(log.checkInTime), escapeCSV(log.remarks)
            ].join(','))
        ].join('\n');

        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        const todayStr = new Date().toISOString().split('T')[0];
        const fileName = activeRole === Role.Member ? `my_attendance_report_${todayStr}.csv` : `attendance_report_${activeView.toLowerCase()}_${todayStr}.csv`;
        link.setAttribute("href", url);
        link.setAttribute("download", fileName);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const filteredAndSortedLogs = useMemo(() => {
        let processedLogs: AttendanceLog[];

        if (activeRole === Role.Member) {
            processedLogs = allLogs.filter(log => log.userId === loggedInMemberId);
        } else {
             const viewType = activeRole === Role.Employee ? 'Member' : activeView;
             processedLogs = allLogs.filter(log => log.userType === viewType);
        }

        if (searchTerm && activeRole !== Role.Member) {
            processedLogs = processedLogs.filter(log => log.name.toLowerCase().includes(searchTerm.toLowerCase()));
        }

        if (filters.status !== 'all') {
            processedLogs = processedLogs.filter(log => log.status === filters.status);
        }
        
        if (filters.startDate && filters.endDate) {
            processedLogs = processedLogs.filter(log => log.date >= filters.startDate && log.date <= filters.endDate);
        }

        if (sortConfig.key) {
            processedLogs.sort((a, b) => {
                const aValue = a[sortConfig.key as keyof AttendanceLog];
                const bValue = b[sortConfig.key as keyof AttendanceLog];
                if (aValue! < bValue!) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue! > bValue!) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return processedLogs;
    }, [allLogs, activeRole, loggedInMemberId, activeView, searchTerm, filters, sortConfig]);

    const SortIndicator = ({ columnKey }: { columnKey: keyof AttendanceLog }) => {
        if (sortConfig.key !== columnKey) return null;
        return <span className="ml-1 text-xs">{sortConfig.direction === 'ascending' ? '▲' : '▼'}</span>;
    };

    const isMemberView = activeRole === Role.Member;

    return (
        <div className="space-y-6">
            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">{isMemberView ? "My Attendance History" : "Attendance"}</h2>
                {!isMemberView && (
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                        <button onClick={() => setIsAddManualModalOpen(true)} className="flex-1 bg-brand-primary text-dark-1 hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg flex items-center justify-center">
                            {ICONS.plus}<span className="ml-2">Mark Manually</span>
                        </button>
                        <button onClick={() => setIsUploadModalOpen(true)} className="flex-1 bg-dark-3 text-white hover:bg-dark-1 font-bold py-2 px-4 rounded-lg flex items-center justify-center">
                            {ICONS.upload}<span className="ml-2">Upload Attendance</span>
                        </button>
                    </div>
                )}
            </div>
            <Card title="Attendance Records" icon={ICONS.check}>
                {/* Toolbar */}
                <div className="my-4 space-y-4">
                    {activeRole === Role.Admin && (
                        <div className="flex justify-center bg-dark-1 p-1 rounded-full w-full sm:w-auto sm:mx-auto">
                            {(['Member', 'Employee'] as UserType[]).map(view => (
                                <button key={view} onClick={() => setActiveView(view)} className={`flex-1 text-center px-4 py-2 text-sm font-semibold rounded-full transition-colors duration-300 ease-in-out focus:outline-none focus:ring-2 focus:ring-brand-primary focus:ring-offset-2 focus:ring-offset-dark-1 ${activeView === view ? 'bg-brand-primary text-dark-1' : 'bg-dark-1 text-light-2 hover:bg-dark-3'}`}>
                                    {view}s
                                </button>
                            ))}
                        </div>
                    )}
                    <div className="flex flex-wrap gap-4 items-end">
                        {!isMemberView && (
                            <div className="relative flex-grow">
                                <label htmlFor="search-input" className="sr-only">Search</label>
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">{ICONS.search}</span>
                                <input type="text" id="search-input" placeholder="Search by name..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg pl-10 pr-4 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                            </div>
                        )}
                        <div className="flex-grow">
                            <label htmlFor="startDate" className="text-xs text-gray-400">Start Date</label>
                            <input type="date" id="startDate" name="startDate" value={filters.startDate} onChange={handleFilterChange} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                        </div>
                        <div className="flex-grow">
                             <label htmlFor="endDate" className="text-xs text-gray-400">End Date</label>
                             <input type="date" id="endDate" name="endDate" value={filters.endDate} onChange={handleFilterChange} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                        </div>
                        <div className="flex-grow md:flex-grow-0">
                             <label htmlFor="status" className="sr-only">Status</label>
                            <select id="status" name="status" value={filters.status} onChange={handleFilterChange} className="bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none w-full">
                                <option value="all">All Statuses</option>
                                <option value="Present">Present</option>
                                <option value="Absent">Absent</option>
                            </select>
                        </div>
                        <button onClick={handleClearFilters} className="w-full md:w-auto flex items-center justify-center bg-dark-3 border border-dark-1 text-gray-300 font-bold py-2 px-3 rounded-lg hover:bg-dark-1 hover:text-white transition-colors">
                            {ICONS.clear}<span className="ml-2">Clear</span>
                        </button>
                        <button onClick={handleDownloadCSV} disabled={filteredAndSortedLogs.length === 0} className="w-full md:w-auto bg-brand-secondary text-white hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center justify-center disabled:bg-dark-3 disabled:cursor-not-allowed disabled:text-gray-500">
                            {ICONS.download}<span className="ml-2">Download</span>
                        </button>
                    </div>
                </div>

                <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-dark-3">
                            <tr>
                                {!isMemberView && <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-white first:pl-6 cursor-pointer" onClick={() => handleSort('name')}>Name <SortIndicator columnKey='name'/></th>}
                                <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-white first:pl-6 cursor-pointer" onClick={() => handleSort('date')}>Date <SortIndicator columnKey='date'/></th>
                                <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-white">Status</th>
                                <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-white">Login Time</th>
                                <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-white">Remarks</th>
                                {!isMemberView && <th scope="col" className="relative py-3.5 pr-4 sm:pr-6">Actions</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3">
                            {filteredAndSortedLogs.map(log => (
                                <tr key={log.id}>
                                    {!isMemberView && <td className="whitespace-nowrap px-3 py-4 text-sm font-medium text-white first:pl-6">{log.name}</td>}
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300 first:pl-6">{log.date}</td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300"><span className={getStatusChip(log.status)}>{log.status}</span></td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300">{log.checkInTime || 'N/A'}</td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300 max-w-xs truncate" title={log.remarks}>{log.remarks || 'N/A'}</td>
                                    {!isMemberView && (
                                        <td className="whitespace-nowrap py-4 pr-4 text-center text-sm font-medium sm:pr-6">
                                            <button onClick={() => handleManualMark(log)} className="text-brand-secondary hover:text-brand-primary text-xs bg-dark-3 px-2 py-1 rounded-md hover:bg-dark-1 transition-colors">Edit</button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                     {filteredAndSortedLogs.length === 0 && <div className="text-center py-10"><p className="text-gray-400">No attendance records found for the selected criteria.</p></div>}
                </div>
            </Card>
            <ManualAttendanceModal isOpen={isManualModalOpen} onClose={() => setIsManualModalOpen(false)} onSave={handleSaveAttendance} log={selectedLog} activeGymId={activeGymId} />
            <AddManualAttendanceModal
                isOpen={isAddManualModalOpen}
                onClose={() => setIsAddManualModalOpen(false)}
                onSave={handleSaveNewAttendance}
                members={members}
                employees={employees}
                allLogs={allLogs}
                activeRole={activeRole}
                activeGymId={activeGymId}
            />
            <AttendanceUploadModal
                isOpen={isUploadModalOpen}
                onClose={() => setIsUploadModalOpen(false)}
                onSave={handleSaveUpload}
                members={members}
                employees={employees}
            />
        </div>
    );
};

export default AttendanceList;