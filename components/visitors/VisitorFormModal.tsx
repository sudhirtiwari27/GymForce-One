import React, { useState, useEffect } from 'react';
import { Visitor, ConversionStatus, AppSettings } from '../../types';

interface VisitorFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (visitor: Omit<Visitor, 'id'> | Visitor) => void;
    visitor: Visitor | null;
    appSettings: AppSettings;
    activeGymId?: string;
    allVisitors: Visitor[];
}

const emptyVisitor: Omit<Visitor, 'id' | 'conversionDate' | 'gymId'> = {
    name: '',
    gender: 'Male',
    age: 0,
    dob: '',
    mobile: '',
    email: '',
    remarks: '',
    visitDate: new Date().toISOString().split('T')[0],
    conversionStatus: ConversionStatus.Pending,
};


const VisitorFormModal: React.FC<VisitorFormModalProps> = ({ isOpen, onClose, onSave, visitor, appSettings, allVisitors }) => {
    const [formData, setFormData] = useState<Omit<Visitor, 'id' | 'conversionDate' | 'mobile' | 'gymId'> & { mobile: string }>(emptyVisitor);

    useEffect(() => {
        if (visitor) {
            const mobileWithoutCode = visitor.mobile.startsWith(appSettings.countryCode)
                ? visitor.mobile.substring(appSettings.countryCode.length)
                : visitor.mobile;
            setFormData({ ...visitor, mobile: mobileWithoutCode });
        } else {
            setFormData({
                ...emptyVisitor,
                 visitDate: new Date().toISOString().split('T')[0],
            });
        }
    }, [visitor, isOpen, appSettings.countryCode]);

    if (!isOpen) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: name === 'age' ? parseInt(value, 10) || 0 : value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (formData.age <= 0) {
            alert('Please enter a valid age greater than zero.');
            return;
        }

        const isEditing = 'id' in formData && formData.id;
        const fullMobileNumber = `${appSettings.countryCode}${formData.mobile}`;
        
        if (allVisitors.some(v => v.mobile === fullMobileNumber && (!isEditing || v.id !== formData.id))) {
            alert('This mobile number is already registered to another visitor.');
            return;
        }

        if (formData.email && allVisitors.some(v => v.email && v.email.toLowerCase() === formData.email?.toLowerCase() && (!isEditing || v.id !== formData.id))) {
            alert('This email address is already registered to another visitor.');
            return;
        }
        
        const dataToSave = {
            ...formData,
            mobile: fullMobileNumber,
        }
        if(visitor) {
            onSave({ ...dataToSave, id: visitor.id, conversionStatus: visitor.conversionStatus, conversionDate: visitor.conversionDate, gymId: visitor.gymId });
        } else {
            onSave(dataToSave);
        }
    };
    
    const renderInput = (label: string, name: keyof Visitor, type: string = 'text', required: boolean = false) => (
        <div>
            <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-1">{label}{required && <span className="text-brand-accent">*</span>}</label>
            <input type={type} id={name} name={name} value={String(formData[name as keyof typeof formData] || '')} onChange={handleChange} required={required} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" min={type === 'number' ? 1 : undefined} />
        </div>
    );
    
    const renderSelect = (label: string, name: keyof Visitor, options: string[], required: boolean = false) => (
         <div>
            <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-1">{label}{required && <span className="text-brand-accent">*</span>}</label>
            <select id={name} name={name} value={String(formData[name as keyof typeof formData])} onChange={handleChange} required={required} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
            </select>
        </div>
    );

    const renderTextarea = (label: string, name: keyof Visitor, rows: number = 2) => (
        <div className="md:col-span-2">
            <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
            <textarea id={name} name={name} value={String(formData[name as keyof typeof formData] || '')} onChange={handleChange} rows={rows} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" />
        </div>
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-xl border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-xl font-bold text-white">{visitor ? 'Edit Enquiry' : 'Add New Enquiry'}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {renderInput('Name', 'name', 'text', true)}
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
                                        value={formData.mobile}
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
                            {renderSelect('Gender', 'gender', ['Male', 'Female', 'Other'], true)}
                            {renderInput('Age', 'age', 'number', true)}
                            {renderInput('Date of Birth', 'dob', 'date')}
                            {renderInput('Email ID', 'email', 'email')}
                            {renderInput('Visit Date', 'visitDate', 'date', true)}
                            {renderTextarea('Remarks', 'remarks')}
                       </div>
                    </div>

                    <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                        <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">Cancel</button>
                        <button type="submit" className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg transition-colors">Save Enquiry</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default VisitorFormModal;