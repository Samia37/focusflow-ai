import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import LiveManager from './components/LiveManager';
import { 
    DashboardHome, 
    TasksView, 
    CalendarView, 
    SocialFeedView,
    FinanceView,
    MindfulnessView,
    SettingsView,
    CriticalAlertsView,
    LearningView,
    GoalsView,
    DocsView,
    EmailView
} from './components/views/DashboardViews';
import { AppState, View, FeedSource, Task, RoutineItem, UserSettings, Goal, EmailAccount, FollowingItem, LearningPath, Habit, GratitudeEntry, SocialAccount, EmailMessage } from './types';

const INITIAL_STATE: AppState = {
    currentView: 'dashboard',
    tasks: [
      { id: '1', title: 'Review Q3 Goals', project: 'Business Strategy', status: 'done', platform: 'clickup', priority: 'high', tags: ['strategy'], timeTracked: 45, attachments: [] },
      { id: '2', title: 'Email Marketing Draft', project: 'Marketing Campaign', status: 'in-progress', platform: 'local', priority: 'medium', tags: ['marketing', 'copywriting'], deadline: new Date(Date.now() + 86400000 * 2).toISOString(), reminder: new Date(Date.now() + 86400000).toISOString(), timeTracked: 120, estimatedTime: 180, attachments: [{id: 'a1', name: 'Draft.doc', url: '#', type: 'doc'}] },
      { id: '3', title: 'Fix CSS Bug on Homepage', project: 'Website Redesign', status: 'todo', platform: 'clickup', priority: 'high', tags: ['dev', 'bug'], deadline: new Date().toISOString(), timeTracked: 0, estimatedTime: 60, attachments: [] },
      { id: '4', title: 'Research Competitors', project: 'Market Analysis', status: 'hold', platform: 'local', priority: 'low', tags: ['research'], timeTracked: 0, estimatedTime: 240, attachments: [{id: 'a2', name: 'Competitors.sheet', url: '#', type: 'sheet'}] },
    ],
    habits: [
      { id: 'h1', name: 'Morning Meditation', streak: 5, completedToday: true, history: [true, true, true, true, true, false, true] },
      { id: 'h2', name: 'Deep Work (2hr)', streak: 2, completedToday: false, history: [false, false, true, true, false, false, false] },
      { id: 'h3', name: 'Drink 2L Water', streak: 12, completedToday: false, history: [true, true, true, true, true, true, true] },
    ],
    routine: [
        { id: 'r1', time: '07:00', activity: 'Morning Jog & Stretch', completed: true, category: 'health' },
        { id: 'r2', time: '09:00', activity: 'Deep Work Session 1', completed: false, category: 'work' },
        { id: 'r3', time: '12:00', activity: 'Healthy Lunch & Read', completed: false, category: 'break' },
        { id: 'r4', time: '14:00', activity: 'Team Sync / Emails', completed: false, category: 'work' },
    ],
    goals: [
        { 
            id: 'g1', 
            title: "Q4 Revenue Targets", 
            description: "Achieve ambitious sales targets for the end of year.",
            status: 'on_track',
            deadline: new Date(Date.now() + 86400000 * 60).toISOString(),
            color: 'bg-green-500',
            progress: 65,
            targets: [
                { id: 't1', title: 'Close Enterprise Deals', type: 'number', current: 3, target: 5, unit: 'deals' },
                { id: 't2', title: 'Revenue Generated', type: 'currency', current: 75000, target: 120000, unit: '$' }
            ]
        },
        { 
            id: 'g2', 
            title: "Product Launch: Version 2.0", 
            description: "Coordinate development, marketing, and design for V2.",
            status: 'at_risk',
            deadline: new Date(Date.now() + 86400000 * 30).toISOString(),
            color: 'bg-amber-500',
            progress: 40,
            targets: [
                { id: 't3', title: 'Core Features Complete', type: 'boolean', current: 0, target: 1 },
                { id: 't4', title: 'Beta Testers Onboarded', type: 'number', current: 12, target: 50, unit: 'users' },
                { id: 't5', title: 'Marketing Assets Ready', type: 'number', current: 4, target: 10, unit: 'files' }
            ]
        },
        { 
            id: 'g3', 
            title: "Personal Health", 
            description: "Improve physical condition and sleep schedule.",
            status: 'behind',
            deadline: new Date(Date.now() + 86400000 * 90).toISOString(),
            color: 'bg-blue-500',
            progress: 25,
            targets: [
                { id: 't6', title: 'Weight Goal', type: 'number', current: 78, target: 75, unit: 'kg' },
                { id: 't7', title: 'Run 10km under 50m', type: 'boolean', current: 0, target: 1 }
            ]
        }
    ],
    following: [
        { id: 'f1', name: 'Sam Altman', type: 'person' },
        { id: 'f2', name: 'Y Combinator', type: 'page' },
        { id: 'f3', name: 'Generative AI', type: 'topic' }
    ],
    learningPaths: [],
    notebookEntries: [],
    documents: [
      { id: 'd1', title: 'Q3 Strategy Draft', type: 'doc', source: 'google', lastModified: '2h ago', preview: 'The Q3 Strategy focuses on three main pillars: retention, acquisition, and monetization. We need to...' },
      { id: 'd2', title: 'Budget Tracker 2024', type: 'sheet', source: 'google', lastModified: '1d ago', preview: 'Spreadsheet containing Q1-Q4 projections.' },
      { id: 'd3', title: 'Meeting Notes: Design Sync', type: 'note', source: 'local', lastModified: '3d ago', preview: '- Discussed new color palette\n- Typography needs update\n- Action item: Create new Figma styles' },
      { id: 'd4', title: 'Investor Pitch Deck', type: 'slide', source: 'google', lastModified: '5d ago', preview: 'Slides for Series B funding round.' },
      { id: 'd5', title: 'Quick Idea Dump', type: 'note', source: 'local', lastModified: '1h ago', preview: 'App idea: AI that helps you water plants.' }
    ],
    emailAccounts: [
        { id: 'acc1', email: 'user@gmail.com', provider: 'gmail', accountType: 'personal', unreadCount: 12, color: 'bg-red-500', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=user' },
        { id: 'acc2', email: 'work@company.com', provider: 'outlook', accountType: 'workspace', unreadCount: 5, color: 'bg-blue-500', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=work' }
    ],
    socialAccounts: [
        { id: 's1', platform: 'twitter', username: '@TechGuru' },
        { id: 's2', platform: 'linkedin', username: 'in/johndoe' }
    ],
    emails: [
        { id: 'em1', accountId: 'acc1', sender: 'Google Cloud', senderEmail: 'cloud-noreply@google.com', subject: 'Your GCP Bill for September', snippet: 'Your invoice for September 2024 is now available. Total amount: $45.20.', date: new Date().toISOString(), isRead: false, isStarred: false, labels: ['finance'] },
        { id: 'em2', accountId: 'acc2', sender: 'Sarah Connor', senderEmail: 's.connor@company.com', subject: 'Re: Project Skynet Updates', snippet: 'Can we reschedule the sync? I need more time to review the neural net specs.', date: new Date(Date.now() - 3600000).toISOString(), isRead: true, isStarred: true, labels: ['work', 'urgent'] },
        { id: 'em3', accountId: 'acc1', sender: 'Newsletter', senderEmail: 'weekly@tech.com', subject: 'Top 10 AI Tools This Week', snippet: 'Discover the latest in generative AI and how it transforms productivity.', date: new Date(Date.now() - 7200000).toISOString(), isRead: false, isStarred: false, labels: ['read-later'] },
        { id: 'em4', accountId: 'acc2', sender: 'HR Team', senderEmail: 'hr@company.com', subject: 'Open Enrollment Begins', snippet: 'It is time to choose your benefits for the upcoming year. Deadline is Nov 15.', date: new Date(Date.now() - 86400000).toISOString(), isRead: true, isStarred: false, labels: ['hr'] },
    ],
    emailsChecked: false,
    feedData: { content: '', sources: [] },
    calendarEvents: [
        { id: 'e1', title: 'Weekly Sync', time: new Date().toISOString(), type: 'meeting', source: 'local', color: 'bg-indigo-500' },
        { id: 'e2', title: 'Submit Expense Report', time: new Date(Date.now() + 86400000).toISOString(), type: 'reminder', source: 'local', color: 'bg-amber-500' },
        { id: 'e3', title: 'Dentist Appointment', time: new Date(Date.now() + 86400000 * 3).toISOString(), type: 'reminder', source: 'google', color: 'bg-green-500' },
        { id: 'e4', title: 'Google Cloud Next', time: new Date(Date.now() + 86400000 * 5).toISOString(), type: 'meeting', source: 'google', color: 'bg-blue-500' },
        { id: 'e5', title: 'Deep Work', time: new Date(Date.now() + 86400000 * 1).toISOString(), type: 'focus', source: 'local', color: 'bg-purple-500' }
    ],
    financeItems: [
        { id: 'f1', type: 'income', amount: 5000, category: 'Salary', date: new Date().toISOString() },
        { id: 'f2', type: 'expense', amount: 120, category: 'Software Subs', date: new Date().toISOString() },
        { id: 'f3', type: 'investment', amount: 500, category: 'ETF Buy', date: new Date().toISOString() },
        { id: 'f4', type: 'expense', amount: 450, category: 'Rent Share', date: new Date(Date.now() - 86400000).toISOString() }
    ],
    mindfulnessSessions: [
        { id: 'm1', type: 'meditation', duration: 15, date: new Date(Date.now() - 86400000).toISOString() }
    ],
    gratitudeEntries: [],
    settings: {
        theme: 'light',
        is2FAEnabled: true,
        persona: {
            id: 'default',
            name: 'FocusFlow',
            language: 'English',
            tone: 'professional',
            customInstructions: 'Help me stay productive and organized.'
        },
        savedPersonas: [
            {
                id: 'default',
                name: 'FocusFlow',
                language: 'English',
                tone: 'professional',
                customInstructions: 'Help me stay productive and organized.'
            },
            {
                id: 'coach',
                name: 'Coach Carter',
                language: 'English',
                tone: 'strict',
                customInstructions: 'Push me to complete tasks. Do not accept excuses. Be concise and demanding.'
            },
            {
                id: 'friendly',
                name: 'Friendly Fi',
                language: 'English',
                tone: 'friendly',
                customInstructions: 'Be super supportive, cheerful and use emojis. Always encourage me.'
            },
             {
                id: 'polyglot',
                name: 'Señor Helper',
                language: 'Spanish',
                tone: 'friendly',
                customInstructions: 'Help me practice Spanish while managing my tasks. Speak mostly Spanish but explain complex things in English.'
            }
        ],
        wakeWordEnabled: false,
        integrations: { 
            google: false, 
            clickup: true, 
            slack: false, 
            notion: false,
            twitter: true, 
            linkedin: true,
            facebook: false, instagram: false, whatsapp: false, reddit: false, youtube: false, gmail: true, outlook: true
        },
        memoryEnabled: true
    }
};

const App: React.FC = () => {
  // Load state from local storage with robust merging
  const [appState, setAppState] = useState<AppState>(() => {
      const saved = localStorage.getItem('focusflow_memory');
      if (saved) {
          try {
              const parsed = JSON.parse(saved);
              return {
                  ...INITIAL_STATE,
                  ...parsed,
                  // Ensure array fields are present if loaded from old state
                  following: parsed.following || INITIAL_STATE.following,
                  learningPaths: parsed.learningPaths || INITIAL_STATE.learningPaths,
                  notebookEntries: parsed.notebookEntries || INITIAL_STATE.notebookEntries,
                  gratitudeEntries: parsed.gratitudeEntries || INITIAL_STATE.gratitudeEntries,
                  socialAccounts: parsed.socialAccounts || INITIAL_STATE.socialAccounts,
                  settings: { ...INITIAL_STATE.settings, ...parsed.settings }
              };
          } catch (e) {
              console.error("Failed to parse saved state, resetting:", e);
              return INITIAL_STATE;
          }
      }
      return INITIAL_STATE;
  });
  
  const [isFeedLoading, setIsFeedLoading] = useState(false);
  const [isGeneratingRoutine, setIsGeneratingRoutine] = useState(false);
  const [isGeneratingCourse, setIsGeneratingCourse] = useState(false);

  // Persistence Effect
  useEffect(() => {
      if (appState.settings.memoryEnabled) {
          localStorage.setItem('focusflow_memory', JSON.stringify(appState));
      }
  }, [appState]);

  // Theme Effect
  useEffect(() => {
      if (appState.settings.theme === 'dark') {
          document.documentElement.classList.add('dark');
          document.body.style.backgroundColor = '#0f172a'; // slate 900
          document.body.style.color = '#e2e8f0'; 
      } else {
          document.documentElement.classList.remove('dark');
          document.body.style.backgroundColor = '#f8fafc'; // slate 50
          document.body.style.color = '#1e293b';
      }
  }, [appState.settings.theme]);

  // Real Email Fetching & Account Connection
  const handleGmailConnect = async (token: string, type: 'personal' | 'workspace') => {
    try {
        // 1. Fetch User Profile to get email address
        const profileResponse = await fetch(`https://www.googleapis.com/oauth2/v1/userinfo?alt=json&access_token=${token}`);
        const profile = await profileResponse.json();
        
        if (!profile.email) throw new Error("Could not retrieve email address");

        // 2. Fetch list of message IDs (Initial Sync)
        const listResponse = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=10', {
            headers: { Authorization: `Bearer ${token}` }
        });
        const listData = await listResponse.json();
        
        let newEmails: EmailMessage[] = [];

        if (listData.messages) {
            // 3. Fetch details for each message
            const messagePromises = listData.messages.map((msg: any) => 
                fetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages/${msg.id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                }).then(r => r.json())
            );

            const messagesDetails = await Promise.all(messagePromises);

            // 4. Map to EmailMessage type
            newEmails = messagesDetails.map((msg: any) => {
                const headers = msg.payload.headers;
                const subject = headers.find((h: any) => h.name === 'Subject')?.value || '(No Subject)';
                const from = headers.find((h: any) => h.name === 'From')?.value || 'Unknown';
                const date = new Date(parseInt(msg.internalDate)).toISOString();
                
                // Extract email from "Name <email@domain.com>"
                const emailMatch = from.match(/<(.+)>/);
                const senderEmail = emailMatch ? emailMatch[1] : from;
                const senderName = from.split('<')[0].trim().replace(/"/g, '');

                return {
                    id: msg.id,
                    accountId: profile.id, // Use Google ID as Account ID
                    sender: senderName,
                    senderEmail: senderEmail,
                    subject: subject,
                    snippet: msg.snippet,
                    date: date,
                    isRead: !msg.labelIds.includes('UNREAD'),
                    isStarred: msg.labelIds.includes('STARRED'),
                    labels: msg.labelIds
                };
            });
        }

        // 5. Update State
        setAppState(prev => {
            // Check if account already exists
            const existingIndex = prev.emailAccounts.findIndex(a => a.email === profile.email);
            const updatedAccounts = [...prev.emailAccounts];
            
            const newAccount: EmailAccount = {
                id: profile.id,
                email: profile.email,
                provider: 'gmail',
                accountType: type,
                unreadCount: newEmails.filter(e => !e.isRead).length,
                color: type === 'workspace' ? 'bg-indigo-500' : 'bg-red-500',
                avatar: profile.picture || `https://api.dicebear.com/7.x/avataaars/svg?seed=${profile.email}`
            };

            if (existingIndex >= 0) {
                updatedAccounts[existingIndex] = newAccount;
            } else {
                updatedAccounts.push(newAccount);
            }

            // Remove mock data if real data is coming in, keep non-conflicting emails
            const existingEmails = prev.emails.filter(e => e.accountId !== profile.id);

            return {
                ...prev,
                emailAccounts: updatedAccounts,
                emails: [...newEmails, ...existingEmails],
                settings: {
                    ...prev.settings,
                    integrations: { ...prev.settings.integrations, gmail: true }
                }
            };
        });

    } catch (error) {
        console.error("Failed to connect Google account:", error);
        alert("Failed to connect account. Please try again.");
    }
  };

  const toggleTheme = () => {
      setAppState(prev => ({
          ...prev,
          settings: { ...prev.settings, theme: prev.settings.theme === 'dark' ? 'light' : 'dark' }
      }));
  };

  const handleUpdateSettings = (updates: Partial<UserSettings>) => {
      setAppState(prev => ({
          ...prev,
          settings: { ...prev.settings, ...updates }
      }));
  };

  const handleViewChange = (view: View) => {
      setAppState(prev => ({ ...prev, currentView: view }));
  };

  const handleSearch = (query: string) => {
      console.log("Global search:", query);
  };

  const handleUpdateTask = (id: string, updates: Partial<Task>) => {
      setAppState(prev => ({
          ...prev,
          tasks: prev.tasks.map(t => t.id === id ? { ...t, ...updates } : t)
      }));
  };
  
  const handleAddTask = (task: Task) => {
      setAppState(prev => ({ ...prev, tasks: [...prev.tasks, task] }));
  };

  const handleDeleteTask = (id: string) => {
      setAppState(prev => ({
          ...prev,
          tasks: prev.tasks.filter(t => t.id !== id)
      }));
  };

  const handleAddEmailAccount = (email: string, provider: 'gmail'|'outlook') => {
      // Manual Add Fallback
      const newAccount: EmailAccount = {
          id: Date.now().toString(),
          email,
          provider,
          accountType: 'personal',
          unreadCount: 0,
          color: provider === 'gmail' ? 'bg-red-500' : 'bg-blue-500',
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${email}`
      };
      setAppState(prev => ({
          ...prev,
          emailAccounts: [...prev.emailAccounts, newAccount]
      }));
  };
  
  const handleRemoveEmailAccount = (id: string) => {
      setAppState(prev => ({
          ...prev,
          emailAccounts: prev.emailAccounts.filter(a => a.id !== id),
          emails: prev.emails.filter(e => e.accountId !== id)
      }));
  };

  const handleAddSocialAccount = (platform: string, username: string) => {
      const newAccount: SocialAccount = {
          id: Date.now().toString(),
          platform,
          username,
          avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${username}`
      };
      setAppState(prev => ({
          ...prev,
          socialAccounts: [...prev.socialAccounts, newAccount]
      }));
  };

  const handleRemoveSocialAccount = (id: string) => {
      setAppState(prev => ({
          ...prev,
          socialAccounts: prev.socialAccounts.filter(a => a.id !== id)
      }));
  };

  const handleUpdateHabit = (id: string) => {
      setAppState(prev => ({
          ...prev,
          habits: prev.habits.map(h => 
              h.id === id ? { ...h, completedToday: !h.completedToday, streak: !h.completedToday ? h.streak + 1 : h.streak - 1 } : h
          )
      }));
  };

  const handleAddHabit = (name: string) => {
      const newHabit: Habit = {
          id: Date.now().toString(),
          name,
          streak: 0,
          completedToday: false,
          history: [false, false, false, false, false, false, false]
      };
      setAppState(prev => ({ ...prev, habits: [...prev.habits, newHabit] }));
  };

  const handleUpdateRoutine = (id: string) => {
      setAppState(prev => ({
          ...prev,
          routine: prev.routine.map(r => r.id === id ? { ...r, completed: !r.completed } : r)
      }));
  };

  const handleAddRoutine = (item: RoutineItem) => {
      setAppState(prev => ({ ...prev, routine: [...prev.routine, item] }));
  };

  const handleUpdateGoal = (goalId: string, targetId: string, newVal: number) => {
      setAppState(prev => {
          const newGoals = prev.goals.map(g => {
              if (g.id !== goalId) return g;
              
              const newTargets = g.targets.map(t => t.id === targetId ? { ...t, current: newVal } : t);
              
              // Recalculate total progress
              let totalProgress = 0;
              newTargets.forEach(t => {
                  const p = t.type === 'boolean' ? (t.current >= t.target ? 100 : 0) : Math.min(100, (t.current / t.target) * 100);
                  totalProgress += p;
              });
              const avgProgress = Math.round(totalProgress / newTargets.length);

              return { ...g, targets: newTargets, progress: avgProgress };
          });
          return { ...prev, goals: newGoals };
      });
  };

  const handleAddGoal = (goal: Goal) => {
      setAppState(prev => ({ ...prev, goals: [...prev.goals, goal] }));
  };

  const handleAddFollow = (name: string, type: 'person'|'page'|'topic') => {
      setAppState(prev => ({
          ...prev,
          following: [...prev.following, { id: Date.now().toString(), name, type }]
      }));
  };
  
  const handleAddGratitude = (entry: GratitudeEntry) => {
      setAppState(prev => ({
          ...prev,
          gratitudeEntries: [...prev.gratitudeEntries, entry]
      }));
  };

  const handleGenerateCourse = async (topic: string) => {
      setIsGeneratingCourse(true);
      try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          const response = await ai.models.generateContent({
              model: 'gemini-3-flash-preview',
              contents: `Create a comprehensive learning path for: "${topic}".
              Return ONLY a JSON object with:
              - topic: string
              - description: string
              - modules: array of { title: string, resources: string[] (3 links or books) }
              Do not include markdown blocks.`,
              config: { 
                  responseMimeType: 'application/json',
                  tools: [{googleSearch: {}}] 
              }
          });
          
          if (response.text) {
              const data = JSON.parse(response.text);
              const newPath: LearningPath = {
                  id: Date.now().toString(),
                  topic: data.topic || topic,
                  description: data.description || "Custom learning path generated by AI.",
                  progress: 0,
                  totalModules: data.modules?.length || 0,
                  modules: data.modules?.map((m: any, i: number) => ({
                      id: `mod-${i}`,
                      title: m.title,
                      resources: m.resources || [],
                      isCompleted: false
                  })) || []
              };
              setAppState(prev => ({ ...prev, learningPaths: [...prev.learningPaths, newPath] }));
          }
      } catch (e) {
          console.error("Course generation failed", e);
          alert("Could not generate course. Please check your connection.");
      } finally {
          setIsGeneratingCourse(false);
      }
  };

  const generateRoutine = async () => {
      setIsGeneratingRoutine(true);
      try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          const response = await ai.models.generateContent({
              model: 'gemini-3-flash-preview',
              contents: `Create a productive daily routine schedule for a professional.
              Return ONLY a JSON array with objects containing "time", "activity", and "category" (health, work, learning, break).
              Example: [{"time": "07:00", "activity": "Jog", "category": "health"}]`,
              config: { responseMimeType: 'application/json' }
          });
          
          const text = response.text;
          if (text) {
              const items = JSON.parse(text);
              const newRoutine: RoutineItem[] = items.map((i: any, idx: number) => ({
                  id: `ai-${Date.now()}-${idx}`,
                  time: i.time,
                  activity: i.activity,
                  category: i.category,
                  completed: false
              }));
              setAppState(prev => ({ ...prev, routine: newRoutine }));
          }
      } catch (e) {
          console.error("Routine generation failed", e);
          alert("Failed to generate routine. Try again.");
      } finally {
          setIsGeneratingRoutine(false);
      }
  };

  const refreshFeed = async (platform?: string) => {
      setIsFeedLoading(true);
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const platformQuery = platform ? `for ${platform}` : 'across major social platforms';
        
        const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `Conduct a search to find the latest trending discussions and updates ${platformQuery} for today (${new Date().toLocaleDateString()}).
            Focus on technology, business, and productivity influencers.`,
            config: {
                tools: [{ googleSearch: {} }]
            }
        });

        const content = response.text || "No updates found.";
        
        const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
        const sources: FeedSource[] = chunks
            .map(c => c.web)
            .filter((w): w is { uri: string; title: string } => !!w && !!w.uri && !!w.title)
            .map(w => {
                let p: any = 'general';
                if (w.uri.includes('facebook')) p = 'facebook';
                else if (w.uri.includes('twitter') || w.uri.includes('x.com')) p = 'twitter';
                else if (w.uri.includes('linkedin')) p = 'linkedin';
                else if (w.uri.includes('youtube')) p = 'youtube';
                else if (w.uri.includes('instagram')) p = 'instagram';

                return { 
                    title: w.title, 
                    uri: w.uri, 
                    platform: p,
                    snippet: "Trending update from web search."
                };
            });
        
        const uniqueSources = Array.from(new Map(sources.map(s => [s.uri, s])).values());

        setAppState(prev => ({
            ...prev,
            feedData: {
                content,
                sources: uniqueSources,
                lastUpdated: new Date().toLocaleTimeString()
            }
        }));

      } catch (error) {
          console.error("Error fetching feed:", error);
      } finally {
          setIsFeedLoading(false);
      }
  };
  
  const handleStartStandup = () => {
      setAppState(prev => ({ ...prev, currentView: 'assistant' }));
  };

  const renderContent = () => {
      switch (appState.currentView) {
          case 'dashboard':
              return <DashboardHome appState={appState} onStartStandup={handleStartStandup} />;
          case 'tasks':
              return <TasksView tasks={appState.tasks} events={appState.calendarEvents} onUpdateTask={handleUpdateTask} onAddTask={handleAddTask} onDeleteTask={handleDeleteTask} />;
          case 'critical_alerts':
              return <CriticalAlertsView tasks={appState.tasks} events={appState.calendarEvents} onAddTask={handleAddTask} onUpdateTask={handleUpdateTask} onDeleteTask={handleDeleteTask} />;
          case 'learning':
              return <LearningView learningPaths={appState.learningPaths} onGenerateCourse={handleGenerateCourse} isGenerating={isGeneratingCourse} />;
          case 'goals':
              return <GoalsView goals={appState.goals} onUpdateGoal={handleUpdateGoal} onAddGoal={handleAddGoal} />;
          case 'docs':
              return <DocsView documents={appState.documents} integrations={appState.settings.integrations} />;
          case 'email':
              return <EmailView 
                  accounts={appState.emailAccounts} 
                  emails={appState.emails} 
                  onAddAccount={handleAddEmailAccount} 
                  integrations={appState.settings.integrations}
              />;
          case 'calendar':
              return <CalendarView 
                events={appState.calendarEvents} 
                integrations={appState.settings.integrations}
                onToggleGoogle={() => {
                    handleUpdateSettings({ integrations: { ...appState.settings.integrations, google: !appState.settings.integrations.google } })
                }}
              />;
          case 'finance':
              return <FinanceView items={appState.financeItems} />;
          case 'mindfulness':
              return <MindfulnessView 
                  sessions={appState.mindfulnessSessions} 
                  habits={appState.habits}
                  routine={appState.routine}
                  gratitudeEntries={appState.gratitudeEntries}
                  onUpdateHabit={handleUpdateHabit}
                  onUpdateRoutine={handleUpdateRoutine}
                  onGenerateRoutine={generateRoutine}
                  isGeneratingRoutine={isGeneratingRoutine}
                  onAddHabit={handleAddHabit}
                  onAddRoutine={handleAddRoutine}
                  onAddGratitude={handleAddGratitude}
              />;
          case 'settings':
              return <SettingsView 
                settings={appState.settings} 
                onUpdateSettings={handleUpdateSettings} 
                socialAccounts={appState.socialAccounts}
                onAddSocial={handleAddSocialAccount}
                onRemoveSocial={handleRemoveSocialAccount}
                emailAccounts={appState.emailAccounts}
                onAddEmailAccount={handleAddEmailAccount}
                onRemoveEmailAccount={handleRemoveEmailAccount}
                onConnectGmail={handleGmailConnect}
              />;
          case 'feed':
              return <SocialFeedView feedData={appState.feedData} following={appState.following} onRefresh={refreshFeed} isLoading={isFeedLoading} onAddFollow={handleAddFollow} />;
          case 'assistant':
              return <LiveManager appState={appState} setAppState={setAppState} isActiveView={true} />;
          default:
              return (
                  <div className="flex flex-col items-center justify-center h-full text-slate-500 min-h-[50vh]">
                      <h2 className="text-2xl font-bold mb-2 capitalize">{appState.currentView}</h2>
                      <p>This view is under construction.</p>
                  </div>
              );
      }
  };

  return (
    <div className={`flex min-h-screen font-sans selection:bg-indigo-500/30 ${appState.settings.theme === 'dark' ? 'bg-slate-950 text-slate-200' : 'bg-slate-50 text-slate-900'}`}>
        <Sidebar currentView={appState.currentView} onChangeView={handleViewChange} />
        <main className="flex-1 ml-64 overflow-y-auto h-screen relative">
             {appState.currentView !== 'assistant' ? (
                 <div className="flex flex-col min-h-screen">
                    <div className={`sticky top-0 z-50 px-8 pt-4 backdrop-blur-xl ${appState.settings.theme === 'dark' ? 'bg-slate-950/90' : 'bg-slate-50/90'}`}>
                        <Header currentView={appState.currentView} onSearch={handleSearch} theme={appState.settings.theme} toggleTheme={toggleTheme} />
                    </div>
                    <div className="px-8 pb-12 w-full max-w-7xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-500">
                        {renderContent()}
                    </div>
                 </div>
             ) : (
                 <div className="h-full animate-in zoom-in-95 duration-500">
                     <LiveManager appState={appState} setAppState={setAppState} isActiveView={true} />
                 </div>
             )}
        </main>
    </div>
  );
};

export default App;