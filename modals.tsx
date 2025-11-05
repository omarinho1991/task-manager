import React, { useState, useMemo } from 'react';
import { useData, useModal, useToast } from './contexts';
// FIX: Import AppSettings type.
import { Task, Accident, AccidentParty, AppSettings } from '../types';
import { today, generateId, formatDate, getTaskStatus, getAccidentStatus, triggerPrint } from './utils';
// FIX: Import StatusBadge component.
import { StatusBadge } from './components';

const ModalBase = ({ children, title, icon, onClose, size = 'md' }: { children?: React.ReactNode, title: string, icon?: string, onClose: () => void, size?: 'sm' | 'md' | 'lg' | 'xl' }) => {
    const sizeClasses = {
        sm: 'max-w-sm',
        md: 'max-w-2xl',
        lg: 'max-w-4xl',
        xl: 'max-w-6xl'
    };
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in" onMouseDown={onClose}>
            <div className={`w-full ${sizeClasses[size]} bg-white dark:bg-zinc-800 rounded-2xl shadow-xl flex flex-col max-h-[90vh]`} onMouseDown={e => e.stopPropagation()}>
                <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-700 flex-shrink-0">
                    <h2 className="text-lg font-semibold">
                        {title}
                    </h2>
                    <button onClick={onClose} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700">
                        <i className="fas fa-times"></i>
                    </button>
                </div>
                {children}
            </div>
        </div>
    );
};

const ConfirmModal = ({ onClose, title, body, onConfirm, confirmText = "تأكيد", color = "danger", customOnClose }: { onClose: () => void, title: string, body: string, onConfirm: () => void, confirmText?: string, color?: "danger" | "success" | "info", customOnClose?: () => void }) => {
    const colorClasses = {
        danger: 'bg-red-600 hover:bg-red-700 shadow-red-500/30',
        success: 'bg-green-600 hover:bg-green-700 shadow-green-500/30',
        info: 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/30',
    };
    const iconClasses = {
        danger: 'fa-exclamation-triangle bg-red-100 text-red-600',
        success: 'fa-check-circle bg-green-100 text-green-600',
        info: 'fa-info-circle bg-blue-100 text-blue-600',
    }
    const icon = {
        danger: 'fa-exclamation-triangle',
        success: 'fa-check-circle',
        info: 'fa-info-circle'
    }

    const handleConfirm = () => {
        onConfirm();
        onClose();
    };
    
    const handleClose = () => {
        if (customOnClose) {
            customOnClose();
        }
        onClose();
    };


    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
            <div className="w-full max-w-md bg-white dark:bg-zinc-800 rounded-2xl shadow-xl p-6 text-center">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl mx-auto mb-4 ${iconClasses[color]}`}><i className={`fas ${icon[color]}`}></i></div>
                <h2 className="text-xl font-semibold mb-2">{title}</h2>
                <p className="text-sm text-zinc-600 dark:text-zinc-300 mb-6">{body}</p>
                <div className="flex items-center justify-center gap-3">
                    <button onClick={handleClose} className="h-10 px-4 flex-1 bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 text-zinc-700 dark:text-zinc-200 font-semibold text-sm rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-600 transition-colors">إلغاء</button>
                    <button onClick={handleConfirm} className={`h-10 px-4 flex-1 text-white font-semibold text-sm rounded-lg shadow-lg transition-colors ${colorClasses[color]}`}>{confirmText}</button>
                </div>
            </div>
        </div>
    );
};

const TaskModal = ({ onClose, taskId }: { onClose: () => void, taskId?: string }) => {
    const { data, setData, settings } = useData();
    const { addToast } = useToast();
    const isEdit = !!taskId;
    const task = isEdit ? data.tasks.find(t => t.id === taskId) : null;

    const [formData, setFormData] = useState({
        title: task?.title || '',
        ref: task?.ref || '',
        refDate: task?.refDate || '',
        source: task?.source || '',
        deadline: task?.deadline || '',
        assignee: task?.assignee || (settings.users.length > 0 ? settings.users[0] : ''),
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.title || !formData.assignee) {
            addToast("يرجى ملء جميع الحقول المطلوبة.", "error");
            return;
        }

        if (isEdit && task) {
            const updatedTask = { ...task, ...formData };
            setData(prev => ({
                ...prev,
                tasks: prev.tasks.map(t => t.id === taskId ? updatedTask : t)
            }));
            addToast("تم تحديث المهمة بنجاح.", "success");
        } else {
            const newTask: Task = {
                ...formData,
                id: generateId(),
                createdAt: today(),
                isAutoTask: false,
                status: 'pending',
                notes: [],
            };
            setData(prev => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
            addToast("تمت إضافة المهمة بنجاح.", "success");
        }
        onClose();
    };

    return (
        <ModalBase title={isEdit ? "تعديل مهمة" : "إضافة مهمة جديدة"} icon={isEdit ? 'fa-edit' : 'fa-plus-circle'} onClose={onClose}>
            <form onSubmit={handleSubmit}>
                <div className="p-6 flex-1 overflow-y-auto space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">عنوان المهمة <span className="text-red-500">*</span></label>
                        <input type="text" name="title" value={formData.title} onChange={handleChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg" required />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <input type="text" name="ref" value={formData.ref} onChange={handleChange} placeholder="المرجع" className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg" />
                        <input type="date" name="refDate" value={formData.refDate} onChange={handleChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg" />
                    </div>
                    <input type="text" name="source" value={formData.source} onChange={handleChange} placeholder="المصدر" className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">آخر أجل</label>
                            <input type="date" name="deadline" value={formData.deadline} onChange={handleChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg" />
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">المكلف بالإنجاز <span className="text-red-500">*</span></label>
                            <select name="assignee" value={formData.assignee} onChange={handleChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg" required>
                                {settings.users.map(user => <option key={user} value={user}>{user}</option>)}
                            </select>
                        </div>
                    </div>
                </div>
                <div className="flex justify-end items-center p-4 bg-zinc-50 dark:bg-zinc-800/50 border-t border-zinc-200 dark:border-zinc-700">
                    <button type="submit" className="h-10 px-5 flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-lg">
                        {isEdit ? 'حفظ التغييرات' : 'إضافة المهمة'}
                    </button>
                </div>
            </form>
        </ModalBase>
    );
};

const ViewTaskModal = ({ onClose, taskId }: { onClose: () => void; taskId: string }) => {
    const { data, setData } = useData();
    const { addToast } = useToast();
    const task = data.tasks.find(t => t.id === taskId);
    const [newNote, setNewNote] = useState('');

    const handleAddNote = () => {
        if (!newNote.trim() || !task) return;
        const noteToAdd = newNote.trim();
        setData(prev => ({
            ...prev,
            tasks: prev.tasks.map(t => t.id === taskId ? { ...t, notes: [...t.notes, noteToAdd] } : t)
        }));
        setNewNote('');
        addToast("تمت إضافة الملاحظة.", "success");
    };
    
    const handlePrint = () => {
        if (!task) return;
        const content = `
            <h1>تفاصيل المهمة</h1>
            <h2>${task.title}</h2>
            <h3>الحالة: ${getTaskStatus(task).label}</h3>
            <ul style="padding-right: 20px; text-align: right;">
                <li><strong>المكلف:</strong> ${task.assignee}</li>
                <li><strong>آخر أجل:</strong> ${formatDate(task.deadline)}</li>
                <li><strong>تاريخ الإنشاء:</strong> ${formatDate(task.createdAt)}</li>
                <li><strong>المرجع:</strong> ${task.ref || ''}${task.refDate ? ' بتاريخ ' + formatDate(task.refDate) : ''}</li>
                <li><strong>المصدر:</strong> ${task.source || '--'}</li>
                ${task.status === 'completed' ? `<li><strong>تاريخ الإنجاز:</strong> ${formatDate(task.completedAt)}</li>` : ''}
                ${task.status === 'archived' ? `<li><strong>تاريخ الأرشفة:</strong> ${formatDate(task.archivedAt)}</li>` : ''}
            </ul>
            <h3>ملاحظات</h3>
            ${task.notes.length > 0 ? `<ul style="padding-right: 20px; text-align: right;">${task.notes.map(n => `<li>${n}</li>`).join('')}</ul>` : '<p>لا توجد ملاحظات.</p>'}
        `;
        triggerPrint(content);
    };

    if (!task) return null;

    const DetailItem = ({ label, value }: { label: string, value: React.ReactNode }) => (
        <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">{label}</p>
            <p className="text-sm font-semibold">{value || '--'}</p>
        </div>
    );
    
    return (
        <ModalBase title="تفاصيل المهمة" icon="fa-eye" onClose={onClose} size="lg">
            <div className="p-6 flex-1 overflow-y-auto">
                <h3 className="text-xl font-bold mb-1">{task.title}</h3>
                <div className="mb-6"><StatusBadge statusInfo={getTaskStatus(task)} /></div>
                
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                    <DetailItem label="المكلف" value={task.assignee} />
                    <DetailItem label="آخر أجل" value={formatDate(task.deadline)} />
                    <DetailItem label="تاريخ الإنشاء" value={formatDate(task.createdAt)} />
                    <DetailItem label="المرجع" value={`${task.ref || ''}${task.refDate ? ' بتاريخ ' + formatDate(task.refDate) : ''}`} />
                    <DetailItem label="المصدر" value={task.source} />
                    {task.status === 'completed' && <DetailItem label="تاريخ الإنجاز" value={formatDate(task.completedAt)} />}
                    {task.status === 'archived' && <DetailItem label="تاريخ الأرشفة" value={formatDate(task.archivedAt)} />}
                </div>

                <div>
                    <h4 className="font-semibold mb-2">الملاحظات</h4>
                    <div className="space-y-2 max-h-40 overflow-y-auto bg-zinc-50 dark:bg-zinc-700/50 p-3 rounded-lg mb-3">
                        {task.notes.length > 0 ? task.notes.map((note, i) => (
                            <p key={i} className="text-sm border-b border-zinc-200 dark:border-zinc-600 pb-1">{note}</p>
                        )) : <p className="text-sm text-zinc-500">لا توجد ملاحظات.</p>}
                    </div>
                    {task.status !== 'archived' && (
                        <div className="flex gap-2">
                            <input type="text" value={newNote} onChange={e => setNewNote(e.target.value)} placeholder="أضف ملاحظة جديدة..." className="flex-grow h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg" />
                            <button onClick={handleAddNote} className="h-10 px-5 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-lg flex-shrink-0">إضافة</button>
                        </div>
                    )}
                </div>
            </div>
             <div className="flex justify-end items-center p-4 bg-zinc-50 dark:bg-zinc-800/50 border-t border-zinc-200 dark:border-zinc-700">
                <button onClick={handlePrint} className="h-10 px-5 flex items-center gap-2 bg-zinc-600 hover:bg-zinc-700 text-white font-semibold text-sm rounded-lg">
                    <i className="fas fa-print"></i> طباعة
                </button>
            </div>
        </ModalBase>
    );
};

const AccidentModal = ({ onClose, accidentId }: { onClose: () => void, accidentId?: string }) => {
    const { data, setData, settings } = useData();
    const { addToast } = useToast();
    const isEdit = !!accidentId;
    const accident = isEdit ? data.accidents.find(a => a.id === accidentId) : null;

    const [formData, setFormData] = useState({
        unit: accident?.unit || settings.units[0] || '',
        refNum: accident?.refNum || '',
        refDate: accident?.refDate || today(),
        type: accident?.type || '',
        nature: accident?.nature || '',
        assignee: accident?.assignee || settings.users[0] || '',
        kills: accident?.kills || 0,
        injuries: accident?.injuries || 0,
    });
    const [parties, setParties] = useState<AccidentParty[]>(accident?.parties || []);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: name === 'kills' || name === 'injuries' ? parseInt(value) || 0 : value }));
    };
    
    const handlePartyChange = (index: number, e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setParties(parties.map((p, i) => i === index ? { ...p, [name]: value } : p));
    };

    const addParty = () => setParties([...parties, { name: '', rank: settings.ranks[0] || '', unit: '' }]);
    const removeParty = (index: number) => setParties(parties.filter((_, i) => i !== index));

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.unit || !formData.refNum || !formData.refDate || !formData.assignee) {
            addToast("يرجى ملء جميع الحقول المطلوبة.", "error");
            return;
        }

        const accidentData = {
            ...formData,
            type: formData.type as Accident['type'],
            nature: formData.nature as Accident['nature'],
            parties,
        };

        if (isEdit && accident) {
            const updatedAccident = { ...accident, ...accidentData };
            setData(prev => ({
                ...prev,
                accidents: prev.accidents.map(a => a.id === accidentId ? updatedAccident : a)
            }));
            addToast("تم تحديث الحادث بنجاح.", "success");
        } else {
            const newAccident: Accident = {
                ...accidentData,
                id: generateId(),
                createdAt: today(),
                status: 'pending',
                notes: [],
            };
            setData(prev => ({ ...prev, accidents: [newAccident, ...prev.accidents] }));
            addToast("تمت إضافة الحادث بنجاح.", "success");
        }
        onClose();
    };

    return (
        <ModalBase title={isEdit ? "تعديل حادث مرور" : "إضافة حادث مرور جديد"} icon={isEdit ? 'fa-edit' : 'fa-plus-circle'} onClose={onClose} size="lg">
            <form onSubmit={handleSubmit}>
                <div className="p-6 flex-1 overflow-y-auto space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-1">رقم المحضر <span className="text-red-500">*</span></label>
                            <input type="text" name="refNum" value={formData.refNum} onChange={handleChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 rounded-lg" required/>
                        </div>
                        <div>
                            <label className="block text-sm font-medium mb-1">تاريخ المحضر <span className="text-red-500">*</span></label>
                            <input type="date" name="refDate" value={formData.refDate} onChange={handleChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 rounded-lg" required/>
                        </div>
                        <div>
                             <label className="block text-sm font-medium mb-1">الوحدة <span className="text-red-500">*</span></label>
                             <select name="unit" value={formData.unit} onChange={handleChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 rounded-lg" required>
                                {settings.units.map(u => <option key={u} value={u}>{u}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <select name="type" value={formData.type} onChange={handleChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 rounded-lg">
                            <option value="">-- نوع الحادث --</option>
                            <option value="مادي">مادي</option>
                            <option value="جسماني">جسماني</option>
                            <option value="مميت">مميت</option>
                        </select>
                        <select name="nature" value={formData.nature} onChange={handleChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 rounded-lg">
                            <option value="">-- طبيعة الحادث --</option>
                            <option value="عسكري">عسكري</option>
                            <option value="درك وطني">درك وطني</option>
                            <option value="مدني طرفه عسكري">مدني طرفه عسكري</option>
                            <option value="مدني طرفه دركي">مدني طرفه دركي</option>
                            <option value="آخر">آخر</option>
                        </select>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <select name="assignee" value={formData.assignee} onChange={handleChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 rounded-lg" required>
                             {settings.users.map(u => <option key={u} value={u}>{u}</option>)}
                        </select>
                        <div>
                            <label className="block text-sm font-medium mb-1">عدد الجرحى</label>
                            <input type="number" name="injuries" value={formData.injuries} onChange={handleChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 rounded-lg" />
                        </div>
                         <div>
                            <label className="block text-sm font-medium mb-1">عدد القتلى</label>
                            <input type="number" name="kills" value={formData.kills} onChange={handleChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 rounded-lg" />
                        </div>
                    </div>
                    <div>
                        <h4 className="font-semibold mb-2">الأطراف المعنية</h4>
                        <div className="space-y-2">
                            {parties.map((party, index) => (
                                <div key={index} className="grid grid-cols-1 md:grid-cols-4 items-center gap-2 p-2 bg-zinc-50 dark:bg-zinc-700/50 rounded-lg">
                                    <input type="text" name="name" value={party.name} onChange={(e) => handlePartyChange(index, e)} placeholder="الاسم الكامل" className="md:col-span-1 w-full h-9 px-3 text-sm bg-white dark:bg-zinc-600 rounded-md" />
                                    <select name="rank" value={party.rank} onChange={(e) => handlePartyChange(index, e)} className="md:col-span-1 w-full h-9 px-3 text-sm bg-white dark:bg-zinc-600 rounded-md">
                                        {settings.ranks.map(r => <option key={r} value={r}>{r}</option>)}
                                    </select>
                                     <input type="text" name="unit" value={party.unit} onChange={(e) => handlePartyChange(index, e)} placeholder="وحدة المعني" className="md:col-span-1 w-full h-9 px-3 text-sm bg-white dark:bg-zinc-600 rounded-md" />
                                    <button type="button" onClick={() => removeParty(index)} className="w-8 h-8 rounded-md flex-shrink-0 flex items-center justify-center text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50 justify-self-end"><i className="fas fa-trash"></i></button>
                                </div>
                            ))}
                        </div>
                        <button type="button" onClick={addParty} className="mt-2 text-sm font-semibold text-primary-600 hover:text-primary-700">+ إضافة طرف</button>
                    </div>
                </div>
                <div className="flex justify-end items-center p-4 bg-zinc-50 dark:bg-zinc-800/50 border-t border-zinc-200 dark:border-zinc-700">
                    <button type="submit" className="h-10 px-5 flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-lg">
                        {isEdit ? 'حفظ التغييرات' : 'إضافة الحادث'}
                    </button>
                </div>
            </form>
        </ModalBase>
    );
};

const ViewAccidentModal = ({ onClose, accidentId }: { onClose: () => void; accidentId: string }) => {
    const { data, setData } = useData();
    const { addToast } = useToast();
    const accident = data.accidents.find(a => a.id === accidentId);
    const [newNote, setNewNote] = useState('');

    const handleAddNote = () => {
        if (!newNote.trim() || !accident) return;
        const noteToAdd = newNote.trim();
        setData(prev => ({
            ...prev,
            accidents: prev.accidents.map(a => a.id === accidentId ? { ...a, notes: [...a.notes, noteToAdd] } : a)
        }));
        setNewNote('');
        addToast("تمت إضافة الملاحظة.", "success");
    };

     const handlePrint = () => {
        if (!accident) return;
        const content = `
            <h1>تفاصيل حادث المرور</h1>
            <h2>رقم المحضر ${accident.refNum} بتاريخ ${formatDate(accident.refDate)}</h2>
            <h3>الحالة: ${getAccidentStatus(accident).label}</h3>
            <ul style="padding-right: 20px; text-align: right;">
                <li><strong>الوحدة:</strong> ${accident.unit}</li>
                <li><strong>المكلف:</strong> ${accident.assignee}</li>
                <li><strong>النوع:</strong> ${accident.type || '--'}</li>
                <li><strong>الطبيعة:</strong> ${accident.nature || '--'}</li>
                <li><strong>الجرحى:</strong> ${accident.injuries}</li>
                <li><strong>القتلى:</strong> ${accident.kills}</li>
                ${accident.status === 'archived' ? `<li><strong>مرجع الأرشفة:</strong> ${accident.archiveRefNum || ''} بتاريخ ${formatDate(accident.archiveRefDate)}</li>` : ''}
            </ul>
            <h3>الأطراف المعنية</h3>
            ${accident.parties.length > 0 ? `<ul style="padding-right: 20px; text-align: right;">${accident.parties.map(p => `<li>${p.rank} ${p.name} - ${p.unit}</li>`).join('')}</ul>` : '<p>لا توجد أطراف.</p>'}
            <h3>ملاحظات</h3>
            ${accident.notes.length > 0 ? `<ul style="padding-right: 20px; text-align: right;">${accident.notes.map(n => `<li>${n}</li>`).join('')}</ul>` : '<p>لا توجد ملاحظات.</p>'}
        `;
        triggerPrint(content);
    };

    if (!accident) return null;

    const DetailItem = ({ label, value }: { label: string, value: React.ReactNode }) => (
        <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-medium">{label}</p>
            <p className="text-sm font-semibold">{value || '--'}</p>
        </div>
    );

    return (
        <ModalBase title={`تفاصيل حادث رقم ${accident.refNum}`} icon="fa-eye" onClose={onClose} size="lg">
             <div className="p-6 flex-1 overflow-y-auto">
                <div className="mb-6"><StatusBadge statusInfo={getAccidentStatus(accident)} /></div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
                    <DetailItem label="رقم المحضر" value={accident.refNum} />
                    <DetailItem label="تاريخه" value={formatDate(accident.refDate)} />
                    <DetailItem label="الوحدة" value={accident.unit} />
                    <DetailItem label="المكلف" value={accident.assignee} />
                    <DetailItem label="النوع" value={accident.type} />
                    <DetailItem label="الطبيعة" value={accident.nature} />
                    <DetailItem label="الجرحى" value={accident.injuries} />
                    <DetailItem label="القتلى" value={accident.kills} />
                    {accident.status === 'archived' && <DetailItem label="مرجع الأرشفة" value={`${accident.archiveRefNum || ''} بتاريخ ${formatDate(accident.archiveRefDate)}`}/>}
                </div>
                
                <div className="mb-6">
                    <h4 className="font-semibold mb-2">الأطراف المعنية</h4>
                    <div className="space-y-2">
                        {accident.parties.length > 0 ? accident.parties.map((p, i) => (
                            <div key={i} className="p-2 bg-zinc-50 dark:bg-zinc-700/50 rounded-lg text-sm">{p.rank} {p.name} - {p.unit}</div>
                        )) : <p className="text-sm text-zinc-500">لا توجد أطراف.</p>}
                    </div>
                </div>
                
                <div>
                    <h4 className="font-semibold mb-2">الملاحظات</h4>
                    <div className="space-y-2 max-h-40 overflow-y-auto bg-zinc-50 dark:bg-zinc-700/50 p-3 rounded-lg mb-3">
                        {accident.notes.length > 0 ? accident.notes.map((note, i) => (
                            <p key={i} className="text-sm border-b border-zinc-200 dark:border-zinc-600 pb-1">{note}</p>
                        )) : <p className="text-sm text-zinc-500">لا توجد ملاحظات.</p>}
                    </div>
                    {accident.status !== 'archived' && (
                        <div className="flex gap-2">
                            <input type="text" value={newNote} onChange={e => setNewNote(e.target.value)} placeholder="أضف ملاحظة جديدة..." className="flex-grow h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg" />
                            <button onClick={handleAddNote} className="h-10 px-5 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-lg flex-shrink-0">إضافة</button>
                        </div>
                    )}
                </div>
            </div>
            <div className="flex justify-end items-center p-4 bg-zinc-50 dark:bg-zinc-800/50 border-t border-zinc-200 dark:border-zinc-700">
                <button onClick={handlePrint} className="h-10 px-5 flex items-center gap-2 bg-zinc-600 hover:bg-zinc-700 text-white font-semibold text-sm rounded-lg">
                    <i className="fas fa-print"></i> طباعة
                </button>
            </div>
        </ModalBase>
    );
};

const SendAccidentModal = ({ onClose, accidentId }: { onClose: () => void; accidentId: string }) => {
    const { data, setData } = useData();
    const { addToast } = useToast();
    const accident = data.accidents.find(a => a.id === accidentId);
    
    const [formData, setFormData] = useState({
        archiveRefNum: accident?.archiveRefNum || '',
        archiveRefDate: accident?.archiveRefDate || today()
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setFormData(prev => ({...prev, [e.target.name]: e.target.value}));
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!accident) return;
        
        setData(prev => ({
            ...prev,
            accidents: prev.accidents.map(a => a.id === accidentId ? {
                ...a,
                status: 'sent',
                archiveRefNum: formData.archiveRefNum,
                archiveRefDate: formData.archiveRefDate
            } : a)
        }));
        addToast("تم إرسال الحادث بنجاح.", "success");
        onClose();
    };
    
    if (!accident) return null;

    return (
        <ModalBase title={`إرسال الحادث رقم ${accident.refNum}`} icon="fa-paper-plane" onClose={onClose} size="md">
            <form onSubmit={handleSubmit}>
                <div className="p-6 flex-1 overflow-y-auto space-y-4">
                     <p className="text-sm text-zinc-600 dark:text-zinc-300">
                        أدخل معلومات الإرسال للأرشفة. سيتم تغيير حالة الحادث إلى "مرسلة".
                    </p>
                    <input type="text" name="archiveRefNum" value={formData.archiveRefNum} onChange={handleChange} placeholder="رقم جدول الإرسال" className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 rounded-lg" />
                    <input type="date" name="archiveRefDate" value={formData.archiveRefDate} onChange={handleChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 rounded-lg" />
                </div>
                <div className="flex justify-end items-center p-4 bg-zinc-50 dark:bg-zinc-800/50 border-t border-zinc-200 dark:border-zinc-700">
                    <button type="submit" className="h-10 px-5 flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-lg">
                        تأكيد الإرسال
                    </button>
                </div>
            </form>
        </ModalBase>
    );
};

const ExportModalContent = ({ title, data, columns, settings, dateKey }: { title: string, data: any[], columns: { key: string, label: string }[], settings: AppSettings, dateKey: string }) => {
    const [dateRange, setDateRange] = useState({ from: '', to: today() });

    const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setDateRange(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };

    const filteredData = useMemo(() => {
        return data.filter(item => {
            const itemDateStr = item[dateKey];
            if (!itemDateStr) return false;
            // Handle both 'YYYY-MM-DD' and ISO strings
            const itemDate = new Date(itemDateStr.split('T')[0]);
            
            const from = dateRange.from ? new Date(dateRange.from) : null;
            const to = dateRange.to ? new Date(dateRange.to) : null;
            if (from && itemDate < from) return false;
            if (to) {
                to.setHours(23, 59, 59, 999); // Include the whole day
                if (itemDate > to) return false;
            }
            return true;
        });
    }, [data, dateRange, dateKey]);

    const handlePrint = () => {
        const fromDateStr = dateRange.from ? formatDate(dateRange.from) : 'البداية';
        const toDateStr = dateRange.to ? formatDate(dateRange.to) : 'اليوم';

        const reportHTML = `
            <h1>${settings.groupName}</h1>
            <h2>${title} (من ${fromDateStr} إلى ${toDateStr})</h2>
            <table style="width:100%; border-collapse: collapse; font-size: 12px; direction: rtl;">
                <thead>
                    <tr style="background-color: #eee;">
                        ${columns.map(c => `<th style="border: 1px solid #ccc; padding: 8px;">${c.label}</th>`).join('')}
                    </tr>
                </thead>
                <tbody>
                    ${filteredData.length === 0 ? `<tr><td colspan="${columns.length}" style="text-align: center; padding: 10px;">لا توجد بيانات في هذا النطاق الزمني.</td></tr>` : 
                    filteredData.map(item => `
                        <tr>
                            ${columns.map(c => `<td style="border: 1px solid #ccc; padding: 8px;">${item[c.key] || '--'}</td>`).join('')}
                        </tr>
                    `).join('')}
                </tbody>
            </table>
        `;
        triggerPrint(reportHTML);
    };

    return (
        <>
            <div className="p-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                     <div>
                        <label className="block text-sm font-medium mb-1">من تاريخ</label>
                        <input type="date" name="from" value={dateRange.from} onChange={handleDateChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 rounded-lg" />
                    </div>
                     <div>
                        <label className="block text-sm font-medium mb-1">إلى تاريخ</label>
                        <input type="date" name="to" value={dateRange.to} onChange={handleDateChange} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 rounded-lg" />
                    </div>
                </div>
                <p className="text-sm text-zinc-500 mb-4">سيتم تصدير {filteredData.length} سجل.</p>
            </div>
            <div className="flex justify-end items-center p-4 bg-zinc-50 dark:bg-zinc-800/50 border-t border-zinc-200 dark:border-zinc-700 flex-shrink-0">
                <button onClick={handlePrint} className="h-10 px-5 flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-lg">
                    <i className="fas fa-print"></i> طباعة
                </button>
            </div>
        </>
    );
};

const TaskExportModal = ({ onClose }: { onClose: () => void }) => {
    const { data, settings } = useData();
    const tasksToExport = data.tasks.filter(t => !t.isAutoTask && t.status !== 'archived').map(t => ({
        ...t,
        statusLabel: getTaskStatus(t).label,
        deadlineFormatted: formatDate(t.deadline),
        createdAtFormatted: formatDate(t.createdAt),
    }));
    const columns = [
        { key: 'title', label: 'العنوان' },
        { key: 'assignee', label: 'المكلف' },
        { key: 'deadlineFormatted', label: 'آخر أجل' },
        { key: 'statusLabel', label: 'الحالة' },
        { key: 'createdAtFormatted', label: 'تاريخ الإنشاء' },
    ];
    return (
        <ModalBase title="تصدير قائمة المهام" icon="fa-file-export" onClose={onClose}>
            <ExportModalContent title="قائمة المهام" data={tasksToExport} columns={columns} settings={settings} dateKey="createdAt" />
        </ModalBase>
    );
};

const AccidentExportModal = ({ onClose }: { onClose: () => void }) => {
    const { data, settings } = useData();
    const accidentsToExport = data.accidents.filter(a => a.status !== 'archived').map(a => ({
        ...a,
        statusLabel: getAccidentStatus(a).label,
        refDateFormatted: formatDate(a.refDate),
        typeAndNature: `${a.type || 'N/A'} / ${a.nature || 'N/A'}`,
    }));
    const columns = [
        { key: 'refNum', label: 'رقم المحضر' },
        { key: 'refDateFormatted', label: 'التاريخ' },
        { key: 'unit', label: 'الوحدة' },
        { key: 'typeAndNature', label: 'النوع/الطبيعة' },
        { key: 'statusLabel', label: 'الحالة' },
    ];
    return (
        <ModalBase title="تصدير قائمة حوادث المرور" icon="fa-file-export" onClose={onClose}>
            <ExportModalContent title="قائمة حوادث المرور" data={accidentsToExport} columns={columns} settings={settings} dateKey="refDate" />
        </ModalBase>
    );
};

const ArchiveExportModal = ({ onClose }: { onClose: () => void }) => {
    const { data, settings } = useData();
    const [activeTab, setActiveTab] = useState('tasks');

    const archivedTasks = data.tasks.filter(t => t.status === 'archived').map(t => ({
        ...t,
        completedAtFormatted: formatDate(t.completedAt),
        archivedAtFormatted: formatDate(t.archivedAt),
    }));
    const taskColumns = [
        { key: 'title', label: 'العنوان' },
        { key: 'assignee', label: 'المكلف' },
        { key: 'completedAtFormatted', label: 'تاريخ الإنجاز' },
        { key: 'archivedAtFormatted', label: 'تاريخ الأرشفة' },
    ];

    const archivedAccidents = data.accidents.filter(a => a.status === 'archived').map(a => ({
        ...a,
        refDateFormatted: formatDate(a.refDate),
        archivedAtFormatted: formatDate(a.archivedAt),
        archiveRef: `${a.archiveRefNum || ''} بتاريخ ${formatDate(a.archiveRefDate)}`
    }));
    const accidentColumns = [
        { key: 'refNum', label: 'رقم المحضر' },
        { key: 'unit', label: 'الوحدة' },
        { key: 'archiveRef', label: 'مرجع الأرشفة' },
        { key: 'archivedAtFormatted', label: 'تاريخ الأرشفة' },
    ];
    
    return (
        <ModalBase title="تصدير الأرشيف" icon="fa-file-export" onClose={onClose}>
             <div className="border-b border-zinc-200 dark:border-zinc-700 flex-shrink-0">
                <nav className="flex gap-4 px-6">
                    <button onClick={() => setActiveTab('tasks')} className={`py-3 px-1 border-b-2 text-sm font-semibold ${activeTab === 'tasks' ? 'border-primary-500 text-primary-600' : 'border-transparent text-zinc-500'}`}>المهام</button>
                    <button onClick={() => setActiveTab('accidents')} className={`py-3 px-1 border-b-2 text-sm font-semibold ${activeTab === 'accidents' ? 'border-primary-500 text-primary-600' : 'border-transparent text-zinc-500'}`}>الحوادث</button>
                </nav>
            </div>
            <div className="flex-1 overflow-y-auto">
                {activeTab === 'tasks' && (
                    <ExportModalContent title="أرشيف المهام" data={archivedTasks} columns={taskColumns} settings={settings} dateKey="archivedAt" />
                )}
                {activeTab === 'accidents' && (
                    <ExportModalContent title="أرشيف الحوادث" data={archivedAccidents} columns={accidentColumns} settings={settings} dateKey="archivedAt" />
                )}
            </div>
        </ModalBase>
    );
};

export const AllModals = () => {
    const { modal, closeModal } = useModal();
    if (!modal.type) return null;

    switch (modal.type) {
        case 'addTask':
            return <TaskModal onClose={closeModal} />;
        case 'editTask':
            return <TaskModal onClose={closeModal} taskId={modal.data.id} />;
        case 'viewTask':
            return <ViewTaskModal onClose={closeModal} taskId={modal.data.id} />;
        case 'addAccident':
            return <AccidentModal onClose={closeModal} />;
        case 'editAccident':
            return <AccidentModal onClose={closeModal} accidentId={modal.data.id} />;
        case 'viewAccident':
            return <ViewAccidentModal onClose={closeModal} accidentId={modal.data.id} />;
        case 'sendAccident':
            return <SendAccidentModal onClose={closeModal} accidentId={modal.data.id} />;
        case 'confirm':
            return <ConfirmModal onClose={closeModal} title={modal.data.title} body={modal.data.body} onConfirm={modal.data.onConfirm} confirmText={modal.data.confirmText} color={modal.data.color} customOnClose={modal.data.onClose} />;
        case 'taskExport':
            return <TaskExportModal onClose={closeModal} />;
        case 'accidentExport':
            return <AccidentExportModal onClose={closeModal} />;
        case 'archiveExport':
             return <ArchiveExportModal onClose={closeModal} />;
        default:
            return null;
    }
}