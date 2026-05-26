import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Send, 
  Sparkles, 
  Volume2, 
  Loader2,
  TreePine,
  Cloud,
  Bird,
  VolumeX,
  BookOpen,
  MessageSquare,
  Music,
  Feather,
  Mic,
  MicOff,
  Trash2,
  Download,
  Play,
  Pause,
  Square
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { chatWithFriendStream, speakText, type ChatMessage } from './services/geminiService';
import { STORIES, type Story } from './data/stories';
import { POEMS, type Poem } from './data/poems';
import { RHYMES, type Rhyme } from './data/rhymes';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

type RecitationMood = 'sweet' | 'emotional' | 'joyful' | 'excited' | 'serious' | 'mysterious';

const MOOD_CONFIGS: Record<RecitationMood, { speedMultiplier: number; pitch: number; basePlaybackSpeed: number }> = {
  sweet: {
    speedMultiplier: 0.96,
    pitch: 1.02,
    basePlaybackSpeed: 1.0
  },
  joyful: {
    speedMultiplier: 1.02,
    pitch: 1.04,
    basePlaybackSpeed: 1.0
  },
  emotional: {
    speedMultiplier: 0.92,
    pitch: 1.0,
    basePlaybackSpeed: 1.0
  },
  excited: {
    speedMultiplier: 1.06,
    pitch: 1.03,
    basePlaybackSpeed: 1.0
  },
  serious: {
    speedMultiplier: 0.94,
    pitch: 0.98,
    basePlaybackSpeed: 1.0
  },
  mysterious: {
    speedMultiplier: 0.90,
    pitch: 0.99,
    basePlaybackSpeed: 1.0
  }
};

const moodVisuals: Record<RecitationMood, {
  bgClass: string;
  borderClass: string;
  textClass: string;
  dotColor: string;
  buttonActiveBg: string;
  buttonHoverBg: string;
  label: string;
  emoji: string;
}> = {
  sweet: {
    bgClass: "bg-pink-50/75",
    borderClass: "border-pink-100/60",
    textClass: "text-pink-700",
    dotColor: "bg-pink-500 shadow-[0_0_8px_rgba(236,72,153,0.5)]",
    buttonActiveBg: "bg-pink-500",
    buttonHoverBg: "hover:bg-pink-50 text-pink-700",
    label: "মিষ্টি ও কোমল",
    emoji: "🌸"
  },
  joyful: {
    bgClass: "bg-amber-50/75",
    borderClass: "border-amber-100/60",
    textClass: "text-amber-700",
    dotColor: "bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.5)]",
    buttonActiveBg: "bg-amber-500",
    buttonHoverBg: "hover:bg-amber-50 text-amber-700",
    label: "হাসিখুশি ও চঞ্চল",
    emoji: "🎈"
  },
  excited: {
    bgClass: "bg-orange-50/75",
    borderClass: "border-orange-100/60",
    textClass: "text-orange-700",
    dotColor: "bg-orange-500 shadow-[0_0_8px_rgba(249,115,22,0.5)] animate-pulse",
    buttonActiveBg: "bg-orange-500",
    buttonHoverBg: "hover:bg-orange-50 text-orange-700",
    label: "রোমাঞ্চকর ও উত্তেজিত",
    emoji: "⚡"
  },
  emotional: {
    bgClass: "bg-sky-50/75",
    borderClass: "border-sky-100/60",
    textClass: "text-sky-700",
    dotColor: "bg-sky-500 shadow-[0_0_8px_rgba(14,165,233,0.5)]",
    buttonActiveBg: "bg-sky-500",
    buttonHoverBg: "hover:bg-sky-50 text-sky-700",
    label: "আবেগঘন ও শান্ত",
    emoji: "🌊"
  },
  serious: {
    bgClass: "bg-teal-50/75",
    borderClass: "border-teal-200/60",
    textClass: "text-teal-700",
    dotColor: "bg-teal-500 shadow-[0_0_8px_rgba(20,184,166,0.5)]",
    buttonActiveBg: "bg-teal-500",
    buttonHoverBg: "hover:bg-teal-50 text-teal-700",
    label: "গম্ভীর ও শিক্ষণীয়",
    emoji: "📖"
  },
  mysterious: {
    bgClass: "bg-purple-50/75",
    borderClass: "border-purple-200/60",
    textClass: "text-purple-700",
    dotColor: "bg-purple-500 shadow-[0_0_8px_rgba(168,85,247,0.5)]",
    buttonActiveBg: "bg-purple-500",
    buttonHoverBg: "hover:bg-purple-50 text-purple-700",
    label: "রহস্যময় ও রোমাঞ্চকর",
    emoji: "🔮"
  }
};

type VoiceType = 'khokan' | 'minu' | 'orko' | 'dadu' | 'tunu';

const VOICE_CONFIGS: Record<VoiceType, {
  id: VoiceType;
  name: string;
  emoji: string;
  avatar: string;
  tagline: string;
  description: string;
  accentColor: string;
  themeBg: string;
  buttonBg: string;
  hoverBg: string;
  bubbleBg: string;
  storyInstruction: string;
  storyPrompt: string;
  bannerPrompt: string;
  placeholder: string;
  thinking: string;
  speaker: string;
  chatButtonText: string;
  narratingText: string;
}> = {
  khokan: {
    id: 'khokan',
    name: 'গল্প শোনাও',
    emoji: '🦉',
    avatar: '🦉',
    tagline: 'সবসময় তোমার পাশে... 🦉',
    description: 'গল্প শোনাও হলো একটি বুদ্ধিমান পেঁচা যে গাছগাছালি ঘেরা বনের মজার সব রূপকথা শোনায়।',
    accentColor: 'friend-orange',
    themeBg: 'bg-friend-orange border-friend-orange/25',
    buttonBg: 'bg-friend-orange text-white border-transparent hover:shadow-lg hover:shadow-friend-orange/20',
    hoverBg: 'hover:bg-orange-100/30',
    bubbleBg: 'bg-orange-100/30 text-gray-800 border-orange-100',
    storyInstruction: 'গল্প শোনাও সুন্দর কন্ঠে গল্পটি পড়ে শোনাচ্ছে। যেকোনো সময় থামাতে পারো।',
    storyPrompt: 'প্লে বাটনে ক্লিক করে সুন্দর বাচনভঙ্গিতে গল্প শোনাও-এর গল্প পাঠ শোনো!',
    bannerPrompt: '🦉 গল্প শুনতে "গল্প" ট্যাবটি চাপো!',
    placeholder: 'গল্প শোনাওকে কিছু জিজ্ঞেস করো...',
    thinking: 'গল্প শোনাও ভাবছে...',
    speaker: 'গল্প শোনাও 🦉',
    chatButtonText: 'গল্প শোনাও-এর সাথে চ্যাট করো 🦉',
    narratingText: 'গল্প শোনাও গল্প শোনাচ্ছে'
  },
  minu: {
    id: 'minu',
    name: 'মিনু আপু',
    emoji: '🌸',
    avatar: '👧🏻',
    tagline: 'মিষ্টি কন্ঠ আর সুরের মায়ায়... 🌸',
    description: 'মিনু আপু চমৎকার সুর আর আবেগ দিয়ে সুন্দর সুন্দর কবিতা উপহার দেবে সোনামণিকে।',
    accentColor: 'rose-500',
    themeBg: 'bg-rose-500 border-rose-600/20',
    buttonBg: 'bg-rose-500 text-white border-transparent hover:shadow-lg hover:shadow-rose-500/20',
    hoverBg: 'hover:bg-rose-50',
    bubbleBg: 'bg-rose-50 text-rose-950 border-rose-100',
    storyInstruction: 'মিনু আপু মিষ্টি কন্ঠে গল্পটি পড়ে শোনাচ্ছেন। যেকোনো সময় থামাতে পারো।',
    storyPrompt: 'প্লে বাটনে ক্লিক করে সুন্দর বাচনভঙ্গিতে মিনু আপুর গল্প পাঠ শোনো!',
    bannerPrompt: '🌸 পাশের কবিতা ট্যাব চেপে কবিতা নির্বাচন কর!',
    placeholder: 'মিনু আপুকে কিছু জিজ্ঞেস করো বা একটা কবিতা লিখতে বলো...',
    thinking: 'মিনু আপু ভাবছে...',
    speaker: 'মিনু আপু 🌸',
    chatButtonText: 'মিনু আপুর সাথে চ্যাট করো 🌸',
    narratingText: 'মিনু আপু গল্প শোনাচ্ছে'
  },
  orko: {
    id: 'orko',
    name: 'অর্ক ভাই',
    emoji: '🎸',
    avatar: '👦🏻',
    tagline: 'ছন্দ, সুর আর কবিতার আবহে... 🎸',
    description: 'অর্ক ভাই চমৎকার লয়ে সুন্দর সুন্দর ছড়া, গান ও নৈতিক কবিতা আবৃত্তি করে শোনায়।',
    accentColor: 'emerald-500',
    themeBg: 'bg-emerald-500 border-emerald-600/20',
    buttonBg: 'bg-emerald-500 text-white border-transparent hover:shadow-lg hover:shadow-emerald-500/20',
    hoverBg: 'hover:bg-emerald-50',
    bubbleBg: 'bg-emerald-50 text-emerald-950 border-emerald-100',
    storyInstruction: 'অর্ক ভাই সুন্দর সুরে গল্পটি পড়ে শোনাচ্ছেন। যেকোনো সময় থামাতে পারো।',
    storyPrompt: 'প্লে বাটনে ক্লিক করে সুন্দর বাচনভঙ্গিতে অর্ক ভাইয়ের গল্প পাঠ শোনো!',
    bannerPrompt: '🎸 অর্ক ভাইয়ের চমৎকার সব ছড়া বা কবিতা আবৃত্তি শোনো!',
    placeholder: 'অর্ক ভাইকে একটা ছড়া বা কবিতা লিখতে বলো...',
    thinking: 'অর্ক ভাই ভাবছে...',
    speaker: 'অর্ক ভাই 🎸',
    chatButtonText: 'অর্ক ভাইয়ের সাথে চ্যাট করো 🎸',
    narratingText: 'অর্ক ভাই গল্প শোনাচ্ছেন'
  },
  dadu: {
    id: 'dadu',
    name: 'দাদুভাই',
    emoji: '👴',
    avatar: '👴',
    tagline: 'রূপকথার ঝুলি নিয়ে দাদুভাই... 👴',
    description: 'দাদুভাই খুব আদর করে উপদেশ দেন, মজার মজার ধাঁধাঁর সমাধান ও প্রাচীন রূপকথা শোনান।',
    accentColor: 'amber-600',
    themeBg: 'bg-amber-600 border-amber-700/25',
    buttonBg: 'bg-amber-600 text-white border-transparent hover:shadow-lg hover:shadow-amber-600/20',
    hoverBg: 'hover:bg-amber-50',
    bubbleBg: 'bg-amber-50 text-amber-950 border-amber-100',
    storyInstruction: 'দাদুভাই ভালোবাসার মিষ্টি স্বরে গল্পটি পড়ে শোনাচ্ছেন। যেকোনো সময় থামাতে পারো।',
    storyPrompt: 'প্লে বাটনে ক্লিক করে দাদুভাইয়ের মুখের রূপকথা ও নীতিগল্প শোনো!',
    bannerPrompt: '👴 দাদুভাইয়ের আদুরে গলায় চমৎকার সব নীতিগল্প শোনো!',
    placeholder: 'দাদুভাইকে রূপকথা বা শিক্ষণীয় প্রাচীন গল্প শোনাতে বলো...',
    thinking: 'দাদুভাই ভাবছে...',
    speaker: 'দাদুভাই 👴',
    chatButtonText: 'দাদুভাইয়ের সাথে চ্যাট করো 👴',
    narratingText: 'দাদুভাই গল্প শোনাচ্ছেন'
  },
  tunu: {
    id: 'tunu',
    name: 'টুনু পাখি',
    emoji: '🐤',
    avatar: '🐤',
    tagline: 'কিচিরমিচির কিচিরমিচির... 🐤',
    description: 'টুনু পাখি সবসময় ডানা ঝাপটে হেসে খেলে বেড়ায় আর কিচিরমিচির মিষ্টি ছড়ায় গল্প বলে!',
    accentColor: 'sky-500',
    themeBg: 'bg-sky-500 border-sky-600/20',
    buttonBg: 'bg-sky-500 text-white border-transparent hover:shadow-lg hover:shadow-sky-500/20',
    hoverBg: 'hover:bg-sky-50',
    bubbleBg: 'bg-sky-50 text-sky-950 border-sky-100',
    storyInstruction: 'টুনু পাখি কিচিরমিচির মিষ্টি শিসে গল্পটি পড়ে শোনাচ্ছে। যেকোনো সময় থামাতে পারো।',
    storyPrompt: 'প্লে বাটনে ক্লিক করে টুনু পাখির মজার কিচিরমিচির পাঠ শোনো!',
    bannerPrompt: '🐤 টুনু পাখির সাথে কিচিরমিচির মজার মজার খেলা খেলো!',
    placeholder: 'টুনু পাখি, একটা পাখির দেশের মজার গল্প শোনাও না...',
    thinking: 'টুনু পাখি ভাবছে...',
    speaker: 'টুনু পাখি 🐤',
    chatButtonText: 'টুনু পাখির সাথে চ্যাট করো 🐤',
    narratingText: 'টুনু পাখি গল্প শোনাচ্ছে'
  }
};

export default function App() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [currentText, setCurrentText] = useState<string | null>(null);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [activeTab, setActiveTab] = useState<'chat' | 'library' | 'recitation' | 'rhymes'>('chat');
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [selectedStory, setSelectedStory] = useState<Story | null>(null);
  const [currentSpokenSentence, setCurrentSpokenSentence] = useState<string | null>(null);
  const [currentVoice, setCurrentVoice] = useState<VoiceType>('minu');
  const [selectedPoem, setSelectedPoem] = useState<Poem | Rhyme | null>(null);
  const [customText, setCustomText] = useState('');
  const [isGeneratingPoem, setIsGeneratingPoem] = useState(false);
  const [poemPrompt, setPoemPrompt] = useState('');
  const [generatedPoemTitle, setGeneratedPoemTitle] = useState('');
  const [generatedPoemContent, setGeneratedPoemContent] = useState('');
  const [recitationMood, setRecitationMood] = useState<RecitationMood>('sweet');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingError, setRecordingError] = useState<string | null>(null);

  // Narration playback recording states
  const [isNarratorRecording, setIsNarratorRecording] = useState(false);
  const [includeMicInNarration, setIncludeMicInNarration] = useState(false);
  const [narratorRecordings, setNarratorRecordings] = useState<{ id: string; title: string; date: string; url: string; type: 'story' | 'poem'; charName: string }[]>(() => {
    try {
      const saved = localStorage.getItem('khokan_bhai_recordings');
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  const narrationRecorderRef = useRef<MediaRecorder | null>(null);
  const narrationChunksRef = useRef<Blob[]>([]);
  const narrationDestNodeRef = useRef<MediaStreamAudioDestinationNode | null>(null);
  const localMicStreamRef = useRef<MediaStream | null>(null);
  const localMicSourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);

  useEffect(() => {
    localStorage.setItem('khokan_bhai_recordings', JSON.stringify(narratorRecordings));
  }, [narratorRecordings]);

  const recognitionRef = useRef<any>(null);

  const ttsQueueRef = useRef<string[]>([]);
  const isTtsProcessingRef = useRef(false);
  const pcmCacheRef = useRef<Record<string, Promise<string | null>>>({});
  const activeSessionIdRef = useRef<number>(0);

  const handleSelectStory = (story: Story) => {
    stopSpeaking();
    
    // Set selected story so user can view & read the full story in our beautiful reader
    setSelectedStory(story);

    const hostName = VOICE_CONFIGS[currentVoice].name;
    const hostEmoji = VOICE_CONFIGS[currentVoice].emoji;

    // Keep the messages history in sync in background for conversation
    const userMsg: ChatMessage = { role: 'user', parts: [{ text: `${hostName}, আমাকে "${story.title}" গল্পটা শোনাও!` }] };
    const storyText = `অবশ্যই বন্ধু! চলো তোমাকে একটা ভীষণ মজার গল্প শোনাই। এই গল্পটির নাম হচ্ছে "${story.title}" ${story.emoji}\n\n${story.content}\n\nগল্পটি কেমন লাগলো আমাকে জানিও কিন্তু! 😊`;
    const modelMsg: ChatMessage = { 
      role: 'model', 
      parts: [{ text: storyText }] 
    };
    setMessages(prev => [...prev, userMsg, modelMsg]);

    // Start instant voice reading of the actual story content - always narrated in a sweet, fluent female voice ('minu')
    handleSpeak(story.content, 'minu');
  };

  const chatEndRef = useRef<HTMLDivElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);

  const isValidForTTS = (text: string) => {
    const cleanBox = text.replace(/[।!?.,;:|"'\s\n\r(){}[\]\\/-]/g, '').trim();
    return cleanBox.length >= 2;
  };

  const prefetchChunk = (text: string, voiceOverride?: VoiceType) => {
    const cleanText = text.trim();
    if (!isValidForTTS(cleanText)) return;
    const activeVoice = voiceOverride || currentVoice;
    const cacheKey = `${activeVoice}_${cleanText}`;
    if (pcmCacheRef.current[cacheKey]) return;
    pcmCacheRef.current[cacheKey] = speakText(cleanText, activeVoice).catch((err) => {
      console.warn("Speech API error for prefetch (will use speech synthesis fallback):", err);
      return null;
    });
  };

  const addToTtsQueue = (text: string, voiceOverride?: VoiceType) => {
    if (!autoSpeak) return;
    const cleanText = text.trim();
    if (!isValidForTTS(cleanText)) return;
    ttsQueueRef.current.push(cleanText);
    
    // Prefetch immediately in background
    prefetchChunk(cleanText, voiceOverride);

    if (!isTtsProcessingRef.current) {
      processTtsQueue(voiceOverride);
    }
  };

  const processTtsQueue = async (voiceOverride?: VoiceType) => {
    if (ttsQueueRef.current.length === 0) return;

    // Create a new active speech session/token
    activeSessionIdRef.current += 1;
    const sessionId = activeSessionIdRef.current;

    isTtsProcessingRef.current = true;
    setIsSpeaking(true);

    try {
      while (ttsQueueRef.current.length > 0) {
        // If the playback session was cancelled or bumped, abort immediately
        if (sessionId !== activeSessionIdRef.current) {
          break;
        }

        const textToPlay = ttsQueueRef.current.shift()!;
        setCurrentSpokenSentence(textToPlay);
        
        // Prefetch next chunk in queue if there's any to overlap downloads
        if (ttsQueueRef.current.length > 0) {
          prefetchChunk(ttsQueueRef.current[0], voiceOverride);
        }
        
        await playSingleChunk(textToPlay, voiceOverride, sessionId);
      }
    } finally {
      // Only release/reset speech states if this is/was the active session
      if (sessionId === activeSessionIdRef.current) {
        isTtsProcessingRef.current = false;
        setIsSpeaking(false);
        setCurrentText(null);
        setCurrentSpokenSentence(null);
      }
    }
  };

  const playSpeechSynthesisFallback = (text: string, voiceOverride?: VoiceType, sessionId?: number): Promise<void> => {
    return new Promise((resolve) => {
      if (sessionId && sessionId !== activeSessionIdRef.current) {
        resolve();
        return;
      }
      if (!('speechSynthesis' in window)) {
        console.warn("SpeechSynthesis not supported in this browser.");
        resolve();
        return;
      }

      // Clean text of markdown, asterisks and extra characters for TTS synthesis
      const cleaned = text
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/__([^_]+)__/g, '$1')
        .replace(/_([^_]+)_/g, '$1')
        .replace(/#+\s+/g, '')
        .replace(/\*/g, '') // Completely strip all remaining asterisks/stars so they are never spoken aloud
        .trim();

      if (!cleaned) {
        resolve();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(cleaned);
      utterance.lang = 'bn-BD';
      
      const activeVoice = voiceOverride || currentVoice;
      if (activeVoice === 'minu' || activeVoice === 'khokan' || activeVoice === 'orko') {
        const config = MOOD_CONFIGS[recitationMood] || MOOD_CONFIGS.sweet;
        utterance.pitch = activeVoice === 'orko' ? config.pitch * 0.95 : config.pitch;
        utterance.rate = playbackSpeed * config.speedMultiplier;
      } else {
        utterance.pitch = activeVoice === 'tunu' ? 1.4 : 0.95; // warm male voice or cute bird pitch
        utterance.rate = activeVoice === 'tunu' ? playbackSpeed * 1.15 : playbackSpeed;
      }

      // Select sweet Bengali voice if available
      try {
        const voices = window.speechSynthesis.getVoices();
        let bnVoice;
        
        if (activeVoice === 'minu' || activeVoice === 'khokan') {
          // Prioritize high-quality, mature adult female online voices first, then Google/system voices
          const priorityKeywords = ['sabita', 'ananya', 'heera', 'google', 'female', 'online', 'natural'];
          for (const key of priorityKeywords) {
            bnVoice = voices.find(v => v.lang.startsWith('bn') && v.name.toLowerCase().includes(key));
            if (bnVoice) break;
          }
        } else {
          // Wise owl / Male standard friendly voice
          bnVoice = voices.find(v => v.lang.startsWith('bn') && (
            v.name.toLowerCase().includes('male') || 
            v.name.toLowerCase().includes('bennett') || 
            v.name.toLowerCase().includes('google') || 
            v.name.toLowerCase().includes('natural') ||
            v.name.toLowerCase().includes('online')
          ));
        }
        
        if (!bnVoice) {
          bnVoice = voices.find(v => v.lang === 'bn-BD') || 
                    voices.find(v => v.lang === 'bn-IN') || 
                    voices.find(v => v.lang.startsWith('bn'));
        }
        
        if (bnVoice) {
          utterance.voice = bnVoice;
        }
      } catch (voiceErr) {
        console.warn("SpeechSynthesis voices fetch fail:", voiceErr);
      }

      utterance.onend = () => {
        resolve();
      };

      utterance.onerror = (e) => {
        console.warn("SpeechSynthesisUtterance error:", e);
        resolve();
      };

      if (sessionId && sessionId !== activeSessionIdRef.current) {
        resolve();
        return;
      }

      try {
        window.speechSynthesis.speak(utterance);
      } catch (speakErr) {
        console.error("SpeechSynthesis speak trigger failed:", speakErr);
        resolve();
      }
    });
  };

  const playSingleChunk = async (text: string, voiceOverride?: VoiceType, sessionId?: number) => {
    setIsAudioLoading(true);
    try {
      // Fetch using cache or trigger live
      const activeVoice = voiceOverride || currentVoice;
      const cacheKey = `${activeVoice}_${text}`;
      let pcmPromise = pcmCacheRef.current[cacheKey];
      if (!pcmPromise) {
        pcmPromise = speakText(text, activeVoice);
        pcmCacheRef.current[cacheKey] = pcmPromise;
      }
      
      const pcm = await pcmPromise;
      if (sessionId && sessionId !== activeSessionIdRef.current) {
        setIsAudioLoading(false);
        return;
      }

      if (pcm) {
        await new Promise<void>(async (resolve) => {
          try {
            if (sessionId && sessionId !== activeSessionIdRef.current) {
              resolve();
              return;
            }

            if (!audioContextRef.current) {
              audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            }
            const audioContext = audioContextRef.current;
            
            // Guarantee audio context is active (critical in chrome/safari)
            if (audioContext.state === 'suspended') {
              try {
                await audioContext.resume();
              } catch (resErr) {
                console.warn("Attempt to resume AudioContext failed:", resErr);
              }
            }

            const binary = atob(pcm);
            const bytes = new Uint8Array(binary.length);
            for (let i = 0; i < binary.length; i++) {
              bytes[i] = binary.charCodeAt(i);
            }
            
            let buffer: AudioBuffer;
            try {
              // Try standard Web Audio decoding first (ideal for Google Translate MP3!)
              const decodePromise = new Promise<AudioBuffer>((resDec, rejDec) => {
                // decodeAudioData detaches/neutralizes the buffer it receives. 
                // Passing a sliced copy protects the original bytes array buffer from being detached in case we need the raw PCM fallback.
                const bufferCopy = bytes.buffer.slice(0);
                const promise = audioContext.decodeAudioData(bufferCopy, resDec, (err) => {
                  rejDec(err || new Error("decodeAudioData failed"));
                });
                if (promise) {
                  promise.then(resDec).catch(rejDec);
                }
              });
              buffer = await decodePromise;
            } catch (decodeErr) {
              // Fallback for raw 16-bit 24kHz PCM (needed if backend returned Gemini TTS output directly)
              const evenByteLength = bytes.length - (bytes.length % 2);
              const int16Data = new Int16Array(bytes.buffer, 0, evenByteLength / 2);
              const float32Data = new Float32Array(int16Data.length);
              for (let i = 0; i < int16Data.length; i++) {
                float32Data[i] = int16Data[i] / 32768.0;
              }

              const newBuffer = audioContext.createBuffer(1, float32Data.length, 24000);
              newBuffer.getChannelData(0).set(float32Data);
              buffer = newBuffer;
            }

            if (sessionId && sessionId !== activeSessionIdRef.current) {
              resolve();
              return;
            }

            const source = audioContext.createBufferSource();
            source.buffer = buffer;
            source.connect(audioContext.destination);
            if (narrationDestNodeRef.current) {
              try {
                source.connect(narrationDestNodeRef.current);
              } catch (connectErr) {
                console.warn("Could not connect audio source to narration recorder node:", connectErr);
              }
            }
            
            // Ensure Minu's or Orko's voice is played back at a pacing matched to her selected emotional mood
            const activeVoice = voiceOverride || currentVoice;
            const speedMultiplier = (activeVoice === 'minu' || activeVoice === 'orko') 
              ? (MOOD_CONFIGS[recitationMood] || MOOD_CONFIGS.sweet).speedMultiplier 
              : activeVoice === 'tunu' ? 1.15 : 1.0;
            source.playbackRate.setValueAtTime(playbackSpeed * speedMultiplier, audioContext.currentTime);

            source.onended = () => {
              audioSourceRef.current = null;
              resolve();
            };

            audioSourceRef.current = source;
            if (sessionId && sessionId !== activeSessionIdRef.current) {
              audioSourceRef.current = null;
              resolve();
              return;
            }
            source.start();
          } catch (err) {
            console.error("Single Chunk Playback Error:", err);
            resolve();
          }
        });
      } else {
        console.warn("Empty PCM received, playing native Web Speech synthesis fallback...");
        await playSpeechSynthesisFallback(text, voiceOverride, sessionId);
      }
    } catch (err: any) {
      console.error("Single Chunk TTS Error, falling back to Web Speech Synthesis fallback...", err);
      // Play via SpeechSynthesis fallback so the child's story never fails or gets interrupted
      await playSpeechSynthesisFallback(text, voiceOverride, sessionId);
    } finally {
      setIsAudioLoading(false);
    }
  };

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  useEffect(() => {
    if ('speechSynthesis' in window) {
      // Warm up and trigger prefetching of system voices so synthesis plays instantly
      window.speechSynthesis.getVoices();
    }
  }, []);

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    if (isSpeaking) {
      stopSpeaking();
    }

    const userMessage = inputMessage;
    const history = [...messages];
    setInputMessage('');
    setMessages(prev => [...prev, { role: 'user', parts: [{ text: userMessage }] }]);
    setIsTyping(true);

    let fullResponse = "";
    let ttsBuffer = "";
    try {
      const stream = await chatWithFriendStream(userMessage, history, currentVoice);
      
      setMessages(prev => [...prev, { role: 'model', parts: [{ text: "" }] }]);
      
      for await (const chunk of stream) {
        const text = chunk.text;
        if (text) {
          fullResponse += text;
          ttsBuffer += text;

          // Check for sentence boundaries (Bengali । and English . ! ?) to read beautifully with full complete sentences
          const boundary = ttsBuffer.search(/[।!?.\n]\s*/);
          if (boundary !== -1) {
            const segment = ttsBuffer.substring(0, boundary + 1);
            ttsBuffer = ttsBuffer.substring(boundary + 1);
            addToTtsQueue(segment, currentVoice);
          }

          setMessages(prev => {
            const next = [...prev];
            const lastMsg = next[next.length - 1];
            if (lastMsg && lastMsg.role === 'model') {
              lastMsg.parts[0].text = fullResponse;
            }
            return next;
          });
        }
      }

      // Add remaining buffer
      if (ttsBuffer.trim()) {
        addToTtsQueue(ttsBuffer, currentVoice);
      }
    } catch (error: any) {
      console.error("Chat Message Error:", error);
      if (error?.message?.includes('403') || error?.message?.includes('PERMISSION_DENIED')) {
        setShowKeyModal(true);
        setMessages(prev => [...prev, { role: 'model', parts: [{ text: "ওহ! মনে হচ্ছে আমার জাদুর চাবিটি কাজ করছে না। তুমি কি আমাকে একটু সাহায্য করবে? চাবিটি ঠিক করলে আমি আবার কথা বলতে পারব।" }] }]);
      } else {
        const errorMsg = (currentVoice === 'minu' || currentVoice === 'orko')
          ? "ওহ! মনে হচ্ছে নেটের হাওয়া একটু এলোমেলো। চলো একটু পরে আবার আমরা কবিতা পড়ি!"
          : VOICE_CONFIGS[currentVoice].id === 'dadu'
            ? "ওহ! মনে হচ্ছে বুড়ো দাদুর চশমাটা হারিয়ে গেছে। চলো একটু পরে আবার চমৎকার রূপকথা শুনি!"
            : "ওহ! বনের নেটওয়ার্ক একটু দুর্বল। চলো কিছুক্ষণ পরে আবার কথা বলি।";
        setMessages(prev => [...prev, { role: 'model', parts: [{ text: errorMsg }] }]);
      }
    } finally {
      setIsTyping(false);
    }
  };

  const handleSpeak = async (textToSpeak: string, voiceOverride?: VoiceType) => {
    if (!textToSpeak) return;
    
    // Stop any active narration synchronously first
    stopSpeaking();
    
    // Set current active narration text
    setCurrentText(textToSpeak);

    const activeVoice = voiceOverride || currentVoice;
    
    // Adjust playback speed accordingly to match selected emotion if voice is Minu Apu or Orko Bhai
    if (activeVoice === 'minu' || activeVoice === 'orko') {
      const config = MOOD_CONFIGS[recitationMood] || MOOD_CONFIGS.sweet;
      console.log(`[Recitation Speech] Playing with mood: ${recitationMood}, current speed: ${playbackSpeed}, speed multiplier: ${config.speedMultiplier}`);
    }

    // Split on Bengali sentence ender (।), and western punctuation marks/newlines to keep semantic meaning flowing beautifully
    const sentences = textToSpeak.split(/([।!?.\n])\s*/).reduce((acc: string[], val, i) => {
      if (i % 2 === 0) {
        if (val.trim()) acc.push(val);
      } else {
        if (acc.length > 0) acc[acc.length - 1] += val;
      }
      return acc;
    }, []).filter(s => s.trim().length > 0);

    // Warm up the prefetch cache in parallel for all sentences instantly!
    sentences.forEach(s => prefetchChunk(s, activeVoice));

    ttsQueueRef.current = sentences;
    processTtsQueue(activeVoice);
  };

  const handleGeneratePoem = async () => {
    if (!poemPrompt.trim()) return;
    setIsGeneratingPoem(true);
    setGeneratedPoemTitle('');
    setGeneratedPoemContent('');
    stopSpeaking();

    try {
      const prompt = `মিনু আপু হিসেবে সোনামণিদের বুঝানোর পরম আদরে "${poemPrompt}" বিষয়ের উপর একটি চমৎকার শিক্ষণীয় ছড়া বা ৪-৮ লাইনের মিষ্টি কবিতা রচনা করো। লেখার ছন্দগুলো খুব নিখুঁত হতে হবে। উত্তরটিতে কবিতাটির একটি সুন্দর নাম বা শিরোনাম দিয়ে পরবর্তী লাইনে শুরু করো। অতিরিক্ত কোনো কথা লিখো না, কেবল চমৎকার কবিতাটি ছন্দের সুরে সুরে লিখো।`;
      
      let fullPoem = "";
      const stream = await chatWithFriendStream(prompt, [], 'minu');
      
      for await (const chunk of stream) {
        if (chunk.text) {
          fullPoem += chunk.text;
          const lines = fullPoem.split('\n').filter(l => l.trim().length > 0);
          if (lines.length > 0) {
            setGeneratedPoemTitle(lines[0].replace(/[#*]/g, '').trim());
            setGeneratedPoemContent(lines.slice(1).join('\n'));
          } else {
            setGeneratedPoemContent(fullPoem);
          }
        }
      }
    } catch (err) {
      console.error("Error generating poem:", err);
      setGeneratedPoemContent("ওহ! সোনাপাখি, মনে হচ্ছে কবিতা সাজানোর জাদুর সুতোটি ছিঁড়ে গেছে। চলো অন্য কিছু দিয়ে আবার একটা কবিতা বানাতে চেষ্টা করি!");
    } finally {
      setIsGeneratingPoem(false);
    }
  };

  const stopSpeaking = () => {
    activeSessionIdRef.current += 1; // Sync cancel active async tts loop
    ttsQueueRef.current = [];
    isTtsProcessingRef.current = false;
    pcmCacheRef.current = {}; // Clear prefetch cache
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.stop();
      } catch (e) {}
      audioSourceRef.current = null;
    }
    if ('speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
    setIsSpeaking(false);
    setCurrentText(null);
    setCurrentSpokenSentence(null);
  };

  const startRecording = () => {
    stopSpeaking(); // Avoid recording browser TTS audio output
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setRecordingError("তোমার ব্রাউজারটিতে কথা বলার জাদু সমর্থন করছে না। ক্রোম ব্রাউজার (Chrome) ব্যবহার করো সোনাপাখি!");
      return;
    }

    try {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'bn-BD'; // Use Bengali language format

      rec.onstart = () => {
        setIsRecording(true);
        setRecordingError(null);
      };

      rec.onerror = (e: any) => {
        console.error("Speech recognition error:", e);
        setIsRecording(false);
        if (e.error === 'not-allowed') {
          setRecordingError("মাইক্রোফোন ব্যবহারের অনুমতি পাইনি! ব্রাউজার সেটিংসে অনুমতি দাও সোনাপাখি।");
        } else {
          setRecordingError("শুনতে পায়নি, দয়া করে আবার চেষ্টা করো সোনামণি!");
        }
      };

      rec.onend = () => {
        setIsRecording(false);
      };

      rec.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInputMessage((prev) => (prev ? prev + " " + transcript : transcript));
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (err) {
      console.error("Speech Recognition initialization error:", err);
      setIsRecording(false);
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    setIsRecording(false);
  };

  const startNarratorRecording = async (title: string, type: 'story' | 'poem') => {
    try {
      setIsNarratorRecording(true);
      narrationChunksRef.current = [];

      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const audioContext = audioContextRef.current;

      if (audioContext.state === 'suspended') {
        await audioContext.resume();
      }

      // Create a media stream destination node to record the output of AudioContext
      if (!narrationDestNodeRef.current) {
        narrationDestNodeRef.current = audioContext.createMediaStreamDestination();
      }
      const destNode = narrationDestNodeRef.current;

      // If the user wants to include the child's microphone voice in the recording
      if (includeMicInNarration) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          localMicStreamRef.current = micStream;
          const micSource = audioContext.createMediaStreamSource(micStream);
          localMicSourceNodeRef.current = micSource;
          micSource.connect(destNode);
        } catch (micErr) {
          console.warn("Could not access microphone for narration mix:", micErr);
        }
      }

      // Create the MediaRecorder
      const mediaRecorder = new MediaRecorder(destNode.stream, { mimeType: 'audio/webm' });
      narrationRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          narrationChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(narrationChunksRef.current, { type: 'audio/webm' });
        const audioUrl = URL.createObjectURL(audioBlob);
        
        // Save to recordings list
        const newRec = {
          id: Date.now().toString(),
          title: title,
          date: new Date().toLocaleString('bn-BD', { hour12: true }),
          url: audioUrl,
          type: type,
          charName: VOICE_CONFIGS[currentVoice].name
        };
        setNarratorRecordings((prev) => [newRec, ...prev]);

        // Clean up mic streams
        if (localMicStreamRef.current) {
          localMicStreamRef.current.getTracks().forEach((track) => track.stop());
          localMicStreamRef.current = null;
        }
        if (localMicSourceNodeRef.current) {
          localMicSourceNodeRef.current.disconnect();
          localMicSourceNodeRef.current = null;
        }
      };

      mediaRecorder.start(250); // Capture chunk every 250ms
    } catch (err) {
      console.error("Failed to start narrator audio stream recording:", err);
      setIsNarratorRecording(false);
    }
  };

  const stopNarratorRecording = () => {
    if (narrationRecorderRef.current && narrationRecorderRef.current.state !== 'inactive') {
      try {
        narrationRecorderRef.current.stop();
      } catch (e) {
        console.warn("Stopping MediaRecorder failed:", e);
      }
    }
    setIsNarratorRecording(false);
  };

  const deleteNarratorRecording = (id: string) => {
    setNarratorRecordings((prev) => {
      const target = prev.find((r) => r.id === id);
      if (target) {
        try {
          URL.revokeObjectURL(target.url);
        } catch (e) {}
      }
      return prev.filter((r) => r.id !== id);
    });
  };

  const renderRecordingsShelf = () => {
    if (narratorRecordings.length === 0) return null;
    return (
      <div className="bg-white rounded-2xl p-4 border border-friend-orange/20 shadow-sm space-y-3.5 mt-6 text-left">
        <div className="flex items-center justify-between border-b pb-2.5 border-dashed border-friend-orange/15">
          <div className="flex items-center gap-2">
            <span className="text-xl">🎙️</span>
            <div>
              <h4 className="font-extrabold text-sm text-[#705231]">সোনামণির রেকর্ড খাতা</h4>
              <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none mt-0.5">আমার রেকর্ডকৃত আবৃত্তি ও গল্পসমূহ</p>
            </div>
          </div>
          <span className="text-xs bg-friend-orange/10 text-friend-orange font-black px-2 py-0.5 rounded-full">
            {narratorRecordings.length}টি
          </span>
        </div>

        <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1 scrollbar-hide">
          {narratorRecordings.map((rec) => (
            <div 
              key={rec.id} 
              className="p-3 bg-orange-50/20 rounded-xl border border-orange-100/40 transition-all hover:bg-orange-50/40 flex flex-col gap-2 relative"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-black text-friend-orange uppercase tracking-wide bg-orange-50 px-1.5 py-0.5 rounded border border-orange-100/30">
                      {rec.type === 'story' ? 'গল্প 📚' : 'কবিতা 🌸'}
                    </span>
                    <span className="text-[10px] font-bold text-gray-400">
                      • {rec.charName}র কণ্ঠে
                    </span>
                  </div>
                  <h5 className="font-extrabold text-gray-700 text-sm mt-1 truncate">
                    {rec.title}
                  </h5>
                  <p className="text-[9px] font-bold text-gray-450 mt-0.5">
                    📅 {rec.date}
                  </p>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <a 
                    href={rec.url} 
                    download={`${rec.title}_recorded.webm`}
                    className="p-1.5 text-blue-600 hover:bg-blue-100/60 rounded-lg cursor-pointer transition-colors"
                    title="ডাউনলোড করো সোনাপাখি"
                  >
                    <Download size={13} className="stroke-[2.5]" />
                  </a>
                  <button 
                    onClick={() => deleteNarratorRecording(rec.id)}
                    className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer transition-colors"
                    title="মুছে ফেলো"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {/* Standard HTML Audio Player */}
              <audio 
                src={rec.url} 
                controls 
                className="w-full h-8 opacity-95 rounded-lg accent-friend-orange text-xs text-center" 
              />
            </div>
          ))}
        </div>
      </div>
    );
  };

  const visual = moodVisuals[recitationMood] || moodVisuals.sweet;

  return (
    <div className="h-screen w-screen bg-[#FFF9F5] flex flex-col items-center justify-center p-0 md:p-4 relative overflow-hidden select-none">
      {/* Decorative Background Elements */}
      <motion.div 
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 4, repeat: Infinity }}
        className="absolute top-10 left-10 text-sky-blue opacity-55"
      >
        <Cloud size={80} />
      </motion.div>
      <motion.div 
        animate={{ y: [0, 10, 0] }}
        transition={{ duration: 5, repeat: Infinity, delay: 1 }}
        className="absolute top-20 right-20 text-sky-blue opacity-45"
      >
        <Cloud size={100} />
      </motion.div>
      <div className="absolute bottom-[-20px] left-[-20px] text-tree-green opacity-20">
        <TreePine size={200} />
      </div>
      <div className="absolute bottom-[-40px] right-[-20px] text-tree-green opacity-20">
        <TreePine size={250} />
      </div>

      <AnimatePresence>
        {showKeyModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              className="bg-white rounded-3xl p-8 max-w-md w-full text-center shadow-2xl border-4 border-[#ff914d]"
            >
              <div className="w-20 h-20 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-6">
                 <Bird size={48} className="text-[#ff914d]" />
              </div>
              <h2 className="text-2xl font-bold text-tree-green mb-4">জাদুর চাবি প্রয়োজন!</h2>
              <p className="text-gray-600 mb-8 leading-relaxed text-lg font-medium">
                আমার সাথে কথা বলতে আমার একটি "API Key" প্রয়োজন। নিচে বাটনে ক্লিক করে তোমার চাবিটি বেছে নাও।
              </p>
              <div className="flex flex-col gap-3">
                <button 
                  onClick={async () => {
                    if ((window as any).aistudio?.openSelectKey) {
                      await (window as any).aistudio.openSelectKey();
                      setShowKeyModal(false);
                    }
                  }}
                  className="w-full bg-[#ff914d] text-white py-4 rounded-2xl font-bold text-lg hover:shadow-lg transition-all"
                >
                  চাবি বেছে নাও
                </button>
                <button 
                  onClick={() => setShowKeyModal(false)}
                  className="w-full bg-gray-100 text-gray-500 py-4 rounded-2xl font-medium hover:bg-gray-200 transition-all"
                >
                  পরে হবে
                </button>
              </div>
              <p className="mt-6 text-xs text-gray-400 font-medium">
                বিস্তারিত জানতে: <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="underline hover:text-orange-500 transition-colors">ai.google.dev/gemini-api/docs/billing</a>
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Elegant Desktop Header */}
      <div className="hidden md:flex flex-col items-center justify-center mb-5 text-center select-none z-10 transition-all animate-fadeIn">
        <h1 className="text-3xl font-black text-[#2e3b2a] tracking-tight flex items-center gap-2">
          <span>🦉 সোনামণির সোনার তরী</span>
          <span className="text-[11px] px-2.5 py-1 bg-orange-100 text-[#ff914d] rounded-full font-black border border-orange-200/55 uppercase tracking-wider">মোবাইল অ্যাপ 📱</span>
        </h1>
        <p className="text-xs text-[#52634d] font-bold mt-1 max-w-sm">
          গল্প শোনা, কবিতা আবৃত্তি ও মজার আড্ডার জাদুকরী পৃথিবী!
        </p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key="chat"
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-[420px] h-full sm:h-[92vh] flex flex-col bg-white overflow-hidden z-20 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.3)] rounded-none sm:rounded-[48px] border-0 sm:border-[12px] border-[#291a10] relative transition-all duration-350"
        >
          {/* Simulated Smartphone Notch & Status Bar */}
          <div className="flex items-center justify-between px-6 py-2.5 bg-[#FFFAF5] text-[10px] font-black tracking-tight text-gray-505 border-b border-gray-100 select-none shrink-0 rounded-t-none sm:rounded-t-[36px] relative z-40">
            <span className="font-extrabold">{new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
            {/* Dynamic Island Pill */}
            <div className="w-24 h-4 bg-[#291a10] rounded-full absolute left-1/2 -translate-x-1/2 top-1.5 flex items-center justify-center">
              <div className="w-1.5 h-1.5 bg-gray-950 rounded-full absolute left-2"></div>
              <div className="w-1 h-1 bg-amber-500/20 rounded-full absolute right-3 animate-ping"></div>
            </div>
            <div className="flex items-center gap-1.5">
              <span>📶 5G</span>
              <span>🔋 100%</span>
            </div>
          </div>

          {/* Chat and Narration Area */}
          <div className="flex-1 flex flex-col h-full bg-white relative overflow-hidden">
            {/* Header */}
            <div className={cn(
              "p-4 border-b flex items-center justify-between shadow-sm relative shrink-0 transition-colors duration-500 text-white",
              VOICE_CONFIGS[currentVoice].themeBg
            )}>
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 bg-white/20 rounded-full flex items-center justify-center p-1 border-2 border-white/50 shadow-inner">
                   <span className="text-2xl leading-none">{VOICE_CONFIGS[currentVoice].emoji}</span>
                </div>
                <div className="flex flex-col text-left">
                  <span className="text-white font-bold text-xl leading-none">
                    {VOICE_CONFIGS[currentVoice].name}
                  </span>
                  <span className="text-white/80 text-[11px] font-bold mt-1 tracking-wider">
                    {VOICE_CONFIGS[currentVoice].tagline}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Speed Toggle button */}
                <button
                  onClick={() => {
                    setPlaybackSpeed(prev => {
                      if (prev === 0.85) return 1.0;
                      if (prev === 1.0) return 1.15;
                      return 0.85;
                    });
                  }}
                  className="flex items-center gap-1 bg-white/20 hover:bg-white/30 text-white px-3 py-2 rounded-xl transition-all font-bold text-xs cursor-pointer border border-white/10"
                  title="কথা বলার গতি পরিবর্তন করো"
                >
                  <span>গতি: {playbackSpeed === 0.85 ? "ধীর ও মিষ্টি 🐢" : playbackSpeed === 1.0 ? "স্বাভাবিক 🦊" : "দ্রুত ⚡"}</span>
                </button>

                <button 
                  onClick={() => setAutoSpeak(!autoSpeak)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-xl transition-all font-bold text-xs cursor-pointer",
                    autoSpeak ? "bg-white/20 text-white" : "bg-black/10 text-white/60"
                  )}
                >
                  {autoSpeak ? <Volume2 size={14} /> : <VolumeX size={14} />}
                  <span className="hidden sm:inline">{autoSpeak ? "অটো ভয়েস অন" : "অটো ভয়েস অফ"}</span>
                  <span className="sm:hidden">{autoSpeak ? "ভয়েস অন" : "ভয়েস অফ"}</span>
                </button>
              </div>
            </div>

            {/* Minu Apu unified voice emotion switcher */}
            {currentVoice === 'minu' && (
              <div className={cn(
                "border-b px-4 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0 animate-fadeIn sm:flex-nowrap transition-all duration-500",
                visual.bgClass,
                visual.borderClass
              )}>
                <span className={cn("text-xs font-black flex items-center gap-2 shrink-0 transition-colors duration-500", visual.textClass)}>
                  <span className="relative flex h-2.5 w-2.5">
                    <span className={cn("animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", visual.dotColor)}></span>
                    <span className={cn("relative inline-flex rounded-full h-2.5 w-2.5", visual.dotColor)}></span>
                  </span>
                  🎭 মিনু আপুর কণ্ঠের অনুভূতি:
                  <span className="font-extrabold px-1.5 py-0.5 rounded-full bg-white/60 text-[10px] uppercase shadow-2xs border border-white/20">
                    {visual.emoji} {visual.label}
                  </span>
                </span>
                <div className="flex flex-wrap gap-1 bg-white/75 p-1 rounded-xl border border-white/40 shadow-2xs backdrop-blur-xs">
                  {(Object.keys(moodVisuals) as RecitationMood[]).map((moodKey) => {
                    const mv = moodVisuals[moodKey];
                    const isActive = recitationMood === moodKey;
                    return (
                      <button
                        key={moodKey}
                        onClick={() => {
                          stopSpeaking();
                          setRecitationMood(moodKey);
                          const speeds: Record<RecitationMood, number> = {
                            sweet: 0.85,
                            joyful: 0.95,
                            emotional: 0.80,
                            excited: 1.0,
                            serious: 0.85,
                            mysterious: 0.80
                          };
                          setPlaybackSpeed(speeds[moodKey]);
                        }}
                        className={cn(
                          "px-3 py-1 rounded-lg text-xs font-black transition-all cursor-pointer flex items-center gap-1",
                          isActive 
                            ? `${mv.buttonActiveBg} text-white shadow-xs` 
                            : `${visual.textClass} hover:bg-white/80`
                        )}
                      >
                        <span>{mv.emoji} {mv.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Mobile Voice Selection Grid (Hidden when actively reading a story/poem) */}
            {!selectedStory && !selectedPoem && (
              <div className="block bg-[#FFFBF7] p-2.5 border-b border-friend-orange/15 shadow-xs shrink-0 select-none">
                <span className="text-[10px] font-black text-gray-500 block mb-1.5 uppercase tracking-wider text-center">চরিত্র ও সুর চয়ন (ভয়েস পরিবর্তন গ্রিড)</span>
                <div className="grid grid-cols-5 gap-1 bg-white p-1 rounded-2xl border border-friend-orange/10 shadow-inner">
                  {(Object.keys(VOICE_CONFIGS) as VoiceType[]).map((vid) => {
                    const config = VOICE_CONFIGS[vid];
                    const isSelected = currentVoice === vid;
                    return (
                      <button
                        key={vid}
                        onClick={() => { stopSpeaking(); setCurrentVoice(vid); }}
                        className={cn(
                          "py-2 px-0.5 rounded-xl font-extrabold flex flex-col items-center justify-center gap-1 text-[9px] transition-all cursor-pointer relative",
                          isSelected
                            ? vid === 'khokan' ? "bg-friend-orange text-white shadow-xs"
                              : vid === 'minu' ? "bg-rose-500 text-white shadow-xs"
                              : vid === 'orko' ? "bg-emerald-500 text-white shadow-xs"
                              : vid === 'dadu' ? "bg-amber-600 text-white shadow-xs"
                              : "bg-sky-500 text-white shadow-xs"
                            : "text-[#3a4936] hover:bg-orange-100/30"
                        )}
                        title={config.name}
                      >
                        <span className="text-lg leading-none">{config.emoji}</span>
                        <span className="scale-[0.82] font-black text-center leading-tight break-words max-w-[55px]">{config.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Main view router based on Tab and Selected Story/Poem */}
            {selectedStory ? (
              /* ELEGANT STORIES READER CONTAINER WITH CURRENT SPOKEN LINE HIGHLIGHT */
              <div className="flex-1 flex flex-col h-full bg-[#FFFAF5] overflow-hidden">
                <div className="flex-1 overflow-y-auto p-5 md:p-8 space-y-6 scrollbar-hide">
                  
                  {/* Action Bar */}
                  <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between border-b-2 border-friend-orange/5 pb-4">
                    <button
                      onClick={() => {
                        stopSpeaking();
                        setSelectedStory(null);
                      }}
                      className="flex items-center justify-center gap-2 text-friend-orange font-extrabold hover:text-friend-orange/80 transition-colors text-base cursor-pointer bg-white px-4 py-2.5 rounded-2xl border-2 border-friend-orange/10 hover:shadow-md"
                    >
                      <span>← গল্পের তালিকায় ফেরো</span>
                    </button>
                    
                    <button
                      onClick={() => {
                        const story = selectedStory;
                        stopSpeaking();
                        setSelectedStory(null);
                        setActiveTab('chat');
                        
                        // Populate chat conversation context
                        const hostName = VOICE_CONFIGS[currentVoice].name;
                        const userMsg: ChatMessage = { role: 'user', parts: [{ text: `${hostName}, "${story.title}" গল্পটা নিয়ে তোমার সাথে কথা বলতে চাই!` }] };
                        let storyText = "";
                        if (currentVoice === 'minu') {
                          storyText = `চমৎকার সোনামণি! চলো আমরা "${story.title}" ${story.emoji} গল্পটা নিয়ে অনেক গল্প করি। এই সুন্দর গল্পটির কোন অংশটি তোমার সবচেয়ে ভালো লেগেছে আপুকে বল তো? 🌸`;
                        } else if (currentVoice === 'tunu') {
                          storyText = `চিঁ-চিঁ সোনামণি! চলো আমরা "${story.title}" ${story.emoji} গল্পটা নিয়ে অনেক সুন্দর সুন্দর কথা বলি। এই মজার গল্পটির কোন্ অংশটি তোমার সবচেয়ে প্রিয়, টুনু পাখিকে বলো তো? 🐥`;
                        } else if (currentVoice === 'orko') {
                          storyText = `চমৎকার ভাইয়া/আপু! চলো আমরা "${story.title}" ${story.emoji} গল্পটা নিয়ে অনেক আড্ডা দেই। এই সুন্দর গল্পটির কোন অংশটি তোমার সবচেয়ে ভালো লেগেছে অর্ক ভাইকে বলো তো? 🚀`;
                        } else if (currentVoice === 'dadu') {
                          storyText = `দাদুভাই! চলো আমরা "${story.title}" ${story.emoji} গল্পটা নিয়ে মজার আড্ডা জমিয়ে তুলি। গল্পটির কোন অংশটি তোমার সবচেয়ে ভালো লেগেছে দাদুকে বলো তো? 👴🏻`;
                        } else {
                          storyText = `চমৎকার বন্ধু! চলো আমরা "${story.title}" ${story.emoji} গল্পটা নিয়ে মজার আড্ডা দেই। এই চমৎকার গল্পটির কোন অংশটি তোমার সবচেয়ে ভালো লেগেছে গল্প শোনাওকে বলো তো? 😊`;
                        }
                        const modelMsg: ChatMessage = { 
                          role: 'model', 
                          parts: [{ text: storyText }] 
                        };
                        setMessages(prev => [...prev, userMsg, modelMsg]);
                        handleSpeak(storyText);
                      }}
                      className="flex items-center justify-center gap-2 text-white bg-green-600 font-extrabold hover:bg-green-700 transition-colors text-base cursor-pointer px-4 py-2.5 rounded-2xl shadow-md hover:shadow-lg hover:scale-[1.01] active:scale-99"
                    >
                      <MessageSquare size={16} />
                      <span>{VOICE_CONFIGS[currentVoice].name}র সাথে চ্যাট করো {VOICE_CONFIGS[currentVoice].emoji}</span>
                    </button>
                  </div>

                  {/* High Quality Styled Book Card */}
                  <div className="bg-white rounded-[2rem] p-5 md:p-8 border-4 border-[#FDF2E9] shadow-md relative overflow-hidden">
                    <div className="absolute right-4 top-4 text-7xl opacity-15 pointer-events-none animate-pulse">
                      {selectedStory.emoji}
                    </div>

                    <div className="flex items-center gap-4 mb-6 border-b-2 border-dashed border-friend-orange/10 pb-5">
                      <span className="text-5xl md:text-6xl shrink-0 leading-none">{selectedStory.emoji}</span>
                      <div className="min-w-0 text-left">
                        <h3 className="font-black text-2xl md:text-3xl text-tree-green leading-tight">
                          {selectedStory.title}
                        </h3>
                        <p className="text-friend-orange font-bold text-xs md:text-sm mt-1.5 flex items-center gap-1.5">
                          <span>✨ {VOICE_CONFIGS.minu.name} গল্প শোনাচ্ছে {VOICE_CONFIGS.minu.emoji}</span>
                        </p>
                      </div>
                    </div>

                    {/* Book Text rendering with interactive reading-line dynamic tracking highlighting */}
                    <div className="text-[#2c3d28] font-medium text-lg md:text-xl leading-relaxed md:leading-loose space-y-6 md:space-y-8 select-text">
                      {selectedStory.content.split('\n\n').map((paragraph, pIdx) => {
                        const segments = paragraph.split(/([।!?])\s*/).reduce((acc: string[], val, i) => {
                          if (i % 2 === 0) {
                            if (val.trim()) acc.push(val);
                          } else {
                            if (acc.length > 0) acc[acc.length - 1] += val;
                          }
                          return acc;
                        }, []).filter(s => s.trim().length > 0);

                        return (
                          <p key={pIdx} className="text-justify font-sans">
                            {segments.map((sentence, sIdx) => {
                              const sentenceTrimmed = sentence.trim();
                              const currentSpokenTrimmed = currentSpokenSentence?.trim() || "";
                              
                              const isHighlighted = currentSpokenTrimmed !== "" && (
                                sentenceTrimmed === currentSpokenTrimmed || 
                                sentenceTrimmed.includes(currentSpokenTrimmed) || 
                                currentSpokenTrimmed.includes(sentenceTrimmed)
                              );
                              
                              return (
                                <span
                                  key={sIdx}
                                  className={cn(
                                    "inline px-1 py-0.5 rounded-lg transition-all duration-300",
                                    isHighlighted 
                                      ? "bg-amber-100 text-amber-950 font-black border-b-4 border-friend-orange shadow-sm scale-[1.01] ring-2 ring-friend-orange/10"
                                      : "hover:bg-orange-50/40"
                                  )}
                                >
                                  {sentence}{" "}
                                </span>
                              );
                            })}
                          </p>
                        );
                      })}
                    </div>
                  </div>

                  {/* Audio Controls widget */}
                  <div className="bg-orange-50/70 border-2 border-friend-orange/10 rounded-3xl p-5 flex flex-col sm:flex-row gap-4 justify-between items-center shadow-inner">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-friend-orange/10 rounded-full flex items-center justify-center text-xl shrink-0">
                        📻
                      </div>
                      <p className="text-xs md:text-sm font-bold text-[#705231] leading-snug text-left">
                        {isSpeaking 
                          ? `${VOICE_CONFIGS.minu.name} সুন্দর কন্ঠে গল্পটি পড়ে শোনাচ্ছেন। যেকোনো সময় থামাতে পারো।`
                          : `প্লে বাটনে ক্লিক করে সুন্দর বাচনভঙ্গিতে ${VOICE_CONFIGS.minu.name}র গল্প পাঠ শোনো!`}
                      </p>
                    </div>

                    <div className="flex gap-2 w-full sm:w-auto shrink-0 justify-end">
                      <button
                        onClick={() => {
                          if (isSpeaking) {
                            stopSpeaking();
                          } else {
                            handleSpeak(selectedStory.content, 'minu');
                          }
                        }}
                        disabled={isAudioLoading}
                        className={cn(
                          "w-full sm:w-auto px-6 py-3 border-2 font-black text-sm flex items-center justify-center gap-2 rounded-2xl shadow-sm hover:scale-[1.02] active:scale-98 transition-all cursor-pointer",
                          isSpeaking 
                            ? "bg-red-50 text-red-600 border-red-200 hover:bg-red-100" 
                            : `${VOICE_CONFIGS.minu.themeBg} text-white border-transparent hover:shadow-lg`
                        )}
                      >
                        {isAudioLoading ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>প্লেয়ার লোড হচ্ছে...</span>
                          </>
                        ) : isSpeaking ? (
                          <>
                            <VolumeX size={16} />
                            <span>থামাও 🛑</span>
                          </>
                        ) : (
                          <>
                            <Volume2 size={16} />
                            <span>পড়া শুনো 🔊</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Story Recording Utility */}
                  <motion.div 
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-[#FFFBF7] border-2 border-dashed border-friend-orange/20 rounded-[1.5rem] p-5 flex flex-col md:flex-row gap-4 justify-between items-center shadow-xs"
                  >
                    <div className="text-left flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          "flex h-2.5 w-2.5 rounded-full bg-red-500",
                          isNarratorRecording && "animate-ping"
                        )} />
                        <h4 className="font-extrabold text-sm text-[#705231]">আবৃত্তি ও গল্প রেকর্ডিং (সোনামণির রেকর্ড খাতা) 🎙️</h4>
                      </div>
                      <p className="text-[#846b53] text-[11px] font-bold leading-relaxed">
                        তুমি চাইলে {VOICE_CONFIGS.minu.name}র মিষ্টি স্বরের গল্প বলাটি রেকর্ড করে রাখতে পারো এবং পরবর্তীতে যখন খুশি শুনতে বা ডাউনলোড করতে পারো!
                      </p>
                      
                      <label className="inline-flex items-center gap-2 mt-1.5 cursor-pointer select-none">
                        <input 
                          type="checkbox" 
                          checked={includeMicInNarration}
                          onChange={(e) => {
                            if (isNarratorRecording) {
                              alert("রেকর্ডিং চলাকালীন মাইক্রোফোনের সেটিংস সংশোধন করা যাবে না সোনামণি!");
                              return;
                            }
                            setIncludeMicInNarration(e.target.checked);
                          }}
                          className="rounded text-friend-orange focus:ring-friend-orange h-3.5 w-3.5 accent-friend-orange"
                        />
                        <span className="text-[11px] font-black text-[#846b53] hover:text-friend-orange transition-colors">🎤 গল্প শোনার সময় আমার নিজের কণ্ঠও ব্যাকগ্রাউন্ডে রেকর্ড করো</span>
                      </label>
                    </div>

                    <div className="flex gap-2 w-full md:w-auto shrink-0 justify-end">
                      {isNarratorRecording ? (
                        <button
                          onClick={stopNarratorRecording}
                          className="w-full md:w-auto px-5 py-3.5 bg-red-500 hover:bg-red-600 text-white font-black text-xs flex items-center justify-center gap-2 rounded-2xl shadow-md cursor-pointer animate-pulse transition-all"
                        >
                          <Square size={13} className="fill-white" />
                          <span>রেকর্ডিং থামাও 🛑</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            startNarratorRecording(selectedStory.title, 'story');
                            if (!isSpeaking) {
                              handleSpeak(selectedStory.content, 'minu');
                            }
                          }}
                          className="w-full md:w-auto px-5 py-3.5 bg-gradient-to-r from-red-500 to-amber-500 hover:from-red-600 hover:to-amber-600 text-white font-black text-xs flex items-center justify-center gap-2 rounded-2xl shadow-sm hover:shadow-md hover:scale-[1.01] active:scale-99 transition-all cursor-pointer"
                        >
                          <Mic size={13} />
                          <span>গল্প রেকর্ড করো 🎙️</span>
                        </button>
                      )}
                    </div>
                  </motion.div>

                </div>
              </div>
            ) : selectedPoem ? (
              /* ELEGANT POEM READER WITH CURRENT SPOKEN LINE HIGHLIGHT */
              <div className="flex-1 flex flex-col h-full bg-[#FFF9FA] overflow-hidden">
                <div className="flex-1 overflow-y-auto p-5 md:p-8 space-y-6 scrollbar-hide">
                  
                  {/* Action Bar */}
                  <div className="flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between border-b-2 border-rose-100/30 pb-4">
                    <button
                      onClick={() => {
                        stopSpeaking();
                        setSelectedPoem(null);
                      }}
                      className="flex items-center justify-center gap-2 text-rose-500 font-extrabold hover:text-rose-600 transition-colors text-base cursor-pointer bg-white px-4 py-2.5 rounded-2xl border-2 border-rose-100 hover:shadow-md"
                    >
                      <span>← কবিতার তালিকায় ফেরো 🌸</span>
                    </button>
                  </div>

                  {/* High Quality Styled Poem Card */}
                  <div className="bg-white rounded-[2rem] p-5 md:p-8 border-4 border-[#FFF0F2] shadow-md relative overflow-hidden text-center max-w-2xl mx-auto">
                    <div className="absolute right-4 top-4 text-7xl opacity-10 pointer-events-none animate-pulse">
                      {selectedPoem.emoji}
                    </div>

                    <div className="flex flex-col items-center mb-6 border-b-2 border-dashed border-rose-100 pb-5">
                      <span className="text-5xl md:text-6xl mb-3 leading-none">{selectedPoem.emoji}</span>
                      <div>
                        <h3 className="font-black text-2xl md:text-3xl text-[#4a2e35] leading-tight font-sans">
                          {selectedPoem.title}
                        </h3>
                        <p className="text-rose-500 font-extrabold text-[#4a2e35] text-md mt-2">
                          {selectedPoem.poet}
                        </p>
                      </div>
                    </div>

                    {/* Poem Content with dynamic highlight */}
                    <div className="text-[#3c2a2e] font-medium text-lg md:text-xl leading-relaxed md:leading-loose space-y-4 md:space-y-6 select-text mb-6">
                      {selectedPoem.content.split('\n\n').map((verse, vIdx) => {
                        const lines = verse.split('\n');
                        return (
                          <div key={vIdx} className="space-y-1.5 md:space-y-3">
                            {lines.map((line, lIdx) => {
                              const lineTrimmed = line.trim();
                              const currentSpokenTrimmed = currentSpokenSentence?.trim() || "";
                              
                              const isHighlighted = currentSpokenTrimmed !== "" && (
                                lineTrimmed === currentSpokenTrimmed || 
                                lineTrimmed.includes(currentSpokenTrimmed) ||
                                currentSpokenTrimmed.includes(lineTrimmed)
                              );
                              
                              return (
                                <motion.p
                                  key={lIdx}
                                  animate={{ 
                                    scale: isHighlighted ? 1.05 : 1,
                                    color: isHighlighted ? "#ec4899" : "#3c2a2e" 
                                  }}
                                  className={cn(
                                    "transition-all duration-300 font-bold font-bengali",
                                    isHighlighted ? "text-rose-600 scale-105" : "text-[#3c2a2e]"
                                  )}
                                >
                                  {line}
                                </motion.p>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Poem Audio Controls widget */}
                  <div className="bg-rose-50/70 border-2 border-rose-100 rounded-3xl p-5 flex flex-col sm:flex-row gap-4 justify-between items-center shadow-inner max-w-2xl mx-auto mt-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-rose-100/55 rounded-full flex items-center justify-center text-xl shrink-0">
                        📻
                      </div>
                      <p className="text-xs md:text-sm font-bold text-[#4a2e35] leading-snug text-left">
                        {isSpeaking 
                          ? `${VOICE_CONFIGS[currentVoice].name} চমৎকার আবেগে কবিতাটি আবৃত্তি করে শোনাচ্ছেন সোনামণি।`
                          : `প্লে বাটনে ক্লিক করে সুন্দর বাচনভঙ্গিতে ${VOICE_CONFIGS[currentVoice].name}র কবিতা আবৃত্তি শোনো!`}
                      </p>
                    </div>

                    <div className="flex gap-2 w-full sm:w-auto shrink-0 justify-end">
                      <button
                        onClick={() => {
                          if (isSpeaking) {
                            stopSpeaking();
                          } else {
                            handleSpeak(selectedPoem.content);
                          }
                        }}
                        disabled={isAudioLoading}
                        className={cn(
                          "w-full sm:w-auto px-6 py-3 border-2 font-black text-sm flex items-center justify-center gap-2 rounded-2xl shadow-sm hover:scale-[1.02] active:scale-98 transition-all cursor-pointer",
                          isSpeaking 
                            ? "bg-red-50 text-red-600 border-red-200 hover:bg-red-100" 
                            : "bg-rose-500 text-white border-transparent hover:bg-rose-600 shadow-md hover:shadow-rose-500/20"
                        )}
                      >
                        {isAudioLoading ? (
                          <>
                            <Loader2 size={16} className="animate-spin" />
                            <span>আবৃত্তি লোড হচ্ছে...</span>
                          </>
                        ) : isSpeaking ? (
                          <>
                            <VolumeX size={16} />
                            <span>থামাও 🛑</span>
                          </>
                        ) : (
                          <>
                            <Volume2 size={16} />
                            <span>আবৃত্তি শুনো 🔊</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Poetry Recording Utility */}
                  <motion.div 
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-[#FFF5F6] border-2 border-dashed border-rose-200/50 rounded-[1.5rem] p-5 flex flex-col md:flex-row gap-4 justify-between items-center shadow-xs max-w-2xl mx-auto mt-4"
                  >
                    <div className="text-left flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className={cn(
                          "flex h-2.5 w-2.5 rounded-full bg-red-500",
                          isNarratorRecording && "animate-ping"
                        )} />
                        <h4 className="font-extrabold text-sm text-[#4a2e35]">কবিতা আবৃত্তি রেকর্ডিং (সোনামণির রেকর্ড খাতা) 🎙️</h4>
                      </div>
                      <p className="text-[#6e5057] text-[11px] font-bold leading-relaxed">
                        তুমি চাইলে {VOICE_CONFIGS[currentVoice].name}র এই কবিতা আবৃত্তিটি সুন্দর করে রেকর্ড করে রাখতে পারো এবং যখন খুশি শুনতে বা ডাউনলোড করতে পারো!
                      </p>
                      
                      <label className="inline-flex items-center gap-2 mt-1.5 cursor-pointer select-none">
                        <input 
                          type="checkbox" 
                          checked={includeMicInNarration}
                          onChange={(e) => {
                            if (isNarratorRecording) {
                              alert("রেকর্ডিং চলাকালীন মাইক্রোফোনের সেটিংস সংশোধন করা যাবে না সোনামণি!");
                              return;
                            }
                            setIncludeMicInNarration(e.target.checked);
                          }}
                          className="rounded text-rose-500 focus:ring-rose-450 h-3.5 w-3.5 accent-rose-500"
                        />
                        <span className="text-[11px] font-black text-[#6e5057] hover:text-rose-500 transition-colors">🎤 আবৃত্তি শোনার সময় আমার নিজের কণ্ঠও ব্যাকগ্রাউন্ডে রেকর্ড করো</span>
                      </label>
                    </div>

                    <div className="flex gap-2 w-full md:w-auto shrink-0 justify-end">
                      {isNarratorRecording ? (
                        <button
                          onClick={stopNarratorRecording}
                          className="w-full md:w-auto px-5 py-3.5 bg-red-500 hover:bg-red-600 text-white font-black text-xs flex items-center justify-center gap-2 rounded-2xl shadow-md cursor-pointer animate-pulse transition-all"
                        >
                          <Square size={13} className="fill-white" />
                          <span>রেকর্ডিং থামাও 🛑</span>
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            startNarratorRecording(selectedPoem.title, 'poem');
                            if (!isSpeaking) {
                              handleSpeak(selectedPoem.content);
                            }
                          }}
                          className="w-full md:w-auto px-5 py-3.5 bg-gradient-to-r from-red-500 to-rose-500 hover:from-red-600 hover:to-rose-600 text-white font-black text-xs flex items-center justify-center gap-2 rounded-2xl shadow-sm hover:shadow-md hover:scale-[1.01] active:scale-99 transition-all cursor-pointer"
                        >
                          <Mic size={13} />
                          <span>আবৃত্তি রেকর্ড করো 🎙️</span>
                        </button>
                      )}
                    </div>
                  </motion.div>

                </div>
              </div>
            ) : activeTab === 'recitation' ? (
              /* Custom Text & AI Poem Playground / Mobile List */
              <div className="flex-1 overflow-y-auto p-5 space-y-6 bg-[#FCF8F9] scrollbar-hide pb-12">
                
                {/* Mobile Collections List */}
                <div className="block space-y-4">
                  <p className="text-base font-bold text-rose-700 mb-2 px-1">আবৃত্তির খাতা থেকে একটি কবিতা বেছে নাও 🌸:</p>
                  <div className="grid grid-cols-1 gap-3">
                    {POEMS.map(poem => (
                      <button
                        key={poem.id}
                        onClick={() => {
                          stopSpeaking();
                          setSelectedPoem(poem);
                          handleSpeak(poem.content, 'minu');
                        }}
                        className="w-full text-left p-4 rounded-2xl border-2 border-transparent bg-white shadow-sm hover:border-rose-300 active:scale-95 transition-all flex gap-4 cursor-pointer"
                      >
                        <span className="text-4xl flex items-center justify-center p-3 bg-rose-50 rounded-xl shadow-inner shrink-0 leading-none">
                          {poem.emoji}
                        </span>
                        <div className="flex-1 min-w-0">
                          <h4 className="font-extrabold text-tree-green text-lg leading-tight font-sans">
                            {poem.title}
                          </h4>
                          <p className="text-rose-500 text-xs font-bold mt-0.5">
                            {poem.poet}
                          </p>
                          <p className="text-gray-500 text-xs mt-1 leading-relaxed font-semibold line-clamp-2">
                            {poem.summary}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-rose-100 my-6"></div>
                </div>

                <div className="max-w-3xl mx-auto space-y-6">
                  {/* Persona Bio Widget */}
                  <div className="bg-white rounded-3xl p-5 border border-rose-100 shadow-sm flex flex-col sm:flex-row gap-4 items-center">
                    <span className="text-5xl">👧🏻</span>
                    <div className="text-center sm:text-left">
                      <h4 className="font-black text-rose-500 text-lg">মিনু আপু আবৃত্তি কানন 🌸</h4>
                      <p className="text-gray-500 text-xs font-semibold leading-relaxed mt-1">
                        আমি মিষ্টি মেয়ে মিনু আপু, কবিতা আবৃত্তি করতে এবং তোমাদের মনের কথা শুনতে আমার খুব আনন্দ হয়। নিচে যেকোনো লেখা লিখে দাও অথবা কবিদের আসর থেকে কবিতা বেছে নাও, আমি দারুণ দরদ আর অনুভূতি নিয়ে তোমায় আবৃত্তি করে শোনাব! 😊
                      </p>
                    </div>
                  </div>

                  {/* CUSTOM TEXT WRITING CAROUSEL */}
                  <div className="bg-white rounded-3xl p-6 border-2 border-rose-100 shadow-sm space-y-4 text-left">
                    <div className="flex items-center gap-2 text-rose-700">
                      <Feather size={18} className="stroke-[2.5]" />
                      <span className="font-extrabold text-[#4a2e35] text-lg">তোমার নিজের লেখা আবৃত্তি 📝</span>
                    </div>
                    <p className="text-gray-500 text-xs font-semibold">
                      এখানে যেকোনো কবিতা, ছড়া বা গল্প বা যেকোনো লেখা লিখে দাও – আমি সেটা পরম ভালোবাসায় ও আবেগ দিয়ে পড়ে শুনাব।
                    </p>

                    <textarea
                      value={customText}
                      onChange={(e) => setCustomText(e.target.value)}
                      placeholder="এখানে তোমার কবিতা বা যেকোনো কথা লিখে দাও সোনাপাখি... (যেমন: 'মেঘের কোলে রোদ হেসেছে, বাদল গেছে টুটি...')"
                      rows={4}
                      className="w-full p-4 bg-rose-50/15 border border-rose-200 outline-none focus:border-rose-450 focus:bg-white focus:ring-4 ring-rose-500/5 transition-all text-lg font-medium placeholder:text-gray-300 rounded-2xl resize-none shadow-inner text-rose-900"
                    />

                    {/* Mood Swapper Controls */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                      <div className="flex flex-wrap gap-2 text-left">
                        <span className="text-xs font-bold text-gray-400 flex items-center shrink-0">আবৃত্তি অনুভূতি:</span>
                        <div className="flex flex-wrap gap-1.5 bg-gray-50 p-1 rounded-xl border border-gray-100">
                          <button
                            onClick={() => { setRecitationMood('sweet'); setPlaybackSpeed(1.2); }}
                            className={cn(
                              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                              recitationMood === 'sweet' ? "bg-white text-rose-600 shadow-xs font-black" : "text-gray-500 hover:text-gray-800"
                            )}
                          >
                            🌸 মিষ্টি ও কোমল
                          </button>
                          <button
                            onClick={() => { setRecitationMood('joyful'); setPlaybackSpeed(1.35); }}
                            className={cn(
                              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                              recitationMood === 'joyful' ? "bg-white text-rose-600 shadow-xs font-black" : "text-gray-500 hover:text-gray-800"
                            )}
                          >
                            🎈 হাসিখুশি ও চঞ্চল
                          </button>
                          <button
                            onClick={() => { setRecitationMood('emotional'); setPlaybackSpeed(1.05); }}
                            className={cn(
                              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                              recitationMood === 'emotional' ? "bg-white text-rose-600 shadow-xs font-black" : "text-gray-500 hover:text-gray-800"
                            )}
                          >
                            🌊 আবেগঘন ও শান্ত
                          </button>
                          <button
                            onClick={() => { setRecitationMood('excited'); setPlaybackSpeed(1.35); }}
                            className={cn(
                              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                              recitationMood === 'excited' ? "bg-white text-rose-600 shadow-xs font-black" : "text-gray-500 hover:text-gray-800"
                            )}
                          >
                            ⚡ রোমাঞ্চকর ও উত্তেজিত
                          </button>
                          <button
                            onClick={() => { setRecitationMood('serious'); setPlaybackSpeed(1.1); }}
                            className={cn(
                              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                              recitationMood === 'serious' ? "bg-white text-rose-600 shadow-xs font-black" : "text-gray-500 hover:text-gray-800"
                            )}
                          >
                            📖 গম্ভীর ও শিক্ষণীয়
                          </button>
                          <button
                            onClick={() => { setRecitationMood('mysterious'); setPlaybackSpeed(1.0); }}
                            className={cn(
                              "px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer",
                              recitationMood === 'mysterious' ? "bg-white text-rose-600 shadow-xs font-black" : "text-gray-500 hover:text-gray-800"
                            )}
                          >
                            🔮 রহস্যময় ও রোমাঞ্চকর
                          </button>
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          if (isSpeaking) {
                            stopSpeaking();
                          } else {
                            handleSpeak(customText, 'minu');
                          }
                        }}
                        disabled={isAudioLoading || (!customText.trim() && !isSpeaking)}
                        className={cn(
                          "font-extrabold px-6 py-3 rounded-2xl flex items-center justify-center gap-2 shadow-md hover:shadow-lg hover:scale-[1.01] active:scale-99 transition-all cursor-pointer min-w-[140px]",
                          isSpeaking 
                            ? "bg-red-500 hover:bg-red-600 text-white" 
                            : "bg-rose-500 hover:bg-rose-600 text-white disabled:opacity-50 disabled:scale-100 disabled:shadow-none"
                        )}
                      >
                        {isAudioLoading ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : isSpeaking ? (
                          <VolumeX size={16} />
                        ) : (
                          <Volume2 size={16} />
                        )}
                        <span>{isSpeaking ? "আবৃত্তি থামাও 🛑" : "আবৃত্তি শুনুন 🎤"}</span>
                      </button>
                    </div>
                  </div>

                  {/* AI POEM GENERATOR */}
                  <div className="bg-white rounded-3xl p-6 border-2 border-rose-100 shadow-sm space-y-4 text-left">
                    <div className="flex items-center gap-2 text-rose-700">
                      <Sparkles size={18} className="stroke-[2.5]" />
                      <span className="font-extrabold text-[#4a2e35] text-lg">জাদুকরী কবিতা ও ছড়া মেকার 🪄</span>
                    </div>
                    <p className="text-gray-500 text-xs font-semibold">
                      যেকোনো পছন্দের বিষয় বলো (যেমন: 'বিড়ালছানা', 'নীল প্রজাপতি', 'চাঁদমামা') - আমি সাথে সাথে মিষ্টি ছন্দ নিয়ে চমৎকার ১টি নতুন কবিতা লিখে দেব এবং আবৃত্তি করে শোনাব!
                    </p>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={poemPrompt}
                        onChange={(e) => setPoemPrompt(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleGeneratePoem()}
                        placeholder="কবিতার বিষয়বিন্দু... (যেমন: চঞ্চল প্রজাপতি)"
                        className="flex-1 p-4 bg-rose-50/15 border border-rose-200 outline-none focus:border-rose-450 focus:bg-white focus:ring-4 ring-rose-500/5 transition-all text-base font-medium placeholder:text-gray-300 rounded-2xl text-rose-900"
                      />
                      <button
                        onClick={handleGeneratePoem}
                        disabled={isGeneratingPoem || !poemPrompt.trim()}
                        className="bg-rose-600 hover:bg-rose-700 text-white font-black px-5 rounded-2xl flex items-center gap-1.5 shadow-md hover:shadow-rose-600/25 transition-all cursor-pointer disabled:opacity-50"
                      >
                        {isGeneratingPoem ? (
                          <Loader2 size={16} className="animate-spin" />
                        ) : (
                          <Sparkles size={16} />
                        )}
                        <span className="hidden sm:inline">কবিতা লিখো</span>
                      </button>
                    </div>

                    {/* Rendering of dynamically generated poem */}
                    {(generatedPoemContent || isGeneratingPoem) && (
                      <div className="mt-4 p-5 md:p-6 bg-rose-50/20 border-2 border-dashed border-rose-200 rounded-2xl relative text-center">
                        {isGeneratingPoem && !generatedPoemContent ? (
                          <div className="py-8 flex flex-col items-center justify-center gap-3">
                            <Loader2 size={32} className="animate-spin text-rose-500" />
                            <p className="text-rose-500 font-extrabold animate-pulse font-bengali">মিনু আপু ছন্দের জাদুতে কবিতা তৈরি করছে...</p>
                          </div>
                        ) : (
                          <>
                            {generatedPoemTitle && (
                              <h5 className="font-black text-rose-800 text-xl md:text-2xl mb-3 font-sans">{generatedPoemTitle}</h5>
                            )}
                            <div className="text-gray-700 font-bold whitespace-pre-wrap text-base md:text-xl leading-relaxed md:leading-loose text-center">
                              {generatedPoemContent}
                            </div>

                            <div className="mt-6 flex justify-center gap-2">
                              <button
                                onClick={() => {
                                  if (isSpeaking && currentText === generatedPoemContent) {
                                    stopSpeaking();
                                  } else {
                                    handleSpeak(generatedPoemContent, 'minu');
                                  }
                                }}
                                disabled={isAudioLoading}
                                className={cn(
                                  "font-extrabold px-6 py-2.5 rounded-xl flex items-center gap-1.5 shadow-sm hover:scale-[1.02] active:scale-98 transition-all cursor-pointer",
                                  isSpeaking && currentText === generatedPoemContent
                                    ? "bg-red-500 hover:bg-red-600 text-white"
                                    : "bg-rose-500 hover:bg-rose-600 text-white"
                                )}
                              >
                                {isSpeaking && currentText === generatedPoemContent ? (
                                  <VolumeX size={16} />
                                ) : (
                                  <Volume2 size={16} />
                                )}
                                <span>
                                  {isSpeaking && currentText === generatedPoemContent
                                    ? "আবৃত্তি থামাও 🛑"
                                    : "মিনু আপুর আবৃত্তি শোনো 🔊"
                                  }
                                </span>
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                    {renderRecordingsShelf()}
                  </div>
                </div>
              </div>
            ) : activeTab === 'library' ? (
              /* Mobile Story Library list nested inside chat panel */
              <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-orange-50/20 pb-12">
                <p className="text-base font-bold text-tree-green mb-2 px-1 text-left">গল্পের ঝুলি থেকে একটি গল্প বেছে নাও বন্ধু:</p>
                {STORIES.map(story => (
                  <button
                    key={story.id}
                    onClick={() => handleSelectStory(story)}
                    className="w-full text-left p-4 rounded-2xl border-2 border-transparent bg-white shadow-sm hover:border-friend-orange/30 active:scale-95 transition-all flex gap-4 cursor-pointer"
                  >
                    <span className="text-4xl flex items-center justify-center p-3 bg-orange-50 rounded-xl shadow-inner shrink-0 leading-none">
                      {story.emoji}
                    </span>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-extrabold text-tree-green text-lg leading-tight">
                        {story.title}
                      </h4>
                      <p className="text-gray-500 text-xs mt-1.5 leading-relaxed font-semibold line-clamp-2">
                        {story.summary}
                      </p>
                    </div>
                  </button>
                ))}
                {renderRecordingsShelf()}
              </div>
            ) : activeTab === 'rhymes' ? (
              /* Beautiful Children Rhymes / Kids Poems list */
              <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-amber-50/20 pb-12">
                <p className="text-base font-bold text-amber-700 mb-2 px-1 text-left">ছোটদের ছড়ার আসর থেকে একটি মিষ্টি কবিতা বেছে নাও 👶🦚:</p>
                <div className="grid grid-cols-1 gap-3.5">
                  {RHYMES.map(rhyme => (
                    <button
                      key={rhyme.id}
                      onClick={() => {
                        stopSpeaking();
                        setSelectedPoem(rhyme);
                        handleSpeak(rhyme.content, 'minu');
                      }}
                      className="w-full text-left p-4 rounded-2xl border-2 border-transparent bg-white shadow-sm hover:border-amber-300 active:scale-[0.99] transition-all flex gap-4 cursor-pointer group"
                    >
                      <span className="text-4xl flex items-center justify-center p-3 bg-amber-50 rounded-xl shadow-inner shrink-0 leading-none group-hover:scale-105 transition-transform duration-300">
                        {rhyme.emoji}
                      </span>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-extrabold text-[#3a4936] text-lg leading-tight">
                          {rhyme.title}
                        </h4>
                        <p className="text-amber-600 text-xs font-bold mt-1">
                          {rhyme.poet}
                        </p>
                        <p className="text-gray-500 text-xs mt-1 leading-relaxed font-semibold line-clamp-2">
                          {rhyme.summary}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
                {renderRecordingsShelf()}
              </div>
            ) : (
              /* Chat Area */
              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-orange-50/20 scrollbar-hide">
                {messages.length === 0 && (
                  <div className="flex flex-col items-center justify-center h-full text-gray-400 gap-4 opacity-70">
                    <div className="relative">
                      <span className="text-7xl block animate-bounce">
                        {VOICE_CONFIGS[currentVoice].emoji}
                      </span>
                      <motion.div
                        animate={{ rotate: [0, 10, -10, 0] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="absolute -top-2 -right-2"
                      >
                        <Sparkles size={32} className="text-friend-orange/40" />
                      </motion.div>
                    </div>
                    <p className="text-center font-bold text-xl text-gray-500 leading-relaxed">
                      চলো বন্ধু কথা বলি!<br/>
                      <span className="text-lg font-medium">তোমার আজকের দিনটি কেমন কাটল?</span>
                    </p>
                    <p className="text-center text-xs text-gray-400 font-bold max-w-xs bg-white/80 p-2.5 rounded-lg border border-gray-100">
                      💡 গল্পের ঝুলি, কবিতা বা ছড়া দেখতে ‘গল্প’, ‘কবিতা’ বা ‘ছোটদের ছড়া’ ট্যাব চাপো! 👶
                    </p>
                  </div>
                )}
                {messages.map((msg, idx) => {
                  const speakerLabel = msg.role === 'user' ? 'তুমি' : `${VOICE_CONFIGS[currentVoice].name} ${VOICE_CONFIGS[currentVoice].emoji}`;
                  return (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.4, delay: 0.1 }}
                      className={cn(
                        "flex flex-col max-w-[85%]",
                        msg.role === 'user' ? "ml-auto" : "mr-auto"
                      )}
                    >
                      <div className={cn(
                        "p-5 rounded-[2rem] text-lg shadow-md border-2 font-medium relative group/msg transition-all whitespace-pre-wrap text-left",
                        msg.role === 'user' 
                          ? "bg-gray-100 border-gray-200 rounded-tr-none text-gray-800" 
                          : cn(
                              "bg-white rounded-tl-none ring-4 shadow-sm",
                              currentVoice === 'minu' && "border-rose-100 text-rose-950 ring-rose-500/5 hover:border-rose-200",
                              currentVoice === 'orko' && "border-emerald-100 text-emerald-950 ring-emerald-500/5 hover:border-emerald-200",
                              currentVoice === 'dadu' && "border-amber-100 text-amber-950 ring-amber-500/5 hover:border-amber-200",
                              currentVoice === 'tunu' && "border-sky-100 text-sky-950 ring-sky-500/5 hover:border-sky-200",
                              currentVoice === 'khokan' && "border-orange-100 text-orange-950 ring-orange-500/5 hover:border-orange-200"
                            )
                      )}>
                        {msg.parts[0].text}
                        {msg.role === 'model' && (
                          <button 
                            onClick={() => {
                              const text = msg.parts[0].text;
                              if (currentText === text && isSpeaking) {
                                stopSpeaking();
                              } else {
                                handleSpeak(text);
                              }
                            }}
                            disabled={isAudioLoading}
                            className={cn(
                              "absolute -right-14 top-2 p-3 bg-white border-2 rounded-full shadow-lg hover:scale-110 active:scale-95 transition-all",
                              currentVoice === 'minu' ? "border-rose-200 text-rose-500" : "border-gray-200 text-gray-700"
                            )}
                          >
                            {isAudioLoading ? (
                              <Loader2 size={20} className="animate-spin" />
                            ) : (
                              isSpeaking && currentText === msg.parts[0].text ? <VolumeX size={20} /> : <Volume2 size={20} />
                            )}
                          </button>
                        )}
                      </div>
                      <span className="text-xs mt-2 text-gray-400 font-black px-3 text-left">
                        {speakerLabel}
                      </span>
                    </motion.div>
                  );
                })}
                {isTyping && (
                  <div className="flex items-center gap-3 text-rose-500 font-bold animate-pulse text-lg ml-2">
                    <div className="flex gap-1">
                      <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 0.6 }} className="w-2 h-2 bg-rose-500 rounded-full" />
                      <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }} className="w-2 h-2 bg-rose-500 rounded-full" />
                      <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }} className="w-2 h-2 bg-rose-500 rounded-full" />
                    </div>
                    <span>{VOICE_CONFIGS[currentVoice].name} ভাবছে...</span>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
            )}

            {/* Input Area */}
            {activeTab === 'chat' && !selectedStory && !selectedPoem && (
              <div className="p-5 bg-white border-t border-friend-orange/10 flex flex-col gap-3 shadow-[0_-10px_20px_rgba(0,0,0,0.02)] shrink-0">
                {/* Voice Recording Wave Banner */}
                {isRecording && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="flex items-center justify-between bg-red-50 border border-red-100 rounded-2xl px-4 py-3 text-red-650 font-extrabold"
                  >
                    <div className="flex items-center gap-3">
                      <span className="relative flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                      </span>
                      <span className="text-sm md:text-base">{VOICE_CONFIGS[currentVoice].name} শুনছে, মুখে কথা বলো সোনামণি... 🎤✨</span>
                    </div>
                    <button 
                      onClick={stopRecording}
                      className="text-xs bg-red-100 hover:bg-red-200 text-red-700 font-black px-3.5 py-1.5 rounded-full cursor-pointer transition-colors"
                    >
                      থামাও সোনাপাখি 🛑
                    </button>
                  </motion.div>
                )}

                {/* Speech recognition error banner */}
                {recordingError && (
                  <motion.div 
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center justify-between bg-amber-50 border border-amber-150 rounded-2xl px-4 py-3 text-amber-800 text-xs font-bold"
                  >
                    <span>⚠️ {recordingError}</span>
                    <button 
                      onClick={() => setRecordingError(null)} 
                      className="text-amber-600 hover:text-amber-800 ml-2 font-black cursor-pointer"
                    >
                      ঠিক আছে
                    </button>
                  </motion.div>
                )}

                <div className="flex gap-3">
                  {/* Mic Recording Trigger Button */}
                  <button
                    onClick={isRecording ? stopRecording : startRecording}
                    className={cn(
                      "p-5 rounded-[1.5rem] hover:scale-105 active:scale-95 transition-all shadow-md flex items-center justify-center cursor-pointer border-2 shrink-0 duration-300",
                      isRecording 
                        ? "bg-red-500 text-white border-transparent animate-pulse shadow-red-200"
                        : "bg-amber-50 text-amber-850 hover:bg-amber-100 border-amber-200/60"
                    )}
                    title={isRecording ? "কথাবলা শেষ করো" : "মুখের কথা দিয়ে চ্যাট করো (মাইক্রোফোন)"}
                  >
                    {isRecording ? <MicOff size={28} className="animate-bounce" /> : <Mic size={28} />}
                  </button>

                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder={`${VOICE_CONFIGS[currentVoice].name}কে কিছু জিজ্ঞেস করো বা একটা সুন্দর গল্প শুনতে চাও...`}
                    className="flex-1 p-5 bg-gray-50 border-2 border-transparent rounded-[1.5rem] outline-none focus:border-rose-300 focus:bg-white focus:ring-4 ring-rose-500/10 transition-all text-xl font-medium placeholder:text-gray-400 shadow-inner"
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={!inputMessage.trim() || isTyping}
                    className={cn(
                      "text-white p-5 rounded-[1.5rem] hover:scale-105 active:scale-95 transition-all shadow-xl disabled:opacity-50 disabled:scale-100 disabled:shadow-none cursor-pointer",
                      `${VOICE_CONFIGS[currentVoice].themeBg} hover:shadow-lg`
                    )}
                  >
                    <Send size={28} />
                  </button>
                </div>
              </div>
            )}

            {/* Premium Mobile App Bottom Navigation Bar */}
            {!selectedStory && !selectedPoem && (
              <div className="flex border-t border-friend-orange/15 bg-[#FFFAF5] p-2.5 pb-2 shrink-0 select-none z-30 justify-around items-center rounded-b-none sm:rounded-b-[42px] shadow-[0_-5px_15px_rgba(0,0,0,0.02)] relative">
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setActiveTab('chat')}
                  className={cn(
                    "flex-1 py-1 px-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer relative",
                    activeTab === 'chat' 
                      ? (currentVoice === 'minu' ? "text-rose-600 font-extrabold" : "text-[#ff914d] font-extrabold") 
                      : "text-gray-400 hover:text-gray-600 font-semibold"
                  )}
                >
                  <MessageSquare size={20} className={activeTab === 'chat' ? "stroke-[2.5]" : "stroke-[2]"} />
                  <span className="text-[10px] tracking-tight">আড্ডা 💬</span>
                  {activeTab === 'chat' && (
                    <motion.div 
                      layoutId="activeTabIndicator" 
                      className={cn("w-1.5 h-1.5 rounded-full mt-0.5", currentVoice === 'minu' ? "bg-rose-500" : "bg-friend-orange")}
                    />
                  )}
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setActiveTab('library')}
                  className={cn(
                    "flex-1 py-1 px-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer relative",
                    activeTab === 'library' 
                      ? (currentVoice === 'minu' ? "text-rose-600 font-extrabold" : "text-[#ff914d] font-extrabold") 
                      : "text-gray-400 hover:text-gray-600 font-semibold"
                  )}
                >
                  <BookOpen size={20} className={activeTab === 'library' ? "stroke-[2.5]" : "stroke-[2]"} />
                  <span className="text-[10px] tracking-tight">গল্পের ঝুলি 📚</span>
                  {activeTab === 'library' && (
                    <motion.div 
                      layoutId="activeTabIndicator" 
                      className={cn("w-1.5 h-1.5 rounded-full mt-0.5", currentVoice === 'minu' ? "bg-rose-500" : "bg-friend-orange")}
                    />
                  )}
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setActiveTab('recitation')}
                  className={cn(
                    "flex-1 py-1 px-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer relative",
                    activeTab === 'recitation' 
                      ? "text-rose-600 font-extrabold animate-pulse" 
                      : "text-gray-400 hover:text-gray-600 font-semibold"
                  )}
                >
                  <Feather size={20} className={activeTab === 'recitation' ? "stroke-[2.5]" : "stroke-[2]"} />
                  <span className="text-[10px] tracking-tight">কবিতা 🌸</span>
                  {activeTab === 'recitation' && (
                    <motion.div 
                      layoutId="activeTabIndicator" 
                      className="w-1.5 h-1.5 rounded-full mt-0.5 bg-rose-500"
                    />
                  )}
                </motion.button>

                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={() => setActiveTab('rhymes')}
                  className={cn(
                    "flex-1 py-1 px-2 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer relative",
                    activeTab === 'rhymes' 
                      ? "text-amber-600 font-extrabold" 
                      : "text-gray-400 hover:text-gray-600 font-semibold"
                  )}
                >
                  <Bird size={20} className={activeTab === 'rhymes' ? "stroke-[2.5]" : "stroke-[2]"} />
                  <span className="text-[10px] tracking-tight">ছড়ার আসর 👶</span>
                  {activeTab === 'rhymes' && (
                    <motion.div 
                      layoutId="activeTabIndicator" 
                      className="w-1.5 h-1.5 rounded-full mt-0.5 bg-amber-500"
                    />
                  )}
                </motion.button>
              </div>
            )}

            {/* Simulated iPhone-style Home Indicator line at the bottom */}
            <div className="bg-[#FFFAF5] pb-2 pt-1 flex items-center justify-center shrink-0 w-full sm:rounded-b-[48px] rounded-b-none border-t border-gray-100/50 z-30 select-none">
              <div className="w-28 h-1 bg-gray-300 rounded-full"></div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Global Speaking / Recitation Control Widget */}
      <AnimatePresence>
        {isSpeaking && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-6 right-6 z-[95] bg-white border-4 border-rose-100 shadow-2xl rounded-3xl p-4 flex items-center gap-4 max-w-sm"
          >
            <div className="flex items-center gap-2.5">
              <span className="text-3xl leading-none animate-bounce">
                {VOICE_CONFIGS[currentVoice].emoji}
              </span>
              <div className="text-left">
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none mb-1">
                  {VOICE_CONFIGS[currentVoice].name}
                </p>
                <p className="text-xs font-bold text-gray-750 leading-tight">
                  আবৃত্তি চলছে... 🎵
                </p>
              </div>
            </div>
            
            <button
              onClick={stopSpeaking}
              className="bg-red-500 hover:bg-red-655 text-white font-extrabold px-3 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer filter hover:brightness-105"
            >
              <VolumeX size={14} className="stroke-[2.5]" />
              <span>থামাও 🛑</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
