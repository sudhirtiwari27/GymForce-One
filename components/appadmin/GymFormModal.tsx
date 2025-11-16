import React, { useState, useEffect } from 'react';
import { Gym, AppSettings } from '../../types';

interface GymFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (gym: Omit<Gym, 'id'> | Gym) => Promise<void>;
    gym: Gym | null;
    appSettings: AppSettings;
}

/**
 * Generates the initial empty state for the gym form.
 * The `creationDate` and `theme` are initialized here to satisfy the `Omit<Gym, 'id'>` type,
 * but they will be overwritten with actual values when a new gym is saved.
 * @returns {Omit<Gym, 'id'>} An empty gym object.
 */
const getInitialFormData = (): Omit<Gym, 'id'> => ({
    name: '',
    creationDate: '', // Will be set to the current date on save for new gyms.
    theme: 'Dark', // Will be set to the default 'Dark' theme on save.
    adminName: '',
    adminMobile: '',
    adminEmail: '',
    timezone: 'Asia/Kolkata', // Default timezone
});

const GymFormModal: React.FC<GymFormModalProps> = ({ isOpen, onClose, onSave, gym, appSettings }) => {
    const [formData, setFormData] = useState<Omit<Gym, 'id'> | Gym>(getInitialFormData());
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen) {
            if (gym) {
                const mobileWithoutCode = gym.adminMobile.startsWith(appSettings.countryCode)
                    ? gym.adminMobile.substring(appSettings.countryCode.length)
                    : gym.adminMobile;
                setFormData({ ...gym, adminMobile: mobileWithoutCode });
            } else {
                setFormData(getInitialFormData());
            }
        }
    }, [gym, isOpen, appSettings.countryCode]);

    if (!isOpen) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        
        const mobile = (formData as any).adminMobile;
        if (!/^\d{10}$/.test(mobile)) {
            alert('Please enter a valid 10-digit mobile number for the administrator.');
            return;
        }

        const dataToSave = {
            ...formData,
            adminMobile: `${appSettings.countryCode}${mobile}`,
        };
        
        setIsSaving(true);
        try {
            await onSave(dataToSave);
        } finally {
            setIsSaving(false);
        }
    };
    
    const renderInput = (label: string, name: keyof (Omit<Gym, 'id'> | Gym), type: string = 'text', required: boolean = false) => (
        <div>
            <label htmlFor={name as string} className="block text-sm font-medium text-gray-300 mb-1">{label}{required && <span className="text-brand-accent">*</span>}</label>
            <input 
                type={type} 
                id={name as string} 
                name={name as string} 
                value={(formData as any)[name] || ''} 
                onChange={handleChange} 
                required={required} 
                className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" 
            />
        </div>
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-50 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-lg border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-2xl font-bold text-white">{gym ? 'Edit Gym' : 'Create New Gym'}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
                        {renderInput('Gym Name', 'name', 'text', true)}
                        {renderInput('Administrator Name', 'adminName', 'text', true)}
                        <div>
                            <label htmlFor="adminMobile" className="block text-sm font-medium text-gray-300 mb-1">Administrator Mobile No.<span className="text-brand-accent">*</span>}</label>
                            <div className="flex">
                                <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-dark-1 bg-dark-1 text-gray-400 text-sm">
                                    {appSettings.countryCode}
                                </span>
                                <input
                                    type="tel"
                                    id="adminMobile"
                                    name="adminMobile"
                                    value={(formData as any).adminMobile || ''}
                                    onChange={(e) => {
                                        const numericValue = e.target.value.replace(/[^0-9]/g, '');
                                        handleChange({ ...e, target: { ...e.target, name: 'adminMobile', value: numericValue } });
                                    }}
                                    required
                                    pattern="[0-9]{10}"
                                    title="Please enter a 10-digit mobile number."
                                    className="w-full bg-dark-3 border border-dark-1 text-white rounded-r-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"
                                />
                            </div>
                        </div>
                        {renderInput('Administrator Email ID', 'adminEmail', 'email', true)}
                    </div>

                    <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                        <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">Cancel</button>
                        <button type="submit" disabled={isSaving} className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg transition-colors disabled:bg-dark-3 disabled:cursor-not-allowed">
                            {isSaving ? 'Saving...' : 'Save Gym'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default GymFormModal;