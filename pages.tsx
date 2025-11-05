import React, { useState, useMemo, useEffect, useRef } from 'react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { useData, useModal, useToast, useAuth } from './contexts';
import { StatusBadge, StatCard, SummaryList, SettingsCard, DataListManager } from './components';
// FIX: Import GROUP_OPTIONS to populate the group name dropdown in settings.
import { getTaskStatus, getAccidentStatus, formatDate, today, simpleHash, exportDataAsJson, GROUP_OPTIONS } from './utils';
import { AppSettings, Task, Accident, ArchivePage as ArchivePageEnum, SettingsTab } from '../types';

export const SummaryPage = () => {
    const { data } = useData();
    const { openModal } = useModal();

    const stats = useMemo(() => data.tasks.reduce((acc, task) => {
        if (task.status === 'archived' || task.isAutoTask) return acc;
        const { status } = getTaskStatus(task);
        if (status === 'مكتملة') {
            if (task.completedAt?.startsWith(new Date().toISOString().substring(0, 7))) {
                acc.completedThisMonth++;
            }
        } else if (status === 'متأخرة') {
            acc.late++;
            acc.pendingList.push(task);
        } else {
            acc.pendingList.push(task);
        }
        return acc;
    }, { pendingList: [] as Task[], completedThisMonth: 0, late: 0 }), [data.tasks]);

    const lateAccidents = useMemo(() => data.accidents.filter(acc => getAccidentStatus(acc).isLate && acc.status !== 'archived'), [data.accidents]);
    
    const tasksChartData = useMemo(() => [
        { name: 'قيد الإنجاز', value: stats.pendingList.length - stats.late, color: '#3b82f6' },
        { name: 'متأخرة', value: stats.late, color: '#ef4444' },
        { name: 'مكتملة (الشهر)', value: stats.completedThisMonth, color: '#22c55e' },
    ], [stats]);
    
    const accidentsChartData = useMemo(() => {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const counts: { [key: string]: number } = { 'مادي': 0, 'جسماني': 0, 'مميت': 0 };
        data.accidents.forEach(acc => {
             if (new Date(acc.refDate) >= thirtyDaysAgo) {
                if (acc.type && counts.hasOwnProperty(acc.type)) {
                    counts[acc.type]++;
                }
            }
        });
        return Object.keys(counts).map(key => ({ name: key, value: counts[key] }));
    }, [data.accidents]);
    const accidentColors: { [key: string]: string } = { 'مادي': '#f59e0b', 'جسماني': '#f97316', 'مميت': '#ef4444' };

    return (
        <div>
            <h1 className="text-3xl font-bold mb-6">الملخص</h1>
            {/* Stat Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
                <StatCard icon="fa-check-circle" color="green" title="مهام مكتملة (الشهر)" value={stats.completedThisMonth} />
                <StatCard icon="fa-tasks" color="blue" title="مهام قيد الإنجاز" value={stats.pendingList.length} />
                <StatCard icon="fa-exclamation-triangle" color="red" title="مهام متأخرة" value={stats.late} />
                <StatCard icon="fa-car-crash" color="yellow" title="حوادث متأخرة" value={lateAccidents.length} />
            </div>
            {/* Charts and Lists */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <div className="bg-white dark:bg-zinc-800 p-5 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-700">
                    <h2 className="text-lg font-semibold mb-4 text-center">حالة المهام</h2>
                    <div className="relative h-64 md:h-80">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie data={tasksChartData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius="70%" outerRadius="90%" fill="#8884d8" paddingAngle={5} labelLine={false} label={({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
                                    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                                    const x = cx + radius * Math.cos(-midAngle * (Math.PI / 180));
                                    const y = cy + radius * Math.sin(-midAngle * (Math.PI / 180));
                                    return (percent > 0.05) ? <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize="14">{(percent * 100).toFixed(0)}%</text> : null;
                                }}>
                                    {tasksChartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                                </Pie>
                                <Tooltip />
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                <div className="bg-white dark:bg-zinc-800 p-5 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-700">
                    <h2 className="text-lg font-semibold mb-4 text-center">أنواع الحوادث (آخر 30 يوم)</h2>
                    <div className="relative h-64 md:h-80">
                         <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={accidentsChartData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                                <XAxis dataKey="name" />
                                <YAxis allowDecimals={false} />
                                <Tooltip />
                                <Bar dataKey="value" fill="#8884d8" barSize={30}>
                                    {accidentsChartData.map((entry, index) => <Cell key={`cell-${index}`} fill={accidentColors[entry.name] || '#8884d8'} />)}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
                 <div className="bg-white dark:bg-zinc-800 p-5 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-700 lg:col-span-1">
                    <h2 className="text-lg font-semibold mb-2">مهام قيد الإنجاز ومتأخرة</h2>
                     <SummaryList items={stats.pendingList.slice(0, 5)} type="task" openModal={openModal} />
                </div>
                <div className="bg-white dark:bg-zinc-800 p-5 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-700 lg:col-span-1">
                    <h2 className="text-lg font-semibold mb-2">حوادث مرور متأخرة (أكثر من 7 أيام)</h2>
                    <SummaryList items={lateAccidents.slice(0, 5)} type="accident" openModal={openModal} />
                </div>
            </div>
        </div>
    );
};

export const TasksPage = () => {
    const { data, setData } = useData();
    const { settings } = useData();
    const { openModal } = useModal();
    const { addToast } = useToast();

    const [filters, setFilters] = useState({ search: '', status: 'all', assignee: 'all' });

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };
    
    const filteredTasks = useMemo(() => {
        const todayStr = today();
        return data.tasks
            .filter(task => {
                if (task.status === 'archived') return false;
                if (task.isAutoTask && task.status === 'completed' && task.completedAt !== todayStr) return false;
                
                const taskStatusInfo = getTaskStatus(task);
                const search = filters.search.toLowerCase();
                
                if (filters.status !== 'all') {
                    if (filters.status === 'مكتملة' && taskStatusInfo.status !== 'مكتملة' && taskStatusInfo.status !== 'منجز') return false;
                    else if (filters.status !== 'مكتملة' && taskStatusInfo.status !== filters.status) return false;
                }
                if (filters.assignee !== 'all' && task.assignee !== filters.assignee) return false;

                if (search) {
                    return task.title.toLowerCase().includes(search) ||
                           (task.ref || '').toLowerCase().includes(search) ||
                           (task.source || '').toLowerCase().includes(search);
                }
                return true;
            })
            .sort((a, b) => {
                const statusA = getTaskStatus(a).status;
                const statusB = getTaskStatus(b).status;
                if (statusA === 'متأخرة' && statusB !== 'متأخرة') return -1;
                if (statusA !== 'متأخرة' && statusB === 'متأخرة') return 1;
                if (a.isAutoTask && !b.isAutoTask) return -1;
                if (!a.isAutoTask && b.isAutoTask) return 1;
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            });
    }, [data.tasks, filters]);

    const handleAutoComplete = (task: Task) => {
        openModal('confirm', {
            title: "تأكيد الإنجاز",
            body: `هل أنت متأكد أنك تريد إنجاز المهمة التلقائية: "${task.title}"؟`,
            confirmText: "نعم، إنجاز",
            color: "success",
            onConfirm: () => {
                setData(prev => ({
                    ...prev,
                    tasks: prev.tasks.map(t => t.id === task.id ? { ...t, status: 'completed', completedAt: today() } : t)
                }));
                addToast("تم إنجاز المهمة.", "success");
            }
        });
    };

    return (
        <div>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                <h1 className="text-3xl font-bold">إدارة المهام</h1>
                <div className="flex items-center gap-3">
                    <button onClick={() => openModal('taskExport')} className="h-10 px-4 flex items-center gap-2 bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 text-zinc-700 dark:text-zinc-200 font-semibold text-sm rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-600 transition-colors">
                        <i className="fas fa-file-export"></i> <span>تصدير</span>
                    </button>
                    <button onClick={() => openModal('addTask')} className="h-10 px-5 flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-lg shadow-lg shadow-primary-500/30 transition-colors">
                        <i className="fas fa-plus"></i> <span>إضافة مهمة جديدة</span>
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5 p-4 bg-white dark:bg-zinc-800 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-700">
                <input type="text" name="search" placeholder="بحث (العنوان، المرجع، المصدر...)" value={filters.search} onChange={handleFilterChange} className="md:col-span-1 h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" />
                <select name="status" value={filters.status} onChange={handleFilterChange} className="h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500">
                    <option value="all">كل الحالات</option>
                    <option value="قيد الإنجاز">قيد الإنجاز</option>
                    <option value="مكتملة">مكتملة</option>
                    <option value="متأخرة">متأخرة</option>
                </select>
                <select name="assignee" value={filters.assignee} onChange={handleFilterChange} className="h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500">
                    <option value="all">كل المكلفين</option>
                    {settings.users.map(user => <option key={user} value={user}>{user}</option>)}
                </select>
            </div>

            <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-700 overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-700">
                    <thead className="bg-zinc-50 dark:bg-zinc-700/50">
                        <tr>
                            <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">عنوان المهمة</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">المرجع</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">المكلف</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">آخر أجل</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">الحالة</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">إجراءات</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-700">
                        {filteredTasks.length === 0 ? (
                            <tr><td colSpan={6} className="p-6 text-center text-zinc-500"><div className="text-2xl mb-2"><i className="fas fa-folder-open"></i></div>لا توجد مهام.</td></tr>
                        ) : (
                            filteredTasks.map(task => {
                                const statusInfo = getTaskStatus(task);
                                if (task.isAutoTask) {
                                    return (
                                        <tr key={task.id} className="bg-primary-50 dark:bg-primary-900/30 hover:bg-primary-100 dark:hover:bg-primary-900/50">
                                            <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-primary-700 dark:text-primary-300"><i className="fas fa-calendar-alt ml-2"></i>{task.title}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{task.ref || 'مهمة تلقائية'}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{task.assignee}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{formatDate(task.deadline)}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm"><StatusBadge statusInfo={statusInfo} /></td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm">
                                                {task.status !== 'completed' ? (
                                                    <button onClick={() => handleAutoComplete(task)} className="btn btn-sm bg-green-500 hover:bg-green-600 text-white text-xs px-3 py-1 rounded-md">
                                                        <i className="fas fa-check mr-1"></i> إنجاز
                                                    </button>
                                                ) : <span className="text-sm text-green-600 dark:text-green-400 font-medium">تم الإنجاز</span>}
                                            </td>
                                        </tr>
                                    );
                                }
                                return (
                                    <tr key={task.id}>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-zinc-800 dark:text-zinc-100">{task.title}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{task.ref || '--'}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{task.assignee}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{formatDate(task.deadline)}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm"><StatusBadge statusInfo={statusInfo} /></td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm">
                                            <div className="flex gap-2">
                                                <button onClick={() => openModal('viewTask', { id: task.id })} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-blue-500 hover:bg-blue-100 dark:hover:bg-blue-900/50" title="عرض"><i className="fas fa-eye"></i></button>
                                                {statusInfo.status !== 'مكتملة' ? (
                                                    <>
                                                        <button onClick={() => openModal('editTask', { id: task.id })} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700" title="تعديل"><i className="fas fa-edit"></i></button>
                                                        <button onClick={() => openModal('confirm', { title: "تأكيد الإنجاز", body: `هل أنت متأكد من إنجاز: "${task.title}"؟`, confirmText: "نعم، إنجاز", color: "success", onConfirm: () => { setData(p => ({ ...p, tasks: p.tasks.map(t => t.id === task.id ? {...t, status: 'completed', completedAt: today()} : t)})); addToast('تم إنجاز المهمة.', 'success')} })} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-green-500 hover:bg-green-100 dark:hover:bg-green-900/50" title="إنجاز"><i className="fas fa-check"></i></button>
                                                    </>
                                                ) : (
                                                    <button onClick={() => openModal('confirm', { title: "تأكيد الأرشفة", body: `هل أنت متأكد من أرشفة: "${task.title}"؟`, confirmText: "نعم، أرشفة", color: "info", onConfirm: () => { setData(p => ({ ...p, tasks: p.tasks.map(t => t.id === task.id ? {...t, status: 'archived', archivedAt: new Date().toISOString()} : t)})); addToast('تم أرشفة المهمة.', 'success')} })} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700" title="أرشفة"><i className="fas fa-archive"></i></button>
                                                )}
                                                <button onClick={() => openModal('confirm', { title: "تأكيد الحذف", body: `هل أنت متأكد من حذف: "${task.title}"؟`, confirmText: "نعم، حذف", onConfirm: () => { setData(p => ({ ...p, tasks: p.tasks.filter(t => t.id !== task.id)})); addToast('تم حذف المهمة.', 'success')} })} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50" title="حذف"><i className="fas fa-trash-alt"></i></button>
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
export const AccidentsPage = () => {
    const { data, setData } = useData();
    const { settings } = useData();
    const { openModal } = useModal();
    const { addToast } = useToast();

    const [filters, setFilters] = useState({ search: '', status: 'all', unit: 'all' });

    const handleFilterChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        setFilters(prev => ({ ...prev, [e.target.name]: e.target.value }));
    };
    
    const filteredAccidents = useMemo(() => {
        return data.accidents
            .filter(acc => {
                if (acc.status === 'archived') return false;
                
                const accStatusInfo = getAccidentStatus(acc);
                const search = filters.search.toLowerCase();
                
                if (filters.status !== 'all' && accStatusInfo.status !== filters.status) return false;
                if (filters.unit !== 'all' && acc.unit !== filters.unit) return false;

                if (search) {
                    return acc.refNum.toLowerCase().includes(search) ||
                           acc.unit.toLowerCase().includes(search) ||
                           acc.assignee.toLowerCase().includes(search);
                }
                return true;
            })
            .sort((a, b) => {
                const statusA = getAccidentStatus(a);
                const statusB = getAccidentStatus(b);
                if (statusA.isLate && !statusB.isLate) return -1;
                if (!statusA.isLate && statusB.isLate) return 1;
                return new Date(b.refDate).getTime() - new Date(a.refDate).getTime();
            });
    }, [data.accidents, filters]);

    return (
        <div>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                <h1 className="text-3xl font-bold">إدارة حوادث المرور</h1>
                <div className="flex items-center gap-3">
                    <button onClick={() => openModal('accidentExport')} className="h-10 px-4 flex items-center gap-2 bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 text-zinc-700 dark:text-zinc-200 font-semibold text-sm rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-600 transition-colors">
                        <i className="fas fa-file-export"></i> <span>تصدير</span>
                    </button>
                    <button onClick={() => openModal('addAccident')} className="h-10 px-5 flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-lg shadow-lg shadow-primary-500/30 transition-colors">
                        <i className="fas fa-plus"></i> <span>إضافة حادث جديد</span>
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5 p-4 bg-white dark:bg-zinc-800 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-700">
                <input type="text" name="search" placeholder="بحث (رقم الإرسال، الوحدة، المكلف...)" value={filters.search} onChange={handleFilterChange} className="md:col-span-1 h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500" />
                <select name="status" value={filters.status} onChange={handleFilterChange} className="h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500">
                    <option value="all">كل الحالات</option>
                    <option value="قيد الإنجاز">قيد الإنجاز</option>
                    <option value="منجزة">منجزة</option>
                    <option value="مرسلة">مرسلة</option>
                    <option value="متأخرة">متأخرة</option>
                </select>
                <select name="unit" value={filters.unit} onChange={handleFilterChange} className="h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500">
                    <option value="all">كل الوحدات</option>
                    {settings.units.map(unit => <option key={unit} value={unit}>{unit}</option>)}
                </select>
            </div>

            <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-700 overflow-x-auto">
                <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-700">
                    <thead className="bg-zinc-50 dark:bg-zinc-700/50">
                        <tr>
                            <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">رقم الإرسال</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">التاريخ</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">الوحدة</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">النوع / الطبيعة</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">المكلف</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">الحالة</th>
                            <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">إجراءات</th>
                        </tr>
                    </thead>
                    <tbody className="bg-white dark:bg-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-700">
                        {filteredAccidents.length === 0 ? (
                            <tr><td colSpan={7} className="p-6 text-center text-zinc-500"><div className="text-2xl mb-2"><i className="fas fa-folder-open"></i></div>لا توجد حوادث.</td></tr>
                        ) : (
                            filteredAccidents.map(acc => {
                                const statusInfo = getAccidentStatus(acc);
                                return (
                                    <tr key={acc.id}>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-zinc-800 dark:text-zinc-100">{acc.refNum}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{formatDate(acc.refDate)}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{acc.unit}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">
                                            <span className="font-semibold">{acc.type || 'N/A'}</span> / <span>{acc.nature || 'N/A'}</span>
                                        </td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{acc.assignee}</td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm"><StatusBadge statusInfo={statusInfo} /></td>
                                        <td className="px-4 py-3 whitespace-nowrap text-sm">
                                            <div className="flex gap-2">
                                                <button onClick={() => openModal('viewAccident', { id: acc.id })} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-blue-500 hover:bg-blue-100 dark:hover:bg-blue-900/50" title="عرض"><i className="fas fa-eye"></i></button>
                                                
                                                {(statusInfo.status === 'قيد الإنجاز' || statusInfo.status === 'متأخرة') && (
                                                    <>
                                                        <button onClick={() => openModal('editAccident', { id: acc.id })} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700" title="تعديل"><i className="fas fa-edit"></i></button>
                                                        <button onClick={() => openModal('confirm', { title: "تأكيد الإنجاز", body: `هل أنت متأكد من إنجاز الحادث رقم "${acc.refNum}"؟`, confirmText: "نعم، إنجاز", color: "success", onConfirm: () => { setData(p => ({ ...p, accidents: p.accidents.map(a => a.id === acc.id ? {...a, status: 'completed'} : a)})); addToast('تم إنجاز الحادث.', 'success')} })} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-green-500 hover:bg-green-100 dark:hover:bg-green-900/50" title="إنجاز"><i className="fas fa-check"></i></button>
                                                    </>
                                                )}

                                                {statusInfo.status === 'منجزة' && (
                                                     <button onClick={() => openModal('sendAccident', { id: acc.id })} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-primary-500 hover:bg-primary-100 dark:hover:bg-primary-900/50" title="إرسال"><i className="fas fa-paper-plane"></i></button>
                                                )}
                                                
                                                {statusInfo.status === 'مرسلة' && (
                                                     <button onClick={() => openModal('confirm', { title: "تأكيد الأرشفة", body: `هل أنت متأكد من أرشفة الحادث رقم "${acc.refNum}"؟`, confirmText: "نعم، أرشفة", color: "info", onConfirm: () => { setData(p => ({ ...p, accidents: p.accidents.map(a => a.id === acc.id ? {...a, status: 'archived', archivedAt: new Date().toISOString()} : a)})); addToast('تم أرشفة الحادث.', 'success')} })} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-700" title="أرشفة"><i className="fas fa-archive"></i></button>
                                                )}

                                                <button onClick={() => openModal('confirm', { title: "تأكيد الحذف", body: `هل أنت متأكد من حذف الحادث رقم "${acc.refNum}"؟`, confirmText: "نعم، حذف", onConfirm: () => { setData(p => ({ ...p, accidents: p.accidents.filter(a => a.id !== acc.id)})); addToast('تم حذف الحادث.', 'success')} })} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50" title="حذف"><i className="fas fa-trash-alt"></i></button>
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};
export const ArchivePageComponent = () => {
    const { data, setData } = useData();
    const { openModal } = useModal();
    const { addToast } = useToast();
    const [activeTab, setActiveTab] = useState<ArchivePageEnum>(ArchivePageEnum.Tasks);
    const [searchTerm, setSearchTerm] = useState('');

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
    };

    const archivedTasks = useMemo(() => 
        data.tasks.filter(t => t.status === 'archived').sort((a, b) => new Date(b.archivedAt!).getTime() - new Date(a.archivedAt!).getTime()), 
    [data.tasks]);
    
    const archivedAccidents = useMemo(() => 
        data.accidents.filter(a => a.status === 'archived').sort((a, b) => new Date(b.archivedAt!).getTime() - new Date(a.archivedAt!).getTime()), 
    [data.accidents]);

    const filteredTasks = useMemo(() => {
        if (!searchTerm) return archivedTasks;
        const search = searchTerm.toLowerCase();
        return archivedTasks.filter(t => 
            t.title.toLowerCase().includes(search) || 
            t.assignee.toLowerCase().includes(search) || 
            (t.ref || '').toLowerCase().includes(search)
        );
    }, [archivedTasks, searchTerm]);

    const filteredAccidents = useMemo(() => {
        if (!searchTerm) return archivedAccidents;
        const search = searchTerm.toLowerCase();
        return archivedAccidents.filter(a => 
            a.refNum.toLowerCase().includes(search) || 
            a.unit.toLowerCase().includes(search) || 
            a.assignee.toLowerCase().includes(search)
        );
    }, [archivedAccidents, searchTerm]);

    const handleRestoreTask = (task: Task) => {
        openModal('confirm', {
            title: "استعادة المهمة",
            body: `هل أنت متأكد من استعادة المهمة: "${task.title}"؟ سيتم إعادتها إلى قائمة المهام قيد الإنجاز.`,
            confirmText: "نعم، استعادة",
            color: "info",
            onConfirm: () => {
                setData(p => ({ ...p, tasks: p.tasks.map(t => t.id === task.id ? { ...t, status: 'pending', archivedAt: undefined } : t)}));
                addToast('تم استعادة المهمة بنجاح.', 'success');
            }
        });
    };

    const handleDeleteTask = (task: Task) => {
        openModal('confirm', {
            title: "حذف نهائي للمهمة",
            body: `هل أنت متأكد من الحذف النهائي للمهمة: "${task.title}"؟ لا يمكن التراجع عن هذا الإجراء.`,
            confirmText: "نعم، حذف نهائي",
            onConfirm: () => {
                setData(p => ({ ...p, tasks: p.tasks.filter(t => t.id !== task.id)}));
                addToast('تم حذف المهمة نهائياً.', 'success');
            }
        });
    };

    const handleRestoreAccident = (acc: Accident) => {
        openModal('confirm', {
            title: "استعادة الحادث",
            body: `هل أنت متأكد من استعادة الحادث رقم "${acc.refNum}"؟ سيتم إعادته إلى قائمة الحوادث قيد الإنجاز.`,
            confirmText: "نعم، استعادة",
            color: "info",
            onConfirm: () => {
                setData(p => ({ ...p, accidents: p.accidents.map(a => a.id === acc.id ? { ...a, status: 'pending', archivedAt: undefined, archiveRefNum: undefined, archiveRefDate: undefined } : a)}));
                addToast('تم استعادة الحادث بنجاح.', 'success');
            }
        });
    };

    const handleDeleteAccident = (acc: Accident) => {
        openModal('confirm', {
            title: "حذف نهائي للحادث",
            body: `هل أنت متأكد من الحذف النهائي للحادث رقم "${acc.refNum}"؟ لا يمكن التراجع عن هذا الإجراء.`,
            confirmText: "نعم، حذف نهائي",
            onConfirm: () => {
                setData(p => ({ ...p, accidents: p.accidents.filter(a => a.id !== acc.id)}));
                addToast('تم حذف الحادث نهائياً.', 'success');
            }
        });
    };

    const TabButton = ({ tab, label }: { tab: ArchivePageEnum, label: string }) => (
        <button
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-semibold border-b-2 transition-colors ${
                activeTab === tab 
                ? 'border-primary-500 text-primary-600 dark:text-primary-400' 
                : 'border-transparent text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-200'
            }`}
        >
            {label}
        </button>
    );

    return (
        <div>
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6">
                <h1 className="text-3xl font-bold">الأرشيف</h1>
                <div className="flex items-center gap-3">
                    <button onClick={() => openModal('archiveExport')} className="h-10 px-4 flex items-center gap-2 bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-600 text-zinc-700 dark:text-zinc-200 font-semibold text-sm rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-600 transition-colors">
                        <i className="fas fa-file-export"></i> <span>تصدير الأرشيف</span>
                    </button>
                </div>
            </div>

            <div className="bg-white dark:bg-zinc-800 rounded-xl shadow-lg border border-zinc-200 dark:border-zinc-700 overflow-hidden">
                <div className="flex flex-col md:flex-row md:items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-700 gap-4">
                    <div className="flex items-center">
                        <TabButton tab={ArchivePageEnum.Tasks} label={`المهام المؤرشفة (${archivedTasks.length})`} />
                        <TabButton tab={ArchivePageEnum.Accidents} label={`الحوادث المؤرشفة (${archivedAccidents.length})`} />
                    </div>
                    <div className="relative">
                        <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-zinc-400"><i className="fas fa-search text-sm"></i></span>
                        <input 
                            type="text" 
                            placeholder="بحث في الأرشيف..." 
                            value={searchTerm} 
                            onChange={handleSearchChange} 
                            className="w-full md:w-64 h-10 pl-4 pr-10 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                        />
                    </div>
                </div>
                
                <div className="overflow-x-auto">
                    {activeTab === ArchivePageEnum.Tasks && (
                        <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-700">
                             <thead className="bg-zinc-50 dark:bg-zinc-700/50">
                                <tr>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">عنوان المهمة</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">المكلف</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">تاريخ الإنجاز</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">تاريخ الأرشفة</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">إجراءات</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-700">
                                {filteredTasks.length === 0 ? (
                                    <tr><td colSpan={5} className="p-6 text-center text-zinc-500"><div className="text-2xl mb-2"><i className="fas fa-archive"></i></div>لا توجد مهام مؤرشفة.</td></tr>
                                ) : (
                                    filteredTasks.map(task => (
                                        <tr key={task.id}>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-zinc-800 dark:text-zinc-100">{task.title}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{task.assignee}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{formatDate(task.completedAt)}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{formatDate(task.archivedAt)}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm">
                                                <div className="flex gap-2">
                                                    <button onClick={() => openModal('viewTask', { id: task.id })} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-blue-500 hover:bg-blue-100 dark:hover:bg-blue-900/50" title="عرض"><i className="fas fa-eye"></i></button>
                                                    <button onClick={() => handleRestoreTask(task)} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-green-500 hover:bg-green-100 dark:hover:bg-green-900/50" title="استعادة"><i className="fas fa-undo"></i></button>
                                                    <button onClick={() => handleDeleteTask(task)} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50" title="حذف نهائي"><i className="fas fa-trash-alt"></i></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}
                    {activeTab === ArchivePageEnum.Accidents && (
                        <table className="min-w-full divide-y divide-zinc-200 dark:divide-zinc-700">
                            <thead className="bg-zinc-50 dark:bg-zinc-700/50">
                                <tr>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">رقم الإرسال</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">الوحدة</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">مرجع الأرشفة</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">تاريخ الأرشفة</th>
                                    <th className="px-4 py-3 text-right text-xs font-medium text-zinc-500 dark:text-zinc-300 uppercase tracking-wider">إجراءات</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white dark:bg-zinc-800 divide-y divide-zinc-100 dark:divide-zinc-700">
                                {filteredAccidents.length === 0 ? (
                                    <tr><td colSpan={5} className="p-6 text-center text-zinc-500"><div className="text-2xl mb-2"><i className="fas fa-archive"></i></div>لا توجد حوادث مؤرشفة.</td></tr>
                                ) : (
                                    filteredAccidents.map(acc => (
                                        <tr key={acc.id}>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm font-medium text-zinc-800 dark:text-zinc-100">{acc.refNum}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{acc.unit}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{acc.archiveRefNum ? `${acc.archiveRefNum} بتاريخ ${formatDate(acc.archiveRefDate)}` : '--'}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm text-zinc-600 dark:text-zinc-300">{formatDate(acc.archivedAt)}</td>
                                            <td className="px-4 py-3 whitespace-nowrap text-sm">
                                                <div className="flex gap-2">
                                                    <button onClick={() => openModal('viewAccident', { id: acc.id })} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-blue-500 hover:bg-blue-100 dark:hover:bg-blue-900/50" title="عرض"><i className="fas fa-eye"></i></button>
                                                    <button onClick={() => handleRestoreAccident(acc)} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-green-500 hover:bg-green-100 dark:hover:bg-green-900/50" title="استعادة"><i className="fas fa-undo"></i></button>
                                                    <button onClick={() => handleDeleteAccident(acc)} className="w-8 h-8 rounded-full flex items-center justify-center transition-colors text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50" title="حذف نهائي"><i className="fas fa-trash-alt"></i></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    );
};

const SettingsSidebar = ({ activeTab, setActiveTab }: { activeTab: SettingsTab, setActiveTab: (tab: SettingsTab) => void }) => {
    const tabs = [
        { id: SettingsTab.Site, label: 'إعدادات الموقع', icon: 'fa-globe' },
        { id: SettingsTab.Users, label: 'إدارة المستخدمين', icon: 'fa-users' },
        { id: SettingsTab.CustomData, label: 'البيانات المخصصة', icon: 'fa-database' },
        { id: SettingsTab.AutoTasks, label: 'المهام التلقائية', icon: 'fa-robot' },
        { id: SettingsTab.SystemData, label: 'بيانات النظام', icon: 'fa-server' },
        { id: SettingsTab.About, label: 'حول المشروع', icon: 'fa-info-circle' },
    ];
    return (
        <nav className="md:w-56 flex-shrink-0">
            <ul className="space-y-1">
                {tabs.map(tab => (
                    <li key={tab.id}>
                        <button 
                            onClick={() => setActiveTab(tab.id)} 
                            className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-lg font-semibold text-sm text-right transition-colors ${
                                activeTab === tab.id
                                    ? 'bg-primary-500 text-white'
                                    : 'text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-700/50'
                            }`}
                        >
                            <i className={`fas ${tab.icon} w-5 text-center`}></i>
                            <span>{tab.label}</span>
                        </button>
                    </li>
                ))}
            </ul>
        </nav>
    );
};

const SiteSettings = ({ draftSettings, setDraftSettings, onSave }: { draftSettings: AppSettings, setDraftSettings: React.Dispatch<React.SetStateAction<AppSettings>>, onSave: () => void }) => {
    const { login } = useAuth();
    const { addToast } = useToast();
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const handleSave = () => {
        onSave();
        addToast("تم حفظ تغييرات الموقع بنجاح.", "success");
    };

    const handlePasswordSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (newPassword.length < 4) {
            addToast("كلمة المرور الجديدة يجب أن تكون 4 أحرف على الأقل.", "error"); return;
        }
        if (newPassword !== confirmPassword) {
            addToast("كلمتا المرور الجديدتان غير متطابقتين.", "error"); return;
        }
        const isCurrentValid = await login(currentPassword);
        if(!isCurrentValid) {
            addToast("كلمة المرور الحالية غير صحيحة.", "error"); return;
        }
        const newHashedPassword = await simpleHash(newPassword);
        setDraftSettings(s => ({...s, password: newHashedPassword}));
        // This save is special and direct, as it requires validation
        onSave(); 
        addToast("تم تغيير كلمة المرور بنجاح.", "success");
        setCurrentPassword(''); setNewPassword(''); setConfirmPassword('');
    };

    return (
        <div>
            <SettingsCard title="الإعدادات العامة" footer={
                 <div className="flex justify-end">
                    <button onClick={handleSave} className="h-10 px-5 flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-lg">حفظ التغييرات</button>
                </div>
            }>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">اسم المجموعة</label>
                        <select value={draftSettings.groupName} onChange={e => setDraftSettings(s => ({ ...s, groupName: e.target.value }))} className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg">
                            {GROUP_OPTIONS.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                        </select>
                    </div>
                </div>
            </SettingsCard>
            <SettingsCard title="تغيير كلمة المرور">
                <form onSubmit={handlePasswordSave} className="space-y-4">
                    <input type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="كلمة المرور الحالية" className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg" required />
                    <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="كلمة المرور الجديدة" className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg" required />
                    <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="تأكيد كلمة المرور الجديدة" className="w-full h-10 px-4 text-sm bg-zinc-100 dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg" required />
                    <div className="flex justify-end pt-2">
                        <button type="submit" className="h-10 px-5 flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white font-semibold text-sm rounded-lg">تحديث كلمة المرور</button>
                    </div>
                </form>
            </SettingsCard>
        </div>
    );
};

const UserSettings = ({ draftSettings, setDraftSettings, onSave }: { draftSettings: AppSettings, setDraftSettings: React.Dispatch<React.SetStateAction<AppSettings>>, onSave: () => void }) => (
    <DataListManager 
        title="إدارة المستخدمين"
        items={draftSettings.users}
        onUpdate={users => setDraftSettings(s => ({...s, users }))}
        placeholder="إضافة اسم مستخدم جديد..."
        onSave={onSave}
    />
);

const CustomDataSettings = ({ draftSettings, setDraftSettings, onSave }: { draftSettings: AppSettings, setDraftSettings: React.Dispatch<React.SetStateAction<AppSettings>>, onSave: () => void }) => (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DataListManager 
            title="إدارة الرتب"
            items={draftSettings.ranks}
            onUpdate={ranks => setDraftSettings(s => ({...s, ranks }))}
            placeholder="إضافة رتبة جديدة..."
            onSave={onSave}
        />
        <DataListManager 
            title="إدارة الوحدات"
            items={draftSettings.units}
            onUpdate={units => setDraftSettings(s => ({...s, units }))}
            placeholder="إضافة وحدة جديدة..."
            onSave={onSave}
        />
    </div>
);

const AutoTaskSettings = ({ draftSettings, setDraftSettings, onSave }: { draftSettings: AppSettings, setDraftSettings: React.Dispatch<React.SetStateAction<AppSettings>>, onSave: () => void }) => (
     <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DataListManager title="مهام نصف شهرية" items={draftSettings.autoTasks['semi-monthly']} onUpdate={items => setDraftSettings(s => ({...s, autoTasks: {...s.autoTasks, "semi-monthly": items}}))} placeholder="إضافة مهمة..." onSave={onSave} />
        <DataListManager title="مهام شهرية" items={draftSettings.autoTasks.monthly} onUpdate={items => setDraftSettings(s => ({...s, autoTasks: {...s.autoTasks, monthly: items}}))} placeholder="إضافة مهمة..." onSave={onSave} />
        <DataListManager title="مهام ثلاثية" items={draftSettings.autoTasks.quarterly} onUpdate={items => setDraftSettings(s => ({...s, autoTasks: {...s.autoTasks, quarterly: items}}))} placeholder="إضافة مهمة..." onSave={onSave} />
        <DataListManager title="مهام سداسية" items={draftSettings.autoTasks['semi-annually']} onUpdate={items => setDraftSettings(s => ({...s, autoTasks: {...s.autoTasks, "semi-annually": items}}))} placeholder="إضافة مهمة..." onSave={onSave} />
        <DataListManager title="مهام سنوية" items={draftSettings.autoTasks.annually} onUpdate={items => setDraftSettings(s => ({...s, autoTasks: {...s.autoTasks, annually: items}}))} placeholder="إضافة مهمة..." onSave={onSave} />
    </div>
);

const SystemDataSettings = () => {
    const { data, setData } = useData();
    const { addToast } = useToast();
    const { openModal } = useModal();
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleExport = () => {
        exportDataAsJson({ tasks: data.tasks, accidents: data.accidents }, `backup-${today()}.json`);
        addToast("تم تصدير البيانات بنجاح.", "success");
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const text = e.target?.result as string;
                const importedData = JSON.parse(text);

                // Basic validation
                if (Array.isArray(importedData.tasks) && Array.isArray(importedData.accidents)) {
                    openModal('confirm', {
                        title: "تأكيد الاستيراد",
                        body: "سيتم استبدال جميع البيانات الحالية بالبيانات الموجودة في الملف. هل أنت متأكد؟",
                        confirmText: "نعم، استيراد",
                        onConfirm: () => {
                            setData(importedData);
                            addToast("تم استيراد البيانات بنجاح.", "success");
                        }
                    });
                } else {
                    addToast("ملف غير صالح.", "error");
                }
            } catch (error) {
                addToast("خطأ في قراءة الملف.", "error");
            } finally {
                // Reset file input
                if(fileInputRef.current) fileInputRef.current.value = "";
            }
        };
        reader.readAsText(file);
    };

    return (
        <SettingsCard title="إدارة بيانات النظام">
            <div className="space-y-4">
                <p className="text-sm text-zinc-600 dark:text-zinc-300">
                    يمكنك تصدير نسخة احتياطية من جميع بياناتك (المهام والحوادث) كملف JSON، أو استيراد بيانات من نسخة احتياطية سابقة. <strong>ملاحظة:</strong> عملية الاستيراد ستقوم بمسح جميع البيانات الحالية.
                </p>
                <div className="flex gap-4">
                    <button onClick={handleExport} className="h-10 px-5 flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm rounded-lg">
                        <i className="fas fa-download"></i> تصدير البيانات
                    </button>
                    <button onClick={handleImportClick} className="h-10 px-5 flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white font-semibold text-sm rounded-lg">
                        <i className="fas fa-upload"></i> استيراد البيانات
                    </button>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".json" className="hidden" />
                </div>
            </div>
        </SettingsCard>
    );
};

const AboutProject = () => (
    <SettingsCard title="حول المشروع">
        <div className="prose prose-zinc dark:prose-invert">
            <p><strong>نظام إدارة المهام والحوادث</strong> هو تطبيق ويب متكامل تم تصميمه وتطويره خصيصاً لمكتب أمن الطرقات.</p>
            <p>الهدف من هذا النظام هو توفير أداة مركزية، سهلة الاستخدام، وفعالة لتسجيل، متابعة، وأرشفة جميع المهام وحوادث المرور التي يتم التعامل معها.</p>
            <h4>الميزات الرئيسية:</h4>
            <ul>
                <li><strong>إدارة المهام:</strong> إضافة وتعديل المهام، تحديد المكلفين والمواعيد النهائية، وتتبع حالتها.</li>
                <li><strong>إدارة الحوادث:</strong> تسجيل تفاصيل حوادث المرور، الأطراف المعنية، والنتائج.</li>
                <li><strong>الأرشفة الذكية:</strong> أرشفة المهام المكتملة والحوادث المرسلة بشكل منظم.</li>
                <li><strong>تقارير وتصدير:</strong> إمكانية تصدير قوائم المهام والحوادث للطباعة أو الأرشفة الخارجية.</li>
                <li><strong>واجهة حديثة:</strong> تصميم متجاوب يعمل على جميع الأجهزة، مع دعم للوضع الداكن.</li>
                <li><strong>أمان وخصوصية:</strong> جميع البيانات يتم تخزينها محلياً في المتصفح الخاص بك ولا يتم إرسالها إلى أي خادم.</li>
            </ul>
        </div>
    </SettingsCard>
);


export const SettingsPage = () => {
    const { settings, setSettings, data, setData } = useData();
    const { addToast } = useToast();
    const { fullReset } = useAuth();
    const [activeTab, setActiveTab] = useState<SettingsTab>(SettingsTab.Site);
    const [draftSettings, setDraftSettings] = useState<AppSettings>(() => JSON.parse(JSON.stringify(settings)));

    // Reset draft on settings change (e.g., password update) or tab change
    useEffect(() => {
        setDraftSettings(JSON.parse(JSON.stringify(settings)));
    }, [settings, activeTab]);

    const handleSave = () => {
        // Prevent password from being overwritten with null if not changed in SiteSettings
        const finalSettings = { ...draftSettings };
        if (!finalSettings.password) {
            finalSettings.password = settings.password;
        }
        setSettings(finalSettings);
    };

    const handleFullReset = () => {
         openModal('confirm', {
            title: "إعادة تعيين التطبيق بالكامل",
            body: "هل أنت متأكد من رغبتك في مسح جميع البيانات والإعدادات؟ لا يمكن التراجع عن هذا الإجراء.",
            confirmText: "نعم، مسح كل شيء",
            onConfirm: fullReset
        });
    }

    const openModal = useModal().openModal;

    const renderContent = () => {
        switch (activeTab) {
            case SettingsTab.Site: return <SiteSettings draftSettings={draftSettings} setDraftSettings={setDraftSettings} onSave={handleSave} />;
            case SettingsTab.Users: return <UserSettings draftSettings={draftSettings} setDraftSettings={setDraftSettings} onSave={handleSave} />;
            case SettingsTab.CustomData: return <CustomDataSettings draftSettings={draftSettings} setDraftSettings={setDraftSettings} onSave={handleSave} />;
            case SettingsTab.AutoTasks: return <AutoTaskSettings draftSettings={draftSettings} setDraftSettings={setDraftSettings} onSave={handleSave} />;
            case SettingsTab.SystemData: return <SystemDataSettings />;
            case SettingsTab.About: return <AboutProject />;
            default: return null;
        }
    };
    
    return (
        <div>
            <h1 className="text-3xl font-bold mb-6">الإعدادات</h1>
            <div className="flex flex-col md:flex-row gap-8">
                <SettingsSidebar activeTab={activeTab} setActiveTab={setActiveTab} />
                <div className="flex-1">
                    {renderContent()}

                    {activeTab === SettingsTab.SystemData && (
                        <SettingsCard title="منطقة الخطر">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h4 className="font-semibold">إعادة تعيين التطبيق</h4>
                                    <p className="text-sm text-zinc-600 dark:text-zinc-300">سيؤدي هذا إلى حذف جميع المهام والحوادث والإعدادات بشكل دائم.</p>
                                </div>
                                <button onClick={handleFullReset} className="h-10 px-5 flex-shrink-0 bg-red-600 hover:bg-red-700 text-white font-semibold text-sm rounded-lg shadow-lg shadow-red-500/30">
                                    مسح كل البيانات
                                </button>
                            </div>
                        </SettingsCard>
                    )}
                </div>
            </div>
        </div>
    );
};
