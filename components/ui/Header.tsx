import React from 'react';
import { Role, Gym } from '../../types';
import { ICONS } from '../../constants';

/**
 * Props for the Header component.
 */
interface HeaderProps {
  activeRole: Role; // The current user role
  setActiveRole: (role: Role) => void;
  toggleSidebar: () => void; // Function to open/close the sidebar on mobile
  onOpenSettings: () => void; // Function to open the global settings modal
  activeGymName: string; // The name of the currently selected gym
  gyms: Gym[]; // List of all gyms for the dropdown
  activeGymId: string | null; // The ID of the currently selected gym
  setActiveGymId: (id: string) => void; // Function to change the active gym
  userName?: string | null;
}

/**
 * The application's main header component.
 * It displays the application/gym title, role selection buttons, a settings button,
 * and a gym selector for administrators. It adapts for mobile and desktop views.
 */
const Header: React.FC<HeaderProps> = ({ activeRole, setActiveRole, toggleSidebar, onOpenSettings, activeGymName, gyms, activeGymId, setActiveGymId, userName }) => {
  
  /**
   * Dynamically generates the header title.
   * - Shows "GymForce One" for the App Administrator.
   * - Shows the specific gym's name for other roles, with the last word highlighted.
   * @returns A React fragment containing the formatted title.
   */
  const getHeaderTitle = () => {
    if (activeRole === Role.AppAdmin) {
      return <>GymForce <span className="text-brand-primary">One</span></>
    }
     const nameParts = activeGymName.split(' ');
     const primaryName = nameParts.slice(0, -1).join(' ');
     const secondaryName = nameParts.slice(-1)[0];
     return <>{primaryName} <span className="text-brand-primary">{secondaryName}</span></>;
  }

  return (
    <header className="bg-dark-2 shadow-lg sticky top-0 z-10 flex-shrink-0">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left side of the header */}
          <div className="flex items-center space-x-3">
             {/* Hamburger menu button for mobile */}
             <button
              onClick={toggleSidebar}
              className="md:hidden text-gray-300 hover:text-white focus:outline-none"
              aria-label="Open sidebar"
            >
              {ICONS.menu}
            </button>
            {/* Desktop title and gym selector */}
            <div className="hidden md:flex items-center space-x-4">
                <span className="text-brand-primary">
                {ICONS.weight}
                </span>
                <h1 className="text-2xl font-bold text-light-1 tracking-wider">
                  {getHeaderTitle()}
                </h1>
                {/* Gym selector dropdown, only visible for Admins with more than one gym */}
                {activeRole === Role.Admin && gyms.length > 1 && (
                    <div className="relative">
                        <select
                            value={activeGymId || ''}
                            onChange={(e) => setActiveGymId(e.target.value)}
                            className="bg-dark-3 border border-dark-1 text-white rounded-lg pl-3 pr-8 py-1 text-sm appearance-none focus:ring-2 focus:ring-brand-primary focus:outline-none cursor-pointer"
                            aria-label="Select a gym"
                        >
                            {gyms.map(gym => (
                                <option key={gym.id} value={gym.id}>
                                    {gym.name}
                                </option>
                            ))}
                        </select>
                        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-gray-400">
                            {ICONS.chevronDown}
                        </div>
                    </div>
                )}
            </div>
          </div>
          {/* Mobile title (abbreviated) */}
          <div className="md:hidden flex items-center">
             <span className="text-brand-primary">
                {ICONS.weight}
              </span>
             <h1 className="text-xl font-bold text-light-1 tracking-wider ml-2">
              GF<span className="text-brand-primary">O</span>
            </h1>
          </div>
          {/* Right side of the header */}
          <div className="flex items-center">
             <div className="hidden md:flex items-center space-x-3">
              <span className="text-sm text-light-2">Viewing as: <span className="font-semibold text-light-1">{userName}</span></span>
            </div>
            {/* Settings button */}
            <button
              onClick={onOpenSettings}
              className="ml-2 md:ml-4 p-2 rounded-full text-gray-300 bg-dark-1 hover:bg-dark-3 hover:text-white focus:outline-none focus:ring-2 focus:ring-brand-primary focus:ring-offset-2 focus:ring-offset-dark-2 transition-colors"
              aria-label="Open settings"
            >
              {ICONS.settings}
            </button>
          </div>
        </div>
        {/* Mobile-only Gym Selector and User Name */}
        <div className="md:hidden pb-2 space-y-2">
            {activeRole === Role.Admin && gyms.length > 1 && (
                <div className="relative px-2">
                    <select
                        value={activeGymId || ''}
                        onChange={(e) => setActiveGymId(e.target.value)}
                        className="w-full bg-dark-1 border border-dark-3 text-white rounded-full pl-4 pr-8 py-2 text-sm appearance-none focus:ring-2 focus:ring-brand-primary focus:outline-none text-center"
                        aria-label="Select a gym"
                    >
                        {gyms.map(gym => (
                            <option key={gym.id} value={gym.id}>
                                {gym.name}
                            </option>
                        ))}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-400">
                        {ICONS.chevronDown}
                    </div>
                </div>
            )}
            <div className="flex justify-center items-center px-4">
              <span className="text-sm text-light-2">Viewing as: <span className="font-semibold text-light-1">{userName}</span></span>
            </div>
        </div>
      </div>
      {/* Role Switcher Tabs */}
      <div className="border-t border-dark-3 bg-dark-2/50">
        <div className="container mx-auto px-2 sm:px-6 lg:px-8">
            <div className="flex items-center justify-center space-x-1 p-1" role="tablist" aria-label="User Roles">
              {Object.values(Role).map(role => (
                <button
                  key={role}
                  onClick={() => setActiveRole(role)}
                  role="tab"
                  aria-selected={activeRole === role}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-semibold rounded-md transition-colors w-full text-center ${
                    activeRole === role
                      ? 'bg-brand-primary text-dark-1 shadow-md'
                      : 'text-light-2 hover:bg-dark-3 hover:text-light-1'
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
