// FIX: Import React to make React namespace available for types.
import React, { useState, useEffect } from 'react';

/**
 * A custom React hook that persists state to `localStorage`.
 * It behaves like `useState`, but it automatically saves the state to `localStorage`
 * whenever it changes and retrieves it on initial render.
 * @template T The type of the state.
 * @param {string} key The key to use for storing the value in `localStorage`.
 * @param {T} initialValue The initial value to use if no value is found in `localStorage`.
 * @returns {[T, React.Dispatch<React.SetStateAction<T>>]} A stateful value and a function to update it.
 */
function usePersistentState<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
    const [state, setState] = useState<T>(() => {
        try {
            // Attempt to retrieve the stored value from localStorage on initial render.
            const storedValue = window.localStorage.getItem(key);
            // If a value is found, parse it from JSON. Otherwise, use the initial value.
            return storedValue ? JSON.parse(storedValue) : initialValue;
        } catch (error) {
            // If there's an error (e.g., parsing fails), log it and fall back to the initial value.
            console.error(`Error reading localStorage key "${key}":`, error);
            return initialValue;
        }
    });

    useEffect(() => {
        try {
            // Whenever the state changes, save it to localStorage as a JSON string.
            window.localStorage.setItem(key, JSON.stringify(state));
        } catch (error) {
            // If there's an error (e.g., storage is full), log it.
            console.error(`Error setting localStorage key "${key}":`, error);
        }
    }, [key, state]); // This effect runs whenever the key or the state value changes.

    return [state, setState];
}

export default usePersistentState;
