import React, { useState, useMemo } from 'react';
import { WorkoutLog, Member, SortConfig, SortDirection, Role } from '../../types';
import { ICONS } from '../../constants';
import Card from '../ui/Card';
import WorkoutLogModal from './WorkoutLogModal';
import Toast from '../ui/Toast';

interface WorkoutProgressPageProps {
    activeRole: Role;
    allLogs: WorkoutLog[];
    setAllLogs: React.Dispatch<React.SetStateAction<WorkoutLog[]>>;
    members: Member[];
    loggedInMemberId?: string;
    activeGymId?: string;
}

const WorkoutProgressPage: React.FC<WorkoutProgressPageProps> = ({ activeRole, allLogs, setAllLogs, members, loggedInMemberId, activeGymId }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedLog, setSelectedLog] = useState<WorkoutLog | null>(null);
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'date', direction: 'descending' });
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    
    const today = new Date();
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
    const [filters, setFilters] = useState({
        memberId: 'all',
        startDate: lastMonth.toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0],
    });

    const handleSort = (key: keyof WorkoutLog) => {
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
        let processedLogs: WorkoutLog[];
        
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
                const aValue = a[sortConfig.key as keyof WorkoutLog];
                const bValue = b[sortConfig.key as keyof WorkoutLog];
                if (aValue! < bValue!) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue! > bValue!) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return processedLogs;
    }, [allLogs, activeRole, loggedInMemberId, filters, sortConfig]);

    const handleAddLog = () => {
        setSelectedLog(null);
        setIsModalOpen(true);
    };

    const handleEditLog = (log: WorkoutLog) => {
        setSelectedLog(log);
        setIsModalOpen(true);
    };

    const handleSaveLog = (logData: WorkoutLog) => {
        if (selectedLog || logData.id) {
            setAllLogs(logs => logs.map(r => r.id === (logData.id || selectedLog?.id) ? logData : r));
        } else {
            setAllLogs(logs => [{ ...logData, id: `wl${Date.now()}` }, ...logs]);
        }
        setIsModalOpen(false);
        setToast({ type: 'success', message: 'Workout log saved successfully!' });
    };

    const handleDownloadCSV = () => {
        if (filteredAndSortedLogs.length === 0) return;
        const headers = ['Member Name', 'Date', 'Exercise', 'Type', 'Body Part', 'Equipment', 'Max Weight (kg)', 'Sets', 'Reps', 'Duration (min)', 'Distance (km)', 'Calories Burned', 'Mood', 'Notes', 'Remarks'];
        const escapeCSV = (value: any) => `"${String(value ?? '').replace(/"/g, '""')}"`;
        const csvContent = [
            headers.join(','),
            ...filteredAndSortedLogs.map(log => [
                escapeCSV(log.memberName), escapeCSV(log.date), escapeCSV(log.exercise), escapeCSV(log.exerciseType),
                escapeCSV(log.bodyPart), escapeCSV(log.equipment), escapeCSV(log.maxWeight), escapeCSV(log.sets),
                escapeCSV(log.reps), escapeCSV(log.durationMinutes), escapeCSV(log.distanceKm),
                escapeCSV(log.caloriesBurned), escapeCSV(log.mood), escapeCSV(log.notes), escapeCSV(log.remarks)
            ].join(','))
        ].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        link.setAttribute("href", URL.createObjectURL(blob));
        link.setAttribute("download", `workout_logs_${filters.startDate}_to_${filters.endDate}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const SortIndicator = ({ columnKey }: { columnKey: keyof WorkoutLog }) => {
        if (sortConfig.key !== columnKey) return null;
        return <span className="ml-1 text-xs">{sortConfig.direction === 'ascending' ? '▲' : '▼'}</span>;
    };
    
    const renderPerformance = (log: WorkoutLog) => {
        if (log.exerciseType === 'Strength Training') {
            const weight = log.maxWeight === 0 ? 'BW' : `${log.maxWeight}kg`;
            return `${weight} × ${log.sets || 0}s × ${log.reps || 0}r`;
        }
        if (log.exerciseType === 'Cardio') {
            return `${log.durationMinutes || 0} min / ${log.distanceKm || 0} km`;
        }
        if (log.exerciseType === 'Flexibility' || log.exerciseType === 'Functional') {
            return `${log.durationMinutes || 0} min`;
        }
        // Fallback for old data or unspecified type
        if (log.maxWeight || log.sets || log.reps) {
            return `${log.maxWeight || 0}kg × ${log.sets || 0}s × ${log.reps || 0}r`;
        }
        return 'N/A';
    };
    
    const isMemberView = activeRole === Role.Member;

    return (
        <div className="space-y-6 animate-fade-in">
            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">{isMemberView ? "My Workout Progress" : "Workout Progress"}</h2>
                {/* This button is now available to all roles, with role-specific text */}
                <button 
                    onClick={handleAddLog} 
                    className="bg-brand-primary text-dark-1 hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center justify-center sm:w-auto w-full"
                >
                    {ICONS.plus}
                    <span className="ml-2">{isMemberView ? "Log My Workout" : "Add New Log"}</span>
                </button>
            </div>

            <Card title="Workout Log History" icon={ICONS.dumbbell}>
                <div className="my-4 flex flex-wrap gap-4 items-end">
                    {!isMemberView && (
                        <div className="flex-grow">
                            <label htmlFor="memberId" className="text-xs text-gray-400">Member</label>
                            <select name="memberId" id="memberId" value={filters.memberId} onChange={handleFilterChange} className="w-full bg-dark-3 border-dark-1 rounded-lg p-2 text-white">
                                <option value="all">All Members</option>
                                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                            </select>
                        </div>
                    )}
                    <div className="flex-grow">
                        <label className="text-xs text-gray-400">Date Range</label>
                        <div className="flex items-center gap-2">
                            <input type="date" name="startDate" value={filters.startDate} onChange={handleFilterChange} className="w-full bg-dark-3 border-dark-1 rounded-lg p-2 text-white text-sm" />
                            <span className="text-gray-400">to</span>
                            <input type="date" name="endDate" value={filters.endDate} onChange={handleFilterChange} className="w-full bg-dark-3 border-dark-1 rounded-lg p-2 text-white text-sm" />
                        </div>
                    </div>
                     <button onClick={handleClearFilters} className="w-full sm:w-auto flex items-center justify-center bg-dark-3 border border-dark-1 text-gray-300 font-bold py-2 px-3 rounded-lg hover:bg-dark-1 hover:text-white transition-colors">
                        {ICONS.clear}<span className="ml-2">Clear</span>
                    </button>
                    <button onClick={handleDownloadCSV} disabled={filteredAndSortedLogs.length === 0} className="w-full sm:w-auto flex items-center justify-center bg-brand-secondary text-white font-bold py-2 px-3 rounded-lg hover:bg-opacity-90 transition-colors disabled:bg-dark-3">
                        {ICONS.download}<span className="ml-2">Download</span>
                    </button>
                </div>

                <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-dark-3">
                            <tr>
                                {!isMemberView && <th className="py-3.5 px-3 text-left text-sm font-semibold text-white first:pl-6 cursor-pointer" onClick={() => handleSort('memberName')}>Member <SortIndicator columnKey='memberName'/></th>}
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white first:pl-6 cursor-pointer" onClick={() => handleSort('date')}>Date <SortIndicator columnKey='date'/></th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white cursor-pointer" onClick={() => handleSort('exercise')}>Exercise <SortIndicator columnKey='exercise'/></th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white cursor-pointer" onClick={() => handleSort('exerciseType')}>Type <SortIndicator columnKey='exerciseType'/></th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white cursor-pointer" onClick={() => handleSort('bodyPart')}>Body Part <SortIndicator columnKey='bodyPart'/></th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">Performance</th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">Remarks</th>
                                {!isMemberView && <th className="relative py-3.5 pr-4 sm:pr-6">Actions</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3">
                            {filteredAndSortedLogs.map(log => (
                                <tr key={log.id}>
                                    {!isMemberView && <td className="px-3 py-4 text-sm font-medium text-white first:pl-6">{log.memberName}</td>}
                                    <td className="px-3 py-4 text-sm text-gray-300 first:pl-6">{log.date}</td>
                                    <td className="px-3 py-4 text-sm font-semibold text-white">{log.exercise}</td>
                                    <td className="px-3 py-4 text-sm text-gray-300">{log.exerciseType || 'N/A'}</td>
                                    <td className="px-3 py-4 text-sm text-gray-300">{log.bodyPart || 'N/A'}</td>
                                    <td className="px-3 py-4 text-sm text-brand-primary font-bold">{renderPerformance(log)}</td>
                                    <td className="px-3 py-4 text-sm text-gray-400 max-w-xs truncate" title={log.remarks}>{log.remarks || 'N/A'}</td>
                                    {!isMemberView && (
                                        <td className="py-4 pr-4 text-right text-sm font-medium sm:pr-6">
                                            <button onClick={() => handleEditLog(log)} className="text-brand-secondary hover:text-brand-primary">{ICONS.edit}</button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filteredAndSortedLogs.length === 0 && <div className="text-center py-10"><p className="text-gray-400">No workout logs found for the selected filters.</p></div>}
                </div>
            </Card>

            <WorkoutLogModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                onSave={handleSaveLog} 
                log={selectedLog} 
                members={members}
                activeRole={activeRole}
                loggedInMemberId={loggedInMemberId}
                activeGymId={activeGymId}
                allWorkoutLogs={allLogs}
            />
        </div>
    );
};

export default WorkoutProgressPage;