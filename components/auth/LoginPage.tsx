import React, { useState } from 'react';
import { ICONS } from '../../constants';

interface LoginPageProps {
    onLogin: (loginId: string, password_raw: string) => Promise<string | null>;
}

const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
    const [loginId, setLoginId] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setIsLoading(true);

        const loginError = await onLogin(loginId, password);
        
        if (loginError) {
            setError(loginError);
            setIsLoading(false);
        }
        // If login is successful, the parent App component will take over rendering.
    };

    return (
        <div className="theme-dark flex min-h-screen items-center justify-center bg-dark-1 p-4">
            <div className="w-full max-w-md space-y-8 animate-fade-in">
                <div className="text-center">
                    <div className="flex justify-center items-center gap-4 mb-4">
                        <span className="text-brand-primary text-5xl">{ICONS.weight}</span>
                        <h1 className="text-5xl font-bold text-light-1">
                            GymForce <span className="text-brand-primary">One</span>
                        </h1>
                    </div>
                    <p className="text-light-2">The complete solution for gym management.</p>
                </div>
                
                <form 
                    className="space-y-6 bg-dark-2 p-8 rounded-2xl shadow-2xl border border-dark-3"
                    onSubmit={handleSubmit}
                >
                    <div className="space-y-4">
                        <div>
                            <label htmlFor="loginId" className="block text-sm font-medium text-light-2 mb-1">
                                Login ID
                            </label>
                            <input
                                id="loginId"
                                name="loginId"
                                type="text"
                                autoComplete="username"
                                required
                                value={loginId}
                                onChange={(e) => setLoginId(e.target.value)}
                                className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 focus:ring-2 focus:ring-brand-primary focus:outline-none transition"
                                placeholder="e.g., sudhirtiwari"
                            />
                        </div>

                        <div className="relative">
                            <label htmlFor="password_raw" className="block text-sm font-medium text-light-2 mb-1">
                                Password
                            </label>
                            <input
                                id="password_raw"
                                name="password_raw"
                                type={showPassword ? 'text' : 'password'}
                                autoComplete="current-password"
                                required
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-dark-3 border border-dark-1 text-white rounded-lg px-3 py-2 pr-10 focus:ring-2 focus:ring-brand-primary focus:outline-none transition"
                                placeholder="••••••••"
                            />
                             <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute inset-y-0 right-0 top-6 flex items-center pr-3 text-gray-400 hover:text-white"
                                aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                                {showPassword ? (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m-5.411-4.132a3 3 0 00-4.243-4.243" /></svg>
                                ) : (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.543 7-1.274 4.057-5.064 7-9.543 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                                )}
                            </button>
                        </div>
                    </div>
                    
                    {error && (
                        <div className="bg-red-500/20 border border-red-500/30 text-red-300 text-sm p-3 rounded-lg animate-fade-in">
                            {error}
                        </div>
                    )}

                    <div>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="group relative w-full flex justify-center py-3 px-4 border border-transparent text-sm font-bold rounded-lg text-dark-1 bg-brand-primary hover:bg-opacity-90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-brand-secondary focus:ring-offset-dark-2 transition-all duration-300 disabled:bg-dark-3 disabled:cursor-not-allowed"
                        >
                            {isLoading ? (
                                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                            ) : (
                                'Sign In'
                            )}
                        </button>
                    </div>
                </form>

                 <div className="text-center text-sm text-gray-400">
                    Developed by <span className="font-bold text-brand-secondary">Macscon</span>
                </div>
            </div>
        </div>
    );
};

export default LoginPage;