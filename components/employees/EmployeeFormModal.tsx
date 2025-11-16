import React, { useState, useEffect } from 'react';
import { Employee, EmploymentStatus, AppSettings, Role, Member } from '../../types';

interface EmployeeFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (employee: Employee & { role: Role }) => void;
    employee: Employee | null;
    appSettings: AppSettings;
    allEmployees: Employee[];
    allMembers: Member[];
}

const emptyEmployee: Omit<Employee, 'id'> & { role: Role } = {
    userId: '',
    name: '',
    gender: 'Male',
    mobile: '',
    shiftTimings: '',
    employmentStatus: EmploymentStatus.Active,
    role: Role.Employee,
    address: '',
    alternateContact: '',
    email: '',
    joiningDate: new Date().toISOString().split('T')[0],
    remarks: '',
    comments: '',
    idCardCode: '',
    fingerprintTemplateId: '',
    profileCode: '',
};

const EmployeeFormModal: React.FC<EmployeeFormModalProps> = ({ isOpen, onClose, onSave, employee, appSettings, allEmployees, allMembers }) => {
    const [formData, setFormData] = useState<Omit<Employee, 'id'> & { role: Role }>(emptyEmployee);
    const [activeTab, setActiveTab] = useState<'basic' | 'additional'>('basic');

    useEffect(() => {
        if (employee) {
            const mobileWithoutCode = employee.mobile.startsWith(appSettings.countryCode)
                ? employee.mobile.substring(appSettings.countryCode.length)
                : employee.mobile;
            setFormData({ ...employee, mobile: mobileWithoutCode, role: Role.Employee }); // Note: Role isn't on Employee, will default.
        } else {
            setFormData(emptyEmployee);
        }
        setActiveTab('basic'); // Reset to basic tab on open
    }, [employee, isOpen, appSettings.countryCode]);

    if (!isOpen) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const generateFingerprintId = () => {
        const newId = `FPID-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
        setFormData(prev => ({...prev, fingerprintTemplateId: newId }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const isEditing = 'id' in formData && formData.id;
        const allUsers = [...allMembers, ...allEmployees];
        const fullMobileNumber = `${appSettings.countryCode}${formData.mobile}`;

        if (allUsers.some(u => u.mobile === fullMobileNumber && (!isEditing || u.id !== formData.id))) {
            alert('This mobile number is already registered to another user.');
            return;
        }

        if (formData.email && allUsers.some(u => u.email && u.email.toLowerCase() === formData.email?.toLowerCase() && (!isEditing || u.id !== formData.id))) {
            alert('This email address is already registered to another user.');
            return;
        }

        if (formData.idCardCode && allUsers.some(u => u.idCardCode && u.idCardCode === formData.idCardCode && (!isEditing || u.id !== formData.id))) {
            alert('This RFID Card Code is already assigned to another user.');
            return;
        }
        
        if (formData.fingerprintTemplateId && allUsers.some(u => u.fingerprintTemplateId && u.fingerprintTemplateId === formData.fingerprintTemplateId && (!isEditing || u.id !== formData.id))) {
            alert('This Fingerprint ID is already assigned to another user.');
            return;
        }


        onSave({
            ...formData,
            id: employee ? employee.id : '', // Pass original ID back
            userId: employee ? employee.userId : '',
            mobile: fullMobileNumber,
        });
    };
    
    const renderInput = (label: string, name: keyof (Employee & { role: Role }), type: string = 'text', required: boolean = false) => (
        <div>
            <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-1">{label}{required && <span className="text-brand-accent">*</span>}</label>
            <input type={type} id={name} name={name} value={String(formData[name] || '')} onChange={handleChange} required={required} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" />
        </div>
    );
    
    const renderSelect = (label: string, name: keyof (Employee & { role: Role }), options: string[], required: boolean = false) => (
         <div>
            <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-1">{label}{required && <span className="text-brand-accent">*</span>}</label>
            <select id={name} name={name} value={String(formData[name])} onChange={handleChange} required={required} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </select>
        </div>
    );
    
    const renderTextarea = (label: string, name: keyof (Employee & { role: Role }), rows: number = 3) => (
        <div className="md:col-span-2">
            <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
            <textarea id={name} name={name} value={String(formData[name] || '')} onChange={handleChange} rows={rows} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" />
        </div>
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-3xl border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-2xl font-bold text-white">{employee ? 'Edit Employee' : 'Add New Employee'}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6">
                        {/* Tabs */}
                        <div className="border-b border-dark-3 mb-6">
                            <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                                <button type="button" onClick={() => setActiveTab('basic')} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${activeTab === 'basic' ? 'border-brand-primary text-brand-primary' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'}`}>Basic Information</button>
                                <button type="button" onClick={() => setActiveTab('additional')} className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm ${activeTab === 'additional' ? 'border-brand-primary text-brand-primary' : 'border-transparent text-gray-400 hover:text-gray-200 hover:border-gray-500'}`}>Additional Information</button>
                            </nav>
                        </div>
                        
                        <div className="max-h-[60vh] overflow-y-auto pr-2">
                            {activeTab === 'basic' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
                                    {renderInput('Name', 'name', 'text', true)}
                                    {renderSelect('Gender', 'gender', ['Male', 'Female', 'Other'], true)}
                                    <div>
                                        <label htmlFor="mobile" className="block text-sm font-medium text-gray-300 mb-1">Mobile Number<span className="text-brand-accent">*</span>}</label>
                                        <div className="flex">
                                            <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-dark-1 bg-dark-1 text-gray-400 text-sm">
                                                {appSettings.countryCode}
                                            </span>
                                            <input
                                                type="tel"
                                                id="mobile"
                                                name="mobile"
                                                value={String(formData.mobile || '')}
                                                onChange={(e) => {
                                                    const numericValue = e.target.value.replace(/[^0-9]/g, '');
                                                    handleChange({ ...e, target: { ...e.target, name: 'mobile', value: numericValue } });
                                                }}
                                                required
                                                pattern="[0-9]{10}"
                                                title="Please enter a 10-digit mobile number."
                                                className="w-full bg-dark-3 border border-dark-1 text-white rounded-r-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"
                                            />
                                        </div>
                                    </div>
                                    {renderInput('Shift Timings', 'shiftTimings', 'text', true)}
                                    {renderSelect('Employment Status', 'employmentStatus', Object.values(EmploymentStatus), true)}
                                    <div className="md:col-span-2">
                                        {renderSelect('Role', 'role', [Role.Employee, Role.Admin], true)}
                                        <p className="text-xs text-gray-400 mt-1">Administrators have full privileges for this gym. Employees have access to member management and health tracking features.</p>
                                    </div>
                                </div>
                            )}

                            {activeTab === 'additional' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
                                    {renderInput('Email ID', 'email', 'email')}
                                    {renderInput('Alternate Contact', 'alternateContact', 'tel')}
                                    {renderInput('Joining Date', 'joiningDate', 'date')}
                                     <div className="md:col-span-2 p-4 bg-dark-1 rounded-lg border border-dark-3">
                                        <h3 className="text-md font-semibold text-brand-secondary mb-3">Biometric & ID Details</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {renderInput('RFID Card Code', 'idCardCode')}
                                            <div>
                                                <label htmlFor="fingerprintTemplateId" className="block text-sm font-medium text-gray-300 mb-1">Fingerprint ID</label>
                                                <div className="flex items-center gap-2">
                                                    <input type="text" id="fingerprintTemplateId" name="fingerprintTemplateId" value={String(formData.fingerprintTemplateId || '')} readOnly className="w-full bg-dark-3 border border-dark-1 text-gray-400 rounded-lg px-3 py-2 cursor-not-allowed" />
                                                    <button type="button" onClick={generateFingerprintId} className="bg-brand-secondary text-white font-bold py-2 px-3 rounded-lg text-xs">Generate</button>
                                                </div>
                                                <p className="text-xs text-gray-400 mt-1">Click 'Generate' to simulate enrollment on a biometric device.</p>
                                            </div>
                                            <div className="md:col-span-2">
                                                {renderInput('Profile Code', 'profileCode')}
                                            </div>
                                        </div>
                                    </div>
                                    {renderTextarea('Address', 'address')}
                                    {renderTextarea('Remarks', 'remarks')}
                                    {renderTextarea('Comments', 'comments')}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                        <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">Cancel</button>
                        <button type="submit" className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg transition-colors">Save Changes</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EmployeeFormModal;