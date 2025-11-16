import React, { useState } from 'react';
import { AppSettings } from '../../types';

interface AppAdminFormModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (adminData: { name: string; loginid: string; mobile: string; email: string; password?: string }) => void;
    appSettings: AppSettings;
}

const AppAdminFormModal: React.FC<AppAdminFormModalProps> = ({ isOpen, onClose, onSave, appSettings }) => {
    const [formData, setFormData] = useState({
        name: '',
        loginid: '',
        mobile: '',
        email: '',
        password: '',
        confirmPassword: '',
    });

    if (!isOpen) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (formData.password !== formData.confirmPassword) {
            alert("Passwords do not match.");
            return;
        }
        if (!formData.password) {
            alert("Password is required for a new administrator.");
            return;
        }
        onSave({
            name: formData.name,
            loginid: formData.loginid || formData.name.replace(/\s+/g, '').toLowerCase(),
            mobile: `${appSettings.countryCode}${formData.mobile}`,
            email: formData.email,
            password: formData.password,
        });
    };

    const renderInput = (label: string, name: keyof typeof formData, type: string = 'text', required: boolean = false) => (
        <div>
            <label htmlFor={name} className="block text-sm font-medium text-gray-300 mb-1">{label}{required && <span className="text-brand-accent">*</span>}</label>
            <input 
                type={type} 
                id={name} 
                name={name} 
                value={formData[name]} 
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
                    <h2 className="text-2xl font-bold text-white">Add Application Administrator</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6 max-h-[70vh] overflow-y-auto space-y-4">
                        {renderInput('Admin Name', 'name', 'text', true)}
                        {renderInput('Admin Login ID', 'loginid', 'text', true)}
                        <div>
                            <label htmlFor="mobile" className="block text-sm font-medium text-gray-300 mb-1">Admin Mobile No.<span className="text-brand-accent">*</span></label>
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
                        {renderInput('Admin Email ID', 'email', 'email', true)}
                        <div className="pt-2">
                            {renderInput('Password', 'password', 'password', true)}
                        </div>
                        {renderInput('Confirm Password', 'confirmPassword', 'password', true)}
                    </div>

                    <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                        <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">Cancel</button>
                        <button type="submit" className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg transition-colors">Save Administrator</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default AppAdminFormModal;