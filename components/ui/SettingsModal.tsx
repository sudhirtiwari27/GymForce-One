import React, { useState, useEffect } from 'react';
import { PromotionSettings, AppSettings, Currency, Role, DeletableDataKey, Gym } from '../../types';
import DeleteDataConfirmationModal from './DeleteDataConfirmationModal';

interface SettingsModalProps {
    isOpen: boolean;
    onClose: () => void;
    promotionSettings: PromotionSettings;
    setPromotionSettings: (settings: PromotionSettings) => void;
    appSettings: AppSettings;
    setAppSettings: (settings: AppSettings) => void;
    activeRole: Role;
    onDeleteData: (keys: DeletableDataKey[]) => void;
    activeGym: Gym | undefined;
    gyms: Gym[];
    setGyms: (gyms: Gym[]) => void;
}

const THEMES = [
    { name: 'Dark', class: 'theme-dark' },
    { name: 'Daylight', class: 'theme-daylight' },
    { name: 'Synthwave', class: 'theme-synthwave' },
    { name: 'Forest', class: 'theme-forest' },
    { name: 'Ocean', class: 'theme-ocean' }
];

const TIMEZONES = [
    { value: 'UTC', label: 'Coordinated Universal Time (UTC)' },
    { value: 'Asia/Kolkata', label: 'India Standard Time (IST)' },
    { value: 'America/New_York', label: 'Eastern Time (US & Canada)' },
    { value: 'America/Chicago', label: 'Central Time (US & Canada)' },
    { value: 'America/Denver', label: 'Mountain Time (US & Canada)' },
    { value: 'America/Los_Angeles', label: 'Pacific Time (US & Canada)' },
    { value: 'Europe/London', label: 'London, Dublin (GMT)' },
    { value: 'Europe/Berlin', label: 'Berlin, Paris, Rome (CET)' },
    { value: 'Asia/Dubai', label: 'Dubai, Abu Dhabi (GST)' },
    { value: 'Asia/Tokyo', label: 'Tokyo, Seoul (JST)' },
    { value: 'Australia/Sydney', label: 'Sydney, Melbourne (AEST)' },
];

const THEME_PREVIEWS: { [key: string]: string[] } = {
    'Dark': ['#111827', '#00F5D4', '#FF2D9A'],
    'Daylight': ['#F8FAFC', '#0284c7', '#f43f5e'],
    'Synthwave': ['#1d1536', '#ff6eea', '#f9ff00'],
    'Forest': ['#1c2421', '#34d399', '#fbbf24'],
    'Ocean': ['#0f172a', '#22d3ee', '#f43f5e']
};

const CURRENCIES = {
    [Currency.INR]: 'Indian Rupee (INR)',
    [Currency.USD]: 'US Dollar (USD)',
    [Currency.EUR]: 'Euro (EUR)',
    [Currency.GBP]: 'British Pound (GBP)',
};

const SettingsModal: React.FC<SettingsModalProps> = ({ 
    isOpen, onClose, promotionSettings, setPromotionSettings, 
    appSettings, setAppSettings, activeRole, onDeleteData,
    activeGym, gyms, setGyms 
}) => {
    const [selectedThemeName, setSelectedThemeName] = useState('Dark');
    const [originalThemeName, setOriginalThemeName] = useState('Dark');
    const [promoSettings, setPromoSettings] = useState<PromotionSettings>(promotionSettings);
    const [currentAppSettings, setCurrentAppSettings] = useState<AppSettings>(appSettings);
    const [selectedTimezone, setSelectedTimezone] = useState('UTC');
    const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
    
    // Add state for dummy fields
    const [profileInfo, setProfileInfo] = useState({ email: 'dummy@example.com', mobile: '9876543210' });
    const [passwordFields, setPasswordFields] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });


    const applyTheme = (themeName: string) => {
        const themeClassName = `theme-${themeName.toLowerCase().replace(/\s+/g, '-')}`;
        document.body.classList.remove('theme-dark', 'theme-daylight', 'theme-synthwave', 'theme-forest', 'theme-ocean');
        document.body.classList.add(themeClassName);
    };

    useEffect(() => {
        if (isOpen) {
            setPromoSettings(promotionSettings);
            setCurrentAppSettings(appSettings);
            if (activeRole === Role.Admin && activeGym) {
                const currentTheme = activeGym.theme || 'Dark';
                setSelectedThemeName(currentTheme);
                setOriginalThemeName(currentTheme);
                setSelectedTimezone(activeGym.timezone || 'Asia/Kolkata');
            }
        }
    }, [isOpen, promotionSettings, appSettings, activeGym, activeRole]);
    
    if (!isOpen) return null;
    
    const handleThemeSelectionChange = (themeName: string) => {
        setSelectedThemeName(themeName);
        applyTheme(themeName); // Apply for instant preview
    };

    const handlePromoSettingsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setPromoSettings(prev => ({ ...prev, [name]: value }));
    };
    
    const handleAppSettingsChange = (e: React.ChangeEvent<HTMLSelectElement | HTMLInputElement>) => {
        const { name, value } = e.target;
        setCurrentAppSettings(prev => ({...prev, [name]: value }));
    }

    const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setProfileInfo(prev => ({...prev, [name]: value }));
    }

    const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setPasswordFields(prev => ({...prev, [name]: value }));
    }

    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();
        // Save real settings
        setPromotionSettings(promoSettings);
        setAppSettings(currentAppSettings);

        if (activeRole === Role.Admin && activeGym) {
            const updatedGyms = gyms.map(gym => 
                gym.id === activeGym.id 
                    ? { ...gym, theme: selectedThemeName, timezone: selectedTimezone } 
                    : gym
            );
            setGyms(updatedGyms);
        }

        // Handle dummy password change for demo effect
        if (passwordFields.newPassword && passwordFields.newPassword === passwordFields.confirmPassword) {
            alert('Password changed successfully (Demo)!');
            setPasswordFields({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } else if (passwordFields.newPassword && passwordFields.newPassword !== passwordFields.confirmPassword) {
            alert('New passwords do not match.');
            return; // Prevent modal from closing
        }


        onClose(); // Don't revert theme, App.tsx will re-apply the newly saved one
    };

    const handleCancel = () => {
        applyTheme(originalThemeName); // Revert to original theme on cancel
        onClose();
    };
    
    const handleConfirmDelete = (keys: DeletableDataKey[]) => {
        onDeleteData(keys);
        setIsDeleteConfirmOpen(false);
        onClose(); // Close both modals
    };

    return (
        <>
            <div 
                className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center animate-fade-in"
                onClick={handleCancel}
                aria-modal="true"
                role="dialog"
            >
                <div 
                    className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-2xl border border-dark-3 m-4 transform animate-slide-up"
                    onClick={(e) => e.stopPropagation()}
                >
                    <div className="flex justify-between items-center p-5 border-b border-dark-3">
                        <h2 className="text-2xl font-bold text-white">Settings</h2>
                        <button onClick={handleCancel} className="text-gray-400 hover:text-white transition-colors" aria-label="Close settings">
                            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </button>
                    </div>
                    
                    <form onSubmit={handleSave}>
                        <div className="p-6 space-y-8 max-h-[70vh] overflow-y-auto">
                            {/* Section: General Settings */}
                            <section aria-labelledby="general-settings-heading">
                                <h3 id="general-settings-heading" className="text-lg font-semibold text-brand-primary mb-4">General</h3>
                                <div className="space-y-4">
                                    <div>
                                        <label htmlFor="currency" className="block text-sm font-medium text-gray-300 mb-1">Display Currency</label>
                                        {activeRole === Role.Admin ? (
                                            <>
                                                <select id="currency" name="currency" value={currentAppSettings.currency} onChange={handleAppSettingsChange} className="w-full md:w-1/2 bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                                                    {Object.entries(CURRENCIES).map(([code, name]) => (
                                                        <option key={code} value={code}>{name}</option>
                                                    ))}
                                                </select>
                                                <p className="text-xs text-gray-400 mt-1">This currency will be used for all financial displays.</p>
                                            </>
                                        ) : (
                                            <>
                                                <div className="w-full md:w-1/2 bg-dark-1 border border-dark-3 text-gray-300 rounded-lg px-3 py-2">
                                                    {CURRENCIES[currentAppSettings.currency]}
                                                </div>
                                                <p className="text-xs text-gray-400 mt-1">The display currency is set by the administrator.</p>
                                            </>
                                        )}
                                    </div>
                                    <div>
                                        <label htmlFor="countryCode" className="block text-sm font-medium text-gray-300 mb-1">Default Country Code</label>
                                        <input type="text" id="countryCode" name="countryCode" value={currentAppSettings.countryCode} onChange={handleAppSettingsChange} className="w-full md:w-1/2 bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                                        <p className="text-xs text-gray-400 mt-1">e.g., +91 for India. This will be prefixed to new mobile numbers.</p>
                                    </div>
                                </div>
                            </section>

                            {/* Section: Country & Timezone (for Admin) */}
                            {activeRole === Role.Admin && (
                                <section aria-labelledby="timezone-settings-heading">
                                    <h3 id="timezone-settings-heading" className="text-lg font-semibold text-brand-primary mb-4">Country & Timezone</h3>
                                    <div>
                                        <label htmlFor="timezone" className="block text-sm font-medium text-gray-300 mb-1">Gym Timezone</label>
                                        <select id="timezone" name="timezone" value={selectedTimezone} onChange={(e) => setSelectedTimezone(e.target.value)} className="w-full md:w-1/2 bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none">
                                            {TIMEZONES.map(tz => (
                                                <option key={tz.value} value={tz.value}>{tz.label}</option>
                                            ))}
                                        </select>
                                        <p className="text-xs text-gray-400 mt-1">This sets the local time for the gym's dashboard clock.</p>
                                    </div>
                                </section>
                            )}

                            {/* Section: Promotion Settings */}
                            <section aria-labelledby="promotion-settings-heading">
                                <h3 id="promotion-settings-heading" className="text-lg font-semibold text-brand-primary mb-4">Promotion Settings</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label htmlFor="whatsappNumber" className="block text-sm font-medium text-gray-300 mb-1">WhatsApp Promotion Number</label>
                                        <input type="tel" id="whatsappNumber" name="whatsappNumber" value={promoSettings.whatsappNumber} onChange={handlePromoSettingsChange} placeholder="+91..." className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                                        <p className="text-xs text-gray-400 mt-1">This number will be used for sending WhatsApp promotions.</p>
                                    </div>
                                    <div>
                                        <label htmlFor="emailAddress" className="block text-sm font-medium text-gray-300 mb-1">Promotion "From" Email</label>
                                        <input type="email" id="emailAddress" name="emailAddress" value={promoSettings.emailAddress} onChange={handlePromoSettingsChange} placeholder="promotions@example.com" className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                                        <p className="text-xs text-gray-400 mt-1">This email address will be used for sending promotional emails.</p>
                                    </div>
                                </div>
                            </section>
                            
                            {/* Section: Profile Information */}
                            <section aria-labelledby="profile-info-heading">
                                <h3 id="profile-info-heading" className="text-lg font-semibold text-brand-primary mb-4">Profile Information</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <label htmlFor="email" className="block text-sm font-medium text-gray-300 mb-1">Email Address</label>
                                        <input type="email" id="email" name="email" value={profileInfo.email} onChange={handleProfileChange} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                                    </div>
                                    <div>
                                        <label htmlFor="mobile" className="block text-sm font-medium text-gray-300 mb-1">Mobile Number</label>
                                        <input type="tel" id="mobile" name="mobile" value={profileInfo.mobile} onChange={handleProfileChange} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                                    </div>
                                </div>
                            </section>
                            
                            {/* Section: Theme Selection */}
                             {activeRole === Role.Admin && (
                                <section aria-labelledby="theme-select-heading">
                                    <h3 id="theme-select-heading" className="text-lg font-semibold text-brand-primary mb-4">Gym Theme</h3>
                                    <fieldset>
                                        <legend className="sr-only">Choose a theme for this gym</legend>
                                        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                                            {THEMES.map(theme => (
                                                <label key={theme.name} className={`cursor-pointer border-2 rounded-lg p-4 text-center transition-all ${selectedThemeName === theme.name ? 'border-brand-primary ring-2 ring-brand-primary' : 'border-dark-3 hover:border-brand-secondary'}`}>
                                                    <input 
                                                        type="radio" 
                                                        name="theme" 
                                                        value={theme.name}
                                                        checked={selectedThemeName === theme.name}
                                                        onChange={() => handleThemeSelectionChange(theme.name)}
                                                        className="sr-only"
                                                    />
                                                    <span className="font-semibold text-white">{theme.name}</span>
                                                    <div className="flex justify-center space-x-2 mt-2">
                                                        {THEME_PREVIEWS[theme.name].map((color, index) => (
                                                            <span key={index} className="h-4 w-4 rounded-full border border-dark-3" style={{ backgroundColor: color }}></span>
                                                        ))}
                                                    </div>
                                                </label>
                                            ))}
                                        </div>
                                    </fieldset>
                                </section>
                             )}

                            {/* Section: Password Change */}
                            <section aria-labelledby="password-change-heading">
                                <h3 id="password-change-heading" className="text-lg font-semibold text-brand-primary mb-4">Change Password</h3>
                                <div className="space-y-4">
                                    <div>
                                        <label htmlFor="currentPassword"  className="block text-sm font-medium text-gray-300 mb-1">Current Password</label>
                                        <input type="password" id="currentPassword" name="currentPassword" value={passwordFields.currentPassword} onChange={handlePasswordChange} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                                    </div>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label htmlFor="newPassword"  className="block text-sm font-medium text-gray-300 mb-1">New Password</label>
                                            <input type="password" id="newPassword" name="newPassword" value={passwordFields.newPassword} onChange={handlePasswordChange} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                                        </div>
                                        <div>
                                            <label htmlFor="confirmPassword"  className="block text-sm font-medium text-gray-300 mb-1">Confirm New Password</label>
                                            <input type="password" id="confirmPassword" name="confirmPassword" value={passwordFields.confirmPassword} onChange={handlePasswordChange} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
                                        </div>
                                    </div>
                                </div>
                            </section>
                            
                            {/* Section: Danger Zone */}
                            {activeRole === Role.Admin && (
                                <section aria-labelledby="danger-zone-heading">
                                    <h3 id="danger-zone-heading" className="text-lg font-semibold text-red-500 mb-4">Danger Zone</h3>
                                    <div className="bg-dark-3/50 border border-red-500/30 p-4 rounded-lg">
                                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
                                            <div>
                                                <h4 className="font-semibold text-white">Delete All Application Data</h4>
                                                <p className="text-sm text-gray-400 mt-1">Permanently delete all selected data, including members, payments, and attendance. This action is irreversible.</p>
                                            </div>
                                            <button type="button" onClick={() => setIsDeleteConfirmOpen(true)} className="mt-3 sm:mt-0 sm:ml-4 flex-shrink-0 bg-red-600 text-white hover:bg-red-700 font-bold py-2 px-4 rounded-lg transition-colors">
                                                Delete Data...
                                            </button>
                                        </div>
                                    </div>
                                </section>
                            )}
                        </div>

                        <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                            <button type="button" onClick={handleCancel} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">
                                Cancel
                            </button>
                            <button type="submit" className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg transition-colors">
                                Save Changes
                            </button>
                        </div>
                    </form>
                </div>
            </div>
             <DeleteDataConfirmationModal 
                isOpen={isDeleteConfirmOpen}
                onClose={() => setIsDeleteConfirmOpen(false)}
                onConfirm={handleConfirmDelete}
            />
        </>
    );
};

export default SettingsModal;