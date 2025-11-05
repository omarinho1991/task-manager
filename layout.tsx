import React, { useState, useEffect, useMemo } from 'react';
import { useData, useAuth, useModal } from './contexts';
import { SummaryPage, TasksPage, AccidentsPage, ArchivePageComponent, SettingsPage } from './pages';
import { Page } from '../types';

const SearchResults = ({ query, close }: { query: string, close: () => void }) => {
    const { data } = useData();
    const { openModal } = useModal();

    const results = useMemo(() => {
        if (query.length < 2) return { tasks: [], accidents: [] };
        const q = query.toLowerCase();
        const tasks = data.tasks.filter(t => t.status !== 'archived' && (t.title.toLowerCase().includes(q) || (t.ref || '').toLowerCase().includes(q)));
        const accidents = data.accidents.filter(a => a.status !== 'archived' && (a.refNum.toLowerCase().includes(q) || a.unit.toLowerCase().includes(q)));
        return { tasks, accidents };
    }, [query, data]);

    const handleTaskClick = (id: string) => {
        openModal('viewTask', { id });
        close();
    };
    const handleAccidentClick = (id: string) => {
        openModal('viewAccident', { id });
        close();
    };

    if (query.length < 2) return null;

    return (
        <div className="absolute top-full mt-2 w-full max-w-lg bg-white dark:bg-zinc-800 rounded-lg shadow-xl border border-zinc-200 dark:border-zinc-700 max-h-96 overflow-y-auto">
            {results.tasks.length === 0 && results.accidents.length === 0 ? (
                <p className="p-4 text-center text-sm text-zinc-500">لا توجد نتائج.</p>
            ) : (
                <>
                    {results.tasks.length > 0 && (
                        <div>
                            <h4 className="text-xs font-bold uppercase text-zinc-400 p-3 border-b dark:border-zinc-700">المهام</h4>
                            <ul>
                                {results.tasks.map(task => (
                                    <li key={task.id}><button onClick={() => handleTaskClick(task.id)} className="w-full text-right p-3 hover:bg-zinc-50 dark:hover:bg-zinc-700/50 text-sm">{task.title}</button></li>
                                ))}
                            </ul>
                        </div>
                    )}
                    {results.accidents.length > 0 && (
                        <div>
                            <h4 className="text-xs font-bold uppercase text-zinc-400 p-3 border-b dark:border-zinc-700">الحوادث</h4>
                            <ul>
                                {results.accidents.map(acc => (
                                    <li key={acc.id}><button onClick={() => handleAccidentClick(acc.id)} className="w-full text-right p-3 hover:bg-zinc-50 dark:hover:bg-zinc-700/50 text-sm">{`حادث رقم ${acc.refNum} - ${acc.unit}`}</button></li>
                                ))}
                            </ul>
                        </div>
                    )}
                </>
            )}
        </div>
    );
};

export const MainApp = () => {
    const [currentPage, setCurrentPage] = useState<Page>(Page.Summary);
    const [isSidebarOpen, setSidebarOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    return (
        <div className="flex h-screen">
          <Sidebar currentPage={currentPage} setCurrentPage={setCurrentPage} isOpen={isSidebarOpen} setIsOpen={setSidebarOpen} />
          { isSidebarOpen && <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 bg-black/30 z-30 md:hidden"></div>}

          <div className="flex-1 flex flex-col h-screen overflow-y-auto mr-0 md:mr-60 transition-all duration-300">
            <Header onMenuClick={() => setSidebarOpen(true)} searchQuery={searchQuery} setSearchQuery={setSearchQuery} />
            
            <main className="flex-1 p-4 md:p-8 overflow-y-auto">
                 <div className={`${currentPage === Page.Summary ? 'block' : 'hidden'} animate-fade-in`}>
                    <SummaryPage />
                </div>
                 <div className={`${currentPage === Page.Tasks ? 'block' : 'hidden'} animate-fade-in`}>
                    <TasksPage />
                </div>
                <div className={`${currentPage === Page.Accidents ? 'block' : 'hidden'} animate-fade-in`}>
                    <AccidentsPage />
                </div>
                <div className={`${currentPage === Page.Archive ? 'block' : 'hidden'} animate-fade-in`}>
                    <ArchivePageComponent />
                </div>
                <div className={`${currentPage === Page.Settings ? 'block' : 'hidden'} animate-fade-in`}>
                    <SettingsPage />
                </div>
            </main>

            <Footer />
          </div>
        </div>
    );
};

const Sidebar = ({ currentPage, setCurrentPage, isOpen, setIsOpen }: { currentPage: Page, setCurrentPage: (page: Page) => void, isOpen: boolean, setIsOpen: (isOpen: boolean) => void }) => {
  const { settings } = useData();
  const navLinks = [
    { id: Page.Summary, icon: 'fa-home-alt', label: 'الملخص' },
    { id: Page.Tasks, icon: 'fa-tasks', label: 'إدارة المهام' },
    { id: Page.Accidents, icon: 'fa-car-crash', label: 'حوادث المرور' },
    { id: Page.Archive, icon: 'fa-archive', label: 'الأرشيف' },
    { id: Page.Settings, icon: 'fa-cog', label: 'الإعدادات' },
  ];

  const handleNavClick = (pageId: Page) => {
    setCurrentPage(pageId);
    setIsOpen(false);
  }

  return (
    <nav className={`fixed top-0 right-0 h-full w-60 bg-white/50 dark:bg-zinc-800/50 backdrop-blur-xl border-l border-zinc-200/80 dark:border-zinc-700/80 z-40 transition-transform duration-300 ${isOpen ? 'translate-x-0' : 'translate-x-full'} md:translate-x-0`}>
        <div className="flex flex-col h-full p-4">
            <div className="text-center pt-4 pb-6 px-2">
                <h1 className="text-lg font-bold text-primary-600 dark:text-primary-500">مكتب أمن الطرقات</h1>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">{settings.groupName}</p>
            </div>
            <ul className="flex-grow space-y-2">
                {navLinks.map(link => (
                    <li key={link.id}>
                        <a href="#" 
                            onClick={(e) => { e.preventDefault(); handleNavClick(link.id); }}
                            className={`flex items-center gap-3 px-4 py-2.5 rounded-lg font-semibold text-sm transition-colors ${
                                currentPage === link.id
                                ? 'bg-primary-500 text-white'
                                : 'text-zinc-700 dark:text-zinc-200 hover:bg-primary-500 hover:text-white dark:hover:bg-primary-600'
                            }`}
                        >
                            <i className={`fas ${link.icon} w-5 text-center`}></i>
                            <span>{link.label}</span>
                        </a>
                    </li>
                ))}
            </ul>
        </div>
    </nav>
  );
};


const Header = ({ onMenuClick, searchQuery, setSearchQuery }: { onMenuClick: () => void, searchQuery: string, setSearchQuery: (q: string) => void }) => {
  const { settings, setSettings } = useData();
  const { lockScreen } = useAuth();
  
  const toggleTheme = () => {
    setSettings(s => ({...s, darkMode: !s.darkMode}));
  };

  return (
    <header className="sticky top-0 z-30 bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl border-b border-zinc-200/80 dark:border-zinc-700/80">
        <div className="flex items-center justify-between h-16 px-4 md:px-8">
            <div className="relative flex-1 max-w-lg">
                <span className="absolute inset-y-0 right-0 flex items-center pr-3 text-zinc-400">
                    <i className="fas fa-search text-sm"></i>
                </span>
                <input 
                    type="text" 
                    placeholder="بحث سريع في المهام والحوادث..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onBlur={() => setTimeout(() => setSearchQuery(''), 200)} // Hide results on blur with a small delay
                    className="w-full h-10 pl-4 pr-10 text-sm bg-zinc-100 dark:bg-zinc-800 border border-transparent dark:border-zinc-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 focus:bg-white dark:focus:bg-zinc-900 transition-all"
                />
                <SearchResults query={searchQuery} close={() => setSearchQuery('')} />
            </div>
            
            <div className="flex items-center gap-2 mr-auto ml-4">
                 <button onClick={toggleTheme} className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800">
                    <i className="fas fa-sun block dark:hidden"></i>
                    <i className="fas fa-moon hidden dark:block"></i>
                </button>
                <button onClick={lockScreen} className="w-10 h-10 rounded-full flex items-center justify-center text-red-500 hover:bg-red-100 dark:hover:bg-red-900/50" title="قفل الجلسة">
                    <i className="fas fa-lock"></i>
                </button>
                <button onClick={onMenuClick} className="w-10 h-10 rounded-full flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 md:hidden">
                    <i className="fas fa-bars"></i>
                </button>
            </div>
        </div>
    </header>
  );
};

const Footer = () => {
    const [time, setTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setTime(new Date()), 60000);
        return () => clearInterval(timer);
    }, []);

    const timeString = time.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: false, numberingSystem: 'latn' });
    const dateString = time.toLocaleDateString('ar-EG', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', numberingSystem: 'latn' });

    return (
        <footer className="mt-auto px-8 py-3 bg-white/60 dark:bg-zinc-900/60 backdrop-blur-xl border-t border-zinc-200/80 dark:border-zinc-700/80 text-center">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{`${timeString} | ${dateString}`}</p>
        </footer>
    );
};
