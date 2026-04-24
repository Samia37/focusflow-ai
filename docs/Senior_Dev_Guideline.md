# Project Guideline for Senior Developers (Technical Specifications)

This document provides a technical overview of the FocusFlow application, detailing the architecture, technology stack, and implementation specifics for core features.

## 1. Technology Stack
The application is a Single Page Application (SPA) built entirely on the frontend with no dedicated backend server. All intelligent operations run through external API services.

* **Frontend Framework**: React 18, Vite, TypeScript.
* **Styling**: Tailwind CSS, Lucide React (for icons).
* **AI & Machine Learning**: `@google/genai` (Google Gemini API for Multimodal analysis, tool calling, and live audio streaming).
* **Authentication & Integrations**: `@react-oauth/google` for Google account OAuth, Gmail REST API for email ingestion.
* **State Management**: React `useState` & `useEffect` augmented by direct `localStorage` persistence (`focusflow_memory`).

## 2. Core Features & Implementation Architecture

### A. Live AI Assistant (Voice & Chat Mode)
The core component of the app is `LiveManager.tsx`, which serves as a Persistent AI Voice and Chat agent. It utilizes the `gemini-2.5-flash-native-audio-preview-...` or `gemini-3...` models.

* **How it works**: Connects via WebSockets/Stream to the Gemini Live API. It registers custom "Tools" (functions) such as `createTask`, `navigate`, and `readIntegrationData`.
* **Input**: 
  1. *Audio*: PCM streams retrieved via the user's microphone using `AudioContext` and `ScriptProcessorNode`.
  2. *Vision*: Real-time base64 snapshots captured from a screen-sharing `MediaStream`.
  3. *Text*: Standard chat input.
* **Output**:
  1. *Audio Playback*: Generated binary audio chunks played via the `VideoContext`.
  2. *State Mutation*: The model returns `toolCall` payloads, which internally trigger React state transitions to mutate the user's dashboard (e.g. creating tasks).

### B. Intelligent Dashboard (Tasks, Finances, Habits, Goals)
A global UI acting as an aggregator for the user's life.

* **How it works**: Defined natively in `App.tsx` as a massive parent state (`AppState`). Components (`TasksView`, `FinanceView`, etc.) receive data as props.
* **Input**: Manual user data entry (buttons, forms) OR automated data entry via payload arguments supplied by the AI agent's tool execution.
* **Output**: Updated React states, which sync immediately back to the browser's `localStorage`.

### C. Generative Workflows (Routine & Course Generation)
Users can prompt the application to build out customized routines or educational paths.

* **How it works**: Single-shot REST requests to `gemini-3-flash-preview` instructed to return *strict JSON strings*.
* **Input**: The user's natural language topic or current state (`topic` string for course generation). Optionally triggers Google Search Tool to fetch updated information.
* **Output**: JSON payload mapped and injected into `RoutineItem[]` or `LearningPath[]` objects.

### D. Third-Party Integrations (Gmail & Social Feeds)
The app pulls the user's digital footprint.

* **How it works**: Uses OAuth tokens. Specifically for Gmail, it uses Google's UserInfo API to grab the email address, and the `gmail.googleapis.com` endpoint to fetch messages.
* **Input**: The user's OAuth callback token.
* **Output**: Parsed list of emails mapped into internal `EmailMessage[]` arrays and rendered in the GUI.

## 3. Data Flow Overview
All data is ephemeral to the client session or written in `localStorage`. There is no cloud database configured. To mock backend APIs or add database integration, target the `setAppState` wrapper logic in `App.tsx` and integrate interceptors for `focusflow_memory` synchronization.
