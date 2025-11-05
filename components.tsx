import React, { useEffect, useState } from 'react';
// FIX: Import 'useToast' from contexts to display toast notifications.
import { useData, useModal, useToast } from './contexts';
import { Task, Accident, TaskStatus, AccidentStatus, ModalType, AppSettings } from '../types';
import { getTaskStatus, getAccidentStatus, formatDate } from './utils';

export const StatusBadge = ({ statusInfo }: { statusInfo: TaskStatus | AccidentStatus }) => (
    <span className={`status-badge whitespace-nowrap px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider ${statusInfo.class}`}>
        {statusInfo.label}
    </span>
);
export const StatusBadgeStyles = () => (
    <style>{`
        .status-badge.pending { background-color: #fef3c7; color: #a16207; } .dark .status-badge.pending { background-color: #78350f; color: #fef3c7; }
        .status-badge.completed { background-color: #dcfce7; color: #166534; } .dark .status-badge.completed { background-color: #14532d; color: #dcfce7; }
        .status-badge.late { background-color: #fee2e2; color: #991b1b; } .dark .status-badge.late { background-color: #7f1d1d; color: #fee2e2; }
        .status-badge.sent { background-color: #e0e7ff; color: #4338ca; } .dark .status-badge.sent { background-color: #3730a3; color: #e0e7ff; }
        .status-badge.done { background-color: #dbeafe; color: #1d4ed8; } .dark .status-badge.done { background-color: #1e40af; color: #dbeafe; }
        .status-badge.uncompleted { background-color: #f3f4f6; color: #4b5563; } .dark .status-badge.uncompleted { background-color: #374151; color: #d1d5db; }
        .status-badge.auto-done { background-color: #dcfce7; color: #166534; } .dark .status-badge.auto-done { background-color: #14532d; color: #dcfce7; }
    `}</style>
);

export const AppWrapper = ({ children }: React.PropsWithChildren) => {
    const { settings } = useData();
    useEffect(() => {
        const root = document.documentElement;
        if (settings.darkMode) {
            root.classList.add('dark');
        } else {
            root.classList.remove('dark');
        }
        document.querySelector('html')?.setAttribute('class', settings.darkMode ? 'dark' : '');
    }, [settings.darkMode]);

    return (
        <>
            <StatusBadgeStyles />
            {children}
        </>
    );
};

export const StatCard = ({ icon, color, title, value }: { icon: string, color: string, title: string, value: number | string }) => {
    const colors: { [key: string]: { bg: string, text: string } } = {
        green: { bg: 'bg-green-100 dark:bg-green-900/50', text: 'text-green-600 dark:text-green-400' },
        blue: { bg: 'bg-blue-100 dark:bg-blue-900/50', text: 'text-blue-600 dark:text-blue-400' },
        red: { bg: 'bg-red-100 dark:bg-red-900/50', text: 'text-red-600 dark:text-red-400' },
        yellow: { bg: 'bg-yellow-100 dark:bg-yellow-900/50', text: 'text-yellow-600 dark:text-yellow-400' },
    };
    return (
        <div className="bg-white dark:bg-zinc-800 p-5 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-700 flex items-center gap-4">
            <div className={`flex-shrink-0 w-12 h-12 flex items-center justify-center rounded-full ${colors[color]?.bg} ${colors[color]?.text}`}>
                <i className={`fas ${icon} text-2xl`}></i>
            </div>
            <div>
                <p className="text-sm font-medium text-zinc-500 dark:text-zinc-400">{title}</p>
                <p className="text-3xl font-bold">{value}</p>
            </div>
        </div>
    );
};

export const SummaryList = ({ items, type, openModal }: { items: (Task[] | Accident[]), type: 'task' | 'accident', openModal: (type: ModalType, data?: any) => void}) => {
    if (items.length === 0) {
        return <div className="p-4 text-center text-sm text-zinc-500">{type === 'task' ? 'لا توجد مهام.' : 'لا توجد حوادث.'}</div>;
    }
    return (
         <div className="max-h-60 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-700">
             {(items as Array<Task|Accident>).map(item => (
                <button key={item.id} onClick={() => openModal(type === 'task' ? 'viewTask' : 'viewAccident', { id: item.id })} className="w-full text-right flex justify-between items-center py-2.5 px-1 hover:bg-zinc-50 dark:hover:bg-zinc-700/50 rounded-md">
                    {type === 'task' ? (
                        <>
                            <div>
                                <strong className="font-medium">{(item as Task).title}</strong>
                                <span className="text-xs text-zinc-500 dark:text-zinc-400 block">{(item as Task).assignee}</span>
                            </div>
                            <StatusBadge statusInfo={getTaskStatus(item as Task)} />
                        </>
                    ) : (
                        <>
                            <div>
                                <strong className="font-medium">رقم {(item as Accident).refNum} - {(item as Accident).unit}</strong>
                                <span className="text-xs text-zinc-500 dark:text-zinc-400 block">{formatDate((item as Accident).refDate)}</span>
                            </div>
                            <StatusBadge statusInfo={getAccidentStatus(item as Accident)} />
                        </>
                    )}
                </button>
            ))}
        </div>
    )
};

export const SettingsCard = ({ title, children, footer }: { title: string, children?: React.ReactNode, footer?: React.ReactNode }) => (
    <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-700 mb-6">
        <div className="p-5 border-b border-zinc-200 dark:border-zinc-700">
            <h3 className="text-lg font-semibold">{title}</h3>
        </div>
        <div className="p-5">{children}</div>
        {footer && <div className="p-5 bg-zinc-50 dark:bg-zinc-800/50 border-t border-zinc-200 dark:border-zinc-700 rounded-b-xl">{footer}</div>}
    </div>
);

export const DataListManager = ({ title, items, onUpdate, placeholder, onSave }: { title: string, items: string[], onUpdate: (items: string[]) => void, placeholder: string, onSave?: () => void }) => {
    const [newItem, setNewItem] = useState('');
    const [editingIndex, setEditingIndex] = useState<number | null>(null);
    const [editingValue, setEditingValue] = useState('');
    const { addToast } = useToast();
    
    const handleAdd = () => {
        if (newItem && !items.includes(newItem)) {
            onUpdate([...items, newItem]);
            setNewItem('');
        }
    };
    const handleSaveEdit = (index: number) => {
        const updatedItems = [...items];
        updatedItems[index] = editingValue;
        onUpdate(updatedItems);
        setEditingIndex(null);
    };
    const handleDelete = (index: number) => {
        onUpdate(items.filter((_, i) => i !== index));
    };
    
    const handleSaveClick = () => {
        if(onSave) {
            onSave();
            addToast(`تم حفظ التغييرات في "${title}".`, "success");
        }
    }

    return (
        <SettingsCard title={title} footer={onSave && (
            <div className="flex justify-end">
                <button onClick={handleSaveClick} className="h-10 px-5 flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-lg">حفظ التغييرات</button>
            </div>
        )}>
            <div className="flex gap-2 mb-4">
                <input type="text" value={newItem} onChange={e => setNewItem(e.target.value)} placeholder={placeholder} className="flex-grow h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg" />
                <button onClick={handleAdd} className="h-10 px-5 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-lg flex-shrink-0">إضافة</button>
            </div>
            <ul className="max-h-60 overflow-y-auto space-y-2 pr-2">
                {items.map((item, index) => (
                    <li key={index} className="flex items-center justify-between p-2 rounded-md hover:bg-zinc-50 dark:hover:bg-zinc-700/50">
                        {editingIndex === index ? (
                            <input type="text" value={editingValue} onChange={e => setEditingValue(e.target.value)} className="flex-grow h-8 px-2 text-sm bg-white dark:bg-zinc-600 border border-primary-500 rounded-md" autoFocus onBlur={() => handleSaveEdit(index)} onKeyDown={e => e.key === 'Enter' && handleSaveEdit(index)} />
                        ) : (
                            <span className="text-sm">{item}</span>
                        )}
                        <div className="flex gap-1">
                            {editingIndex === index ? (
                                <button onClick={() => handleSaveEdit(index)} className="w-7 h-7 rounded-md flex items-center justify-center text-green-500 hover:bg-green-100 dark:hover:bg-green-900/50"><i className="fas fa-check"></i></button>
                            ) : (
                                <button onClick={() => { setEditingIndex(index); setEditingValue(item); }} className="w-7 h-7 rounded-md flex items-center justify-center text-zinc-500 hover:bg-zinc-200 dark:hover:bg-zinc-600"><i className="fas fa-edit"></i></button>
                            )}
                            <button onClick={() => handleDelete(index)} className="w-7 h-7 rounded-md flex items-center justify-center text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50"><i className="fas fa-trash"></i></button>
                        </div>
                    </li>
                ))}
            </ul>
        </SettingsCard>
    );
};