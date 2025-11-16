import React, { useState, useEffect } from 'react';
import { HealthRecord, Member, Role } from '../../types';

interface HealthRecordModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (record: HealthRecord) => void;
    record: HealthRecord | null;
    members: Member[];
    activeRole: Role;
    loggedInMemberId?: string;
    activeGymId?: string;
}

const emptyRecord: Omit<HealthRecord, 'id' | 'memberName'> = {
    memberId: '',
    captureDate: new Date().toISOString().split('T')[0],
    weight: 0,
    bmi: 0,
    bodyFatPercentage: undefined,
    musclePercentage: undefined,
    photoUrl: undefined,
    remarks: '',
    comments: '',
};

const HealthRecordModal: React.FC<HealthRecordModalProps> = ({ isOpen, onClose, onSave, record, members, activeRole, loggedInMemberId, activeGymId }) => {
    const [formData, setFormData] = useState(emptyRecord);
    const [photoPreview, setPhotoPreview] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen) {
            if (record) {
                setFormData(record);
                setPhotoPreview(record.photoUrl || null);
            } else {
                 if (activeRole === Role.Member && loggedInMemberId) {
                    setFormData({ ...emptyRecord, memberId: loggedInMemberId });
                } else {
                    setFormData(emptyRecord);
                }
                setPhotoPreview(null);
            }
        }
    }, [record, isOpen, activeRole, loggedInMemberId]);

    if (!isOpen) return null;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        const isNumeric = ['weight', 'bmi', 'bodyFatPercentage', 'musclePercentage'].includes(name);
        setFormData(prev => ({ ...prev, [name]: isNumeric ? parseFloat(value) || 0 : value }));
    };
    
    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const previewUrl = URL.createObjectURL(file);
            setPhotoPreview(previewUrl);
            // In a real app, you'd upload the file and get a URL.
            // For this mock, we'll just use the preview URL or a placeholder on save.
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.memberId) {
            alert('Please select a member.');
            return;
        }
        const memberName = members.find(m => m.id === formData.memberId)?.name || '';
        onSave({
            ...formData,
            id: record ? record.id : '',
            memberName,
            photoUrl: photoPreview || 'https://placehold.co/400x400/cccccc/111827?text=No+Image',
            gymId: record?.gymId || activeGymId,
        });
    };

    const renderInput = (label: string, name: keyof typeof formData, type: string, required: boolean = false, step?: string) => (
        <div>
            <label htmlFor={String(name)} className="block text-sm font-medium text-gray-300 mb-1">{label}{required && <span className="text-brand-accent">*</span>}</label>
            <input 
                type={type} id={String(name)} name={String(name)} 
                value={formData[name] as any ?? ''} onChange={handleChange} required={required} step={step}
                className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none" 
            />
        </div>
    );
    
    const renderTextarea = (label: string, name: keyof typeof formData) => (
         <div className="md:col-span-2">
            <label htmlFor={String(name)} className="block text-sm font-medium text-gray-300 mb-1">{label}</label>
            <textarea id={String(name)} name={String(name)} value={formData[name] as string ?? ''} onChange={handleChange} rows={2} className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none"/>
        </div>
    );

    return (
        <div className="fixed inset-0 bg-black bg-opacity-60 z-40 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-dark-2 rounded-2xl shadow-2xl w-full max-w-2xl border border-dark-3 m-4 transform animate-slide-up" onClick={e => e.stopPropagation()}>
                <div className="flex justify-between items-center p-5 border-b border-dark-3">
                    <h2 className="text-2xl font-bold text-white">{record ? 'Edit Health Record' : 'Add New Health Record'}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors" aria-label="Close modal"><svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg></button>
                </div>
                
                <form onSubmit={handleSubmit}>
                    <div className="p-6 max-h-[70vh] overflow-y-auto">
                       <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4">
                           <div>
                               <label htmlFor="memberId" className="block text-sm font-medium text-gray-300 mb-1">Member <span className="text-brand-accent">*</span></label>
                               <select 
                                   id="memberId" 
                                   name="memberId" 
                                   value={formData.memberId} 
                                   onChange={handleChange} 
                                   required 
                                   disabled={activeRole === Role.Member}
                                   className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none disabled:bg-dark-1 disabled:text-gray-400"
                                >
                                   <option value="" disabled>-- Select Member --</option>
                                   {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                               </select>
                           </div>
                           {renderInput('Capture Date', 'captureDate', 'date', true)}
                           {renderInput('Weight (kg)', 'weight', 'number', true, '0.1')}
                           {renderInput('BMI', 'bmi', 'number', true, '0.1')}
                           {renderInput('Body Fat (%)', 'bodyFatPercentage', 'number', false, '0.1')}
                           {renderInput('Muscle Mass (%)', 'musclePercentage', 'number', false, '0.1')}
                           <div className="md:col-span-2">
                               <label className="block text-sm font-medium text-gray-300 mb-1">Selfie Photo</label>
                               <div className="flex items-center gap-4">
                                   <input type="file" id="photoUrl" name="photoUrl" onChange={handlePhotoChange} accept="image/*" className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-brand-secondary file:text-white hover:file:bg-opacity-90"/>
                                   {photoPreview && <img src={photoPreview} alt="Preview" className="h-16 w-16 rounded-lg object-cover"/>}
                               </div>
                           </div>
                           {renderTextarea('Remarks', 'remarks')}
                           {renderTextarea('Comments', 'comments')}
                       </div>
                    </div>

                    <div className="flex justify-end items-center p-5 bg-dark-1/50 border-t border-dark-3 rounded-b-2xl">
                        <button type="button" onClick={onClose} className="text-gray-300 bg-transparent hover:bg-dark-3 font-semibold py-2 px-5 rounded-lg mr-3 transition-colors">Cancel</button>
                        <button type="submit" className="text-dark-1 bg-brand-primary hover:bg-opacity-90 font-bold py-2 px-6 rounded-lg transition-colors">Save Record</button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default HealthRecordModal;