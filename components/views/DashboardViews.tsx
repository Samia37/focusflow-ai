import React, { useState, useEffect, useRef } from 'react';
import { useGoogleLogin } from '@react-oauth/google';
import { AppState, Task, FeedData, CalendarEvent, TaskStatus, FinanceItem, MindfulnessSession, Habit, RoutineItem, FollowingItem, LearningPath, Goal, DocumentItem, EmailAccount, EmailMessage, UserSettings, GoalTarget, GratitudeEntry, Persona, SocialAccount } from '../../types';
import { 
    Plus, Search, Filter, Calendar as CalIcon, Clock, Mail, FileText, Globe, Target, 
    RefreshCw, ExternalLink, Columns, List, GanttChartSquare, Paperclip, Timer, Tag, Flag, 
    DollarSign, TrendingUp, Flower2, Wind, Bell, AlertCircle, Activity, BookOpen, 
    Youtube, BrainCircuit, Table, Bot, Share2, Facebook, Instagram, Linkedin, Twitter, 
    CheckSquare, Sparkles, X, ChevronRight, Check, Trophy, AlertTriangle, Inbox, 
    ArrowRight, Presentation, Star, Trash2, Play, LayoutDashboard, Archive, Layers,
    Mic, Heart, UserCog, Save, Languages, MessageSquare, Pause, RotateCcw, Link2,
    Cloud, HardDrive, Phone, Video, Hash,
    UserPlus, Smile, Sun, Leaf, Droplets, Flame, Shield, Briefcase, User
} from 'lucide-react';

// --- Shared Components ---
const SectionHeader = ({ title, action }: { title: string, action?: React.ReactNode }) => (
    <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h2>
        {action}
    </div>
);

// --- Task Components ---
const TaskCard: React.FC<{ task: Task; onClick: () => void; onDelete?: (id: string) => void }> = ({ task, onClick, onDelete }) => (
    <div onClick={onClick} className="bg-white dark:bg-slate-800/50 p-4 rounded-xl border border-slate-200 dark:border-slate-700/50 hover:shadow-md hover:border-indigo-500/30 transition-all group shadow-sm flex flex-col h-full cursor-pointer relative">
        {onDelete && (
            <button 
                onClick={(e) => { e.stopPropagation(); onDelete(task.id); }}
                className="absolute top-2 right-2 p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg opacity-0 group-hover:opacity-100 transition-all z-10"
            >
                <Trash2 size={14}/>
            </button>
        )}
        <div className="flex justify-between items-start mb-2 pr-6">
            <div className="flex items-center gap-2">
                <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded border ${
                    task.priority === 'high' ? 'border-red-200 bg-red-50 text-red-600 dark:border-red-500/30 dark:text-red-400 dark:bg-red-500/10' :
                    task.priority === 'medium' ? 'border-amber-200 bg-amber-50 text-amber-600 dark:border-yellow-500/30 dark:text-yellow-400 dark:bg-yellow-500/10' :
                    'border-blue-200 bg-blue-50 text-blue-600 dark:border-blue-500/30 dark:text-blue-400 dark:bg-blue-500/10'
                }`}>{task.priority}</span>
                {task.platform === 'clickup' && <span className="text-[10px] text-slate-400">ClickUp</span>}
            </div>
            <div className="flex items-center gap-2">
                {task.reminder && <Bell size={14} className="text-indigo-500 fill-current" />}
            </div>
        </div>
        
        {task.project && <div className="text-[10px] font-bold text-indigo-500 uppercase tracking-wide mb-1">{task.project}</div>}
        <h4 className="font-semibold text-slate-800 dark:text-slate-200 mb-1">{task.title}</h4>
        
        {task.description && <p className="text-xs text-slate-500 mb-3 line-clamp-2">{task.description}</p>}

        {task.tags && task.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
                {task.tags.map(tag => (
                    <span key={tag} className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 px-1.5 py-0.5 rounded flex items-center gap-1">
                        <Tag size={8}/> {tag}
                    </span>
                ))}
            </div>
        )}

        <div className="flex items-center gap-3 text-xs text-slate-500 mt-auto border-t border-slate-100 dark:border-slate-700/50 pt-2 flex-wrap">
            {task.deadline && (
                <div className={`flex items-center gap-1 ${new Date(task.deadline) < new Date() ? 'text-red-500' : ''}`}>
                    <CalIcon size={12} />
                    <span>{new Date(task.deadline).toLocaleDateString()}</span>
                </div>
            )}
            <div className="flex items-center gap-1">
                <Timer size={12} className={task.timeTracked > (task.estimatedTime || 0) && (task.estimatedTime || 0) > 0 ? 'text-red-500' : ''}/>
                <span>{task.timeTracked}m {task.estimatedTime ? `/ ${task.estimatedTime}m` : ''}</span>
            </div>
        </div>
    </div>
);

export const TasksView: React.FC<{ 
    tasks: Task[]; 
    events?: CalendarEvent[]; 
    onUpdateTask: (id: string, updates: Partial<Task>) => void; 
    onAddTask: (task: Task) => void;
    onDeleteTask?: (id: string) => void;
}> = ({ tasks, events = [], onUpdateTask, onAddTask, onDeleteTask }) => {
    const [viewMode, setViewMode] = useState<'list' | 'board' | 'timeline' | 'calendar'>('list');
    const [priorityFilter, setPriorityFilter] = useState<'all' | 'low' | 'medium' | 'high'>('all');
    const [activeTask, setActiveTask] = useState<Task | null>(null);
    const [isCreating, setIsCreating] = useState(false);

    const handleSaveTask = (task: Task) => {
        if (isCreating) {
            onAddTask({...task, id: Date.now().toString()}); 
        } else {
            onUpdateTask(task.id, task);
        }
        setActiveTask(null);
        setIsCreating(false);
    };

    const handleDeleteFromModal = () => {
        if (activeTask && onDeleteTask && window.confirm(`Are you sure you want to delete "${activeTask.title}"? This cannot be undone.`)) {
            onDeleteTask(activeTask.id);
            setActiveTask(null);
            setIsCreating(false);
        }
    };

    const statuses: TaskStatus[] = ['todo', 'in-progress', 'hold', 'stuck', 'done', 'archived'];
    const filteredTasks = tasks.filter(task => priorityFilter === 'all' || task.priority === priorityFilter);

    const openNewTaskModal = () => {
        setIsCreating(true);
        setActiveTask({
            id: '',
            title: '',
            status: 'todo',
            platform: 'local',
            priority: 'medium',
            tags: [],
            timeTracked: 0,
            estimatedTime: 0,
            attachments: [],
            checklist: []
        });
    };

    return (
        <div className="space-y-6 relative">
            <SectionHeader title="Tasks & Projects" action={
                <button 
                    onClick={openNewTaskModal}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all"
                >
                    <Plus size={16} /> New Task
                </button>
            }/>
            
            <div className="flex flex-col md:flex-row justify-between gap-4 mb-6 border-b border-slate-200 dark:border-slate-800 pb-4">
                <div className="flex gap-1 bg-slate-100 dark:bg-slate-900 p-1 rounded-lg overflow-x-auto">
                    {[
                        { id: 'list', icon: <List size={16} />, label: 'List' }, 
                        { id: 'board', icon: <Columns size={16} />, label: 'Board' },
                        { id: 'timeline', icon: <GanttChartSquare size={16} />, label: 'Timeline' },
                        { id: 'calendar', icon: <CalIcon size={16} />, label: 'Calendar' }
                    ].map(mode => (
                        <button key={mode.id} onClick={() => setViewMode(mode.id as any)} className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all whitespace-nowrap ${viewMode === mode.id ? 'bg-white dark:bg-indigo-600 text-indigo-600 dark:text-white shadow-sm' : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'}`}>{mode.icon} {mode.label}</button>
                    ))}
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase">Filter Priority:</span>
                    {(['all', 'high', 'medium', 'low'] as const).map(p => (
                        <button key={p} onClick={() => setPriorityFilter(p)} className={`px-3 py-1 rounded-full text-xs font-bold capitalize transition-colors ${priorityFilter === p ? 'bg-slate-800 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>{p}</button>
                    ))}
                </div>
            </div>

            {viewMode === 'board' && (
                <div className="flex gap-4 overflow-x-auto pb-4 h-[calc(100vh-280px)]">
                    {statuses.filter(s => s !== 'archived').map(status => (
                        <div key={status} className="min-w-[280px] w-[280px] flex flex-col">
                             <div className="flex items-center justify-between mb-3 px-1"><h3 className="font-bold text-slate-700 dark:text-slate-300 capitalize text-sm">{status.replace('-', ' ')}</h3><span className="text-xs text-slate-500 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded-full">{filteredTasks.filter(t => t.status === status).length}</span></div>
                             <div className="flex-1 bg-slate-50 dark:bg-slate-900/30 rounded-xl p-2 space-y-3 overflow-y-auto border border-slate-200 dark:border-slate-800/50">
                                {filteredTasks.filter(t => t.status === status).map(task => (<TaskCard key={task.id} task={task} onClick={() => { setIsCreating(false); setActiveTask(task); }} onDelete={onDeleteTask} />))}
                                <button onClick={openNewTaskModal} className="w-full py-2 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg text-slate-400 text-xs font-bold hover:border-indigo-500 hover:text-indigo-500 transition-colors">+ Add Task</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {viewMode === 'list' && (
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-sm">
                    <div className="grid grid-cols-12 gap-4 p-3 bg-slate-50 dark:bg-slate-800/50 text-xs font-bold text-slate-500 uppercase border-b border-slate-200 dark:border-slate-800">
                        <div className="col-span-5">Name</div>
                        <div className="col-span-2">Status</div>
                        <div className="col-span-2">Due Date</div>
                        <div className="col-span-2">Priority</div>
                        <div className="col-span-1 text-right">Time</div>
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredTasks.map(task => (
                            <div key={task.id} onClick={() => { setIsCreating(false); setActiveTask(task); }} className="grid grid-cols-12 gap-4 p-3 items-center hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer group">
                                <div className="col-span-5 font-medium text-slate-900 dark:text-slate-200">
                                    <div className="flex items-center gap-2">
                                        <div className={`w-2 h-2 rounded-full ${task.status === 'done' ? 'bg-green-500' : 'bg-slate-300'}`}></div>
                                        {task.title}
                                    </div>
                                    <div className="flex gap-2 ml-4 mt-1">
                                        {task.project && <span className="text-[10px] text-indigo-500 font-bold uppercase">{task.project}</span>}
                                        {task.tags?.map(t => <span key={t} className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-800 px-1 rounded">{t}</span>)}
                                    </div>
                                </div>
                                <div className="col-span-2">
                                    <span className="text-[10px] px-2 py-0.5 rounded uppercase bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700">{task.status}</span>
                                </div>
                                <div className="col-span-2 text-sm text-slate-500">
                                    {task.deadline ? new Date(task.deadline).toLocaleDateString() : '-'}
                                </div>
                                <div className="col-span-2">
                                    <Flag size={14} className={`${task.priority === 'high' ? 'text-red-500' : task.priority === 'medium' ? 'text-amber-500' : 'text-blue-500'}`} />
                                </div>
                                <div className="col-span-1 text-right text-xs text-slate-400 flex justify-end items-center gap-2">
                                    {task.estimatedTime ? `${task.estimatedTime}m` : '-'}
                                    {onDeleteTask && (
                                        <button onClick={(e) => { e.stopPropagation(); onDeleteTask(task.id); }} className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 transition-opacity">
                                            <Trash2 size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTask && (
                <div className="fixed inset-0 z-50 flex justify-end">
                    <div className="absolute inset-0 bg-black/20 backdrop-blur-sm" onClick={() => setActiveTask(null)}></div>
                    <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 h-full shadow-2xl p-6 overflow-y-auto animate-in slide-in-from-right duration-300 border-l border-slate-200 dark:border-slate-800 flex flex-col">
                        <div className="flex-1">
                            <div className="flex justify-between items-start mb-6">
                                <input 
                                    type="text" 
                                    value={activeTask.title}
                                    onChange={(e) => setActiveTask({...activeTask, title: e.target.value})}
                                    placeholder="Task Title"
                                    className="text-2xl font-bold bg-transparent border-none outline-none placeholder-slate-400 w-full text-slate-900 dark:text-white"
                                />
                                <button onClick={() => setActiveTask(null)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"><X size={20}/></button>
                            </div>
                            <div className="mb-6"><label className="text-xs font-bold text-slate-400 uppercase">Project Name</label><input type="text" value={activeTask.project || ''} onChange={(e) => setActiveTask({...activeTask, project: e.target.value})} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-sm outline-none mt-1" /></div>
                            <div className="grid grid-cols-2 gap-4 mb-6">
                                <div className="space-y-1"><label className="text-xs font-bold text-slate-400 uppercase">Status</label><select value={activeTask.status} onChange={(e) => setActiveTask({...activeTask, status: e.target.value as TaskStatus})} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-sm outline-none">{statuses.map(s => <option key={s} value={s}>{s}</option>)}</select></div>
                                <div className="space-y-1"><label className="text-xs font-bold text-slate-400 uppercase">Priority</label><select value={activeTask.priority} onChange={(e) => setActiveTask({...activeTask, priority: e.target.value as any})} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-sm outline-none"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div>
                                <div className="space-y-1">
                                    <label className="text-xs font-bold text-slate-400 uppercase">Deadline</label>
                                    <input 
                                        type="datetime-local" 
                                        value={activeTask.deadline ? activeTask.deadline.slice(0, 16) : ''} 
                                        onChange={(e) => setActiveTask({...activeTask, deadline: new Date(e.target.value).toISOString()})} 
                                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-sm outline-none" 
                                    />
                                </div>
                                <div className="space-y-1"><label className="text-xs font-bold text-slate-400 uppercase">Est. Time (min)</label><input type="number" value={activeTask.estimatedTime || ''} onChange={(e) => setActiveTask({...activeTask, estimatedTime: parseInt(e.target.value)})} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 text-sm outline-none" placeholder="e.g. 60"/></div>
                            </div>
                            <div className="mb-6 space-y-2"><label className="text-xs font-bold text-slate-400 uppercase flex items-center gap-2"><FileText size={14}/> Description</label><textarea value={activeTask.description || ''} onChange={(e) => setActiveTask({...activeTask, description: e.target.value})} placeholder="Add a description..." rows={4} className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-sm outline-none resize-none" /></div>
                        </div>
                        <div className="flex justify-between items-center pt-4 border-t border-slate-200 dark:border-slate-800">
                            {!isCreating && onDeleteTask && (
                                <button 
                                    onClick={handleDeleteFromModal} 
                                    className="flex items-center gap-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 px-4 py-2 rounded-lg font-bold transition-all text-sm"
                                >
                                    <Trash2 size={18} /> Delete Task
                                </button>
                            )}
                            <div className="flex-1"></div>
                            <button onClick={() => handleSaveTask(activeTask)} className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg font-bold shadow-lg transition-colors">{isCreating ? 'Create Task' : 'Save Changes'}</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export const DashboardHome: React.FC<{ appState: AppState; onStartStandup: () => void }> = ({ appState, onStartStandup }) => {
    const income = appState.financeItems.filter(i => i.type === 'income').reduce((a,c) => a + c.amount, 0);
    const expense = appState.financeItems.filter(i => i.type === 'expense').reduce((a,c) => a + c.amount, 0);
    const revenue = income * 1.5; 
    const maxFinance = Math.max(revenue, income, expense) || 100;
    
    // Daily tasks
    const today = new Date().toLocaleDateString();
    const dailyTasks = appState.tasks.filter(t => t.deadline && new Date(t.deadline).toLocaleDateString() === today);
    const criticalTasks = appState.tasks.filter(t => t.priority === 'high' && t.status !== 'done');
    const upcomingEvents = appState.calendarEvents.filter(e => new Date(e.time) > new Date()).sort((a,b) => new Date(a.time).getTime() - new Date(b.time).getTime()).slice(0, 3);

    return (
        <div className="space-y-8">
            <SectionHeader title={`Hello, ${appState.settings.persona.name}`} action={
                <button onClick={onStartStandup} className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-indigo-500 transition-colors shadow-lg">
                    <Mic size={18}/> Start Daily Standup
                </button>
            } />
            
            {/* Charts Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {/* 1. Financial Breakdown Chart */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <h3 className="font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
                        <DollarSign size={20} className="text-green-500"/> Financial Breakdown
                    </h3>
                    <div className="flex items-end justify-around h-40 gap-4">
                        <div className="flex flex-col items-center gap-2 w-1/3 group">
                            <div className="text-xs font-bold text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">${revenue.toFixed(0)}</div>
                            <div className="w-full bg-indigo-500 rounded-t-lg transition-all hover:bg-indigo-400" style={{ height: `${(revenue / maxFinance) * 100}%` }}></div>
                            <div className="text-xs font-bold text-slate-500 uppercase">Revenue</div>
                        </div>
                        <div className="flex flex-col items-center gap-2 w-1/3 group">
                             <div className="text-xs font-bold text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">${income.toFixed(0)}</div>
                            <div className="w-full bg-green-500 rounded-t-lg transition-all hover:bg-green-400" style={{ height: `${(income / maxFinance) * 100}%` }}></div>
                            <div className="text-xs font-bold text-slate-500 uppercase">Income</div>
                        </div>
                        <div className="flex flex-col items-center gap-2 w-1/3 group">
                             <div className="text-xs font-bold text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">${expense.toFixed(0)}</div>
                            <div className="w-full bg-red-500 rounded-t-lg transition-all hover:bg-red-400" style={{ height: `${(expense / maxFinance) * 100}%` }}></div>
                            <div className="text-xs font-bold text-slate-500 uppercase">Expenses</div>
                        </div>
                    </div>
                </div>

                {/* 2. Habit Tracker (Grid/Heatmap) */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <h3 className="font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
                        <Activity size={20} className="text-amber-500"/> Habit Streak Visual
                    </h3>
                    <div className="space-y-4">
                        {appState.habits.slice(0, 3).map(habit => (
                            <div key={habit.id}>
                                <div className="flex justify-between text-xs font-medium mb-1.5">
                                    <span>{habit.name}</span>
                                    <span className="text-amber-600">{habit.streak} day streak</span>
                                </div>
                                <div className="flex gap-1">
                                    {habit.history?.map((done, i) => (
                                        <div key={i} className={`h-6 flex-1 rounded-md transition-all ${done ? 'bg-amber-500' : 'bg-slate-100 dark:bg-slate-700'}`} title={done ? 'Completed' : 'Missed'}></div>
                                    ))}
                                </div>
                            </div>
                        ))}
                         {appState.habits.length === 0 && <div className="text-slate-400 text-sm text-center py-8">No habits tracked yet.</div>}
                    </div>
                </div>

                {/* 3. Goal Completion Visual */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 flex flex-col">
                    <h3 className="font-bold text-slate-800 dark:text-white mb-6 flex items-center gap-2">
                        <Target size={20} className="text-blue-500"/> Goal Completion
                    </h3>
                    <div className="flex-1 flex flex-col justify-center space-y-5">
                         {appState.goals.slice(0, 3).map(goal => (
                             <div key={goal.id} className="relative pt-1">
                                 <div className="flex mb-2 items-center justify-between">
                                     <div>
                                         <span className="text-xs font-semibold inline-block py-1 px-2 uppercase rounded-full text-indigo-600 bg-indigo-200">
                                             {goal.status.replace('_', ' ')}
                                         </span>
                                     </div>
                                     <div className="text-right">
                                         <span className="text-xs font-semibold inline-block text-indigo-600">
                                             {goal.progress}%
                                         </span>
                                     </div>
                                 </div>
                                 <div className="overflow-hidden h-2 mb-4 text-xs flex rounded bg-indigo-200">
                                     <div style={{ width: `${goal.progress}%` }} className={`shadow-none flex flex-col text-center whitespace-nowrap text-white justify-center ${goal.color}`}></div>
                                 </div>
                                 <div className="text-sm font-bold">{goal.title}</div>
                             </div>
                         ))}
                    </div>
                </div>
            </div>

            {/* Daily Operational Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Daily Tasks */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <h3 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                        <CheckSquare size={20} className="text-indigo-500"/> Today's Focus
                    </h3>
                    <div className="space-y-3">
                        {dailyTasks.length === 0 && <p className="text-sm text-slate-500 italic">No tasks due today. Enjoy!</p>}
                        {dailyTasks.map(task => (
                            <div key={task.id} className="flex items-center gap-3 p-2 hover:bg-slate-50 dark:hover:bg-slate-900/50 rounded-lg">
                                <div className={`w-3 h-3 rounded-full ${task.priority === 'high' ? 'bg-red-500' : 'bg-blue-500'}`}></div>
                                <div className="flex-1 min-w-0">
                                    <div className="text-sm font-bold truncate">{task.title}</div>
                                    <div className="text-xs text-slate-500">{task.project || 'No Project'}</div>
                                </div>
                                <span className="text-xs font-medium text-slate-400">{task.estimatedTime}m</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Critical Alerts */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <h3 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                        <AlertCircle size={20} className="text-red-500"/> Critical Alerts
                    </h3>
                    <div className="space-y-3">
                        {criticalTasks.length === 0 && <p className="text-sm text-slate-500 italic">No critical issues pending.</p>}
                        {criticalTasks.map(task => (
                             <div key={task.id} className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/50 rounded-lg flex justify-between items-center">
                                 <span className="text-sm font-medium text-red-700 dark:text-red-200 truncate pr-2">{task.title}</span>
                                 <span className="text-xs font-bold text-red-500 uppercase">{task.status}</span>
                             </div>
                        ))}
                    </div>
                </div>

                {/* Upcoming Schedule */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700">
                    <h3 className="font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                        <CalIcon size={20} className="text-purple-500"/> Upcoming
                    </h3>
                    <div className="space-y-3">
                        {upcomingEvents.length === 0 && <p className="text-sm text-slate-500 italic">No upcoming events.</p>}
                        {upcomingEvents.map(event => (
                            <div key={event.id} className="flex gap-3 items-start">
                                <div className="w-12 text-center bg-slate-100 dark:bg-slate-900 rounded p-1">
                                    <div className="text-[10px] uppercase text-slate-500">{new Date(event.time).toLocaleDateString(undefined, {weekday: 'short'})}</div>
                                    <div className="text-sm font-bold">{new Date(event.time).getDate()}</div>
                                </div>
                                <div>
                                    <div className="text-sm font-bold">{event.title}</div>
                                    <div className="text-xs text-slate-500">{new Date(event.time).toLocaleTimeString(undefined, {hour: '2-digit', minute:'2-digit'})}</div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export const CriticalAlertsView: React.FC<{
    tasks: Task[];
    events: CalendarEvent[];
    onAddTask: (task: Task) => void;
    onUpdateTask: (id: string, updates: Partial<Task>) => void;
    onDeleteTask?: (id: string) => void;
}> = ({ tasks, events, onAddTask, onUpdateTask, onDeleteTask }) => {
    // Filter for high priority or stuck tasks or overdue
    const alerts = tasks.filter(t => t.priority === 'high' || t.status === 'stuck' || (t.deadline && new Date(t.deadline) < new Date() && t.status !== 'done'));
    
    return (
        <div className="space-y-6">
            <SectionHeader title="Critical Alerts" />
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 {alerts.length === 0 && <div className="col-span-full text-center py-12 text-slate-500 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                     <CheckSquare size={48} className="mx-auto mb-4 text-green-500"/>
                     <h3 className="font-bold text-lg mb-2">All Clear</h3>
                     <p>You have no critical alerts or overdue tasks. Great job!</p>
                 </div>}
                 {alerts.map(task => (
                     <div key={task.id} className="border-l-4 border-red-500 rounded-l-xl">
                         <TaskCard task={task} onClick={() => {}} onDelete={onDeleteTask} />
                     </div>
                 ))}
            </div>
        </div>
    );
};

export const LearningView: React.FC<{
    learningPaths: LearningPath[];
    onGenerateCourse: (topic: string) => void;
    isGenerating: boolean;
}> = ({ learningPaths, onGenerateCourse, isGenerating }) => {
    const [topic, setTopic] = useState('');
    return (
        <div className="space-y-6">
            <SectionHeader title="Learning Hub" />
            
            <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                <h3 className="font-bold mb-4 flex items-center gap-2"><Sparkles size={18} className="text-indigo-500"/> AI Course Generator</h3>
                <div className="flex gap-2">
                    <input 
                        type="text" 
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="What do you want to learn today? (e.g. 'Advanced React Patterns')"
                        className="flex-1 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-4 py-2 outline-none"
                    />
                    <button 
                        onClick={() => onGenerateCourse(topic)}
                        disabled={isGenerating || !topic}
                        className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg font-bold disabled:opacity-50 flex items-center gap-2 transition-colors"
                    >
                        {isGenerating ? <RefreshCw size={18} className="animate-spin"/> : <BrainCircuit size={18}/>}
                        Generate Path
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {learningPaths.map(path => (
                    <div key={path.id} className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm relative overflow-hidden">
                        <div className="flex justify-between items-start mb-4 relative z-10">
                            <h3 className="font-bold text-lg">{path.topic}</h3>
                            <span className="text-xs font-bold bg-indigo-100 dark:bg-indigo-900/50 text-indigo-600 dark:text-indigo-300 px-2 py-1 rounded">{path.totalModules} Modules</span>
                        </div>
                        <p className="text-sm text-slate-500 mb-4 relative z-10">{path.description}</p>
                        <div className="w-full bg-slate-100 dark:bg-slate-900 rounded-full h-2 mb-4 relative z-10">
                            <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${path.progress}%` }}></div>
                        </div>
                        <div className="space-y-2 relative z-10">
                            {path.modules.slice(0, 3).map((mod, i) => (
                                <div key={i} className="flex items-center gap-2 text-sm p-2 rounded hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors">
                                    <div className={`w-4 h-4 rounded-full border border-slate-300 flex items-center justify-center flex-shrink-0 ${mod.isCompleted ? 'bg-green-500 border-green-500 text-white' : ''}`}>
                                        {mod.isCompleted && <Check size={10} />}
                                    </div>
                                    <span className={mod.isCompleted ? 'line-through text-slate-400' : ''}>{mod.title}</span>
                                </div>
                            ))}
                            {path.modules.length > 3 && <div className="text-xs text-center text-slate-400">+{path.modules.length - 3} more modules</div>}
                        </div>
                        <div className="absolute -bottom-4 -right-4 text-indigo-50 dark:text-indigo-900/20 z-0">
                            <BookOpen size={120} />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export const GoalsView: React.FC<{
    goals: Goal[];
    onUpdateGoal: (goalId: string, targetId: string, newVal: number) => void;
    onAddGoal: (goal: Goal) => void;
}> = ({ goals, onUpdateGoal, onAddGoal }) => {
    return (
        <div className="space-y-6">
            <SectionHeader title="Goals & Objectives" action={
                <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2"><Plus size={16}/> New Goal</button>
            } />
            
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {goals.map(goal => (
                    <div key={goal.id} className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm flex flex-col">
                        <div className="flex justify-between items-start mb-4">
                            <div>
                                <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${goal.status === 'on_track' ? 'bg-green-100 text-green-700' : goal.status === 'at_risk' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                                    {goal.status.replace('_', ' ')}
                                </span>
                                <h3 className="font-bold text-lg mt-2">{goal.title}</h3>
                            </div>
                            <div className="radial-progress text-indigo-500 font-bold text-xs" style={{ "--value": goal.progress, "--size": "3rem" } as any}>
                                {goal.progress}%
                            </div>
                        </div>
                        <p className="text-sm text-slate-500 mb-6 flex-1">{goal.description}</p>
                        
                        <div className="space-y-4">
                            {goal.targets.map(target => (
                                <div key={target.id}>
                                    <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
                                        <span>{target.title}</span>
                                        <span>
                                            {target.type === 'currency' ? '$' : ''}{target.current} / {target.type === 'currency' ? '$' : ''}{target.target} {target.unit}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="flex-1 bg-slate-100 dark:bg-slate-900 rounded-full h-2">
                                            <div className={`h-2 rounded-full ${goal.color}`} style={{ width: `${Math.min(100, (target.current / target.target) * 100)}%` }}></div>
                                        </div>
                                        <button 
                                            onClick={() => onUpdateGoal(goal.id, target.id, target.current + (target.type === 'boolean' ? 1 : 1))}
                                            className="w-6 h-6 flex items-center justify-center bg-slate-100 dark:bg-slate-700 rounded hover:bg-indigo-100 dark:hover:bg-indigo-900 text-slate-500 hover:text-indigo-500 transition-colors"
                                        >
                                            <Plus size={12}/>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export const DocsView: React.FC<{
    documents: DocumentItem[];
    integrations: any;
}> = ({ documents, integrations }) => {
    return (
        <div className="space-y-6">
            <SectionHeader title="Documents & Notes" action={
                 <div className="flex gap-2">
                     <button className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-3 py-2 rounded-lg font-bold flex items-center gap-2 text-sm hover:bg-slate-200 dark:hover:bg-slate-700"><Filter size={16}/> Filter</button>
                     <button className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2 text-sm"><Plus size={16}/> New Doc</button>
                 </div>
            } />
            
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {documents.map(doc => (
                    <div key={doc.id} className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all group cursor-pointer">
                        <div className="flex justify-between items-start mb-3">
                            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                                doc.type === 'sheet' ? 'bg-green-100 text-green-600' :
                                doc.type === 'slide' ? 'bg-amber-100 text-amber-600' :
                                doc.type === 'note' ? 'bg-yellow-100 text-yellow-600' :
                                'bg-blue-100 text-blue-600'
                            }`}>
                                {doc.type === 'sheet' ? <Table size={20}/> : doc.type === 'slide' ? <Presentation size={20}/> : <FileText size={20}/>}
                            </div>
                            <button className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-indigo-500 transition-opacity">
                                <ExternalLink size={16}/>
                            </button>
                        </div>
                        <h4 className="font-bold text-slate-800 dark:text-white truncate mb-1">{doc.title}</h4>
                        <div className="text-xs text-slate-500 mb-3 flex items-center gap-2">
                            {doc.source === 'google' ? <HardDrive size={12}/> : <HardDrive size={12}/>}
                            {doc.lastModified}
                        </div>
                        {doc.preview && (
                            <p className="text-xs text-slate-400 line-clamp-3 bg-slate-50 dark:bg-slate-900 p-2 rounded border border-slate-100 dark:border-slate-800">
                                {doc.preview}
                            </p>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
};

export const EmailView: React.FC<{
    accounts: EmailAccount[];
    emails: EmailMessage[];
    onAddAccount?: (email: string, provider: 'gmail'|'outlook') => void;
    integrations: any;
}> = ({ accounts, emails, onAddAccount }) => {
    const [selectedAccount, setSelectedAccount] = useState<string | 'all'>('all');
    
    const filteredEmails = selectedAccount === 'all' ? emails : emails.filter(e => e.accountId === selectedAccount);

    return (
        <div className="h-[calc(100vh-140px)] flex gap-6">
            {/* Sidebar */}
            <div className="w-64 flex-shrink-0 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden">
                <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                    <h3 className="font-bold">Inboxes</h3>
                    <button className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 rounded"><Plus size={16}/></button>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                    <button 
                        onClick={() => setSelectedAccount('all')}
                        className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${selectedAccount === 'all' ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                    >
                        <Inbox size={18} />
                        <span className="flex-1 text-left">All Inboxes</span>
                        <span className="text-xs font-bold bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded-full">{accounts.reduce((a,c) => a + c.unreadCount, 0)}</span>
                    </button>
                    {accounts.map(acc => (
                         <button 
                            key={acc.id}
                            onClick={() => setSelectedAccount(acc.id)}
                            className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${selectedAccount === acc.id ? 'bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'}`}
                        >
                            <div className={`w-4 h-4 rounded-full ${acc.color}`}></div>
                            <span className="flex-1 text-left truncate">{acc.email}</span>
                            {acc.unreadCount > 0 && <span className="text-xs font-bold bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded-full">{acc.unreadCount}</span>}
                        </button>
                    ))}
                </div>
            </div>

            {/* Email List */}
            <div className="flex-1 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 flex flex-col overflow-hidden">
                 <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex justify-between items-center">
                     <h3 className="font-bold">Messages</h3>
                     <div className="flex gap-2">
                         <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-500"><Search size={18}/></button>
                         <button className="p-2 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg text-slate-500"><Filter size={18}/></button>
                     </div>
                 </div>
                 <div className="flex-1 overflow-y-auto">
                     {filteredEmails.map(email => (
                         <div key={email.id} className={`p-4 border-b border-slate-100 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-900/30 cursor-pointer transition-colors ${!email.isRead ? 'bg-indigo-50/30 dark:bg-indigo-900/10' : ''}`}>
                             <div className="flex justify-between items-start mb-1">
                                 <div className="flex items-center gap-2">
                                     <span className={`font-bold text-sm ${!email.isRead ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400'}`}>{email.sender}</span>
                                     {email.labels.map(l => <span key={l} className="text-[10px] bg-slate-100 dark:bg-slate-700 text-slate-500 px-1.5 rounded uppercase">{l}</span>)}
                                 </div>
                                 <span className="text-xs text-slate-400 whitespace-nowrap">{new Date(email.date).toLocaleDateString()}</span>
                             </div>
                             <h4 className={`text-sm mb-1 ${!email.isRead ? 'font-bold text-slate-800 dark:text-slate-200' : 'font-medium text-slate-600 dark:text-slate-400'}`}>{email.subject}</h4>
                             <p className="text-xs text-slate-500 line-clamp-1">{email.snippet}</p>
                         </div>
                     ))}
                 </div>
            </div>
        </div>
    );
};

export const CalendarView: React.FC<{
    events: CalendarEvent[];
    integrations: any;
    onToggleGoogle: () => void;
}> = ({ events, integrations, onToggleGoogle }) => {
    // Sort events
    const sortedEvents = [...events].sort((a,b) => new Date(a.time).getTime() - new Date(b.time).getTime());

    return (
        <div className="space-y-6">
            <SectionHeader title="Calendar" action={
                <button onClick={onToggleGoogle} className={`text-sm font-bold px-4 py-2 rounded-lg border flex items-center gap-2 transition-colors ${integrations.google ? 'bg-green-50 border-green-200 text-green-700' : 'bg-white border-slate-200 text-slate-500'}`}>
                    <Cloud size={16}/> {integrations.google ? 'Google Sync Active' : 'Connect Google'}
                </button>
            } />
            
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-700 text-center py-2 bg-slate-50 dark:bg-slate-900/50 font-bold text-slate-500 text-sm">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => <div key={d}>{d}</div>)}
                </div>
                {/* Simplified Calendar Grid Visualization for Demo */}
                <div className="p-8 text-center text-slate-400 italic">
                    <CalIcon size={48} className="mx-auto mb-4 opacity-20"/>
                    <p>Full month view coming soon.</p>
                </div>
            </div>

            <div className="space-y-4">
                <h3 className="font-bold text-lg">Upcoming Agenda</h3>
                {sortedEvents.map(event => (
                    <div key={event.id} className="flex gap-4 items-start p-4 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                         <div className="flex flex-col items-center justify-center w-16 h-16 bg-slate-100 dark:bg-slate-900 rounded-lg text-slate-500">
                             <span className="text-xs font-bold uppercase">{new Date(event.time).toLocaleDateString(undefined, {month: 'short'})}</span>
                             <span className="text-2xl font-bold text-slate-800 dark:text-white">{new Date(event.time).getDate()}</span>
                         </div>
                         <div className="flex-1">
                             <div className="flex justify-between items-start">
                                 <h4 className="font-bold text-lg">{event.title}</h4>
                                 <span className={`text-[10px] px-2 py-1 rounded font-bold uppercase ${event.source === 'google' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>{event.source}</span>
                             </div>
                             <div className="text-sm text-slate-500 flex items-center gap-4 mt-1">
                                 <span className="flex items-center gap-1"><Clock size={14}/> {new Date(event.time).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                                 {event.type === 'meeting' && <span className="flex items-center gap-1"><Video size={14}/> Video Call</span>}
                             </div>
                         </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export const FinanceView: React.FC<{
    items: FinanceItem[];
}> = ({ items }) => {
    const income = items.filter(i => i.type === 'income').reduce((a,c) => a + c.amount, 0);
    const expenses = items.filter(i => i.type === 'expense').reduce((a,c) => a + c.amount, 0);
    const balance = income - expenses;

    return (
        <div className="space-y-6">
            <SectionHeader title="Finance Tracker" action={<button className="bg-indigo-600 text-white px-4 py-2 rounded-lg font-bold flex items-center gap-2"><Plus size={16}/> Add Transaction</button>}/>
            
            <div className="grid grid-cols-3 gap-6">
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <div className="text-sm text-slate-500 font-bold uppercase mb-1">Total Balance</div>
                    <div className="text-3xl font-bold text-slate-900 dark:text-white">${balance.toLocaleString()}</div>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <div className="text-sm text-green-500 font-bold uppercase mb-1">Income</div>
                    <div className="text-3xl font-bold text-green-600 dark:text-green-400">+${income.toLocaleString()}</div>
                </div>
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <div className="text-sm text-red-500 font-bold uppercase mb-1">Expenses</div>
                    <div className="text-3xl font-bold text-red-600 dark:text-red-400">-${expenses.toLocaleString()}</div>
                </div>
            </div>

            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 font-bold uppercase text-xs">
                        <tr>
                            <th className="px-6 py-3">Date</th>
                            <th className="px-6 py-3">Description</th>
                            <th className="px-6 py-3">Category</th>
                            <th className="px-6 py-3 text-right">Amount</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {items.map(item => (
                            <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/20">
                                <td className="px-6 py-4 text-slate-500">{new Date(item.date).toLocaleDateString()}</td>
                                <td className="px-6 py-4 font-medium">{item.category}</td>
                                <td className="px-6 py-4"><span className="bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded text-xs uppercase font-bold text-slate-500">{item.type}</span></td>
                                <td className={`px-6 py-4 text-right font-bold ${item.type === 'income' ? 'text-green-500' : 'text-slate-900 dark:text-white'}`}>
                                    {item.type === 'income' ? '+' : '-'}${item.amount}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export const MindfulnessView: React.FC<{
    sessions: MindfulnessSession[];
    habits: Habit[];
    routine: RoutineItem[];
    gratitudeEntries: GratitudeEntry[];
    onUpdateHabit: (id: string) => void;
    onUpdateRoutine: (id: string) => void;
    onGenerateRoutine: () => void;
    isGeneratingRoutine: boolean;
    onAddHabit: (name: string) => void;
    onAddRoutine: (item: RoutineItem) => void;
    onAddGratitude: (entry: GratitudeEntry) => void;
}> = ({ sessions, habits, routine, gratitudeEntries, onUpdateHabit, onUpdateRoutine, onGenerateRoutine, isGeneratingRoutine, onAddHabit, onAddRoutine, onAddGratitude }) => {
    const [newGratitude, setNewGratitude] = useState('');

    const handleGratitudeSubmit = () => {
        if (!newGratitude.trim()) return;
        onAddGratitude({
            id: Date.now().toString(),
            date: new Date().toISOString(),
            items: [newGratitude]
        });
        setNewGratitude('');
    };

    return (
        <div className="space-y-6">
            <SectionHeader title="Mindfulness & Habits" />
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Habits */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <h3 className="font-bold mb-4 flex items-center gap-2 text-lg"><Activity size={20} className="text-indigo-500"/> Daily Habits</h3>
                    <div className="space-y-3">
                        {habits.map(habit => (
                            <div key={habit.id} onClick={() => onUpdateHabit(habit.id)} className="flex items-center gap-4 p-3 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer border border-transparent hover:border-slate-100 dark:hover:border-slate-800 transition-all">
                                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-colors ${habit.completedToday ? 'bg-green-500 border-green-500 text-white' : 'border-slate-300 dark:border-slate-600'}`}>
                                    {habit.completedToday && <Check size={14} />}
                                </div>
                                <div className="flex-1">
                                    <div className="font-medium">{habit.name}</div>
                                    <div className="text-xs text-slate-500 flex gap-2">
                                        <span className="text-orange-500 font-bold">🔥 {habit.streak} day streak</span>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Routine */}
                <div className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm">
                    <div className="flex justify-between items-center mb-4">
                        <h3 className="font-bold flex items-center gap-2 text-lg"><Clock size={20} className="text-blue-500"/> Daily Routine</h3>
                        <button onClick={onGenerateRoutine} disabled={isGeneratingRoutine} className="text-xs font-bold text-indigo-600 hover:text-indigo-500 flex items-center gap-1">
                            {isGeneratingRoutine ? <RefreshCw size={12} className="animate-spin"/> : <Sparkles size={12}/>} AI Optimize
                        </button>
                    </div>
                    <div className="space-y-3 relative">
                         {/* Simple timeline line */}
                         <div className="absolute left-[2.25rem] top-2 bottom-2 w-0.5 bg-slate-100 dark:bg-slate-700"></div>
                         
                         {routine.map(item => (
                             <div key={item.id} onClick={() => onUpdateRoutine(item.id)} className="flex items-center gap-4 relative z-10 cursor-pointer group">
                                 <div className="w-16 text-right text-xs font-bold text-slate-400">{item.time}</div>
                                 <div className={`w-3 h-3 rounded-full border-2 bg-white dark:bg-slate-800 z-20 ${item.completed ? 'border-green-500 bg-green-500' : 'border-slate-300 dark:border-slate-600'}`}></div>
                                 <div className={`flex-1 p-2 rounded-lg text-sm transition-colors ${item.completed ? 'bg-slate-50 dark:bg-slate-900/50 text-slate-400 line-through' : 'bg-white dark:bg-slate-800 group-hover:bg-slate-50 dark:group-hover:bg-slate-900'}`}>
                                     {item.activity}
                                 </div>
                             </div>
                         ))}
                    </div>
                </div>
            </div>
            
            {/* Gratitude */}
            <div className="bg-indigo-50 dark:bg-indigo-900/20 p-6 rounded-xl border border-indigo-100 dark:border-indigo-900/50">
                 <h3 className="font-bold mb-4 flex items-center gap-2 text-lg text-indigo-900 dark:text-indigo-200"><Heart size={20} className="text-pink-500"/> Gratitude Journal</h3>
                 <div className="flex gap-2 mb-6">
                     <input 
                        type="text" 
                        value={newGratitude}
                        onChange={(e) => setNewGratitude(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleGratitudeSubmit()}
                        placeholder="I am grateful for..."
                        className="flex-1 px-4 py-3 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-white dark:bg-slate-900 outline-none focus:ring-2 focus:ring-indigo-500/50"
                     />
                     <button onClick={handleGratitudeSubmit} className="bg-indigo-600 text-white px-6 rounded-xl font-bold hover:bg-indigo-500">Add</button>
                 </div>
                 <div className="space-y-2">
                     {gratitudeEntries.slice(-3).reverse().map(entry => (
                         <div key={entry.id} className="bg-white/50 dark:bg-slate-900/50 p-3 rounded-lg text-sm text-indigo-800 dark:text-indigo-300 italic">
                             "{entry.items[0]}" <span className="text-xs not-italic opacity-50 ml-2">- {new Date(entry.date).toLocaleDateString()}</span>
                         </div>
                     ))}
                 </div>
            </div>
        </div>
    );
};

export const SocialFeedView: React.FC<{
    feedData: FeedData;
    following: FollowingItem[];
    onRefresh: (platform?: string) => void;
    isLoading: boolean;
    onAddFollow: (name: string, type: 'person'|'page'|'topic') => void;
}> = ({ feedData, following, onRefresh, isLoading, onAddFollow }) => {
    return (
        <div className="space-y-6">
            <SectionHeader title="Social Feed & Trends" action={
                <button onClick={() => onRefresh()} disabled={isLoading} className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-4 py-2 rounded-lg font-bold border border-slate-200 dark:border-slate-700 shadow-sm flex items-center gap-2 hover:bg-slate-50 dark:hover:bg-slate-700">
                    {isLoading ? <RefreshCw size={16} className="animate-spin"/> : <RefreshCw size={16}/>} Refresh
                </button>
            }/>
            
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                <div className="lg:col-span-3 space-y-6">
                    {/* Feed Items */}
                    {feedData.sources.length === 0 && (
                        <div className="text-center py-12 text-slate-500 bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
                            <Share2 size={48} className="mx-auto mb-4 opacity-20"/>
                            <p>No feed data. Click Refresh to fetch latest trends.</p>
                        </div>
                    )}
                    {feedData.sources.map((source, i) => (
                        <div key={i} className="bg-white dark:bg-slate-800 p-6 rounded-xl border border-slate-200 dark:border-slate-700 shadow-sm hover:shadow-md transition-all">
                            <div className="flex items-center gap-3 mb-3">
                                <div className={`p-2 rounded-lg ${
                                    source.platform === 'twitter' ? 'bg-sky-100 text-sky-500' :
                                    source.platform === 'linkedin' ? 'bg-blue-100 text-blue-600' :
                                    source.platform === 'youtube' ? 'bg-red-100 text-red-600' :
                                    'bg-slate-100 text-slate-500'
                                }`}>
                                    {source.platform === 'twitter' ? <Twitter size={18}/> :
                                     source.platform === 'linkedin' ? <Linkedin size={18}/> :
                                     source.platform === 'youtube' ? <Youtube size={18}/> :
                                     <Globe size={18}/>}
                                </div>
                                <div>
                                    <h4 className="font-bold text-slate-900 dark:text-white">{source.title}</h4>
                                    <a href={source.uri} target="_blank" rel="noopener noreferrer" className="text-xs text-slate-400 hover:text-indigo-500 truncate block max-w-md">{source.uri}</a>
                                </div>
                            </div>
                            <p className="text-slate-600 dark:text-slate-300 text-sm mb-3">{source.snippet}</p>
                        </div>
                    ))}
                </div>

                {/* Sidebar */}
                <div className="space-y-6">
                    <div className="bg-white dark:bg-slate-800 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                        <h4 className="font-bold mb-4 text-sm uppercase text-slate-500">Following</h4>
                        <div className="space-y-2 mb-4">
                            {following.map(item => (
                                <div key={item.id} className="flex items-center gap-3 text-sm p-2 hover:bg-slate-50 dark:hover:bg-slate-900 rounded-lg cursor-pointer">
                                    <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center text-xs font-bold">
                                        {item.name.substring(0,1)}
                                    </div>
                                    <span className="font-medium">{item.name}</span>
                                </div>
                            ))}
                        </div>
                        <button className="w-full py-2 border border-dashed border-slate-300 dark:border-slate-700 rounded-lg text-xs font-bold text-slate-500 hover:text-indigo-500 hover:border-indigo-500 transition-colors">
                            + Add Source
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export const SettingsView: React.FC<{ 
    settings: UserSettings; 
    onUpdateSettings: (s: Partial<UserSettings>) => void;
    socialAccounts?: SocialAccount[];
    onAddSocial?: (platform: string, username: string) => void;
    onRemoveSocial?: (id: string) => void;
    emailAccounts?: EmailAccount[];
    onAddEmailAccount?: (email: string, provider: 'gmail'|'outlook') => void;
    onRemoveEmailAccount?: (id: string) => void;
    onConnectGmail?: (token: string, type: 'personal' | 'workspace') => void;
}> = ({ settings, onUpdateSettings, socialAccounts, onAddSocial, onRemoveSocial, emailAccounts, onAddEmailAccount, onRemoveEmailAccount, onConnectGmail }) => {
    const [isEditingPersona, setIsEditingPersona] = useState(false);
    const [personaForm, setPersonaForm] = useState<Persona>(settings.persona);
    const [pendingAuthType, setPendingAuthType] = useState<'personal' | 'workspace' | null>(null);

    // Google Login Hook
    const login = useGoogleLogin({
        onSuccess: (codeResponse) => {
            if (onConnectGmail && pendingAuthType) {
                onConnectGmail(codeResponse.access_token, pendingAuthType);
                setPendingAuthType(null);
            }
        },
        onError: (error) => console.log('Login Failed:', error),
        scope: 'https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/userinfo.email https://www.googleapis.com/auth/userinfo.profile'
    });

    // Trigger login when auth type changes
    useEffect(() => {
        if (pendingAuthType) {
            login();
        }
    }, [pendingAuthType, login]);

    const handleSavePersona = () => {
        onUpdateSettings({ 
            persona: personaForm,
            savedPersonas: [...settings.savedPersonas.filter(p => p.id !== personaForm.id), personaForm]
        });
        setIsEditingPersona(false);
    };

    const handleConnectAccount = (platform: string) => {
        if (platform === 'gmail') {
             // Default to personal if generic connect clicked
            setPendingAuthType('personal');
            return;
        }

        if (platform === 'outlook') {
             const email = prompt(`Enter your ${platform} email address:`);
             if (email && onAddEmailAccount) {
                 onAddEmailAccount(email, platform as 'gmail' | 'outlook');
             }
             return;
        }
        const username = prompt(`Enter your ${platform} username or handle:`);
        if (username && onAddSocial) {
            onAddSocial(platform, username);
        }
    }

    // Helper to get Icon based on platform key
    const getPlatformIcon = (key: string) => {
        switch(key) {
            case 'gmail': return <Mail size={18} />;
            case 'outlook': return <Mail size={18} />;
            case 'whatsapp': return <Phone size={18} />;
            case 'slack': return <Hash size={18} />;
            case 'google': return <HardDrive size={18} />;
            case 'notion': return <FileText size={18} />;
            case 'clickup': return <CheckSquare size={18} />;
            case 'twitter': return <Twitter size={18} />;
            case 'linkedin': return <Linkedin size={18} />;
            case 'facebook': return <Facebook size={18} />;
            case 'instagram': return <Instagram size={18} />;
            case 'youtube': return <Youtube size={18} />;
            default: return <Globe size={18} />;
        }
    }

    // Categorize Integrations
    const categories = {
        Communication: ['whatsapp', 'slack'],
        Productivity: ['google', 'notion', 'clickup'],
        Social: ['twitter', 'linkedin', 'facebook', 'instagram', 'youtube', 'reddit']
    };

    const handleToggle = (key: string, enabled: boolean) => {
        if (!enabled) {
            console.log(`Connecting to ${key}...`);
        }
        onUpdateSettings({ integrations: { ...settings.integrations, [key]: !enabled } });
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-12">
            <SectionHeader title="Settings" />
            
            {/* Connected Accounts Section */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
                <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 font-bold flex justify-between items-center">
                    <span>Connected Accounts</span>
                </div>
                <div className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                        {emailAccounts?.map(acc => (
                            <div key={acc.id} className="flex items-center gap-4 p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/30">
                                <div className="relative">
                                    <img src={acc.avatar} alt="Avatar" className="w-12 h-12 rounded-full bg-slate-200 object-cover" />
                                    <div className={`absolute -bottom-1 -right-1 w-5 h-5 rounded-full border-2 border-white dark:border-slate-800 flex items-center justify-center text-[10px] text-white ${acc.provider === 'gmail' ? 'bg-red-500' : 'bg-blue-500'}`}>
                                        {acc.provider === 'gmail' ? 'G' : 'O'}
                                    </div>
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-0.5">
                                        <h4 className="font-bold text-sm truncate">{acc.email}</h4>
                                        {acc.accountType === 'workspace' && (
                                            <span className="text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-900/50 dark:text-indigo-300 px-1.5 py-0.5 rounded flex items-center gap-1">
                                                <Briefcase size={10} /> WORK
                                            </span>
                                        )}
                                        {acc.accountType === 'personal' && (
                                            <span className="text-[10px] font-bold bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300 px-1.5 py-0.5 rounded flex items-center gap-1">
                                                <User size={10} /> PERS
                                            </span>
                                        )}
                                    </div>
                                    <div className="text-xs text-slate-500 capitalize">{acc.provider} • {acc.unreadCount} unread</div>
                                </div>
                                <button 
                                    onClick={() => onRemoveEmailAccount?.(acc.id)}
                                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                                    title="Disconnect Account"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        ))}
                        {(!emailAccounts || emailAccounts.length === 0) && (
                            <div className="col-span-full text-center py-8 text-slate-500 italic bg-slate-50 dark:bg-slate-900/20 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                                No email accounts connected yet.
                            </div>
                        )}
                    </div>
                    
                    <div className="flex flex-wrap gap-3">
                         <button 
                            onClick={() => setPendingAuthType('workspace')}
                            className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2.5 rounded-lg font-bold flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all text-sm"
                        >
                            <Shield size={16} /> Add Google Workspace
                        </button>
                        <button 
                            onClick={() => setPendingAuthType('personal')}
                            className="bg-white dark:bg-slate-700 text-slate-700 dark:text-white border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 px-4 py-2.5 rounded-lg font-bold flex items-center gap-2 transition-all text-sm"
                        >
                            <Mail size={16} /> Add Personal Gmail
                        </button>
                        <button 
                             onClick={() => handleConnectAccount('outlook')}
                             className="bg-white dark:bg-slate-700 text-slate-700 dark:text-white border border-slate-200 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-600 px-4 py-2.5 rounded-lg font-bold flex items-center gap-2 transition-all text-sm"
                        >
                            <Mail size={16} /> Add Outlook / 365
                        </button>
                    </div>
                </div>
            </div>

            {/* Persona Customization */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
                <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 font-bold flex justify-between items-center">
                    <span>Assistant Persona</span>
                    <button onClick={() => setIsEditingPersona(!isEditingPersona)} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-1 rounded hover:bg-indigo-200">
                        {isEditingPersona ? 'Cancel' : 'Edit Current'}
                    </button>
                </div>
                
                {isEditingPersona ? (
                    <div className="p-6 space-y-4">
                         <div>
                             <label className="text-xs font-bold text-slate-400 uppercase">Assistant Name</label>
                             <input type="text" value={personaForm.name} onChange={e => setPersonaForm({...personaForm, name: e.target.value})} className="w-full mt-1 p-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"/>
                         </div>
                         <div className="grid grid-cols-2 gap-4">
                             <div>
                                <label className="text-xs font-bold text-slate-400 uppercase">Language</label>
                                <select value={personaForm.language} onChange={e => setPersonaForm({...personaForm, language: e.target.value})} className="w-full mt-1 p-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                                    <option>English</option>
                                    <option>Bengali</option>
                                    <option>Spanish</option>
                                    <option>French</option>
                                    <option>Hindi</option>
                                </select>
                             </div>
                             <div>
                                <label className="text-xs font-bold text-slate-400 uppercase">Tone</label>
                                <select value={personaForm.tone} onChange={e => setPersonaForm({...personaForm, tone: e.target.value as any})} className="w-full mt-1 p-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 capitalize">
                                    <option value="professional">Professional</option>
                                    <option value="friendly">Friendly</option>
                                    <option value="witty">Witty</option>
                                    <option value="strict">Strict</option>
                                    <option value="empathetic">Empathetic</option>
                                </select>
                             </div>
                         </div>
                         <div>
                             <label className="text-xs font-bold text-slate-400 uppercase">Custom Instructions</label>
                             <textarea rows={3} value={personaForm.customInstructions} onChange={e => setPersonaForm({...personaForm, customInstructions: e.target.value})} className="w-full mt-1 p-2 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" placeholder="e.g. Always remind me to drink water..."/>
                         </div>
                         <button onClick={handleSavePersona} className="w-full py-2 bg-indigo-600 text-white rounded font-bold hover:bg-indigo-50">Save Persona</button>
                    </div>
                ) : (
                    <div className="p-6 flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-indigo-100 dark:bg-indigo-900 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                            <Bot size={32}/>
                        </div>
                        <div>
                            <h3 className="font-bold text-lg">{settings.persona.name}</h3>
                            <p className="text-sm text-slate-500">{settings.persona.language} • {settings.persona.tone} Personality</p>
                            <p className="text-xs text-slate-400 mt-1 italic">"{settings.persona.customInstructions}"</p>
                        </div>
                    </div>
                )}
            </div>
            
            <div className="space-y-6">
                <h3 className="text-lg font-bold text-slate-800 dark:text-white border-b border-slate-200 dark:border-slate-700 pb-2">Other Integrations</h3>
                
                {Object.entries(categories).map(([catName, keys]) => (
                    <div key={catName} className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
                        <div className="px-4 py-3 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-500 uppercase tracking-wider">
                            {catName}
                        </div>
                        <div className="divide-y divide-slate-100 dark:divide-slate-800">
                            {keys.map((key) => {
                                const enabled = settings.integrations[key as keyof typeof settings.integrations];
                                const isSocial = ['twitter', 'linkedin', 'facebook', 'instagram', 'youtube'].includes(key);
                                const isEmail = ['gmail', 'outlook'].includes(key);
                                
                                let platformAccounts: any[] = [];
                                if (isSocial) platformAccounts = socialAccounts?.filter(acc => acc.platform === key) || [];
                                if (isEmail) platformAccounts = emailAccounts?.filter(acc => acc.provider === key) || [];

                                return (
                                    <div key={key} className="p-4">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-4">
                                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${enabled ? 'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/50 dark:text-indigo-400' : 'bg-slate-100 text-slate-400 dark:bg-slate-700'}`}>
                                                    {getPlatformIcon(key)}
                                                </div>
                                                <div>
                                                    <div className="capitalize font-bold text-slate-700 dark:text-slate-200">{key.replace('google', 'Google Drive')}</div>
                                                    {enabled && (isSocial || isEmail) && (
                                                        <div className="text-xs text-slate-500">{platformAccounts.length} account{platformAccounts.length !== 1 ? 's' : ''} connected</div>
                                                    )}
                                                </div>
                                            </div>
                                            <button 
                                                onClick={() => handleToggle(key, enabled)}
                                                className={`w-11 h-6 rounded-full transition-colors relative ${enabled ? 'bg-green-500' : 'bg-slate-200 dark:bg-slate-700'}`}
                                            >
                                                <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${enabled ? 'left-6' : 'left-1'}`}></div>
                                            </button>
                                        </div>
                                        
                                        {enabled && (isSocial) && (
                                            <div className="mt-4 ml-14 pl-4 border-l-2 border-slate-100 dark:border-slate-700">
                                                <div className="space-y-2 mb-3">
                                                    {platformAccounts.map(acc => (
                                                        <div key={acc.id} className="flex items-center justify-between text-sm bg-slate-50 dark:bg-slate-900 p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                                                            <span className="font-medium truncate pr-4">{acc.username}</span>
                                                            <button 
                                                                onClick={() => onRemoveSocial?.(acc.id)} 
                                                                className="text-slate-400 hover:text-red-500 transition-colors p-1"
                                                            >
                                                                <Trash2 size={14}/>
                                                            </button>
                                                        </div>
                                                    ))}
                                                </div>
                                                <button 
                                                    onClick={() => handleConnectAccount(key)}
                                                    className="text-xs flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-bold hover:underline"
                                                >
                                                    <Plus size={14}/> Connect {key} Account
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>

             <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm">
                <div className="p-4 bg-slate-50 dark:bg-slate-900/50 border-b border-slate-200 dark:border-slate-700 font-bold">App Preferences</div>
                <div className="p-4 space-y-4">
                     <div className="flex items-center justify-between">
                        <div className="font-medium">Wake Word Detection ("Hey FocusFlow")</div>
                        <button 
                            onClick={() => onUpdateSettings({ wakeWordEnabled: !settings.wakeWordEnabled })}
                            className={`w-11 h-6 rounded-full transition-colors relative ${settings.wakeWordEnabled ? 'bg-indigo-500' : 'bg-slate-200 dark:bg-slate-700'}`}
                        >
                            <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${settings.wakeWordEnabled ? 'left-6' : 'left-1'}`}></div>
                        </button>
                    </div>
                    <div className="flex items-center justify-between">
                        <div className="font-medium">Contextual Memory</div>
                        <button 
                            onClick={() => onUpdateSettings({ memoryEnabled: !settings.memoryEnabled })}
                            className={`w-11 h-6 rounded-full transition-colors relative ${settings.memoryEnabled ? 'bg-indigo-500' : 'bg-slate-200 dark:bg-slate-700'}`}
                        >
                            <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-transform ${settings.memoryEnabled ? 'left-6' : 'left-1'}`}></div>
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};