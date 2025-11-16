import React, { useState, useCallback } from 'react';
import { AttendanceLog, Member, Employee, UserType } from '../../types';
import { isValidDate } from '../../utils/validation';

interface AttendanceUploadModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (newLogs: Omit<AttendanceLog, 'id'>[]) => void;
    members: Member[];
    employees: Employee[];
}

interface ParsedResult {
    data: Omit<AttendanceLog, 'id'>;
    errors: string[];
}

const REQUIRED_FIELDS = ['date', 'status'];


const AttendanceUploadModal: React.FC<AttendanceUploadModalProps> = ({ isOpen, onClose, onSave, members, employees }) => {
    const [file, setFile] = useState<File | null>(null);
    const [results, setResults] = useState<ParsedResult[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);

    const resetState = () => {
        setFile(null);
        setResults([]);
        setIsProcessing(false);
    };

    const handleClose = () => {
        resetState();
        onClose();
    };

    const processFile = useCallback((uploadedFile: File) => {
        setIsProcessing(true);
        
        // Build comprehensive lookup maps for efficient user identification
        const idCardMap = new Map<string, { userId: string; name: string; userType: UserType }>();
        const fingerprintMap = new Map<string, { userId: string; name: string; userType: UserType }>();
        const profileCodeMap = new Map<string, { userId: string; name: string; userType: UserType }>();
        const nameMap = new Map<string, { userId: string; userType: UserType }>();

        [...members, ...employees].forEach(user => {
            const userType: UserType = 'age' in user ? 'Member' : 'Employee';
            if (user.idCardCode) idCardMap.set(user.idCardCode, { userId: user.userId, name: user.name, userType });
            if (user.fingerprintTemplateId) fingerprintMap.set(user.fingerprintTemplateId, { userId: user.userId, name: user.name, userType });
            if (user.profileCode) profileCodeMap.set(user.profileCode, { userId: user.userId, name: user.name, userType });
            nameMap.set(`${user.name.toLowerCase()}-${userType.toLowerCase()}`, { userId: user.userId, userType });
        });

        const entriesInFile = new Set<string>(); // To check for duplicates within the file

        const reader = new FileReader();
        reader.onload = (e) => {
            const result = e.target?.result;
            if (typeof result !== 'string') {
                setResults([{ data: {} as any, errors: ["File content could not be read as text."] }]);
                setIsProcessing(false);
                return;
            }
            const lines = result.split(/\r\n|\n/).filter(line => line.trim() !== '');
            if (lines.length < 3) {
                setResults([{ data: {} as any, errors: ["CSV must contain an explanation row, a header row, and at least one data row."] }]);
                setIsProcessing(false);
                return;
            }

            const headers = lines[1].split(',').map(h => h.trim().replace(/"/g, ''));
            const parsedResults: ParsedResult[] = [];

            for (let i = 2; i < lines.length; i++) {
                const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
                const rowData: { [key: string]: string } = {};
                headers.forEach((header, index) => {
                    rowData[header] = values[index];
                });

                const errors: string[] = [];
                REQUIRED_FIELDS.forEach(field => {
                    if (!rowData[field]) {
                        errors.push(`Missing required field: ${field}.`);
                    }
                });
                
                if (rowData.date && !isValidDate(rowData.date)) {
                     errors.push('Date must be in YYYY-MM-DD format and a valid date.');
                }

                // --- User Identification Logic ---
                let foundUser: { userId: string; name: string; userType: UserType } | null = null;
                
                if (rowData.idCardCode && idCardMap.has(rowData.idCardCode)) {
                    foundUser = idCardMap.get(rowData.idCardCode)!;
                } else if (rowData.fingerprintTemplateId && fingerprintMap.has(rowData.fingerprintTemplateId)) {
                    foundUser = fingerprintMap.get(rowData.fingerprintTemplateId)!;
                } else if (rowData.profileCode && profileCodeMap.has(rowData.profileCode)) {
                    foundUser = profileCodeMap.get(rowData.profileCode)!;
                } else if (rowData.name && rowData.userType) { // Fallback to name/type
                    const typeLower = String(rowData.userType).trim().toLowerCase();
                    if (typeLower !== 'member' && typeLower !== 'employee') {
                        errors.push(`Invalid userType: "${String(rowData.userType)}". Must be 'Member' or 'Employee'.`);
                    } else {
                        const nameKey = `${String(rowData.name).toLowerCase()}-${typeLower}`;
                        const userByName = nameMap.get(nameKey);
                        if (userByName) {
                            foundUser = { userId: userByName.userId, name: rowData.name, userType: userByName.userType };
                        }
                    }
                }

                if (!foundUser) {
                    errors.push("Could not identify user. Provide a valid idCardCode, fingerprintTemplateId, profileCode, OR a matching name and userType.");
                } else {
                     if (rowData.date) {
                        const uniqueEntryKey = `${foundUser.userId}-${rowData.date}`;
                        if (entriesInFile.has(uniqueEntryKey)) {
                            errors.push(`Duplicate attendance entry for "${foundUser.name}" on "${String(rowData.date)}" in this file.`);
                        }
                        entriesInFile.add(uniqueEntryKey);
                    }
                }
                
                let finalStatus: 'Present' | 'Absent' = 'Absent';
                if (rowData.status) {
                    const statusLower = String(rowData.status).trim().toLowerCase();
                    if (statusLower === 'present') {
                        finalStatus = 'Present';
                    } else if (statusLower === 'absent') {
                        finalStatus = 'Absent';
                    } else {
                         errors.push(`Invalid status: "${String(rowData.status)}". Must be 'Present' or 'Absent'.`);
                    }
                }

                const logData: Omit<AttendanceLog, 'id'> = {
                    userId: foundUser?.userId || '',
                    name: foundUser?.name || rowData.name || '',
                    userType: foundUser?.userType || 'Member', // Default for TS, but error is pushed if null
                    date: rowData.date || '',
                    status: finalStatus,
                    checkInTime: rowData.checkInTime || undefined,
                    remarks: rowData.remarks || undefined,
                };
                parsedResults.push({ data: logData, errors });
            }
            setResults(parsedResults);
            setIsProcessing(false);
        };
        reader.readAsText(uploadedFile);
    }, [members, employees]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            setFile(selectedFile);
            processFile(selectedFile);
        }
    };
    
    const handleSave = () => {
        const validData = results.filter(r => r.errors.length === 0).map(r => r.data);
        if (validData.length > 0) {
            onSave(validData);
            handleClose();
        }
    };
    
    const successfulRecords = results.filter(r => r.errors.length === 0).length;
    const failedRecords = results.length - successfulRecords;

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center animate-fade-in" onClick={handleClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-3xl border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-2xl font-bold text-white">Upload Attendance from CSV</h2>
                    <button onClick={handleClose} className="text-gray-400 hover:text-white transition-colors">X</button>
                </div>
                <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                    <p className="text-sm text-gray-400">Download the template from 'Data Management', fill it out, and upload. Ensure user names and types match existing records exactly.</p>
                    <div>
                        <label htmlFor="csv-upload" className="block text-sm font-medium text-gray-300 mb-1">Upload CSV File</label>
                        <input type="file" id="csv-upload" accept=".csv" onChange={handleFileChange} className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:font-semibold file:bg-dark-3 file:text-white hover:file:bg-dark-1" />
                    </div>
                    {isProcessing && <p className="text-brand-primary">Processing file...</p>}
                    {results.length > 0 && !isProcessing && (
                         <div className="space-y-4">
                            <div className="flex justify-around p-4 bg-dark-1 rounded-lg">
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-green-400">{successfulRecords}</p>
                                    <p className="text-sm text-gray-400">Successful Records</p>
                                </div>
                                <div className="text-center">
                                    <p className="text-2xl font-bold text-red-400">{failedRecords}</p>
                                    <p className="text-sm text-gray-400">Failed Records</p>
                                </div>
                            </div>
                            {failedRecords > 0 && (
                                <div>
                                    <h4 className="font-semibold text-light-1 mb-2">Error Details</h4>
                                    <div className="max-h-48 overflow-y-auto bg-dark-1 p-3 rounded-lg border border-dark-3 text-sm">
                                        {results.map((res, index) => res.errors.length > 0 && (
                                            <div key={index} className="p-2 border-b border-dark-3">
                                                <p className="font-bold text-light-1">Row {index + 3}: <span className="font-normal text-light-2">{res.data.name || 'Invalid Name'}</span></p>
                                                <ul className="list-disc list-inside text-red-400">
                                                    {res.errors.map((err, i) => <li key={i}>{err}</li>)}
                                                </ul>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
                </div>
                <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3">
                    <button onClick={handleClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3">Cancel</button>
                    <button onClick={handleSave} disabled={isProcessing || successfulRecords === 0} className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg disabled:bg-dark-3 disabled:cursor-not-allowed">
                        Save {successfulRecords > 0 ? successfulRecords : ''} Valid Records
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AttendanceUploadModal;