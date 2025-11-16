/**
 * Checks if a string is a valid date in YYYY-MM-DD format and represents a real calendar date.
 * For example, it will return false for "2024-02-31".
 * @param {string} dateStr The date string to validate.
 * @returns {boolean} True if the date is valid, false otherwise.
 */
export const isValidDate = (dateStr: string): boolean => {
    // First, check for the strict YYYY-MM-DD format using a regular expression.
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return false;
    }

    // Parse the date parts into integers.
    const parts = dateStr.split("-");
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    const day = parseInt(parts[2], 10);

    // Check for plausible ranges of month and year.
    if (year < 1000 || year > 3000 || month === 0 || month > 12) {
        return false;
    }

    // Array of day counts for each month (non-leap year).
    const monthLength = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

    // Adjust for leap years: a year is a leap year if it is divisible by 4,
    // unless it is divisible by 100 but not by 400.
    if (year % 400 === 0 || (year % 100 !== 0 && year % 4 === 0)) {
        monthLength[1] = 29; // February has 29 days in a leap year.
    }

    // Check if the day is within the valid range for the given month.
    return day > 0 && day <= monthLength[month - 1];
};