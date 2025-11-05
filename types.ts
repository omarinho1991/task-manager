
export interface Task {
  id: string;
  createdAt: string; // YYYY-MM-DD
  isAutoTask: boolean;
  title: string;
  ref?: string;
  refDate?: string; // YYYY-MM-DD
  source?: string;
  deadline?: string; // YYYY-MM-DD
  assignee: string;
  status: 'pending' | 'completed' | 'archived';
  notes: string[];
  completedAt?: string; // YYYY-MM-DD
  archivedAt?: string; // ISO String
}

export interface AccidentParty {
  name: string;
  rank: string;
  unit: string;
}

export interface Accident {
  id: string;
  createdAt: string; // YYYY-MM-DD
  unit: string;
  refNum: string;
  refDate: string; // YYYY-MM-DD
  type: 'مادي' | 'جسماني' | 'مميت' | '';
  nature: 'عسكري' | 'درك وطني' | 'مدني طرفه عسكري' | 'مدني طرفه دركي' | 'آخر' | '';
  assignee: string;
  kills: number;
  injuries: number;
  status: 'pending' | 'completed' | 'sent' | 'archived' | 'late';
  parties: AccidentParty[];
  notes: string[];
  archiveRefNum?: string;
  archiveRefDate?: string; // YYYY-MM-DD
  archivedAt?: string; // ISO String
}

export interface AutoTasks {
  "semi-monthly": string[];
  "monthly": string[];
  "quarterly": string[];
  "semi-annually": string[];
  "annually": string[];
}

export interface AppSettings {
  groupName: string;
  darkMode: boolean;
  password?: string | null;
  users: string[];
  ranks: string[];
  units: string[];
  autoTasks: AutoTasks;
  lastAutoTaskCheck: string | null;
}

export interface AppData {
  tasks: Task[];
  accidents: Accident[];
}

// FIX: Export ModalType to be used across the application for modal handling.
export type ModalType =
  | 'addTask'
  | 'editTask'
  | 'viewTask'
  | 'addAccident'
  | 'editAccident'
  | 'viewAccident'
  | 'sendAccident'
  | 'confirm'
  | 'taskExport'
  | 'accidentExport'
  | 'archiveExport'
  | null;

export enum Page {
  Summary = 'summaryView',
  Tasks = 'tasksView',
  Accidents = 'accidentsView',
  Archive = 'archiveView',
  Settings = 'settingsView',
}

export enum SettingsTab {
    Site = 'siteSettings',
    Users = 'userSettings',
    CustomData = 'customDataSettings',
    AutoTasks = 'autoTaskSettings',
    SystemData = 'systemDataSettings',
    About = 'aboutProjectSettings',
}

export enum ArchivePage {
  Tasks = 'tasks',
  Accidents = 'accidents',
}

export type TaskStatus = {
  status: string;
  label: string;
  class: string;
};

export type AccidentStatus = {
  status: string;
  label: string;
  class: string;
  isLate: boolean;
};