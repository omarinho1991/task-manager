import React, { useState, useEffect, useCallback, createContext, useContext, useRef } from 'react';
import { AppSettings, AppData, Task, ModalType } from '../types';
import { useLocalStorage, DEFAULT_SETTINGS, DEFAULT_DATA, today, simpleHash } from './utils';

// --- TOAST CONTEXT ---
interface ToastMessage {
    id: number;
    message: string;
    type: 'success' | 'error' | 'info';
}
const ToastContext = createContext<{ addToast: (message: string, type: ToastMessage['type']) => void }>({ addToast: () => {} });

export const ToastProvider = ({ children }: React.PropsWithChildren) => {
    const [toasts, setToasts] = useState<ToastMessage[]>([]);

    const addToast = useCallback((message: string, type: ToastMessage['type'] = 'info') => {
        const id = Date.now();
        setToasts(prev => [...prev, { id, message, type }]);
        setTimeout(() => {
            setToasts(currentToasts => currentToasts.filter(toast => toast.id !== id));
        }, 4300);
    }, []);
    
    const toastBgColors = {
        success: 'bg-primary-600',
        error: 'bg-red-600',
        info: 'bg-zinc-600'
    };
    const toastIcons = {
        success: 'fa-check-circle',
        error: 'fa-exclamation-triangle',
        info: 'fa-info-circle'
    }

    return (
        <ToastContext.Provider value={{ addToast }}>
            {children}
            <div id="toastContainer" className="fixed bottom-5 left-5 z-[100] flex flex-col gap-2.5">
                {toasts.map((toast) => (
                    <div key={toast.id} className={`toast flex items-center gap-2.5 text-white text-sm font-medium shadow-lg rounded-lg py-3 px-4 animate-fade-in ${toastBgColors[toast.type]}`}>
                        <i className={`fas ${toastIcons[toast.type]} text-lg`}></i>
                        <span>{toast.message}</span>
                    </div>
                ))}
            </div>
        </ToastContext.Provider>
    );
};
export const useToast = () => useContext(ToastContext);


// --- AUTH CONTEXT ---
interface AuthContextType {
    isLocked: boolean;
    login: (password: string) => Promise<boolean>;
    setupPassword: (password: string, groupName: string) => Promise<void>;
    lockScreen: () => void;
    fullReset: () => void;
}
const AuthContext = createContext<AuthContextType | null>(null);
export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used within an AuthProvider");
    return context;
};

// --- DATA CONTEXT ---
interface DataContextType {
    settings: AppSettings;
    setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
    data: AppData;
    setData: React.Dispatch<React.SetStateAction<AppData>>;
}
const DataContext = createContext<DataContextType | null>(null);
export const useData = () => {
    const context = useContext(DataContext);
    if (!context) throw new Error("useData must be used within a DataProvider");
    return context;
};

// --- MODAL CONTEXT ---
interface ModalState {
    type: ModalType;
    data?: any;
}
interface ModalContextType {
    modal: ModalState;
    openModal: (type: ModalType, data?: any) => void;
    closeModal: () => void;
}
const ModalContext = createContext<ModalContextType | null>(null);
export const useModal = () => {
    const context = useContext(ModalContext);
    if (!context) throw new Error("useModal must be used within a ModalProvider");
    return context;
};

export const ModalProvider = ({ children }: React.PropsWithChildren) => {
    const [modal, setModal] = useState<ModalState>({ type: null });
    const openModal = (type: ModalType, data: any = {}) => setModal({ type, data });
    const closeModal = () => setModal({ type: null });
    return <ModalContext.Provider value={{ modal, openModal, closeModal }}>{children}</ModalContext.Provider>;
};

export const DataProvider = ({ children }: React.PropsWithChildren) => {
    const [settings, setSettings] = useLocalStorage<AppSettings>('TaskApp_settings_v2', DEFAULT_SETTINGS);
    const [data, setData] = useLocalStorage<AppData>('TaskApp_data_v2', DEFAULT_DATA);
    const { addToast } = useToast();

    useEffect(() => {
        const checkAutoTasks = () => {
            const now = new Date();
            const todayStr = today();
            if (settings.lastAutoTaskCheck === todayStr) return;

            const day = now.getDate();
            const month = now.getMonth() + 1;
            const isLastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() === day;
            
            let tasksAddedCount = 0;
            const deadlineDate = new Date(now);
            deadlineDate.setDate(deadlineDate.getDate() + 7);
            const deadline = deadlineDate.toISOString().split('T')[0];

            const createTasksForType = (type: keyof AppSettings['autoTasks']) => {
                let added = 0;
                (settings.autoTasks[type] || []).forEach(title => {
                    const alreadyExists = data.tasks.some(t => t.isAutoTask && t.title === title && t.createdAt === todayStr);
                    if (!alreadyExists) {
                        const newTask: Task = {
                            id: `id_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`, 
                            createdAt: todayStr, isAutoTask: true, title,
                            ref: `مهمة ${type.replace('-', ' ')}`, source: "النظام", deadline,
                            assignee: "الكل", status: 'pending', notes: []
                        };
                        setData(prev => ({...prev, tasks: [...prev.tasks, newTask]}));
                        added++;
                    }
                });
                return added;
            };

            if (day === 14 || isLastDayOfMonth) tasksAddedCount += createTasksForType('semi-monthly');
            if (isLastDayOfMonth) {
                tasksAddedCount += createTasksForType('monthly');
                if ([3, 6, 9, 12].includes(month)) tasksAddedCount += createTasksForType('quarterly');
                if ([6, 12].includes(month)) tasksAddedCount += createTasksForType('semi-annually');
                if (month === 12) tasksAddedCount += createTasksForType('annually');
            }

            if (tasksAddedCount > 0) {
                addToast(`تمت إضافة ${tasksAddedCount} مهمة تلقائية جديدة.`, "info");
            }
            setSettings(s => ({ ...s, lastAutoTaskCheck: todayStr }));
        };

        checkAutoTasks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [data.tasks, settings.lastAutoTaskCheck]);

    return (
        <DataContext.Provider value={{ settings, setSettings, data, setData }}>
            {children}
        </DataContext.Provider>
    );
};

export const AuthProvider = ({ children }: React.PropsWithChildren) => {
    const { settings, setSettings, setData } = useData();
    const { addToast } = useToast();
    const [isLocked, setIsLocked] = useState(true);
    const sessionTimeoutRef = useRef<number | null>(null);
    
    const lockScreen = useCallback(() => {
        setIsLocked(true);
        if (sessionTimeoutRef.current) clearTimeout(sessionTimeoutRef.current);
    }, []);

    const resetSessionTimeout = useCallback(() => {
        if (sessionTimeoutRef.current) clearTimeout(sessionTimeoutRef.current);
        sessionTimeoutRef.current = window.setTimeout(() => {
            if (!isLocked) {
                lockScreen();
                addToast("تم قفل الجلسة لعدم النشاط.", "info");
            }
        }, 15 * 60 * 1000);
    }, [isLocked, lockScreen, addToast]);

    useEffect(() => {
        if (!isLocked) {
            resetSessionTimeout();
            const activityEvents: (keyof WindowEventMap)[] = ['click', 'keypress', 'scroll', 'mousemove'];
            activityEvents.forEach(event => window.addEventListener(event, resetSessionTimeout, true));
            return () => {
                if (sessionTimeoutRef.current) clearTimeout(sessionTimeoutRef.current);
                activityEvents.forEach(event => window.removeEventListener(event, resetSessionTimeout, true));
            };
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLocked]);
    
    const login = async (password: string) => {
        const hashed = await simpleHash(password);
        if (hashed === settings.password) {
            setIsLocked(false);
            addToast("تم تسجيل الدخول بنجاح!", "success");
            return true;
        }
        // Don't show toast on login failure, it's handled in AuthScreen
        return false;
    };

    const setupPassword = async (password: string, groupName: string) => {
        const newPasswordHash = await simpleHash(password);
        setSettings(s => ({ ...s, password: newPasswordHash, groupName }));
        setIsLocked(false);
        addToast("تم تعيين كلمة المرور بنجاح.", "success");
    };
    
    const fullReset = () => {
        window.localStorage.removeItem('TaskApp_settings_v2');
        window.localStorage.removeItem('TaskApp_data_v2');
        setSettings(DEFAULT_SETTINGS);
        setData(DEFAULT_DATA);
        window.location.reload();
    };

    const value = { isLocked, login, setupPassword, lockScreen, fullReset };
    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
