import React, { useState } from 'react';
import Header from './Header';
import { Role, PromotionSettings, AppSettings, DeletableDataKey, Gym, User } from '../../types';
import Sidebar from './Sidebar';
import SettingsModal from './SettingsModal';

/**
 * Props for the main Layout component.
 */
interface LayoutProps {
  children: React.ReactNode; // The page content to be rendered
  activeRole: Role; // The currently active user role
  setActiveRole: (role: Role) => void; // Function to change the active role
  currentPage: string; // The name of the currently displayed page
  onNavigate: (page: string) => void; // Function to handle navigation
  promotionSettings: PromotionSettings; // Global settings for promotions
  setPromotionSettings: (settings: PromotionSettings) => void; // Function to update promotion settings
  appSettings: AppSettings; // Global application settings (currency, etc.)
  setAppSettings: (settings: AppSettings) => void; // Function to update app settings
  onDeleteData: (keys: DeletableDataKey[]) => void; // Function to handle bulk data deletion
  activeGymName: string; // The name of the currently selected gym
  gyms: Gym[]; // The list of all gyms
  activeGymId: string | null; // The ID of the currently selected gym
  setActiveGymId: (id: string) => void; // Function to change the active gym
  activeGym: Gym | undefined; // The full object of the active gym
  setGyms: (gyms: Gym[]) => void; // Function to update the list of gyms
  loggedInUser: User;
  currentUserName?: string | null;
}

/**
 * The main layout component for the application.
 * It wraps all page content and includes the Sidebar, Header, and the global SettingsModal.
 * It manages the open/closed state of the sidebar for mobile views.
 */
const Layout: React.FC<LayoutProps> = ({ 
    children, activeRole, setActiveRole, currentPage, onNavigate, 
    promotionSettings, setPromotionSettings, appSettings, setAppSettings, 
    onDeleteData, activeGymName, gyms, activeGymId, setActiveGymId,
    activeGym, setGyms, loggedInUser, currentUserName
}) => {
  // State to manage the visibility of the sidebar, primarily for mobile devices.
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  // State to manage the visibility of the global settings modal.
  const [isSettingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="flex h-screen bg-dark-1 text-light-1 font-sans overflow-hidden">
      {/* Sidebar Navigation */}
      <Sidebar 
        activeRole={activeRole}
        isSidebarOpen={isSidebarOpen} 
        setSidebarOpen={setSidebarOpen} 
        currentPage={currentPage}
        onNavigate={onNavigate}
        activeGymName={activeGymName}
      />
      
      {/* Main Content Area */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Header Bar */}
        <Header 
          activeRole={activeRole} 
          setActiveRole={setActiveRole}
          toggleSidebar={() => setSidebarOpen(!isSidebarOpen)}
          onOpenSettings={() => setSettingsOpen(true)}
          activeGymName={activeGymName}
          gyms={gyms}
          activeGymId={activeGymId}
          setActiveGymId={setActiveGymId}
          userName={currentUserName}
        />
        {/* Page Content: The children passed to the Layout are rendered here */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>

      {/* Global Settings Modal, rendered outside the main flow */}
      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setSettingsOpen(false)} 
        promotionSettings={promotionSettings}
        setPromotionSettings={setPromotionSettings}
        appSettings={appSettings}
        setAppSettings={setAppSettings}
        activeRole={activeRole}
        onDeleteData={onDeleteData}
        activeGym={activeGym}
        gyms={gyms}
        setGyms={setGyms}
        />
    </div>
  );
};

export default Layout;
