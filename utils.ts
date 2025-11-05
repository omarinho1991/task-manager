import React, { useState } from 'react';
import { AppSettings, Task, Accident, TaskStatus, AccidentStatus, AppData } from '../types';

// --- CONSTANTS ---
export const GROUP_OPTIONS = [
    "المجموعة الإقليمية للدرك الوطني بأدرار", "المجموعة الإقليمية للدرك الوطني بالشلف", "المجموعة الإقليمية للدرك الوطني بالأغواط", "المجموعة الإقليمية للدرك الوطني بأم البواقي", "المجموعة الإقليمية للدرك الوطني بباتنة", "المجموعة الإقليمية للدرك الوطني ببجاية", "المجموعة الإقليمية للدرك الوطني ببسكرة", "المجموعة الإقليمية للدرك الوطني ببشار", "المجموعة الإقليمية للدرك الوطني بالبليدة", "المجموعة الإقليمية للدرك الوطني بالبويرة", "المجموعة الإقليمية للدرك الوطنية بتمنراست", "المجموعة الإقليمية للدرك الوطنية بتبسة", "المجموعة الإقليمية للدرك الوطنية بتلمسان", "المجموعة الإقليمية للدرك الوطنية بتيارت", "المجموعة الإقليمية للدرك الوطنية بتيزي وزو", "المجموعة الإقليمية للدرك الوطنية بالجزائر", "المجموعة الإقليمية للدرك الوطنية بالجلفة", "المجموعة الإقليمية للدرك الوطنية بجيجل", "المجموعة الإقليمية للدرك الوطنية بسطيف", "المجموعة الإقليمية للدرك الوطنية بسعيدة", "المجموعة الإقليمية للدرك الوطنية بسكيكدة", "المجموعة الإقليمية للدرك الوطنية بسيدي بلعباس", "المجموعة الإقليمية للدرك الوطنية بعنابة", "المجموعة الإقليمية للدرك الوطنية بقالمة", "المجموعة الإقليمية للدرك الوطنية بقسنطينة", "المجموعة الإقليمية للدرك الوطنية بالمدية", "المجموعة الإقليمية للدرك الوطنية بمستغانم", "المجموعة الإقليمية للدرك الوطنية بالمسيلة", "المجموعة الإقليمية للدرك الوطنية بمعسكر", "المجموعة الإقليمية للدرك الوطنية بورقلة", "المجموعة الإقليمية للدرك الوطنية بوهران", "المجموعة الإقليمية للدرك الوطنية بالبيض", "المجموعة الإقليمية للدرك الوطنية بإيليزي", "المجموعة الإقليمية للدرك الوطنية ببرج بوعريريج", "المجموعة الإقليمية للدرك الوطني ببومرداس", "المجموعة الإقليمية للدرك الوطنية بالطارف", "المجموعة الإقليمية للدرك الوطنية بتندوف", "المجموعة الإقليمية للدرك الوطنية بتيسمسيلت", "المجموعة الإقليمية للدرك الوطنية بالوادي", "المجموعة الإقليمية للدرك الوطنية بخنشلة", "المجموعة الإقليمية للدرك الوطنية بسوق أهراس", "المجموعة الإقليمية للدرك الوطنية بتيبازة", "المجموعة الإقليمية للدرك الوطنية بميلة", "المجموعة الإقليمية للدرك الوطنية بعين الدفلى", "المجموعة الإقليمية للدرك الوطنية بالنعامة", "المجموعة الإقليمية للدرك الوطنية بعين تموشنت", "المجموعة الإقليمية للدرك الوطنية بغرداية", "المجموعة الإقليمية للدرك الوطنية بغليزان", "المجموعة الإقليمية للدرك الوطنية بتيميمون", "المجموعة الإقليمية للدرك الوطنية ببرج باجي مختار", "المجموعة الإقليمية للدرك الوطنية بأولاد جلال", "المجموعة الإقليمية للدرك الوطنية ببني عباس", "المجموعة الإقليمية للدرك الوطنية بعين صالح", "المجموعة الإقليمية للدرك الوطنية بعين قزام", "المجموعة الإقليمية للدرك الوطنية بتوقرت", "المجموعة الإقليمية للدرك الوطنية بجانت", "المجموعة الإقليمية للدرك الوطنية بالمغير", "المجموعة الإقليمية للدرك الوطنية بالمنيعة"
];

export const DEFAULT_SETTINGS: AppSettings = {
    groupName: GROUP_OPTIONS[0],
    darkMode: false,
    password: null,
    users: ["المستخدم الافتراضي"],
    ranks: ["رتبة افتراضية"],
    units: ["الفرقة الإقليمية للدرك الوطني بـ XX", "فرقة أمن الطرقات للدرك الوطني بـ XX"],
    autoTasks: { "semi-monthly": [], "monthly": [], "quarterly": [], "semi-annually": [], "annually": [] },
    lastAutoTaskCheck: null,
};


export const DEFAULT_DATA: AppData = {
    tasks: [],
    accidents: [],
};


// --- UTILITY FUNCTIONS ---
export const generateId = () => `id_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
export const formatDate = (dateString?: string) => {
    if (!dateString) return '--';
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return '--';
        return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
    } catch (e) { return dateString; }
};
export const simpleHash = async (str: string): Promise<string | null> => {
    if (!str) return null;
    const data = new TextEncoder().encode(str);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
};
export const today = () => new Date().toISOString().split('T')[0];

/**
 * Injects HTML content into a dedicated print area and triggers the browser's print dialog.
 * This function relies on a div with id="print-area" and @media print styles in index.html.
 * @param {string} htmlContent The HTML string to be printed.
 */
export const triggerPrint = (htmlContent: string) => {
    const printArea = document.getElementById('print-area');
    if (!printArea) {
        console.error("Printing failed: #print-area element not found in the DOM.");
        alert("خطأ في الطباعة: لم يتم العثور على منطقة الطباعة.");
        return;
    }
    printArea.innerHTML = htmlContent;
    setTimeout(() => {
        window.print();
        printArea.innerHTML = '';
    }, 100);
};

/**
 * Creates and triggers a download for a JSON file containing the provided data.
 * @param {object} data The data object to be exported.
 * @param {string} filename The desired name for the downloaded file.
 */
export const exportDataAsJson = (data: object, filename: string) => {
    try {
        const jsonString = JSON.stringify(data, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    } catch (error) {
        console.error("Failed to export data as JSON:", error);
        alert("فشل تصدير البيانات.");
    }
};

export const getTaskStatus = (task: Task): TaskStatus => {
    if (task.status === 'archived') return { status: 'مؤرشفة', label: 'مؤرشفة', class: 'sent' };
    if (task.isAutoTask) {
        if (task.status === 'completed') return { status: 'منجز', label: 'منجز', class: 'auto-done' };
        const now = new Date();
        const deadline = task.deadline ? new Date(task.deadline) : null;
        if (deadline) deadline.setHours(23, 59, 59, 999);
        now.setHours(0, 0, 0, 0);
        if (deadline && now > deadline) return { status: 'متأخرة', label: 'غير منجزة (متأخرة)', class: 'late' };
        return { status: 'قيد الإنجاز', label: 'غير منجزة', class: 'uncompleted' };
    }
    if (task.status === 'completed') return { status: 'مكتملة', label: 'مكتملة', class: 'completed' };
    const now = new Date();
    const deadline = task.deadline ? new Date(task.deadline) : null;
    if (deadline) deadline.setHours(23, 59, 59, 999);
    now.setHours(0, 0, 0, 0);
    if (deadline && now > deadline) return { status: 'متأخرة', label: 'متأخرة', class: 'late' };
    return { status: 'قيد الإنجاز', label: 'قيد الإنجاز', class: 'pending' };
};

export const getAccidentStatus = (acc: Accident): AccidentStatus => {
    if (acc.status === 'archived') return { status: 'مؤرشف', label: 'مؤرشف', class: 'sent', isLate: false };
    if (acc.status === 'sent') return { status: 'مرسلة', label: 'مرسلة', class: 'sent', isLate: false };
    if (acc.status === 'completed') return { status: 'منجزة', label: 'منجزة', class: 'done', isLate: false };
    const refDate = new Date(acc.refDate);
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(new Date().getDate() - 7);
    const isLate = refDate < sevenDaysAgo;
    if (acc.status === 'late' || (isLate && acc.status === 'pending')) {
        return { status: 'متأخرة', label: 'متأخرة', class: 'late', isLate: true };
    }
    return { status: 'قيد الإنجاز', label: 'قيد الإنجاز', class: 'pending', isLate: false };
};


// --- LOCAL STORAGE HOOK ---
export function useLocalStorage<T,>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
    const [storedValue, setStoredValue] = useState<T>(() => {
        try {
            const item = window.localStorage.getItem(key);
            return item ? JSON.parse(item) : initialValue;
        } catch (error) {
            console.error(error);
            return initialValue;
        }
    });

    const setValue: React.Dispatch<React.SetStateAction<T>> = (value) => {
        try {
            const valueToStore = value instanceof Function ? value(storedValue) : value;
            setStoredValue(valueToStore);
            window.localStorage.setItem(key, JSON.stringify(valueToStore));
        } catch (error) {
            console.error(error);
        }
    };

    return [storedValue, setValue];
}
