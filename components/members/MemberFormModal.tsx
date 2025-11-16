import React, { useState, useEffect, useMemo } from 'react';
import { Member, MembershipPlan, LoginStatus, PlanType, AppSettings, Employee } from '../../types';

interface MemberFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (member: Omit<Member, 'id'> | Member) => void;
    member: Member | null;
    plans: MembershipPlan[];
    appSettings: AppSettings;
    allMembers: Member[];
    allEmployees: Employee[];
}

const getInitialFormData = (plans: MembershipPlan[]): Omit<Member, 'id'> => ({
    userId: '', // Will be set by parent component upon save
    name: '',
    email: '',
    gender: 'Male',
    age: 0,
    mobile: '',
    membershipPlan: plans.find(p => p.planType === PlanType.Membership)?.name || '',
    ptPlan: null,
    memberStatus: 'Active',
    joiningDate: new Date().toISOString().split('T')[0],
    lastMembershipPaymentDate: '', // Will be set by parent component upon save
    lastPtPaymentDate: null,
    dob: '',
    anniversaryDate: '',
    address: '',
    emergencyContact: '',
    emergencyContactName: '',
    medicalCondition: '',
    docName: '',
    docId: '',
    comment: '',
    remarks: '',
    trainerName: '',
    idCardCode: '',
    fingerprintTemplateId: '',
    profileCode: '',
});


const MemberFormModal: React.FC<MemberFormModalProps> = ({ isOpen, onClose, onSave, member, plans, appSettings, allMembers, allEmployees }) => {
    const [formData, setFormData] = useState<Omit<Member, 'id'> | Member>(getInitialFormData(plans));
    const [activeTab, setActiveTab] = useState<'basic' | 'additional'>('basic');

    const selectedMembershipPlan = useMemo(() => {
        return plans.find(p => p.name === formData.membershipPlan && p.planType === PlanType.Membership);
    }, [formData.membershipPlan, plans]);

    const showTrainerName = useMemo(() => {
        const hasSeparatePtPlan = formData.ptPlan && formData.ptPlan !== 'none';
        const membershipIncludesPt = selectedMembershipPlan?.includesPt;
        return hasSeparatePtPlan || !!membershipIncludesPt;
    }, [formData.ptPlan, selectedMembershipPlan]);

    useEffect(() => {
        if (isOpen) {
            if (member) {
                 const mobileWithoutCode = member.mobile.startsWith(appSettings.countryCode)
                    ? member.mobile.substring(appSettings.countryCode.length)
                    : member.mobile;
                setFormData({ ...member, mobile: mobileWithoutCode });
            } else {
                setFormData(getInitialFormData(plans));
            }
            setActiveTab('basic'); // Reset to basic tab on open
        }
    }, [member, isOpen, plans, appSettings.countryCode]);

    if (!isOpen) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        
        if (name === 'ptPlan' && value === 'none') {
             setFormData(prev => ({ ...prev, ptPlan: null }));
             return;
        }

        setFormData(prev => ({ ...prev, [name]: name === 'age' ? parseInt(value, 10) : value }));
    };

    const generateFingerprintId = () => {
        const newId = `FPID-${Date.now()}-${Math.random().toString(36).substring(2, 8)}`;
        setFormData(prev => ({...prev, fingerprintTemplateId: newId }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        
        if (formData.age <= 0) {
            alert('Please enter a valid age greater than zero.');
            return;
        }

        const isEditing = 'id' in formData && formData.id;
        const allUsers = [...allMembers, ...allEmployees];
        const fullMobileNumber = `${appSettings.countryCode}${formData.mobile}`;

        // Check for duplicate mobile
        if (allUsers.some(u => u.mobile === fullMobileNumber && (!isEditing || u.id !== formData.id))) {
            alert('This mobile number is already registered to another user.');
            return;
        }

        // Check for duplicate email
        if (formData.email && allUsers.some(u => u.email && u.email.toLowerCase() === formData.email?.toLowerCase() && (!isEditing || u.id !== formData.id))) {
            alert('This email address is already registered to another user.');
            return;
        }

        // Check for duplicate ID Card Code
        if (formData.idCardCode && allUsers.some(u => u.idCardCode && u.idCardCode === formData.idCardCode && (!isEditing || u.id !== formData.id))) {
            alert('This RFID Card Code is already assigned to another user.');
            return;
        }
        
        // Check for duplicate Fingerprint ID
        if (formData.fingerprintTemplateId && allUsers.some(u => u.fingerprintTemplateId && u.fingerprintTemplateId === formData.fingerprintTemplateId && (!isEditing || u.id !== formData.id))) {
            alert('This Fingerprint ID is already assigned to another user.');
            return;
        }


        onSave({ ...formData, mobile: fullMobileNumber });
    };
    
    const renderInput = (label: string, name: keyof Member, type: string = 'text', required: boolean = false) => (
        <div>
            <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-1">{label}{required && <span className="text-brand-accent">*</span>}</label>
            <input type={type} id={name} name={name} value={String(formData[name] || '')} onChange={handleChange} required={required} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" min={type === 'number' ? 1 : undefined} />
        </div>
    );
    
    const renderSelect = (label: string, name: keyof Member, options: {value: string, label: string}[], required: boolean = false, includeNone: boolean = false) => (
         <div>
            <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-1">{label}{required && <span className="text-brand-accent">*</span>}</label>
            <select id={name} name={name} value={String(formData[name] ?? (includeNone ? 'none' : ''))} onChange={handleChange} required={required} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                {includeNone && <option value="none">None</option>}
                {options.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
        </div>
    );
    
    const renderTextarea = (label: string, name: keyof Member, rows: number = 3) => (
        <div className="md:col-span-2">
            <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
            <textarea id={name} name={name} value={String(formData[name] || '')} onChange={handleChange} rows={rows} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" />
        </div>
    );

    const membershipPlanOptions = plans.filter(p => p.planType === PlanType.Membership).map(p => ({value: p.name, label: p.name}));
    const ptPlanOptions = plans.filter(p => p.planType === PlanType.PersonalTraining).map(p => ({value: p.name, label: p.name}));

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-3xl border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-2xl font-bold text-white">{member ? 'Edit Member' : 'Add New Member'}</h2>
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
                                    {renderInput('Email ID', 'email', 'email')}
                                    {renderSelect('Gender', 'gender', [{value: 'Male', label: 'Male'}, {value: 'Female', label: 'Female'}, {value: 'Other', label: 'Other'}], true)}
                                    {renderInput('Age', 'age', 'number', true)}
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
                                    {renderSelect('Membership Plan', 'membershipPlan', membershipPlanOptions, true)}
                                    {renderSelect('Personal Training Plan', 'ptPlan', ptPlanOptions, false, true)}
                                    {showTrainerName && (
                                        <div className="md:col-span-2 animate-fade-in">
                                            {renderInput('Assigned Trainer Name', 'trainerName', 'text', false)}
                                        </div>
                                    )}
                                    {renderSelect('Member Status', 'memberStatus', [{value: 'Active', label: 'Active'}, {value: 'Inactive', label: 'Inactive'}, {value: 'Hold', label: 'Hold'}], true)}
                                    {renderInput('Joining Date', 'joiningDate', 'date', true)}
                                </div>
                            )}

                            {activeTab === 'additional' && (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
                                    {renderInput('Date of Birth', 'dob', 'date')}
                                    {renderInput('Anniversary Date', 'anniversaryDate', 'date')}
                                    {renderInput('Emergency Contact Name', 'emergencyContactName')}
                                    {renderInput('Emergency Contact Number', 'emergencyContact', 'tel')}
                                    {renderInput('Document Name Submitted', 'docName')}
                                    {renderInput('Document ID', 'docId')}
                                    {renderTextarea('Address', 'address')}
                                    {renderTextarea('Medical Condition', 'medicalCondition')}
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
                                    {renderTextarea('Comment', 'comment')}
                                    {renderTextarea('Remarks', 'remarks')}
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

export default MemberFormModal;