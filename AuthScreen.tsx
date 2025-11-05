import React, { useState } from 'react';
import { useAuth } from './contexts';
import { useData } from './contexts';
import { useToast } from './contexts';
import { GROUP_OPTIONS } from './utils';

export const AuthScreen = () => {
    const { setupPassword, login, fullReset } = useAuth();
    const { settings } = useData();
    const { addToast } = useToast();
    const [isFirstTime] = useState(!settings.password);
    const [password, setPassword] = useState('');
    const [groupName, setGroupName] = useState(GROUP_OPTIONS[0]);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [isResetModalOpen, setIsResetModalOpen] = useState(false);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        const success = await login(password);
        if (!success) {
            addToast("كلمة المرور غير صحيحة.", "error");
        }
    };

    const handleSetup = (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword.length < 4) {
            addToast("يجب أن تكون كلمة المرور 4 أحرف على الأقل.", "error");
            return;
        }
        if (newPassword !== confirmPassword) {
            addToast("كلمتا المرور غير متطابقتين.", "error");
            return;
        }
        setupPassword(newPassword, groupName);
    };

    const ConfirmResetModal = () => (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
            <div className="w-full max-w-md bg-white dark:bg-zinc-800 rounded-2xl shadow-xl p-6 text-center">
                <div className="w-12 h-12 rounded-full flex items-center justify-center text-xl mx-auto mb-4 bg-red-100 text-red-600"><i className="fas fa-bomb"></i></div>
                <h2 className="text-xl font-semibold mb-2">إعادة تعيين التطبيق</h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-300 mb-6">
                    بما أنك نسيت كلمة المرور، الطريقة الوحيدة للمتابعة هي <strong>مسح جميع البيانات</strong> والبدء من جديد.
                    <strong className="block mt-2 text-red-600 dark:text-red-400">لا يمكن التراجع عن هذا الإجراء!</strong>
                </p>
                <div className="flex items-center justify-center gap-3">
                    <button onClick={() => setIsResetModalOpen(false)} className="h-10 px-4 flex-1 bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 text-zinc-700 dark:text-zinc-200 font-semibold text-sm rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-600 transition-colors">إلغاء</button>
                    <button onClick={fullReset} className="h-10 px-4 flex-1 bg-red-600 hover:bg-red-700 text-white font-semibold text-sm rounded-lg shadow-lg shadow-red-500/30 transition-colors">نعم، مسح كل شيء</button>
                </div>
            </div>
        </div>
    );
    
    return (
         <>
            <div className="fixed inset-0 z-[100] flex items-center justify-center bg-zinc-100/50 dark:bg-zinc-900/50 backdrop-blur-md">
                <div className="w-full max-w-md mx-auto">
                    <div className="bg-white dark:bg-zinc-800 shadow-2xl rounded-2xl p-8 border border-zinc-200 dark:border-zinc-700">
                        <div className="text-center mb-6">
                            <h1 className="text-2xl font-bold text-primary-600">مكتب أمن الطرقات</h1>
                            <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">{isFirstTime ? 'إعداد أولي' : settings.groupName}</p>
                        </div>
                        <h2 className="text-lg font-semibold text-center text-zinc-800 dark:text-zinc-100 mb-2">
                            {isFirstTime ? 'تعيين كلمة المرور' : 'مرحباً بك'}
                        </h2>
                        <p className="text-sm text-center text-zinc-600 dark:text-zinc-300 mb-6">
                            {isFirstTime ? 'يرجى تعيين كلمة مرور جديدة للاستمرار.' : 'يرجى إدخال كلمة المرور للمتابعة.'}
                        </p>

                        {isFirstTime ? (
                            <form onSubmit={handleSetup} className="space-y-4">
                                <select value={groupName} onChange={(e) => setGroupName(e.target.value)} className="w-full px-4 py-3 text-sm rounded-lg border border-zinc-300 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-700" required>
                                    {GROUP_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                </select>
                                <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="أدخل كلمة مرور جديدة..." className="w-full px-4 py-3 text-sm rounded-lg border border-zinc-300 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-700" required />
                                <input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="تأكيد كلمة المرور..." className="w-full px-4 py-3 text-sm rounded-lg border border-zinc-300 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-700" required />
                                <button type="submit" className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-3 px-4 rounded-lg transition duration-200 shadow-lg shadow-primary-500/30">
                                    حفظ وبدء الاستخدام
                                </button>
                            </form>
                        ) : (
                            <form onSubmit={handleLogin} className="space-y-4">
                                <div className="relative">
                                    <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="أدخل كلمة المرور..." className="w-full px-4 py-3 text-sm rounded-lg border border-zinc-300 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-700 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition duration-200" required />
                                    <span onClick={() => setShowPassword(!showPassword)} className="absolute left-3 top-1/2 -translate-y-1/2 cursor-pointer text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">
                                        <i className={`fas ${showPassword ? 'fa-eye-slash' : 'fa-eye'}`}></i>
                                    </span>
                                </div>
                                <button type="submit" className="w-full bg-primary-600 hover:bg-primary-700 text-white font-bold py-3 px-4 rounded-lg transition duration-200 shadow-lg shadow-primary-500/30">
                                    دخول
                                </button>
                            </form>
                        )}

                        {!isFirstTime && (
                            <div className="text-center mt-4">
                                <button onClick={() => setIsResetModalOpen(true)} className="text-xs text-zinc-500 hover:text-primary-600 dark:text-zinc-400 dark:hover:text-primary-500 transition duration-200">
                                    نسيت كلمة المرور؟
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
            {isResetModalOpen && <ConfirmResetModal />}
         </>
    );
};
