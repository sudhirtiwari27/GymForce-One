import React, { useState, useMemo } from 'react';
import { MessageLog, SortConfig, SortDirection, PromotionSettings, AppSettings } from '../../types';
import { ICONS } from '../../constants';
import Card from '../ui/Card';
import Toast from '../ui/Toast';

interface MessagesPageProps {
    logs: MessageLog[];
    setLogs: React.Dispatch<React.SetStateAction<MessageLog[]>>;
    promotionSettings: PromotionSettings;
    appSettings: AppSettings;
    activeGymId?: string;
}

const MessagesPage: React.FC<MessagesPageProps> = ({ logs, setLogs, promotionSettings, appSettings, activeGymId }) => {
    // State for the custom message form
    const [customNumber, setCustomNumber] = useState('');
    const [customMessage, setCustomMessage] = useState('');
    const [isSending, setIsSending] = useState(false);

    // State for the history table
    const [searchTerm, setSearchTerm] = useState('');
    const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'timestamp', direction: 'descending' });
    
    // UI state
    const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

    const handleSendCustomMessage = () => {
        if (isSending) return;

        if (!promotionSettings.whatsappNumber) {
            setToast({ type: 'error', message: 'Please configure a WhatsApp number in Settings first.' });
            return;
        }

        if (!customMessage.trim()) {
            setToast({ type: 'error', message: 'Please write a message to send.' });
            return;
        }
        
        if (!customNumber.trim() || !/^\d{10}$/.test(customNumber)) {
            setToast({ type: 'error', message: 'Please enter a valid 10-digit mobile number.' });
            return;
        }
        
        setIsSending(true);

        const fullNumber = `${appSettings.countryCode}${customNumber}`;
        const fullMessage = `Message from GymForce One (Contact: ${promotionSettings.whatsappNumber}):\n\n${customMessage}`;
        const whatsappLink = `https://wa.me/${fullNumber.replace('+', '')}?text=${encodeURIComponent(fullMessage)}`;
        
        window.open(whatsappLink, '_blank');
        
        const newLog: MessageLog = {
            id: `msg-${Date.now()}`,
            timestamp: new Date().toISOString(),
            type: 'WhatsApp',
            recipient: fullNumber,
            content: customMessage,
            status: 'Sent',
            gymId: activeGymId,
        };
        setLogs(prev => [newLog, ...prev]);
        
        setTimeout(() => {
            setIsSending(false);
            setCustomMessage('');
            setCustomNumber('');
            setToast({ type: 'success', message: `WhatsApp opened for ${fullNumber}.` });
        }, 500);
    };

    const handleSort = (key: keyof MessageLog) => {
        let direction: 'ascending' | 'descending' = 'ascending';
        if (sortConfig.key === key && sortConfig.direction === 'ascending') {
            direction = 'descending';
        }
        // FIX: Cast key to string to satisfy SortConfig type
        setSortConfig({ key: key as string, direction });
    };

    const filteredAndSortedLogs = useMemo(() => {
        let processedLogs = [...logs];

        if (searchTerm) {
            processedLogs = processedLogs.filter(log =>
                log.recipient.toLowerCase().includes(searchTerm.toLowerCase()) ||
                log.content.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        if (sortConfig.key) {
            processedLogs.sort((a, b) => {
                const aValue = a[sortConfig.key!];
                const bValue = b[sortConfig.key!];
                if (aValue! < bValue!) return sortConfig.direction === 'ascending' ? -1 : 1;
                if (aValue! > bValue!) return sortConfig.direction === 'ascending' ? 1 : -1;
                return 0;
            });
        }
        return processedLogs;
    }, [logs, searchTerm, sortConfig]);

    const SortIndicator = ({ columnKey }: { columnKey: keyof MessageLog }) => {
        if (sortConfig.key !== columnKey) return null;
        return <span className="ml-1 text-xs">{sortConfig.direction === 'ascending' ? '▲' : '▼'}</span>;
    };

    return (
        <div className="space-y-8">
            {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}
            <h2 className="text-2xl sm:text-3xl font-bold text-white">Messages</h2>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-1">
                    <Card title="Send Custom Message" icon={ICONS.mail}>
                        <div className="mt-4 flex flex-col h-full space-y-4">
                            <div>
                                <label htmlFor="customNumber" className="block text-sm font-medium text-gray-300 mb-1">Recipient Mobile Number</label>
                                <div className="flex">
                                    <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-dark-1 bg-dark-1 text-gray-400 text-sm">
                                        {appSettings.countryCode}
                                    </span>
                                    <input
                                        type="tel"
                                        id="customNumber"
                                        name="customNumber"
                                        value={customNumber}
                                        onChange={(e) => setCustomNumber(e.target.value.replace(/[^0-9]/g, ''))}
                                        placeholder="10-digit number"
                                        className="w-full bg-dark-3 border border-dark-1 text-white rounded-r-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"
                                    />
                                </div>
                            </div>
                            <div>
                                <label htmlFor="customMessage" className="block text-sm font-medium text-gray-300 mb-1">Message</label>
                                <textarea
                                    id="customMessage"
                                    rows={6}
                                    value={customMessage}
                                    onChange={(e) => setCustomMessage(e.target.value)}
                                    placeholder="Write your message here..."
                                    className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"
                                />
                            </div>
                            <button
                                onClick={handleSendCustomMessage}
                                disabled={isSending || !customMessage.trim() || !customNumber.trim()}
                                className="bg-brand-primary text-dark-1 font-bold py-3 px-6 rounded-lg hover:bg-opacity-90 transition-all duration-300 w-full disabled:bg-dark-3 disabled:cursor-not-allowed disabled:text-gray-500"
                            >
                                {isSending ? 'Opening WhatsApp...' : 'Send via WhatsApp'}
                            </button>
                        </div>
                    </Card>
                </div>

                <div className="lg:col-span-2">
                    <Card title="Message History" icon={ICONS.calendar}>
                        <div className="my-4">
                             <div className="relative">
                                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-gray-400">{ICONS.search}</span>
                                <input
                                    type="text"
                                    placeholder="Search by recipient or content..."
                                    value={searchTerm}
                                    onChange={e => setSearchTerm(e.target.value)}
                                    className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg pl-10 pr-4 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"
                                />
                            </div>
                        </div>
                        <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                            <table className="min-w-full">
                                <thead className="bg-dark-3">
                                    <tr>
                                        <th className="py-3.5 px-3 text-left text-sm font-semibold text-white first:pl-6 cursor-pointer" onClick={() => handleSort('timestamp')}>Date <SortIndicator columnKey='timestamp'/></th>
                                        <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">Type</th>
                                        <th className="py-3.5 px-3 text-left text-sm font-semibold text-white cursor-pointer" onClick={() => handleSort('recipient')}>Recipient <SortIndicator columnKey='recipient'/></th>
                                        <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">Content Preview</th>
                                        <th className="py-3.5 px-3 text-left text-sm font-semibold text-white">Status</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-dark-3">
                                    {filteredAndSortedLogs.map(log => (
                                        <tr key={log.id}>
                                            <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300 first:pl-6" title={log.timestamp}>
                                                {new Date(log.timestamp).toLocaleString()}
                                            </td>
                                            <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300">{log.type}</td>
                                            <td className="whitespace-nowrap px-3 py-4 text-sm font-medium text-white">{log.recipient}</td>
                                            <td className="px-3 py-4 text-sm text-gray-400 max-w-xs truncate" title={log.content}>{log.content}</td>
                                            <td className="whitespace-nowrap px-3 py-4 text-sm">
                                                <span className="px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full bg-green-500/20 text-green-300">{log.status}</span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {filteredAndSortedLogs.length === 0 && (
                                <div className="text-center py-10">
                                    <p className="text-gray-400">No message records found.</p>
                                </div>
                            )}
                        </div>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default MessagesPage;