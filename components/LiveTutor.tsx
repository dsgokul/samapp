import React, { useEffect, useRef, useState } from 'react';
import { getGeminiClient } from '../services/gemini';
import { LiveServerMessage, Modality } from '@google/genai';
import { StudySession } from '../types';

interface LiveTutorProps {
    onComplete: (session: StudySession) => void;
}

const LiveTutor: React.FC<LiveTutorProps> = ({ onComplete }) => {
    const [connected, setConnected] = useState(false);
    const [speaking, setSpeaking] = useState(false); // Model speaking
    const [error, setError] = useState<string | null>(null);
    const [transcript, setTranscript] = useState<{role: 'user'|'model', text: string}[]>([]);
    
    // Audio Context Refs
    const inputAudioContextRef = useRef<AudioContext | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const inputNodeRef = useRef<GainNode | null>(null);
    const outputNodeRef = useRef<GainNode | null>(null);
    const mediaStreamRef = useRef<MediaStream | null>(null);
    const processorRef = useRef<ScriptProcessorNode | null>(null);
    const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
    const sessionRef = useRef<any>(null); // Type is ambiguous in library, use any or generic

    const nextStartTimeRef = useRef<number>(0);
    const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

    // Helper functions for Audio
    function createBlob(data: Float32Array): { data: string; mimeType: string } {
        const l = data.length;
        const int16 = new Int16Array(l);
        for (let i = 0; i < l; i++) {
            int16[i] = data[i] * 32768;
        }
        
        let binary = '';
        const bytes = new Uint8Array(int16.buffer);
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        const b64 = btoa(binary);

        return {
            data: b64,
            mimeType: 'audio/pcm;rate=16000',
        };
    }

    function decode(base64: string) {
        const binaryString = atob(base64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        return bytes;
    }

    async function decodeAudioData(
        data: Uint8Array,
        ctx: AudioContext,
        sampleRate: number,
        numChannels: number,
    ): Promise<AudioBuffer> {
        const dataInt16 = new Int16Array(data.buffer);
        const frameCount = dataInt16.length / numChannels;
        const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

        for (let channel = 0; channel < numChannels; channel++) {
            const channelData = buffer.getChannelData(channel);
            for (let i = 0; i < frameCount; i++) {
                channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
            }
        }
        return buffer;
    }

    const startSession = async () => {
        setError(null);
        try {
            // Init Audio Contexts
            const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
            inputAudioContextRef.current = new AudioContextClass({ sampleRate: 16000 });
            outputAudioContextRef.current = new AudioContextClass({ sampleRate: 24000 });
            
            inputNodeRef.current = inputAudioContextRef.current.createGain();
            outputNodeRef.current = outputAudioContextRef.current.createGain();
            outputNodeRef.current.connect(outputAudioContextRef.current.destination);

            // Get Mic Access
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaStreamRef.current = stream;

            const ai = getGeminiClient();
            
            // Connect to Live API
            const sessionPromise = ai.live.connect({
                model: 'gemini-2.5-flash-native-audio-preview-12-2025',
                callbacks: {
                    onopen: () => {
                        console.log("Live Session Open");
                        setConnected(true);

                        // Start Input Streaming
                        if (!inputAudioContextRef.current || !mediaStreamRef.current) return;
                        
                        sourceNodeRef.current = inputAudioContextRef.current.createMediaStreamSource(mediaStreamRef.current);
                        processorRef.current = inputAudioContextRef.current.createScriptProcessor(4096, 1, 1);
                        
                        processorRef.current.onaudioprocess = (e) => {
                            const inputData = e.inputBuffer.getChannelData(0);
                            const pcmBlob = createBlob(inputData);
                            sessionPromise.then(session => {
                                session.sendRealtimeInput({ media: pcmBlob });
                            });
                        };

                        sourceNodeRef.current.connect(processorRef.current);
                        processorRef.current.connect(inputAudioContextRef.current.destination);
                    },
                    onmessage: async (msg: LiveServerMessage) => {
                        // Handle Audio Output
                        const audioData = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
                        if (audioData && outputAudioContextRef.current && outputNodeRef.current) {
                            setSpeaking(true);
                            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, outputAudioContextRef.current.currentTime);
                            
                            const audioBuffer = await decodeAudioData(
                                decode(audioData),
                                outputAudioContextRef.current,
                                24000,
                                1
                            );

                            const source = outputAudioContextRef.current.createBufferSource();
                            source.buffer = audioBuffer;
                            source.connect(outputNodeRef.current);
                            
                            source.addEventListener('ended', () => {
                                sourcesRef.current.delete(source);
                                if (sourcesRef.current.size === 0) setSpeaking(false);
                            });

                            source.start(nextStartTimeRef.current);
                            nextStartTimeRef.current += audioBuffer.duration;
                            sourcesRef.current.add(source);
                        }

                        // Handle Interruption
                        if (msg.serverContent?.interrupted) {
                             sourcesRef.current.forEach(s => s.stop());
                             sourcesRef.current.clear();
                             nextStartTimeRef.current = 0;
                             setSpeaking(false);
                        }

                        // Handle Transcription (Visual Feedback)
                        if (msg.serverContent?.modelTurn?.parts?.[0]?.text) {
                            // Note: Real-time text might come in chunks, for simplicity just logging or handling final
                        }
                    },
                    onclose: () => {
                        setConnected(false);
                        console.log("Session Closed");
                    },
                    onerror: (e) => {
                        console.error(e);
                        setError("Connection error.");
                        stopSession();
                    }
                },
                config: {
                    responseModalities: [Modality.AUDIO],
                    speechConfig: {
                        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Fenrir' } } // Deep, calm voice
                    },
                    systemInstruction: "You are an expert socratic tutor. Help the student learn by asking guiding questions rather than just giving answers. Keep responses concise and conversational."
                }
            });

            sessionRef.current = sessionPromise;

        } catch (err) {
            console.error(err);
            setError("Failed to access microphone or connect.");
        }
    };

    const stopSession = () => {
        // Log session
        if (connected) {
             onComplete({
                date: new Date().toISOString(),
                durationMinutes: 10, // Placeholder
                topic: "Live Session",
                type: 'LIVE'
            });
        }

        // Cleanup Web Audio
        if (mediaStreamRef.current) {
            mediaStreamRef.current.getTracks().forEach(t => t.stop());
        }
        if (processorRef.current && sourceNodeRef.current) {
            sourceNodeRef.current.disconnect();
            processorRef.current.disconnect();
        }
        if (inputAudioContextRef.current) inputAudioContextRef.current.close();
        if (outputAudioContextRef.current) outputAudioContextRef.current.close();
        
        // Close Gemini Session
        if (sessionRef.current) {
            sessionRef.current.then((s: any) => s.close());
        }

        setConnected(false);
        setSpeaking(false);
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => stopSession();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <div className="flex flex-col items-center justify-center h-full max-w-2xl mx-auto text-center">
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-white mb-4">AI Socratic Tutor</h2>
                <p className="text-slate-400 max-w-lg mx-auto">
                    Practice a language, prepare for an interview, or discuss complex topics in real-time. 
                    The AI will listen and respond with voice.
                </p>
            </div>

            {error && (
                <div className="bg-red-500/10 text-red-400 px-4 py-2 rounded-lg mb-6 border border-red-500/20">
                    {error}
                </div>
            )}

            <div className="relative mb-12">
                {/* Visualizer Circle */}
                <div className={`w-48 h-48 rounded-full border-4 flex items-center justify-center transition-all duration-300 ${
                    connected 
                        ? (speaking ? "border-emerald-400 shadow-[0_0_50px_rgba(16,185,129,0.5)]" : "border-indigo-500 shadow-[0_0_30px_rgba(99,102,241,0.3)]")
                        : "border-slate-700 bg-slate-800"
                }`}>
                    {connected ? (
                        <div className={`w-32 h-32 rounded-full transition-all duration-200 ${speaking ? "bg-emerald-500 scale-110" : "bg-indigo-600 scale-100"}`}></div>
                    ) : (
                        <div className="text-slate-500">
                             <svg className="w-16 h-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                            </svg>
                        </div>
                    )}
                </div>
                
                {/* Status Badge */}
                <div className={`absolute -bottom-4 left-1/2 transform -translate-x-1/2 px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest ${
                    connected ? "bg-green-500 text-black" : "bg-slate-700 text-slate-400"
                }`}>
                    {connected ? (speaking ? "AI Speaking" : "Listening") : "Offline"}
                </div>
            </div>

            {!connected ? (
                <button 
                    onClick={startSession}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-4 px-10 rounded-2xl shadow-lg shadow-indigo-500/20 transition transform hover:scale-105"
                >
                    Start Conversation
                </button>
            ) : (
                <button 
                    onClick={stopSession}
                    className="bg-red-500 hover:bg-red-400 text-white font-bold py-4 px-10 rounded-2xl shadow-lg shadow-red-500/20 transition"
                >
                    End Session
                </button>
            )}
        </div>
    );
};

export default LiveTutor;