import React, { useState, useCallback, useMemo } from 'react';
import { Member, MembershipPlan, PlanType, AppSettings } from '../../types';
import { isValidDate } from '../../utils/validation';

interface MemberUploadModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (newMembers: Omit<Member, 'id'>[]) => void;
    plans: MembershipPlan[];
    members: Member[];
    appSettings: AppSettings;
}

interface ParsedResult {
    data: Omit<Member, 'id'>;
    errors: string[];
}

const REQUIRED_FIELDS: (keyof Member)[] = ['name', 'gender', 'age', 'mobile', 'membershipPlan', 'joiningDate'];

const isValidEmail = (emailStr: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailStr);

const MemberUploadModal: React.FC<MemberUploadModalProps> = ({ isOpen, onClose, onSave, plans, members, appSettings }) => {
    const [file, setFile] = useState<File | null>(null);
    const [results, setResults] = useState<ParsedResult[]>([]);
    const [isProcessing, setIsProcessing] = useState(false);

    const membershipPlanNames = useMemo(() => {
        return new Set(plans.filter(p => p.planType === PlanType.Membership).map(p => p.name));
    }, [plans]);

    const resetState = () => {
        setFile(null);
        setResults([]);
        setIsProcessing(false);
    };

    const handleClose = () => {
        resetState();
        onClose();
    };

    const downloadTemplate = () => {
        // This function is in DataTemplatesPage.tsx, this is just a fallback for context
        const explanations = ["(Required) Full name of the member.", "(Optional) Member's email address. Must be unique.", "(Required) Must be 'Male', 'Female', or 'Other'.", "(Required) Member's age in years.", "(Required) 10-digit mobile number without country code.", "(Required) Must match an existing Membership Plan name exactly.", "(Required) Date in YYYY-MM-DD format.", "(Optional) Date of birth in YYYY-MM-DD format.", "(Optional) Anniversary date in YYYY-MM-DD format.", "(Optional) Member's residential address.", "(Optional) Emergency contact number.", "(Optional) Name of emergency contact.", "(Optional) Any pre-existing medical conditions.", "(Optional) Name of the assigned personal trainer."];
        const headers = "name,email,gender,age,mobile,membershipPlan,joiningDate,dob,anniversaryDate,address,emergencyContact,emergencyContactName,medicalCondition,trainerName";
        const data = "John Doe,john.doe@example.com,Male,30,9876543210,Gold Monthly,2024-01-15,1994-05-20,,,,,,Jane Smith";
        
        const explanationRow = explanations.map(exp => `"${exp.replace(/"/g, '""')}"`).join(',');
        const csvContent = `${explanationRow}\n${headers}\n${data}`;
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", `member_upload_template.csv`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const processFile = useCallback((uploadedFile: File) => {
        setIsProcessing(true);
        const existingMobiles = new Set(members.map(m => m.mobile));
        const existingEmails = new Set(members.filter(m => m.email).map(m => m.email!.toLowerCase()));
        const mobilesInThisFile = new Set<string>();
        const emailsInThisFile = new Set<string>();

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
                const rowData: any = {};
                headers.forEach((header, index) => {
                    rowData[header] = values[index];
                });
                
                const errors: string[] = [];
                REQUIRED_FIELDS.forEach(field => {
                    if (!rowData[field]) {
                        errors.push(`Missing required field: ${field}.`);
                    }
                });
                
                if (rowData.age && isNaN(parseInt(rowData.age))) errors.push('Age must be a number.');
                
                let finalGender: 'Male' | 'Female' | 'Other' = 'Other';
                if (rowData.gender) {
                    const genderLower = String(rowData.gender).trim().toLowerCase();
                    if (genderLower === 'male') finalGender = 'Male';
                    else if (genderLower === 'female') finalGender = 'Female';
                    else if (genderLower === 'other') finalGender = 'Other';
                    else errors.push(`Invalid gender: "${String(rowData.gender)}". Must be Male, Female, or Other.`);
                }
                
                if (rowData.joiningDate && !isValidDate(rowData.joiningDate)) {
                    errors.push('joiningDate must be in YYYY-MM-DD format and a valid date.');
                }
                if (rowData.dob && !isValidDate(rowData.dob)) {
                    errors.push('dob must be in YYYY-MM-DD format and a valid date.');
                }
                 if (rowData.anniversaryDate && !isValidDate(rowData.anniversaryDate)) {
                    errors.push('anniversaryDate must be in YYYY-MM-DD format and a valid date.');
                }

                if (rowData.mobile) {
                    if (!/^\d{10}$/.test(rowData.mobile)) {
                        errors.push('Mobile must be 10 digits.');
                    } else {
                        const fullMobileNumber = `${appSettings.countryCode}${rowData.mobile}`;
                        if (existingMobiles.has(fullMobileNumber)) {
                            errors.push(`Mobile number "${String(rowData.mobile)}" already exists in the system.`);
                        }
                        if (mobilesInThisFile.has(fullMobileNumber)) {
                            errors.push(`Duplicate mobile number "${String(rowData.mobile)}" found in this file.`);
                        }
                        mobilesInThisFile.add(fullMobileNumber);
                    }
                }
                
                if (rowData.email) {
                    if (!isValidEmail(rowData.email)) {
                        errors.push('Invalid email format.');
                    } else {
                        const emailLower = rowData.email.toLowerCase();
                        if (existingEmails.has(emailLower)) {
                            errors.push(`Email "${String(rowData.email)}" already exists in the system.`);
                        }
                        if (emailsInThisFile.has(emailLower)) {
                            errors.push(`Duplicate email "${String(rowData.email)}" found in this file.`);
                        }
                        emailsInThisFile.add(emailLower);
                    }
                }
                
                if (rowData.membershipPlan && !membershipPlanNames.has(rowData.membershipPlan)) {
                    errors.push(`Plan "${String(rowData.membershipPlan)}" does not exist. Please create it via 'Members' > 'Membership Plan Type' first.`);
                }
                
                const memberData: Omit<Member, 'id'> = {
                    userId: '', // Will be generated on save
                    name: rowData.name || '',
                    email: rowData.email || '',
                    gender: finalGender,
                    age: parseInt(rowData.age) || 0,
                    mobile: rowData.mobile ? `${appSettings.countryCode}${rowData.mobile}` : '',
                    membershipPlan: rowData.membershipPlan || '',
                    ptPlan: null,
                    memberStatus: 'Active',
                    joiningDate: rowData.joiningDate || '',
                    lastMembershipPaymentDate: rowData.joiningDate || '',
                    lastPtPaymentDate: null,
                    idCardCode: rowData.idCardCode || undefined,
                    fingerprintTemplateId: rowData.fingerprintTemplateId || undefined,
                    profileCode: rowData.profileCode || undefined,
                    dob: rowData.dob || undefined,
                    anniversaryDate: rowData.anniversaryDate || undefined,
                    address: rowData.address || undefined,
                    emergencyContact: rowData.emergencyContact || undefined,
                    emergencyContactName: rowData.emergencyContactName || undefined,
                    medicalCondition: rowData.medicalCondition || undefined,
                    trainerName: rowData.trainerName || undefined,
                };
                parsedResults.push({ data: memberData, errors });
            }
            setResults(parsedResults);
            setIsProcessing(false);
        };
        reader.readAsText(uploadedFile);
    }, [membershipPlanNames, members, appSettings]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (selectedFile) {
            setFile(selectedFile);
            processFile(selectedFile);
        }
    };
    
    const handleSave = () => {
        const validMembers = results.filter(r => r.errors.length === 0).map(r => r.data);
        if (validMembers.length > 0) {
            onSave(validMembers);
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
                    <h2 className="text-2xl font-bold text-white">Upload Members from CSV</h2>
                    <button onClick={handleClose} className="text-gray-400 hover:text-white transition-colors">X</button>
                </div>
                <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                    <div className="p-4 bg-dark-1 border border-dark-3 rounded-lg">
                        <h3 className="font-semibold text-light-1">Instructions</h3>
                        <ol className="list-decimal list-inside text-sm text-light-2 mt-2 space-y-1">
                            <li>Download the CSV template. The first row contains explanations, the second contains the headers.</li>
                            <li>Fill in your member data starting from the third row.</li>
                            <li>Save the file as a CSV and upload it below.</li>
                            <li>Review the validation results before saving.</li>
                        </ol>
                        <button onClick={downloadTemplate} className="mt-3 text-sm bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg">Download Template</button>
                    </div>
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

export default MemberUploadModal;