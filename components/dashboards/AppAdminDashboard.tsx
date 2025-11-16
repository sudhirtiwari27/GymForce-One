import React, { useState } from 'react';
import Card from '../ui/Card';
import { ICONS } from '../../constants';
import { Employee, Gym, AppSettings, Member, User, Role } from '../../types';
import GymFormModal from '../appadmin/GymFormModal';

interface AppAdminDashboardProps {
    gyms: Gym[];
    setGyms: React.Dispatch<React.SetStateAction<Gym[]>>;
    employees: Employee[];
    setEmployees: React.Dispatch<React.SetStateAction<Employee[]>>;
    users: User[];
    setUsers: React.Dispatch<React.SetStateAction<User[]>>;
    members: Member[];
    onViewUsers: (gymId: string, role: 'Member' | 'Employee') => void;
    appSettings: AppSettings;
    onDeleteGym: (gymId: string) => void;
    onSaveGym: (gymData: Omit<Gym, 'id'> | Gym) => Promise<void>;
}

const AppAdminDashboard: React.FC<AppAdminDashboardProps> = ({ gyms, setGyms, employees, setEmployees, members, onViewUsers, appSettings, users, setUsers, onDeleteGym, onSaveGym }) => {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedGym, setSelectedGym] = useState<Gym | null>(null);

    const handleAddGym = () => {
        setSelectedGym(null);
        setIsModalOpen(true);
    };

    const handleEditGym = (gym: Gym) => {
        setSelectedGym(gym);
        setIsModalOpen(true);
    };

    const handleSaveGym = async (gymData: Omit<Gym, 'id'> | Gym) => {
        try {
            await onSaveGym(gymData);
            setIsModalOpen(false);
        } catch (error) {
            console.error("Failed to save gym from dashboard:", error);
            // The error toast is handled in App.tsx, so we don't need another one here.
            // The modal will remain open on failure.
        }
    };

    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">Application Administrator Dashboard</h2>
                <button
                    onClick={handleAddGym}
                    className="bg-brand-primary text-dark-1 hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center justify-center sm:w-auto w-full"
                >
                    {ICONS.plus}
                    <span className="ml-2">Create New Gym</span>
                </button>
            </div>

            <Card title="Registered Gyms" icon={ICONS.briefcase}>
                <div className="mt-4 -mx-6 -mb-6 overflow-x-auto">
                    <table className="min-w-full">
                        <thead className="bg-dark-3">
                            <tr>
                                <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-white sm:pl-6">Gym Name</th>
                                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-white">Admin Name</th>
                                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-white">Admin Contact</th>
                                <th scope="col" className="px-3 py-3.5 text-center text-sm font-semibold text-white">Members</th>
                                <th scope="col" className="px-3 py-3.5 text-center text-sm font-semibold text-white">Employees</th>
                                <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-white">Creation Date</th>
                                <th scope="col" className="relative py-3.5 pl-3 pr-4 sm:pr-6"><span className="sr-only">Actions</span></th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-dark-3">
                            {gyms.map((gym) => {
                                const membersCount = members.filter(m => m.gymId === gym.id).length;
                                const employeesCount = employees.filter(e => e.gymId === gym.id).length;
                                return (
                                <tr key={gym.id}>
                                    <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm sm:pl-6 font-medium text-white">{gym.name}</td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300">{gym.adminName}</td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300">
                                        <div>{gym.adminMobile}</div>
                                        <div className="text-xs text-gray-400">{gym.adminEmail}</div>
                                    </td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300 text-center">
                                        <button onClick={() => onViewUsers(gym.id, 'Member')} className="hover:text-brand-primary hover:underline font-semibold">
                                            {membersCount}
                                        </button>
                                    </td>
                                     <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300 text-center">
                                        <button onClick={() => onViewUsers(gym.id, 'Employee')} className="hover:text-brand-primary hover:underline font-semibold">
                                            {employeesCount}
                                        </button>
                                    </td>
                                    <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-300">{gym.creationDate}</td>
                                    <td className="whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm font-medium sm:pr-6 space-x-3">
                                        <button onClick={() => handleEditGym(gym)} className="text-brand-secondary hover:text-brand-primary p-1">{ICONS.edit}</button>
                                        <button onClick={() => onDeleteGym(gym.id)} className="text-gray-400 hover:text-brand-accent p-1">{ICONS.trash}</button>
                                    </td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                    {gyms.length === 0 && (
                        <div className="text-center py-10">
                            <p className="text-gray-400">No gyms have been created yet. Click 'Create New Gym' to get started.</p>
                        </div>
                    )}
                </div>
            </Card>

            <GymFormModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onSave={handleSaveGym}
                gym={selectedGym}
                appSettings={appSettings}
            />
        </div>
    );
};

export default AppAdminDashboard;