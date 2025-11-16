import React, { useState, useMemo } from 'react';
import { HealthRecord, Member, SortConfig, SortDirection, Role } from '../../types';
import { ICONS } from '../../constants';
import Card from '../ui/Card';
import HealthRecordModal from './HealthRecordModal';

interface HealthTrackingPageProps {
    activeRole: Role;
    allRecords: HealthRecord[];
    setAllRecords: React.Dispatch<React.SetStateAction<HealthRecord[]>>;
    members: Member[];
    loggedInMemberId?: string;
    activeGymId?: string;
}

const HealthTrackingPage: React.FC<HealthTrackingPageProps> = ({ activeRole, allRecords, setAllRecords, members, loggedInMemberId, activeGymId }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedRecord, setSelectedRecord] = useState<HealthRecord | null>(null);
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'captureDate', direction: 'descending' });
    
    const today = new Date();
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
    const [filters, setFilters] = useState({
        memberId: 'all',
        startDate: lastMonth.toISOString().split('T')[0],
        endDate: today.toISOString().split('T')[0],
    });

    const handleSort = (key: keyof HealthRecord) => {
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

    const filteredAndSortedRecords = useMemo(() => {
        let processedRecords: HealthRecord[];

        if (activeRole === Role.Member) {
            processedRecords = allRecords.filter(r => r.memberId === loggedInMemberId);
        } else {
            processedRecords = [...allRecords];
            if (filters.memberId !== 'all') {
                processedRecords = processedRecords.filter(r => r.memberId === filters.memberId);
            }
        }
        
        if (filters.startDate && filters.endDate) {
            processedRecords = processedRecords.filter(r => r.captureDate >= filters.startDate && r.captureDate <= filters.endDate);
        }

        if (sortConfig.key) {
            processedRecords.sort((a, b) => {
                const aValue = a[sortConfig.key as keyof HealthRecord];
                const bValue = b[sortConfig.key as keyof HealthRecord];
                if (aValue! < bValue!) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue! > bValue!) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return processedRecords;
    }, [allRecords, activeRole, loggedInMemberId, filters, sortConfig]);

    const handleAddRecord = () => {
        setSelectedRecord(null);
        setIsModalOpen(true);
    };

    const handleEditRecord = (record: HealthRecord) => {
        setSelectedRecord(record);
        setIsModalOpen(true);
    };

    const handleSaveRecord = (recordData: HealthRecord) => {
        if (selectedRecord || recordData.id) {
            setAllRecords(records => records.map(r => r.id === (recordData.id || selectedRecord?.id) ? recordData : r));
        } else {
            setAllRecords(records => [{ ...recordData, id: `hr${Date.now()}` }, ...records]);
        }
        setIsModalOpen(false);
    };

    const handleDownloadCSV = () => {
        if (filteredAndSortedRecords.length === 0) return;
        const headers = ['Member Name', 'Capture Date', 'Weight (kg)', 'BMI', 'Fat (%)', 'Muscle (%)', 'Remarks', 'Comments'];
        const escapeCSV = (value: any) => `"${String(value ?? '').replace(/"/g, '""')}"`;
        const csvContent = [
            headers.join(','),
            ...filteredAndSortedRecords.map(r => [
                escapeCSV(r.memberName), escapeCSV(r.captureDate), escapeCSV(r.weight), escapeCSV(r.bmi),
                escapeCSV(r.bodyFatPercentage), escapeCSV(r.musclePercentage), escapeCSV(r.remarks), escapeCSV(r.comments)
            ].join(','))
        ].join('\n');
        
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        link.setAttribute("href", URL.createObjectURL(blob));
        link.setAttribute("download", `health_records_${filters.startDate}_to_${filters.endDate}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const SortIndicator = ({ columnKey }: { columnKey: keyof HealthRecord }) => {
        if (sortConfig.key !== columnKey) return null;
        return <span className="ml-1 text-xs">{sortConfig.direction === 'ascending' ? '▲' : '▼'}</span>;
    };
    
    const isMemberView = activeRole === Role.Member;

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">{isMemberView ? "My Health Progress" : "Health Tracking"}</h2>
                
                <button onClick={handleAddRecord} className="bg-brand-primary text-dark-1 hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center justify-center sm:w-auto w-full">
                    {ICONS.plus}<span className="ml-2">{isMemberView ? "Add My Record" : "Add New Record"}</span>
                </button>
            </div>

            <Card title="Health Records History" icon={ICONS.heart}>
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
                    <button onClick={handleDownloadCSV} disabled={filteredAndSortedRecords.length === 0} className="w-full sm:w-auto flex items-center justify-center bg-brand-secondary text-white font-bold py-2 px-3 rounded-lg hover:bg-opacity-90 transition-colors disabled:bg-dark-3">
                        {ICONS.download}<span className="ml-2">Download</span>
                    </button>
                </div>

                <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-dark-3">
                            <tr>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white first:pl-6">Photo</th>
                                {!isMemberView && <th className="py-3.5 px-3 text-left text-sm font-semibold text-white cursor-pointer" onClick={() => handleSort('memberName')}>Member <SortIndicator columnKey='memberName'/></th>}
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white cursor-pointer" onClick={() => handleSort('captureDate')}>Date <SortIndicator columnKey='captureDate'/></th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white cursor-pointer" onClick={() => handleSort('weight')}>Weight (kg) <SortIndicator columnKey='weight'/></th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">BMI</th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">Fat %</th>
                                <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">Muscle %</th>
                                {!isMemberView && <th className="relative py-3.5 pr-4 sm:pr-6">Actions</th>}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3">
                            {filteredAndSortedRecords.map(r => (
                                <tr key={r.id}>
                                    <td className="px-3 py-3 first:pl-6">
                                        <a href={r.photoUrl} target="_blank" rel="noopener noreferrer">
                                            <img src={r.photoUrl} alt={`${r.memberName}'s progress`} className="h-12 w-12 rounded-lg object-cover transform hover:scale-125 transition-transform"/>
                                        </a>
                                    </td>
                                    {!isMemberView && <td className="px-3 py-4 text-sm font-medium text-white">{r.memberName}</td>}
                                    <td className="px-3 py-4 text-sm text-gray-300">{r.captureDate}</td>
                                    <td className="px-3 py-4 text-sm font-semibold text-white">{r.weight}</td>
                                    <td className="px-3 py-4 text-sm text-gray-300">{r.bmi}</td>
                                    <td className="px-3 py-4 text-sm text-gray-300">{r.bodyFatPercentage ?? 'N/A'}</td>
                                    <td className="px-3 py-4 text-sm text-gray-300">{r.musclePercentage ?? 'N/A'}</td>
                                    {!isMemberView && (
                                        <td className="py-4 pr-4 text-right text-sm font-medium sm:pr-6">
                                            <button onClick={() => handleEditRecord(r)} className="text-brand-secondary hover:text-brand-primary">{ICONS.edit}</button>
                                        </td>
                                    )}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {filteredAndSortedRecords.length === 0 && <div className="text-center py-10"><p className="text-gray-400">No health records found for the selected filters.</p></div>}
                </div>
            </Card>

            <HealthRecordModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                onSave={handleSaveRecord} 
                record={selectedRecord} 
                members={members}
                activeRole={activeRole}
                loggedInMemberId={loggedInMemberId}
                activeGymId={activeGymId}
            />
        </div>
    );
};

export default HealthTrackingPage;