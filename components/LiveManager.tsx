import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality, FunctionDeclaration, Type } from '@google/genai';
import { decode, decodeAudioData, createPcmData } from '../utils/audioUtils';
import Visualizer from './Visualizer';
import { AppState, Task, Habit, View, FeedSource, CalendarEvent, FinanceItem, ChatMessage, Persona } from '../types';
import { Mic, MicOff, X, MessageSquare, Monitor, Send, Image as ImageIcon, Bot, User, Globe, BrainCircuit, Paperclip, Loader, Trash2, AlertCircle, UserCog, ChevronDown, Ear, WifiOff, Volume2 } from 'lucide-react';

interface LiveManagerProps {
  appState: AppState;
  setAppState: React.Dispatch<React.SetStateAction<AppState>>;
  isActiveView: boolean;
}

const LiveManager: React.FC<LiveManagerProps> = ({ appState, setAppState, isActiveView }) => {
  const [mode, setMode] = useState<'voice' | 'chat'>('voice');
  const [isConnected, setIsConnected] = useState(false);
  const [isError, setIsError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  
  // Persona Selector State
  const [isPersonaMenuOpen, setIsPersonaMenuOpen] = useState(false);
  
  // Screen Share State
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);
  const screenIntervalRef = useRef<number | null>(null);

  // Chat State
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
      const saved = localStorage.getItem('focusflow_chat_history');
      return saved ? JSON.parse(saved) : [];
  });
  const [isTyping, setIsTyping] = useState(false);
  
  // Chat Capabilities Toggles
  const [useSearch, setUseSearch] = useState(false);
  const [useThinking, setUseThinking] = useState(false);
  const [fileAttachment, setFileAttachment] = useState<{name: string, data: string, type: string} | null>(null);
  
  // Wake Word State
  const [isListeningForWakeWord, setIsListeningForWakeWord] = useState(false);
  const wakeWordRecognitionRef = useRef<any>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const appStateRef = useRef<AppState>(appState);

  function startWakeWordListener() {
      if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
          console.warn("Speech recognition not supported");
          return;
      }

      if (wakeWordRecognitionRef.current) return;

      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onstart = () => setIsListeningForWakeWord(true);
      recognition.onend = () => {
          // Auto restart if it stops unexpectedly but should still be running
          if (appStateRef.current.settings.wakeWordEnabled && !sessionPromiseRef.current && isActiveView) {
              try { recognition.start(); } catch(e) {}
          } else {
              setIsListeningForWakeWord(false);
          }
      };

      recognition.onerror = (event: any) => {
          console.error("Wake word error", event.error);
          // Attempt restart on error if enabled
          if (appStateRef.current.settings.wakeWordEnabled && !sessionPromiseRef.current && isActiveView) {
               setTimeout(() => {
                   try { recognition.start(); } catch(e) {}
               }, 1000);
          }
      };

      recognition.onresult = (event: any) => {
          const lastIndex = event.results.length - 1;
          const transcript = event.results[lastIndex][0].transcript.trim().toLowerCase();
          console.log("Wake word listener heard:", transcript);

          if (transcript.includes('focus flow') || transcript.includes('focusflow') || transcript.includes('hey focus') || transcript.includes('focus assistant')) {
              console.log("Wake word detected!");
              stopWakeWordListener(); // Stop listening for keywords
              connectToLive(); // Start actual session
          }
      };

      try {
          recognition.start();
          wakeWordRecognitionRef.current = recognition;
      } catch (e) {
          console.error("Failed to start wake word listener", e);
      }
  };

  function stopWakeWordListener() {
      if (wakeWordRecognitionRef.current) {
          wakeWordRecognitionRef.current.stop();
          wakeWordRecognitionRef.current = null;
          setIsListeningForWakeWord(false);
      }
  };

  const toggleWakeWord = () => {
      const newState = !appState.settings.wakeWordEnabled;
      setAppState(prev => ({
          ...prev,
          settings: { ...prev.settings, wakeWordEnabled: newState }
      }));
  };

  const clearChat = () => {
      setMessages([]);
      localStorage.removeItem('focusflow_chat_history');
  };

  const showError = (message: string, duration = 8000) => {
      setErrorMessage(message);
      setIsError(true);
      // Auto-dismiss
      setTimeout(() => {
          setErrorMessage(null);
          setIsError(false);
      }, duration);
  };

  // --- Tool Definitions ---
  const navigateTool: FunctionDeclaration = {
      name: 'navigate',
      parameters: {
          type: Type.OBJECT,
          description: 'Navigate to a specific view in the application.',
          properties: {
              view: { type: Type.STRING, enum: ['dashboard', 'tasks', 'goals', 'calendar', 'docs', 'email', 'finance', 'mindfulness', 'settings', 'critical_alerts'], description: 'The view to navigate to' }
          },
          required: ['view']
      }
  };

  const createTaskTool: FunctionDeclaration = {
    name: 'createTask',
    parameters: {
      type: Type.OBJECT,
      description: 'Create a new task with detailed info.',
      properties: {
        title: { type: Type.STRING },
        status: { type: Type.STRING, enum: ['todo', 'in-progress', 'hold', 'stuck', 'done'] },
        priority: { type: Type.STRING, enum: ['low', 'medium', 'high'] },
        tags: { type: Type.STRING, description: "Comma separated tags like 'marketing, urgent'" }
      },
      required: ['title'],
    },
  };

  const logFinanceTool: FunctionDeclaration = {
      name: 'logFinance',
      parameters: {
          type: Type.OBJECT,
          description: 'Log a financial transaction.',
          properties: {
              type: { type: Type.STRING, enum: ['income', 'expense', 'investment'] },
              amount: { type: Type.NUMBER },
              category: { type: Type.STRING }
          },
          required: ['type', 'amount', 'category']
      }
  };

  const manageCalendarTool: FunctionDeclaration = {
      name: 'manageCalendar',
      parameters: {
          type: Type.OBJECT,
          description: 'Add an event to the calendar.',
          properties: {
              title: { type: Type.STRING },
              time: { type: Type.STRING, description: 'ISO string or natural language time' },
              type: { type: Type.STRING, enum: ['meeting', 'reminder'] }
          },
          required: ['title', 'time']
      }
  };

  const deleteTaskTool: FunctionDeclaration = {
      name: 'deleteTask',
      parameters: {
          type: Type.OBJECT,
          description: 'Permanently remove a task from the list.',
          properties: {
              taskId: { type: Type.STRING, description: 'The ID of the task to delete' },
              taskTitle: { type: Type.STRING, description: 'The title of the task (if ID unknown)' }
          },
          required: ['taskTitle']
      }
  };

  const updateTaskTool: FunctionDeclaration = {
      name: 'updateTask',
      parameters: {
          type: Type.OBJECT,
          description: 'Update a task status, usually to "done" to acknowledge alerts.',
          properties: {
              taskTitle: { type: Type.STRING, description: 'The approximate title of the task' },
              status: { type: Type.STRING, enum: ['todo', 'in-progress', 'done', 'hold'] },
              priority: { type: Type.STRING, enum: ['low', 'medium', 'high'] }
          },
          required: ['taskTitle']
      }
  };

  const toggleIntegrationTool: FunctionDeclaration = {
      name: 'toggleIntegration',
      parameters: {
          type: Type.OBJECT,
          description: 'Enable or disable integrations like Google, Twitter, LinkedIn, Gmail, or Outlook.',
          properties: {
              platform: { type: Type.STRING, enum: ['google', 'twitter', 'linkedin', 'gmail', 'outlook'] },
              enable: { type: Type.BOOLEAN }
          },
          required: ['platform', 'enable']
      }
  };

  const readIntegrationDataTool: FunctionDeclaration = {
      name: 'readIntegrationData',
      parameters: {
          type: Type.OBJECT,
          description: 'Fetch summary data from connected integrations (emails, docs, feed).',
          properties: {
              source: { type: Type.STRING, enum: ['email', 'docs', 'social'] }
          },
          required: ['source']
      }
  };

  const getSystemInstruction = () => {
      // Use the current appStateRef to ensure we get the latest selected persona when reconnecting
      const p = appStateRef.current.settings.persona;
      return `You are FocusFlow, a specialized Personal Productivity Assistant.
      Persona: ${p.name}, Tone: ${p.tone}, Language: ${p.language}.
      Custom Instructions: ${p.customInstructions}.

      VOICE BEHAVIOR (CRITICAL):
      - THE "POSE" RULE: Do NOT respond to silence immediately. Wait at least 10 seconds of inactivity to ensure I am done thinking.
      - TERMINATION TRIGGER: Only stop listening and process my request immediately if I say "Ok, I am finished" or "Done".

      TOOLS & RULES:
      1. TASK DELETION: Use 'deleteTask' to REMOVE tasks. E.g. "Remove the marketing task".
      2. ALERTS: Use 'updateTask' to mark high-priority items as 'done' if asked to "Acknowledge the alert".
      3. MINDFULNESS: Navigate to 'mindfulness' view for meditation/timers.
      4. INTEGRATIONS: You can access Email, Social, and Drive. Use 'readIntegrationData' to summarize when asked.

      RESPONSE STYLE:
      - Be concise and action-oriented.
      - When deleting or acknowledging critical alerts, confirm clearly: "Alert dismissed."`;
  };

  const handlePersonaChange = async (persona: Persona) => {
      setAppState(prev => ({
          ...prev,
          settings: { ...prev.settings, persona: persona }
      }));
      setIsPersonaMenuOpen(false);

      if (isConnected) {
          // Reconnect to apply new system instructions
          disconnect();
          // Give a small delay for cleanup before reconnecting
          setTimeout(() => {
              connectToLive();
          }, 500);
      }
  };

  // --- Screen Sharing ---
  const startScreenShare = async () => {
      try {
          const stream = await navigator.mediaDevices.getDisplayMedia({ video: { width: 1280, height: 720 } });
          screenStreamRef.current = stream;
          if (videoRef.current) {
              videoRef.current.srcObject = stream;
              await videoRef.current.play();
          }
          setIsScreenSharing(true);

          // Handle system "Stop sharing" bar
          stream.getVideoTracks()[0].onended = () => {
              stopScreenShare();
          };

          // If in Voice mode (active session), start sending frames
          // Use ref to check for active session to avoid stale state in closure
          if (mode === 'voice' && sessionPromiseRef.current) {
              startFrameTransmission();
          }
      } catch (e) {
          console.error("Screen share failed", e);
          setIsScreenSharing(false);
          showError("Failed to start screen sharing. Permission denied or not supported.");
      }
  };

  function stopScreenShare() {
      if (screenStreamRef.current) {
          screenStreamRef.current.getTracks().forEach(track => track.stop());
          screenStreamRef.current = null;
      }
      if (screenIntervalRef.current) {
          window.clearInterval(screenIntervalRef.current);
          screenIntervalRef.current = null;
      }
      setIsScreenSharing(false);
  };

  const captureFrame = (): string | null => {
      if (!videoRef.current || !canvasRef.current) return null;
      const ctx = canvasRef.current.getContext('2d');
      if (!ctx) return null;
      
      canvasRef.current.width = videoRef.current.videoWidth;
      canvasRef.current.height = videoRef.current.videoHeight;
      ctx.drawImage(videoRef.current, 0, 0);
      
      const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.6);
      return dataUrl.split(',')[1]; // Return base64 without prefix
  };

  const startFrameTransmission = () => {
      if (screenIntervalRef.current) clearInterval(screenIntervalRef.current);
      screenIntervalRef.current = window.setInterval(() => {
          // Rely on ref to check session status to avoid stale closure issues
          if (sessionPromiseRef.current) {
              const base64 = captureFrame();
              if (base64) {
                  sessionPromiseRef.current.then(session => {
                      session.sendRealtimeInput({
                          media: { mimeType: 'image/jpeg', data: base64 }
                      });
                  });
              }
          }
      }, 200); // 5 FPS for smoother video understanding
  };

  // --- File Upload ---
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
              const base64String = (reader.result as string).split(',')[1];
              setFileAttachment({
                  name: file.name,
                  data: base64String,
                  type: file.type
              });
          };
          reader.readAsDataURL(file);
      }
  };

  // --- Voice Connection ---
  async function connectToLive() {
    // If we are already connected, do nothing
    if (sessionPromiseRef.current) return;
    
    // Stop wake word listener if it's running
    stopWakeWordListener();

    try {
      setIsError(false);
      setErrorMessage(null);
      
      // Use process.env.API_KEY as defined in vite.config.ts
      const apiKey = process.env.API_KEY;
      if (!apiKey) throw new Error("API Key is missing. Please check configuration.");

      const ai = new GoogleGenAI({ apiKey });
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      audioContextRef.current = outputCtx;

      const newAnalyser = outputCtx.createAnalyser();
      newAnalyser.fftSize = 512;
      setAnalyser(newAnalyser);
      const outputNode = outputCtx.createGain();
      outputNode.connect(newAnalyser);
      newAnalyser.connect(outputCtx.destination);

      // Robust Microphone Error Handling
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err: any) {
        let msg = "Microphone access error.";
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
            msg = "Microphone permission denied. Please allow access in browser settings to use Voice Mode.";
        } else if (err.name === 'NotFoundError') {
            msg = "No microphone found. Please check your audio devices.";
        }
        throw new Error(msg);
      }

      const source = inputCtx.createMediaStreamSource(stream);
      const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-12-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: getSystemInstruction(),
          tools: [{
            functionDeclarations: [
                navigateTool, createTaskTool, manageCalendarTool, logFinanceTool,
                deleteTaskTool, updateTaskTool, toggleIntegrationTool, readIntegrationDataTool
            ]
          }],
        },
        callbacks: {
          onopen: () => {
            console.log('Connected');
            setIsConnected(true);
            setIsError(false);
            setErrorMessage(null);

            // Audio In
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              const pcmData = createPcmData(inputData);
              sessionPromise.then(session => session.sendRealtimeInput({ media: pcmData }));
            };
            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
            
            // Screen Share if active (state is captured from closure, but we use ref in interval so we are good if we start interval here)
            // But `isScreenSharing` is from closure. If we toggled screen share BEFORE connecting, this is true.
            if (isScreenSharing) startFrameTransmission();
          },
          onmessage: async (msg: LiveServerMessage) => {
            if (msg.toolCall && msg.toolCall.functionCalls) {
                for (const fc of msg.toolCall.functionCalls) {
                    if (!fc.args) continue;
                    let result: any = { status: 'ok' };
                    if (fc.name === 'navigate') {
                        setAppState(prev => ({ ...prev, currentView: (fc.args as any).view as View }));
                        result = { message: `Navigated to ${(fc.args as any).view}` };
                    } else if (fc.name === 'createTask') {
                        const newTask: Task = {
                            id: Date.now().toString(),
                            title: (fc.args as any).title as string,
                            status: ((fc.args as any).status as any) || 'todo',
                            priority: ((fc.args as any).priority as any) || 'medium',
                            tags: ((fc.args as any).tags as string)?.split(',').map((t: string)=>t.trim()) || [],
                            platform: 'local',
                            timeTracked: 0,
                            attachments: []
                        };
                        setAppState(prev => ({ ...prev, tasks: [...prev.tasks, newTask] }));
                        result = { message: `Task "${newTask.title}" created successfully.` };
                    } else if (fc.name === 'logFinance') {
                        const newItem: FinanceItem = {
                            id: Date.now().toString(),
                            type: (fc.args as any).type as any,
                            amount: (fc.args as any).amount as number,
                            category: (fc.args as any).category as string,
                            date: new Date().toISOString()
                        };
                         setAppState(prev => ({ ...prev, financeItems: [newItem, ...prev.financeItems] }));
                         result = { message: `Logged ${(fc.args as any).type} of $${(fc.args as any).amount}.` };
                    } else if (fc.name === 'deleteTask') {
                        const idOrTitle = ((fc.args as any).taskId || (fc.args as any).taskTitle) as string;
                        let found = false;
                        if (idOrTitle) {
                            setAppState(prev => {
                                const exists = prev.tasks.find(t => t.id === idOrTitle || t.title.toLowerCase().includes(idOrTitle.toLowerCase()));
                                if (exists) found = true;
                                return {
                                    ...prev,
                                    tasks: prev.tasks.filter(t => t.id !== idOrTitle && !t.title.toLowerCase().includes(idOrTitle.toLowerCase()))
                                };
                            });
                            result = { message: found ? "Alert dismissed (Task deleted)." : `Task not found matching "${idOrTitle}".` };
                        } else {
                            result = { message: "Could not delete: missing task identifier." };
                        }
                    } else if (fc.name === 'updateTask') {
                        const idOrTitle = ((fc.args as any).taskId || (fc.args as any).taskTitle) as string;
                        if (idOrTitle) {
                            setAppState(prev => ({
                                ...prev,
                                tasks: prev.tasks.map(t => (t.id === idOrTitle || t.title.toLowerCase().includes(idOrTitle.toLowerCase())) ? { ...t, ...fc.args } : t)
                            }));
                            result = { message: "Alert dismissed (Task updated)." };
                        } else {
                            result = { message: "Task not found to update." };
                        }
                    } else if (fc.name === 'toggleIntegration') {
                        const platform = (fc.args as any).platform as string;
                        const enable = (fc.args as any).enable as boolean;
                        setAppState(prev => ({
                            ...prev,
                            settings: { ...prev.settings, integrations: { ...prev.settings.integrations, [platform]: enable } }
                        }));
                        result = { message: `${platform} integration ${enable ? 'enabled' : 'disabled'}.` };
                    } else if (fc.name === 'readIntegrationData') {
                        const source = (fc.args as any).source as string;
                        if (source === 'email') {
                            const unread = appStateRef.current.emailAccounts.reduce((a,c) => a + c.unreadCount, 0);
                            result = { summary: `You have ${unread} unread emails across ${appStateRef.current.emailAccounts.length} accounts. Latest from: ${appStateRef.current.emails.slice(0,2).map(e => e.sender).join(', ')}` };
                        } else if (source === 'docs') {
                            result = { summary: `You have ${appStateRef.current.documents.length} recent documents. Most recent: ${appStateRef.current.documents[0]?.title}` };
                        } else {
                            const feedCount = appStateRef.current.feedData.sources.length;
                            result = { summary: `Social feed has ${feedCount} trending updates. Top trend: ${appStateRef.current.feedData.sources[0]?.title}` };
                        }
                    }
                    sessionPromise.then(s => {
                        if (s) s.sendToolResponse({ functionResponses: { id: fc.id, name: fc.name, response: { result } } });
                    });
                }
            }

            if (msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data) {
                const audioData = msg.serverContent.modelTurn.parts[0].inlineData.data;
                const buffer = await decodeAudioData(decode(audioData), outputCtx, 24000, 1);
                nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputCtx.currentTime);
                const source = outputCtx.createBufferSource();
                source.buffer = buffer;
                source.connect(outputNode);
                source.start(nextStartTimeRef.current);
                nextStartTimeRef.current += buffer.duration;
                sourcesRef.current.add(source);
                source.onended = () => sourcesRef.current.delete(source);
            }
          },
          onclose: (e) => {
              console.log('Session closed', e);
              setIsConnected(false);
              sessionPromiseRef.current = null;
              
              // If wake word is enabled, we might want to listen again, unless it was a fatal error
              if (appStateRef.current.settings.wakeWordEnabled && mode === 'voice') {
                  startWakeWordListener();
              }
          },
          onerror: (err) => { 
              console.error('Session error:', err); 
              setIsConnected(false); 
              sessionPromiseRef.current = null;
              setIsError(true); 
              
              let displayMsg = "Connection lost. Please try again.";
              const errStr = String(err);
              if (errStr.includes("401") || errStr.includes("permission")) {
                  displayMsg = "Authorization failed. Please check your API Key.";
              } else if (errStr.includes("503") || errStr.includes("overloaded")) {
                  displayMsg = "Gemini service is temporarily overloaded. Please try again in a moment.";
              } else if (errStr.includes("429")) {
                   displayMsg = "API quota exceeded. Please check your usage limits.";
              }
              
              showError(displayMsg);

              // Try to fallback to wake word listening
              if (appStateRef.current.settings.wakeWordEnabled && mode === 'voice') {
                  startWakeWordListener();
              }
          }
        }
      });
      sessionPromiseRef.current = sessionPromise;
    } catch (e: any) { 
        console.error(e); 
        setIsError(true);
        sessionPromiseRef.current = null;
        const msg = e.message || "Unknown connection error";
        showError(`Failed to connect: ${msg}`);
    }
  };

  function disconnect() {
    if (sessionPromiseRef.current) {
        sessionPromiseRef.current.then(s => s.close());
        sessionPromiseRef.current = null;
    }
    if (audioContextRef.current) audioContextRef.current.close();
    if (screenIntervalRef.current) clearInterval(screenIntervalRef.current);
    setIsConnected(false);
  };

  // --- Chat Logic ---
  const handleSendMessage = async () => {
      if ((!chatInput.trim() && !fileAttachment && !isScreenSharing)) return;
      
      const userMsg: ChatMessage = {
          id: Date.now().toString(),
          role: 'user',
          text: chatInput,
          timestamp: new Date().toISOString()
      };
      
      let imagePart = null;
      
      // Prioritize File Attachment over Screen Share for chat
      if (fileAttachment) {
          userMsg.image = fileAttachment.data;
          imagePart = { inlineData: { mimeType: fileAttachment.type, data: fileAttachment.data } };
      } else if (isScreenSharing && mode === 'chat') {
          const base64 = captureFrame();
          if (base64) {
              userMsg.image = base64;
              imagePart = { inlineData: { mimeType: 'image/jpeg', data: base64 } };
          }
      }

      setMessages(prev => [...prev, userMsg]);
      setChatInput('');
      setFileAttachment(null);
      setIsTyping(true);

      try {
          // Use process.env.API_KEY as defined in vite.config.ts
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          const parts: any[] = [{ text: userMsg.text }];
          if (imagePart) parts.unshift(imagePart);

          // Select Model based on capabilities
          let model = 'gemini-3-flash-preview'; // Default
          let config: any = {
              systemInstruction: getSystemInstruction()
          };

          if (useThinking) {
              model = 'gemini-3-pro-preview';
              config.thinkingConfig = { thinkingBudget: 32768 };
          } else if (useSearch) {
              model = 'gemini-3-flash-preview';
              config.tools = [{googleSearch: {}}];
          } else if (imagePart) {
              model = 'gemini-3-pro-preview'; // Use Pro for images
          } else {
              // Fast Chat
              model = 'gemini-3-flash-preview'; 
          }

          const response = await ai.models.generateContent({
              model: model,
              contents: { role: 'user', parts: parts },
              config: config
          });

          const modelMsg: ChatMessage = {
              id: (Date.now() + 1).toString(),
              role: 'model',
              text: response.text || "I didn't catch that.",
              timestamp: new Date().toISOString()
          };
          setMessages(prev => [...prev, modelMsg]);
      } catch (e: any) {
          console.error("Chat error", e);
          const errorMsg: ChatMessage = {
              id: (Date.now() + 1).toString(),
              role: 'model',
              text: `⚠️ Error: ${e.message || "Something went wrong processing your request. Please check your internet or API key."}`,
              timestamp: new Date().toISOString()
          };
          setMessages(prev => [...prev, errorMsg]);
          showError("Message delivery failed. See chat for details.");
      } finally {
          setIsTyping(false);
      }
  };

  useEffect(() => {
    appStateRef.current = appState;
  }, [appState]);

  // Persist chat history
  useEffect(() => {
      localStorage.setItem('focusflow_chat_history', JSON.stringify(messages));
  }, [messages]);

  // Cleanup on unmount or view change
  useEffect(() => {
      return () => {
          disconnect();
          stopScreenShare();
          stopWakeWordListener();
      }
  }, []);

  // --- Wake Word Logic ---
  useEffect(() => {
      if (appState.settings.wakeWordEnabled && !isConnected && isActiveView && mode === 'voice') {
          startWakeWordListener();
      } else {
          stopWakeWordListener();
      }
  }, [appState.settings.wakeWordEnabled, isConnected, isActiveView, mode]);

  // Render logic
  if (!isActiveView) return null; 

  return (
    <div className="h-full flex flex-col relative overflow-hidden bg-slate-50 dark:bg-slate-950">
        
        {/* Error Banner */}
        {errorMessage && (
            <div className="absolute top-24 left-1/2 -translate-x-1/2 z-50 w-full max-w-md animate-in slide-in-from-top-4">
                <div className="bg-red-50 dark:bg-red-900/90 border border-red-200 dark:border-red-800 text-red-700 dark:text-red-200 px-4 py-3 rounded-xl shadow-xl flex items-start gap-3 backdrop-blur-md">
                    <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
                    <div className="flex-1 text-sm font-medium">{errorMessage}</div>
                    <button onClick={() => setErrorMessage(null)} className="p-1 hover:bg-red-100 dark:hover:bg-red-800 rounded-lg"><X size={16}/></button>
                </div>
            </div>
        )}

        {/* Video Preview - Visible when sharing */}
        <video 
            ref={videoRef} 
            className={isScreenSharing ? "absolute bottom-6 right-6 w-48 rounded-lg border-2 border-red-500 shadow-xl z-30 object-cover bg-black" : "hidden"} 
            autoPlay 
            muted 
            playsInline 
        />
        <canvas ref={canvasRef} className="hidden" />

        {/* Top Bar */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20 flex gap-2">
            {/* Mode Switcher */}
            <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur rounded-full p-1 border border-slate-200 dark:border-slate-700 flex shadow-lg">
                <button 
                    onClick={() => { disconnect(); setMode('voice'); }}
                    className={`px-6 py-2 rounded-full text-sm font-bold transition-all flex items-center gap-2 ${mode === 'voice' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'}`}
                >
                    <Mic size={16} /> Voice
                </button>
                <button 
                    onClick={() => { disconnect(); setMode('chat'); }}
                    className={`px-6 py-2 rounded-full text-sm font-bold transition-all flex items-center gap-2 ${mode === 'chat' ? 'bg-indigo-600 text-white' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400'}`}
                >
                    <MessageSquare size={16} /> Chat
                </button>
            </div>

            {/* Wake Word Toggle (Voice Mode Only) */}
            {mode === 'voice' && (
                <button 
                    onClick={toggleWakeWord}
                    className={`h-full px-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur rounded-full border border-slate-200 dark:border-slate-700 flex items-center gap-2 shadow-lg transition-all ${
                        appState.settings.wakeWordEnabled 
                        ? 'text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800' 
                        : 'text-slate-400 dark:text-slate-500 opacity-70'
                    }`}
                    title={appState.settings.wakeWordEnabled ? "Wake Word Active: Say 'Hey FocusFlow'" : "Wake Word Disabled"}
                >
                    <Ear size={16} className={isListeningForWakeWord ? 'animate-pulse' : ''}/>
                    <span className="hidden sm:inline text-sm font-bold">
                        {isListeningForWakeWord ? 'Listening...' : 'Hands-free'}
                    </span>
                </button>
            )}

            {/* Persona Selector */}
            <div className="relative">
                <button 
                    onClick={() => setIsPersonaMenuOpen(!isPersonaMenuOpen)}
                    className="h-full px-4 bg-white/90 dark:bg-slate-900/90 backdrop-blur rounded-full border border-slate-200 dark:border-slate-700 flex items-center gap-2 shadow-lg text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                    <UserCog size={16} className="text-indigo-500"/>
                    <span className="hidden sm:inline">{appState.settings.persona.name}</span>
                    <ChevronDown size={14} className="text-slate-400"/>
                </button>

                {isPersonaMenuOpen && (
                    <div className="absolute top-full left-0 mt-2 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-200">
                        <div className="px-3 py-2 text-xs font-bold text-slate-500 uppercase bg-slate-50 dark:bg-slate-800/50">Select Persona</div>
                        {appState.settings.savedPersonas?.map(p => (
                            <button
                                key={p.id}
                                onClick={() => handlePersonaChange(p)}
                                className={`w-full text-left px-4 py-3 text-sm hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors flex items-center justify-between ${
                                    appState.settings.persona.id === p.id 
                                    ? 'text-indigo-600 dark:text-indigo-400 font-medium bg-indigo-50/50 dark:bg-indigo-900/10' 
                                    : 'text-slate-700 dark:text-slate-300'
                                }`}
                            >
                                <span>{p.name}</span>
                                {appState.settings.persona.id === p.id && <div className="w-2 h-2 rounded-full bg-indigo-500"></div>}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>

        {/* Screen Share Toggle */}
        <div className="absolute top-6 right-8 z-20">
            <button 
                onClick={isScreenSharing ? stopScreenShare : startScreenShare}
                className={`p-3 rounded-full shadow-lg transition-all ${isScreenSharing ? 'bg-red-500 text-white animate-pulse' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}
                title="Toggle Screen Share"
            >
                <Monitor size={20} />
            </button>
        </div>

        {/* VOICE MODE UI */}
        {mode === 'voice' && (
            <div className="flex-1 flex flex-col items-center justify-center relative p-12">
                <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-500/20 blur-[120px] rounded-full transition-opacity duration-1000 ${isConnected ? 'opacity-100' : 'opacity-20'}`}></div>
                
                <div className="relative z-10 w-full max-w-3xl text-center space-y-12">
                    <div className="space-y-4">
                        <h2 className="text-4xl md:text-5xl font-bold tracking-tight text-slate-900 dark:text-white">
                            {isConnected 
                                ? "Listening..." 
                                : isListeningForWakeWord 
                                    ? "Waiting for \"Hey FocusFlow\"..." 
                                    : isError 
                                        ? "Connection Error"
                                        : `Hello, I'm ${appState.settings.persona.name}`
                            }
                        </h2>
                        <p className="text-xl opacity-60 text-slate-600 dark:text-slate-400">
                            {isScreenSharing ? "Watching your screen." : `I'm your ${appState.settings.persona.tone} assistant.`}
                        </p>
                    </div>

                    <div className="h-48 flex items-center justify-center">
                        {isListeningForWakeWord && !isConnected && (
                            <div className="relative">
                                <div className="absolute -inset-4 bg-emerald-500/20 rounded-full animate-ping"></div>
                                <div className="p-4 bg-emerald-100 dark:bg-emerald-900/30 rounded-full text-emerald-600 dark:text-emerald-400 animate-pulse">
                                    <Ear size={32} />
                                </div>
                            </div>
                        )}
                        {isError && !isConnected && (
                            <div className="p-4 bg-red-100 dark:bg-red-900/30 rounded-full text-red-500">
                                <WifiOff size={48} />
                            </div>
                        )}
                        {!isError && (
                            <Visualizer analyser={analyser} isActive={isConnected} />
                        )}
                    </div>

                    <div className="flex justify-center gap-6">
                        {!isConnected ? (
                            <button onClick={connectToLive} className="group relative px-8 py-4 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-full font-bold text-lg hover:scale-105 transition-all shadow-xl flex items-center gap-3">
                                <Mic className="text-indigo-500" /> Start Conversation
                            </button>
                        ) : (
                            <button onClick={disconnect} className="px-8 py-4 bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/50 rounded-full font-bold text-lg hover:bg-red-500/30 transition-all flex items-center gap-3">
                                <MicOff /> End Session
                            </button>
                        )}
                    </div>
                </div>
            </div>
        )}

        {/* CHAT MODE UI */}
        {mode === 'chat' && (
            <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full pt-20 pb-4 px-4">
                <div className="flex-1 overflow-y-auto space-y-4 p-4 scrollbar-thin">
                    {messages.length === 0 && (
                        <div className="text-center text-slate-400 mt-20">
                            <Bot size={48} className="mx-auto mb-4 opacity-20" />
                            <p>Start chatting with {appState.settings.persona.name}</p>
                        </div>
                    )}
                    {messages.map(msg => (
                        <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'user' ? 'bg-indigo-500 text-white' : 'bg-emerald-500 text-white'}`}>
                                {msg.role === 'user' ? <User size={14}/> : <Bot size={14}/>}
                            </div>
                            <div className={`max-w-[70%] p-4 rounded-2xl ${
                                msg.role === 'user' 
                                ? 'bg-indigo-600 text-white rounded-tr-none' 
                                : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 rounded-tl-none'
                            }`}>
                                {msg.image && (
                                    <img src={`data:image/jpeg;base64,${msg.image}`} className="w-full rounded-lg mb-2 border border-white/20" alt="Attachment" />
                                )}
                                <p className="text-sm whitespace-pre-wrap">{msg.text}</p>
                            </div>
                        </div>
                    ))}
                    {isTyping && (
                        <div className="flex gap-3">
                             <div className="w-8 h-8 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0"><Bot size={14}/></div>
                             <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl rounded-tl-none border border-slate-200 dark:border-slate-700">
                                 <div className="flex gap-1">
                                     <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></span>
                                     <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-100"></span>
                                     <span className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-200"></span>
                                 </div>
                             </div>
                        </div>
                    )}
                </div>

                {/* Capability Toggles */}
                <div className="flex justify-between items-center px-2 pb-2">
                    <div className="flex gap-2">
                        <button 
                            onClick={() => { setUseSearch(!useSearch); setUseThinking(false); }} 
                            className={`p-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors ${useSearch ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                        >
                            <Globe size={14}/> Web Search
                        </button>
                        <button 
                            onClick={() => { setUseThinking(!useThinking); setUseSearch(false); }} 
                            className={`p-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors ${useThinking ? 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                        >
                            <BrainCircuit size={14}/> Deep Reason
                        </button>
                        <label className={`p-2 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer ${fileAttachment ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                            <Paperclip size={14}/> {fileAttachment ? 'Attached' : 'Attach'}
                            <input type="file" onChange={handleFileUpload} className="hidden" accept="image/*" />
                        </label>
                    </div>
                    {messages.length > 0 && (
                        <button 
                            onClick={clearChat}
                            className="p-2 rounded-lg text-xs font-bold flex items-center gap-1 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                            title="Clear Chat History"
                        >
                            <Trash2 size={14}/> Clear
                        </button>
                    )}
                </div>

                <div className="bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-lg flex items-center gap-2">
                    <input 
                        type="text"
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                        placeholder={`Message ${appState.settings.persona.name}...`}
                        className="flex-1 bg-transparent px-4 py-3 outline-none text-slate-900 dark:text-white placeholder-slate-400"
                    />
                    {isScreenSharing && (
                        <div className="px-2 py-1 bg-red-100 text-red-600 text-xs rounded font-bold animate-pulse">
                            Screen Active
                        </div>
                    )}
                    <button 
                        onClick={handleSendMessage}
                        disabled={isTyping}
                        className="p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-colors disabled:opacity-50"
                    >
                        <Send size={18} />
                    </button>
                </div>
            </div>
        )}
    </div>
  );
};

export default LiveManager;