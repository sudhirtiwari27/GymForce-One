import React from 'react';

interface PaginationProps {
    totalItems: number;
    itemsPerPage: number;
    currentPage: number;
    onPageChange: (page: number) => void;
}

const Pagination: React.FC<PaginationProps> = ({ totalItems, itemsPerPage, currentPage, onPageChange }) => {
    const totalPages = Math.ceil(totalItems / itemsPerPage);

    if (totalPages <= 1) {
        return null; // Don't render pagination if there's only one page
    }

    const handlePrevious = () => {
        if (currentPage > 1) {
            onPageChange(currentPage - 1);
        }
    };

    const handleNext = () => {
        if (currentPage < totalPages) {
            onPageChange(currentPage + 1);
        }
    };

    const startItem = (currentPage - 1) * itemsPerPage + 1;
    const endItem = Math.min(currentPage * itemsPerPage, totalItems);

    return (
        <div className="flex items-center justify-between border-t border-dark-3 bg-dark-2 px-4 py-3 sm:px-6 rounded-b-2xl -mx-6 -mb-6 mt-4">
            <div className="flex-1 flex justify-between sm:hidden">
                <button
                    onClick={handlePrevious}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-4 py-2 border border-dark-3 text-sm font-medium rounded-md text-light-2 bg-dark-1 hover:bg-dark-3 disabled:opacity-50"
                >
                    Previous
                </button>
                <button
                    onClick={handleNext}
                    disabled={currentPage === totalPages}
                    className="ml-3 relative inline-flex items-center px-4 py-2 border border-dark-3 text-sm font-medium rounded-md text-light-2 bg-dark-1 hover:bg-dark-3 disabled:opacity-50"
                >
                    Next
                </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
                <div>
                    <p className="text-sm text-light-2">
                        Showing <span className="font-medium text-light-1">{startItem}</span> to <span className="font-medium text-light-1">{endItem}</span> of{' '}
                        <span className="font-medium text-light-1">{totalItems}</span> results
                    </p>
                </div>
                <div>
                    <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px" aria-label="Pagination">
                        <button
                            onClick={handlePrevious}
                            disabled={currentPage === 1}
                            className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-dark-3 bg-dark-1 text-sm font-medium text-light-2 hover:bg-dark-3 disabled:opacity-50"
                        >
                            <span className="sr-only">Previous</span>
                            &lt;
                        </button>
                        <span className="relative inline-flex items-center px-4 py-2 border border-dark-3 bg-dark-1 text-sm font-medium text-brand-primary">
                            Page {currentPage} of {totalPages}
                        </span>
                        <button
                            onClick={handleNext}
                            disabled={currentPage === totalPages}
                            className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-dark-3 bg-dark-1 text-sm font-medium text-light-2 hover:bg-dark-3 disabled:opacity-50"
                        >
                            <span className="sr-only">Next</span>
                            &gt;
                        </button>
                    </nav>
                </div>
            </div>
        </div>
    );
};

export default Pagination;