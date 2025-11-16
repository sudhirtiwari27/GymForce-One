import React, { useState, useEffect, useMemo } from 'react';
import { ICONS, NAVIGATION_LINKS } from '../../constants';
import { Role } from '../../types';

/**
 * Props for the Sidebar component.
 */
interface SidebarProps {
    activeRole: Role; // The current user role to determine which links to show.
    isSidebarOpen: boolean; // Controls the visibility of the sidebar on mobile.
    setSidebarOpen: (isOpen: boolean) => void; // Function to toggle the sidebar's visibility.
    currentPage: string; // The name of the currently active page.
    onNavigate: (page: string) => void; // Callback function to handle navigation.
    activeGymName: string; // The name of the currently active gym (not used here but could be).
}

/**
 * A reusable NavLink component for individual sidebar items.
 */
const NavLink: React.FC<{ item: any, isActive: boolean, onClick: () => void, isSubmenuOpen: boolean }> = ({ item, isActive, onClick, isSubmenuOpen }) => {
    const baseClasses = "flex items-center w-full text-left p-3 my-1 rounded-lg transition-colors duration-200";
    const activeClasses = "bg-brand-primary text-white font-semibold";
    const inactiveClasses = "text-light-2 hover:bg-dark-3 hover:text-light-1";
    
    return (
        <button onClick={onClick} className={`${baseClasses} ${isActive ? activeClasses : inactiveClasses}`}>
            <span className="mr-3">{item.icon}</span>
            <span className="flex-1">{item.name}</span>
            {/* Show a chevron icon if the item has sub-items */}
            {item.subItems && (
                <span className={`transform transition-transform duration-300 ${isSubmenuOpen ? 'rotate-180' : ''}`}>
                    {ICONS.chevronDown}
                </span>
            )}
        </button>
    );
};

/**
 * A component to render the collapsible sub-menu for a navigation link.
 */
const SubMenu: React.FC<{ items: string[], onNavigate: (page: string) => void, currentPage: string }> = ({ items, onNavigate, currentPage }) => (
    <div className="pl-8 pr-2 py-1 space-y-1 animate-fade-in">
        {items.map(subItem => (
            <button 
                onClick={() => onNavigate(subItem)} 
                key={subItem} 
                className={`block w-full text-left text-sm py-2 px-3 rounded-md transition-colors duration-200 ${currentPage === subItem ? 'text-light-1 bg-dark-3 font-semibold' : 'text-light-2 hover:text-light-1 hover:bg-dark-3'}`}
            >
                {subItem}
            </button>
        ))}
    </div>
);

/**
 * The main sidebar component that provides navigation for the application.
 * Its content is dynamically filtered based on the active user role.
 */
const Sidebar: React.FC<SidebarProps> = ({ activeRole, isSidebarOpen, setSidebarOpen, currentPage, onNavigate, activeGymName }) => {
    // State to track which submenu (if any) is currently open.
    const [openSubmenu, setOpenSubmenu] = useState('');
    
    const getHeaderTitle = () => {
        return <>GymForce <span className="text-brand-primary">One</span></>;
    }

    /**
     * Memoized calculation to determine which navigation links are visible
     * based on the current `activeRole`.
     */
    const visibleLinks = useMemo(() => {
        if (activeRole === Role.AppAdmin) {
            // App Admins have a very limited, specific set of navigation links.
            const dataManagementLink = NAVIGATION_LINKS.find(link => link.name === 'Data Management');
            // FIX: Explicitly type the 'links' array to ensure a consistent shape with an optional 'subItems' property.
            const links: { name: string; icon: React.ReactNode; subItems?: string[] }[] = [
                { name: 'Home', icon: ICONS.home },
                { name: 'User Management', icon: ICONS.settings },
            ];
            if (dataManagementLink) {
                links.push(dataManagementLink);
            }
            return links;
        }
        if (activeRole === Role.Admin) {
            // Gym Admins see all standard navigation links.
            return NAVIGATION_LINKS;
        }
        if (activeRole === Role.Employee) {
            // Employees see a restricted set of pages.
            const employeePages = new Set(['Home', 'Members', 'Attendance', 'Health Progress', 'Visitors', 'Services']);
            const employeeAllowedSubPages = new Set(['Member list']); // Employee can ONLY see 'Member list' under Members.

            return NAVIGATION_LINKS
                .filter(link => employeePages.has(link.name))
                .map(link => {
                    // Special filtering for the 'Members' link to only show allowed sub-items.
                    if (link.name === 'Members' && link.subItems) {
                        return {
                            ...link,
                            subItems: link.subItems.filter(subItem => employeeAllowedSubPages.has(subItem))
                        };
                    }
                    return link;
                });
        }
        if (activeRole === Role.Member) {
            // Members see the most restricted set of pages.
            const memberPages = new Set(['Home', 'Attendance', 'Health Progress', 'Payments', 'Services']);
            return NAVIGATION_LINKS.filter(link => memberPages.has(link.name));
        }
        return [];
    }, [activeRole]);

    /**
     * Effect to automatically open the correct submenu if the current page is a sub-item.
     * This ensures the navigation state is correct on page load or role change.
     */
    useEffect(() => {
        const parent = visibleLinks.find(link => link.subItems?.includes(currentPage));
        if (parent) {
            setOpenSubmenu(parent.name);
        }
    }, [currentPage, visibleLinks]);

    /**
     * Handles clicks on a main navigation link.
     * - If the link has sub-items, it toggles the submenu.
     * - If it's a direct link, it navigates to the page and closes the sidebar on mobile.
     */
    const handleLinkClick = (name: string) => {
        const link = visibleLinks.find(i => i.name === name);
        
        if (link?.subItems) {
            setOpenSubmenu(openSubmenu === name ? '' : name);
        } else {
            onNavigate(name);
            setOpenSubmenu('');
            // Auto-close sidebar on navigation on smaller screens.
            if (window.innerWidth < 768) { 
                setSidebarOpen(false);
            }
        }
    };
    
    /**
     * Handles clicks on a sub-item link.
     */
    const handleSubItemClick = (name: string) => {
        onNavigate(name);
        if (window.innerWidth < 768) {
            setSidebarOpen(false);
        }
    }

    /**
     * Checks if a parent navigation item should be highlighted as active because
     * one of its children is the current page.
     */
    const isParentActive = (item: any) => {
        return item.subItems && item.subItems.includes(currentPage);
    }

    return (
        <>
            {/* Overlay for mobile view, closes sidebar when clicked. */}
            <div 
                className={`fixed inset-0 bg-black bg-opacity-50 z-20 transition-opacity md:hidden ${isSidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
                onClick={() => setSidebarOpen(false)}
            ></div>

            {/* Sidebar container with slide-in/out animation for mobile. */}
            <aside className={`fixed md:relative z-30 md:z-auto w-64 bg-dark-2 h-full flex-shrink-0 flex flex-col transition-transform transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
                <div className="flex items-center justify-center h-20 border-b border-dark-3 flex-shrink-0">
                    <span className="text-brand-primary">{ICONS.weight}</span>
                    <h1 className="text-2xl font-bold text-light-1 tracking-wider ml-3">
                        {getHeaderTitle()}
                    </h1>
                </div>
                <nav className="flex-1 px-3 py-4 overflow-y-auto">
                    <ul>
                        {visibleLinks.map(item => (
                            <li key={item.name}>
                                <NavLink 
                                    item={item} 
                                    isActive={currentPage === item.name || isParentActive(item)} 
                                    onClick={() => handleLinkClick(item.name)}
                                    isSubmenuOpen={openSubmenu === item.name}
                                />
                                {item.subItems && openSubmenu === item.name && (
                                    <SubMenu items={item.subItems} onNavigate={handleSubItemClick} currentPage={currentPage} />
                                )}
                            </li>
                        ))}
                    </ul>
                </nav>
                 <div className="p-4 mt-auto text-center text-xs text-gray-500">
                    Developed by Macscon
                </div>
            </aside>
        </>
    );
};

export default Sidebar;