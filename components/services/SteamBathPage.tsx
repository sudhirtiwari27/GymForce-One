import React, { useState, useMemo } from 'react';
import { SteamBathLog, Member, SortConfig, SortDirection, Role } from '../../types';
import { ICONS } from '../../constants';
import Card from '../ui/Card';
import SteamBathLogModal from './SteamBathLogModal';
import Toast from '../ui/Toast';

interface SteamBathPageProps {
    activeRole: Role;
    allLogs: SteamBathLog[];
    setAllLogs: React.Dispatch<React.SetStateAction<SteamBathLog[]>>;
    members: Member[];
    loggedInMemberId?: string;
    activeGymId?: string;
}

const SteamBathPage: React.FC<SteamBathPageProps> = ({ activeRole, allLogs, setAllLogs, members, loggedInMemberId, activeGymId }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'date', direction: 'descending' });
    
    const today = new Date();
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
    const [filters, setFilters] = useState({
        memberId: 'all',
        startDate: lastMonth.toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0],
    });

    const handleSort = (key: keyof SteamBathLog) => {
        let direction: SortDirection = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') direction = 'descending';
        // FIX: Cast key to string to satisfy SortConfig type
        setSortConfig({ key: key as string, direction });
    };

    const handleFilterChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };
    
    const handleClearFilters = () => {
        setFilters({
            memberId: 'all',
            startDate: lastMonth.toISOString().split('T')[0],
            endDate: today.toISOString().split('T')[0],
        });
    };

    const filteredAndSortedLogs = useMemo(() => {
        let processedLogs: SteamBathLog[];
        
        if (activeRole === Role.Member) {
            processedLogs = allLogs.filter(log => log.memberId === loggedInMemberId);
        } else {
            processedLogs = [...allLogs];
            if (filters.memberId !== 'all') {
                processedLogs = processedLogs.filter(r => r.memberId === filters.memberId);
            }
        }

        if (filters.startDate && filters.endDate) {
            processedLogs = processedLogs.filter(r => r.date >= filters.startDate && r.date <= filters.endDate);
        }

        if (sortConfig.key) {
            processedLogs.sort((a, b) => {
                const aValue = a[sortConfig.key as keyof SteamBathLog];
                const bValue = b[sortConfig.key as keyof SteamBathLog];
                if (aValue! < bValue!) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue! > bValue!) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return processedLogs;
    }, [allLogs, activeRole, loggedInMemberId, filters, sortConfig]);

    const handleAddLog = () => {
        setIsModalOpen(true);
    };

    const handleSaveLog = (logData: Omit<SteamBathLog, 'id'>) => {
        setAllLogs(logs => [{ ...logData, id: `sb-${Date.now()}` }, ...logs]);
        setIsModalOpen(false);
        setToast({ type: 'success', message: 'Steam bath session logged successfully!' });
    };

    const handleDownloadCSV = () => {
        if (filteredAndSortedLogs.length === 0) return;
        const headers = ['Member Name', 'Date', 'Time', 'Remarks'];
        const escapeCSV = (value: any) => `"${String(value ?? '').replace(/"/g, '""')}"`;
        const csvContent = [
            headers.join(','),
            ...filteredAndSortedLogs.map(log => [
                escapeCSV(log.memberName), escapeCSV(log.date), escapeCSV(log.time), escapeCSV(log.remarks)
            ].join(','))
        ].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        link.setAttribute("href", URL.createObjectURL(blob));
        link.setAttribute("download", `steam_bath_logs_${filters.startDate}_to_${filters.endDate}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const SortIndicator = ({ columnKey }: { columnKey: keyof SteamBathLog }) => {
        if (sortConfig.key !== columnKey) return null;
        return <span className="ml-1 text-xs">{sortConfig.direction === 'ascending' ? '▲' : '▼'}</span>;
    };
    
    const isMemberView = activeRole === Role.Member;

    return (
        <div className="space-y-6 animate-fade-in">
            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">{isMemberView ? "My Steam Bath History" : "Steam Bath Log"}</h2>
                {!isMemberView && (
                    <button onClick={handleAddLog} className="bg-brand-primary text-dark-1 hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg flex items-center justify-center sm:w-auto w-full">
                        {ICONS.plus}<span className="ml-2">Log New Session</span>
                    </button>
                )}
            </div>

            <Card title="Session History" icon={ICONS.steam}>
                {!isMemberView && (
                    <div className="my-4 flex flex-wrap gap-4 items-end">
                        <div className="flex-grow">
                            <label htmlFor="memberId" className="text-xs text-gray-400">Member</label>
                            <select name="memberId" id="memberId" value={filters.memberId} onChange={handleFilterChange} className="w-full bg-dark-3 border-dark-1 rounded-lg p-2 text-white">
                                <option value="all">All Members</option>
                                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                            </select>
                        </div>
                        <div className="flex-grow">
                            <label className="text-xs text-gray-400">Date Range</label>
                            <div className="flex items-center gap-2">
                                <input type="date" name="startDate" value={filters.startDate} onChange={handleFilterChange} className="w-full bg-dark-3 border-dark-1 rounded-lg p-2 text-white text-sm" />
                                <span className="text-gray-400">to</span>
                                <input type="date" name="endDate" value={filters.endDate} onChange={handleFilterChange} className="w-full bg-dark-3 border-dark-1 rounded-lg p-2 text-white text-sm" />
                            </div>
                        </div>
                        <button onClick={handleClearFilters} className="w-full sm:w-auto flex items-center justify-center bg-dark-3 border border-dark-1 text-gray-300 font-bold py-2 px-3 rounded-lg hover:bg-dark-1 hover:text-white">
                            {ICONS.clear}<span className="ml-2">Clear</span>
                        </button>
                        <button onClick={handleDownloadCSV} disabled={filteredAndSortedLogs.length === 0} className="w-full sm:w-auto flex items-center justify-center bg-brand-secondary text-white font-bold py-2 px-3 rounded-lg hover:bg-opacity-90 disabled:bg-dark-3">
                            {ICONS.download}<span className="ml-2">Download</span>
                        </button>
                    </div>
                )}

                <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-dark-3">
                            <tr>
                                {!isMemberView && <th className="py-3.5 px-3 text-left text-sm font-semibold text-white first:pl-6 cursor-pointer" onClick={() => handleSort('memberName')}>Member <SortIndicator columnKey='memberName'/></th>}
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white first:pl-6 cursor-pointer" onClick={() => handleSort('date')}>Date <SortIndicator columnKey='date'/></th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">Time</th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">Remarks</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3">
                            {filteredAndSortedLogs.map(log => (
                                <tr key={log.id}>
                                    {!isMemberView && <td className="px-3 py-4 text-sm font-medium text-white first:pl-6">{log.memberName}</td>}
                                    <td className="px-3 py-4 text-sm text-gray-300 first:pl-6">{log.date}</td>
                                    <td className="px-3 py-4 text-sm text-gray-300">{log.time}</td>
                                    <td className="px-3 py-4 text-sm text-gray-400 max-w-xs truncate" title={log.remarks}>{log.remarks || 'N/A'}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filteredAndSortedLogs.length === 0 && <div className="text-center py-10"><p className="text-gray-400">No steam bath sessions found for the selected filters.</p></div>}
                </div>
            </Card>

            {!isMemberView && (
                 <SteamBathLogModal 
                    isOpen={isModalOpen} 
                    onClose={() => setIsModalOpen(false)} 
                    onSave={handleSaveLog} 
                    members={members}
                    activeGymId={activeGymId}
                />
            )}
        </div>
    );
};

export default SteamBathPage;