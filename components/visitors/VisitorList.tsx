import React, { useState, useMemo } from 'react';
import { Visitor, ConversionStatus, SortConfig, SortDirection, AppSettings } from '../../types';
import { ICONS } from '../../constants';
import Card from '../ui/Card';
import VisitorFormModal from './VisitorFormModal';
import VisitorUploadModal from './VisitorUploadModal';
import Toast from '../ui/Toast';
import Pagination from '../ui/Pagination';

const ITEMS_PER_PAGE = 10;

interface VisitorListProps {
    visitors: Visitor[];
    setVisitors: React.Dispatch<React.SetStateAction<Visitor[]>>;
    appSettings: AppSettings;
    activeGymId?: string;
    allVisitors: Visitor[];
}

const getStatusChip = (status: ConversionStatus) => {
    const baseClasses = "px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full";
    switch (status) {
        case ConversionStatus.Converted: return `${baseClasses} bg-green-500/20 text-green-300`;
        case ConversionStatus.Pending: return `${baseClasses} bg-yellow-500/20 text-yellow-300`;
        default: return `${baseClasses} bg-gray-500/20 text-gray-300`;
    }
}

const VisitorList: React.FC<VisitorListProps> = ({ visitors, setVisitors, appSettings, activeGymId, allVisitors }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [filters, setFilters] = useState({ status: 'all' });
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'visitDate', direction: 'descending' });
    const [isFormModalOpen, setFormModalOpen] = useState(false);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [selectedVisitor, setSelectedVisitor] = useState<Visitor | null>(null);
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
    const [currentPage, setCurrentPage] = useState(1);


    const handleSort = (key: keyof Visitor) => {
        let direction: SortDirection = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        setSortConfig({ key, direction });
        setCurrentPage(1);
    };

    const handleClearFilters = () => {
        setSearchTerm('');
        setFilters({ status: 'all' });
        setCurrentPage(1);
    };

    const filteredAndSortedVisitors = useMemo(() => {
        let processedVisitors = [...visitors];
        
        if (searchTerm) {
            processedVisitors = processedVisitors.filter(visitor => 
                visitor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                visitor.mobile.includes(searchTerm) ||
                (visitor.email && visitor.email.toLowerCase().includes(searchTerm.toLowerCase()))
            );
        }

        if (filters.status !== 'all') {
            processedVisitors = processedVisitors.filter(visitor => visitor.conversionStatus === filters.status);
        }

        if (sortConfig.key) {
            processedVisitors.sort((a, b) => {
                const aValue = a[sortConfig.key as keyof Visitor]!;
                const bValue = b[sortConfig.key as keyof Visitor]!;
                if (aValue < bValue) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }

        return processedVisitors;
    }, [visitors, searchTerm, filters, sortConfig]);

    const paginatedVisitors = useMemo(() => {
        const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
        return filteredAndSortedVisitors.slice(startIndex, startIndex + ITEMS_PER_PAGE);
    }, [filteredAndSortedVisitors, currentPage]);

    
    const handleAddVisitor = () => {
        setSelectedVisitor(null);
        setFormModalOpen(true);
    };

    const handleEditVisitor = (visitor: Visitor) => {
        setSelectedVisitor(visitor);
        setFormModalOpen(true);
    };

    const handleSaveVisitor = (visitorData: Omit<Visitor, 'id'> | Visitor) => {
        if ('id' in visitorData && visitorData.id) {
            setVisitors(visitors.map(v => v.id === visitorData.id ? (visitorData as Visitor) : v));
        } else {
            const newVisitor = { 
                ...visitorData, 
                id: `v${Date.now()}`, 
                gymId: activeGymId 
            };
            setVisitors(prev => [newVisitor, ...prev]);
        }
        setFormModalOpen(false);
    };

    const handleSaveUpload = (newVisitorsData: Omit<Visitor, 'id'>[]) => {
        const newVisitors: Visitor[] = newVisitorsData.map(visitorData => ({
            ...visitorData,
            id: `v_upload_${Date.now()}_${Math.random()}`,
            gymId: activeGymId,
        }));

        setVisitors(prev => [...newVisitors, ...prev]);
        setToast({ type: 'success', message: `${newVisitors.length} visitors uploaded successfully.` });
    };
    
    const handleConvert = (visitor: Visitor) => {
        if (window.confirm(`Are you sure you want to mark ${visitor.name} as converted to a member?`)) {
            const todayStr = new Date().toISOString().split('T')[0];
            const updatedVisitor = { 
                ...visitor, 
                conversionStatus: ConversionStatus.Converted, 
                conversionDate: todayStr 
            };
            setVisitors(visitors.map(v => v.id === visitor.id ? updatedVisitor : v));
        }
    };

    const handleDownloadCSV = () => {
        if (filteredAndSortedVisitors.length === 0) {
            alert("No data to download.");
            return;
        }
    
        const headers = ['Name', 'Gender', 'Age', 'Mobile', 'Email', 'Visit Date', 'Remarks', 'Status', 'Conversion Date'];
    
        const escapeCSV = (value: any): string => {
            const str = String(value ?? ''); // Handle null/undefined gracefully
            if (str.includes(',') || str.includes('"') || str.includes('\n')) {
                return `"${str.replace(/"/g, '""')}"`;
            }
            return `"${str}"`;
        };
    
        const csvContent = [
            headers.join(','),
            ...filteredAndSortedVisitors.map(visitor => 
                [
                    escapeCSV(visitor.name),
                    escapeCSV(visitor.gender),
                    escapeCSV(visitor.age),
                    escapeCSV(visitor.mobile),
                    escapeCSV(visitor.email),
                    escapeCSV(visitor.visitDate),
                    escapeCSV(visitor.remarks),
                    escapeCSV(visitor.conversionStatus),
                    escapeCSV(visitor.conversionDate),
                ].join(',')
            )
        ].join('\n');
    
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        const todayStr = new Date().toISOString().split('T')[0];
        link.setAttribute("href", url);
        link.setAttribute("download", `visitor_leads_${todayStr}.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };


    const SortIndicator = ({ columnKey }: { columnKey: keyof Visitor }) => {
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
                <h2 className="text-2xl sm:text-3xl font-bold text-white">Visitor Enquiries (Leads)</h2>
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                    <button onClick={() => setIsUploadModalOpen(true)} className="flex-1 bg-dark-3 text-white hover:bg-dark-1 font-bold py-2 px-4 rounded-lg flex items-center justify-center">
                        {ICONS.upload}<span className="ml-2">Upload Visitors</span>
                    </button>
                    <button onClick={handleAddVisitor} className="flex-1 bg-brand-primary text-dark-1 hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg flex items-center justify-center">
                        {ICONS.plus}<span className="ml-2">Add New Enquiry</span>
                    </button>
                </div>
            </div>

            <Card title="All Enquiries" icon={ICONS.eye}>
                {/* Toolbar */}
                <div className="my-4 flex flex-wrap gap-4 items-center">
                    <div className="relative flex-grow md:max-w-md">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">
                            {ICONS.search}
                        </span>
                        <input
                            type="text"
                            placeholder="Search by name, mobile, email..."
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                            className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg pl-10 pr-4 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"
                        />
                    </div>
                    <select name="status" value={filters.status} onChange={e => setFilters({ status: e.target.value })} className="bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                        <option value="all">All Statuses</option>
                        <option value={ConversionStatus.Pending}>Pending</option>
                        <option value={ConversionStatus.Converted}>Converted</option>
                    </select>
                    <button onClick={handleClearFilters} className="flex items-center justify-center bg-dark-3 border border-dark-1 text-gray-300 rounded-lg px-3 py-2 hover:bg-dark-1 hover:text-white focus:ring-2 focus:ring-brand-primary focus:outline-none">
                        {ICONS.clear} <span className="ml-2">Clear</span>
                    </button>
                     <button
                        onClick={handleDownloadCSV}
                        disabled={filteredAndSortedVisitors.length === 0}
                        className="flex items-center justify-center bg-brand-secondary text-white hover:bg-opacity-90 font-bold py-2 px-3 rounded-lg transition-colors duration-300 disabled:bg-dark-3 disabled:cursor-not-allowed disabled:text-gray-500"
                    >
                        {ICONS.download}
                        <span className="ml-2">Download List</span>
                    </button>
                </div>

                {/* Table */}
                <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-dark-3">
                            <tr>
                                <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-white first:pl-6 cursor-pointer" onClick={() => handleSort('name')}>Name <SortIndicator columnKey='name'/></th>
                                <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-white">Gender</th>
                                <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-white">Age</th>
                                <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-white">Contact</th>
                                <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-white cursor-pointer" onClick={() => handleSort('visitDate')}>Visit Date <SortIndicator columnKey='visitDate'/></th>
                                <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-white">Remarks</th>
                                <th scope="col" className="py-3.5 px-3 text-left text-sm font-semibold text-white">Status</th>
                                <th scope="col" className="relative py-3.5 pr-4 sm:pr-6">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3">
                            {paginatedVisitors.map(visitor => (
                                <tr key={visitor.id}>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm font-medium text-white first:pl-6">{visitor.name}</td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300">{visitor.gender}</td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300">{visitor.age}</td>
                                    <td className="px-3 py-4 text-sm text-gray-300">
                                        <div className="flex flex-col">
                                            <span>{visitor.mobile}</span>
                                            {visitor.email && <span className="text-xs text-gray-400">{visitor.email}</span>}
                                        </div>
                                    </td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300">{visitor.visitDate}</td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300 max-w-xs truncate" title={visitor.remarks}>{visitor.remarks || 'N/A'}</td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm">
                                         {visitor.conversionStatus === ConversionStatus.Converted ? (
                                            <div className="flex flex-col items-start">
                                                <span className={getStatusChip(visitor.conversionStatus)}>{visitor.conversionStatus}</span>
                                                <span className="text-gray-400 mt-1 text-xs">on {visitor.conversionDate}</span>
                                            </div>
                                        ) : (
                                            <span className={getStatusChip(visitor.conversionStatus)}>{visitor.conversionStatus}</span>
                                        )}
                                    </td>
                                    <td className="whitespace-nowrap py-4 pr-4 text-center text-sm font-medium sm:pr-6 space-x-2">
                                        {visitor.conversionStatus === ConversionStatus.Pending && (
                                            <button onClick={() => handleConvert(visitor)} className="text-brand-primary hover:text-opacity-80 text-xs bg-dark-3 px-2 py-1 rounded-md hover:bg-dark-1 transition-colors">
                                                Convert
                                            </button>
                                        )}
                                        <button onClick={() => handleEditVisitor(visitor)} className="text-brand-secondary hover:text-brand-primary inline-block align-middle">
                                            {ICONS.edit}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                     {filteredAndSortedVisitors.length === 0 && (
                        <div className="text-center py-10">
                            <p className="text-gray-400">No visitor records found.</p>
                        </div>
                    )}
                </div>
                <Pagination
                    totalItems={filteredAndSortedVisitors.length}
                    itemsPerPage={ITEMS_PER_PAGE}
                    currentPage={currentPage}
                    onPageChange={setCurrentPage}
                />
            </Card>
            <VisitorFormModal 
                isOpen={isFormModalOpen}
                onClose={() => setFormModalOpen(false)}
                onSave={handleSaveVisitor}
                visitor={selectedVisitor}
                appSettings={appSettings}
                activeGymId={activeGymId}
                allVisitors={allVisitors}
            />
            <VisitorUploadModal
                isOpen={isUploadModalOpen}
                onClose={() => setIsUploadModalOpen(false)}
                onSave={handleSaveUpload}
                visitors={visitors}
                appSettings={appSettings}
            />
        </div>
    );
};

export default VisitorList;