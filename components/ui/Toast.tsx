import React, { useEffect, useState } from 'react';

/**
 * Props for the Toast component.
 */
interface ToastProps {
    message: string; // The message to display in the toast.
    type: 'success' | 'error'; // The type of toast, which determines its color and icon.
    onClose: () => void; // Callback function to close the toast (typically by updating parent state).
}

/**
 * A map of icons for different toast types.
 */
const ICONS = {
    success: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ),
    error: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ),
};

/**
 * A self-dismissing notification component (toast) that appears at the bottom-right of the screen.
 * It handles its own visibility and fade-in/fade-out animations.
 */
const Toast: React.FC<ToastProps> = ({ message, type, onClose }) => {
    // State to control the visibility and animation of the toast.
    const [isVisible, setIsVisible] = useState(false);

    /**
     * Effect to manage the toast's lifecycle.
     * When the component mounts (or when its props change), it becomes visible.
     * A timer is set to automatically hide and then close the toast after a few seconds.
     */
    useEffect(() => {
        // Trigger the fade-in animation.
        setIsVisible(true);
        
        // Set a timer to automatically dismiss the toast.
        const timer = setTimeout(() => {
             // Trigger the fade-out animation.
             setIsVisible(false);
             // Wait for the fade-out animation to complete before calling the parent's onClose handler.
             setTimeout(onClose, 300);
        }, 4700); // 4.7 seconds visible + 0.3 seconds fade-out = 5 seconds total.
        
        // Cleanup function to clear the timer if the component unmounts prematurely.
        return () => clearTimeout(timer);
    }, [message, type, onClose]);


    // Base styling for the toast container.
    const baseClasses = "fixed bottom-5 right-5 z-50 flex items-center w-full max-w-xs p-4 rounded-xl shadow-lg transition-all duration-300 ease-in-out";
    
    // Type-specific styles for background color, text color, and border.
    const typeClasses = {
        success: 'bg-green-600/90 text-white border border-green-400',
        error: 'bg-red-600/90 text-white border border-red-400',
    };
    
    // Animation classes based on visibility state.
    const visibilityClasses = isVisible ? 'transform translate-y-0 opacity-100' : 'transform translate-y-8 opacity-0';

    return (
        <div 
            className={`${baseClasses} ${typeClasses[type]} ${visibilityClasses}`}
            role="alert"
        >
            {/* Icon */}
            <div className="flex-shrink-0">
                {ICONS[type]}
            </div>
            {/* Message */}
            <div className="ml-3 text-sm font-medium">
                {message}
            </div>
            {/* Close Button */}
            <button
                type="button"
                className="ml-auto -mx-1.5 -my-1.5 rounded-lg p-1.5 inline-flex h-8 w-8 text-white/70 hover:text-white hover:bg-white/20 focus:ring-2 focus:ring-white/50"
                onClick={onClose}
                aria-label="Close"
            >
                <span className="sr-only">Close</span>
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
            </button>
        </div>
    );
};

export default Toast;