import { Currency } from '../types';

/**
 * Formats a number as a currency string according to application settings.
 * Uses the Intl.NumberFormat API for locale-aware formatting.
 * @param {number} value The number to format.
 * @param {Currency} currency The currency code (e.g., 'INR', 'USD').
 * @param {'standard' | 'compact'} [notation='standard'] Optional formatting style ('compact' for "1.5K", 'standard' for full value).
 * @returns {string} The formatted currency string.
 */
export const formatCurrency = (
    value: number, 
    currency: Currency,
    notation: 'standard' | 'compact' = 'standard'
): string => {
    // Define options for the number formatter.
    const options: Intl.NumberFormatOptions = {
        style: 'currency',
        currency: currency,
        notation: notation,
    };
    
    // Adjust fraction digits based on notation style for cleaner display.
    if (notation === 'standard') {
        options.minimumFractionDigits = 0; // Don't show .00 for whole numbers.
        options.maximumFractionDigits = 2; // Allow up to 2 decimal places if they exist.
    } else { // 'compact' notation (e.g., 1.5K, 1M)
        options.minimumFractionDigits = 0;
        options.maximumFractionDigits = 1; // Show at most one decimal (e.g., 1.5K, not 1.53K).
    }

    // Use a locale that matches the currency for correct formatting (e.g., comma placement for INR).
    // 'en-IN' is used for INR to get the Indian numbering system (lakhs, crores), though standard grouping is often preferred.
    // For this app, 'en-IN' provides the correct comma placement (e.g., ₹1,00,000).
    const locale = currency === Currency.INR ? 'en-IN' : 'en-US';

    // Create and use the formatter.
    return new Intl.NumberFormat(locale, options).format(value);
};