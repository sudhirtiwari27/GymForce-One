import React from 'react';
import { ICONS } from '../../constants';
import Card from './Card';

/**
 * Props for the GenericPage component.
 */
interface GenericPageProps {
    pageTitle: string; // The title to display for the page.
    onNavigate: (page: string) => void; // Callback to handle navigation, typically back to Home.
    icon?: React.ReactNode; // Optional icon for the placeholder card.
}

/**
 * A generic placeholder component for pages that are not yet implemented.
 * It displays a "under construction" message and provides a button to return to the Home dashboard.
 */
const GenericPage: React.FC<GenericPageProps> = ({ pageTitle, onNavigate, icon }) => {
    return (
        <div className="space-y-8 animate-fade-in">
            <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <h2 className="text-2xl sm:text-3xl font-bold text-white">{pageTitle}</h2>
                <button
                    onClick={() => onNavigate('Home')}
                    className="bg-brand-secondary text-white hover:bg-opacity-90 font-bold py-2 px-4 rounded-lg transition-colors duration-300 flex items-center justify-center sm:w-auto w-full"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                    </svg>
                    <span>Go back to Home page</span>
                </button>
            </div>
            
            <Card title={`Welcome to ${pageTitle}`} icon={icon || ICONS.puzzle}>
                <div className="text-center py-10 px-6">
                    <div className="text-5xl text-brand-primary mb-4">
                        {icon || ICONS.puzzle}
                    </div>
                    <h3 className="text-2xl text-white mb-2">Content for {pageTitle}</h3>
                    <p className="text-gray-400 max-w-md mx-auto">This page is currently under construction. Please check back later for updates and new features!</p>
                </div>
            </Card>
        </div>
    );
};

export default GenericPage;