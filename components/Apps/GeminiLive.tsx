import React, { useEffect, useRef, useState } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from "@google/genai";
import { Mic, MicOff, Volume2, X } from 'lucide-react';
import { base64ToUint8Array, arrayBufferToBase64, decodeAudioData } from '../../services/geminiService';

interface GeminiLiveProps {
  onClose: () => void;
}

const GeminiLive: React.FC<GeminiLiveProps> = ({ onClose }) => {
  const [isActive, setIsActive] = useState(false);
  const [status, setStatus] = useState('Ready to connect');
  const [volume, setVolume] = useState(0); // For visualization
  
  // Refs for audio handling to avoid re-renders
  const audioContextRef = useRef<AudioContext | null>(null);
  const inputContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Visualization animation loop
  const requestRef = useRef<number>();

  const cleanup = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (inputContextRef.current) inputContextRef.current.close();
    if (audioContextRef.current) audioContextRef.current.close();
    
    // There isn't a direct "close" on the session promise object exposed easily 
    // without storing the session object itself, but closing context helps.
    setIsActive(false);
    if (requestRef.current) cancelAnimationFrame(requestRef.current);
  };

  useEffect(() => {
    return () => cleanup();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const connect = async () => {
    setStatus('Connecting...');
    setIsActive(true);
    
    try {
      const apiKey = process.env.API_KEY;
      if (!apiKey) throw new Error("No API Key");
      const ai = new GoogleGenAI({ apiKey });

      // Audio Setup
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const outputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      inputContextRef.current = inputCtx;
      audioContextRef.current = outputCtx;
      
      const outputNode = outputCtx.createGain();
      outputNode.connect(outputCtx.destination);

      // Mic Stream
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const sessionPromise = ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: {
          onopen: () => {
            setStatus('Live');
            const source = inputCtx.createMediaStreamSource(stream);
            const scriptProcessor = inputCtx.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              // Simple volume meter
              let sum = 0;
              for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
              setVolume(Math.sqrt(sum / inputData.length) * 100);

              // PCM 16-bit conversion
              const l = inputData.length;
              const int16 = new Int16Array(l);
              for (let i = 0; i < l; i++) {
                int16[i] = inputData[i] * 32768;
              }
              const uint8 = new Uint8Array(int16.buffer);
              const b64 = arrayBufferToBase64(uint8.buffer); // Use manual encoding

              sessionPromise.then(session => {
                session.sendRealtimeInput({
                  media: {
                    mimeType: 'audio/pcm;rate=16000',
                    data: b64
                  }
                });
              });
            };

            source.connect(scriptProcessor);
            scriptProcessor.connect(inputCtx.destination);
          },
          onmessage: async (msg: LiveServerMessage) => {
            const data = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
            if (data && audioContextRef.current) {
              const ctx = audioContextRef.current;
              // Ensure nextStartTime is at least current time
              nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
              
              const audioBuffer = await decodeAudioData(
                base64ToUint8Array(data),
                ctx,
                24000,
                1
              );
              
              const source = ctx.createBufferSource();
              source.buffer = audioBuffer;
              source.connect(outputNode);
              
              source.start(nextStartTimeRef.current);
              nextStartTimeRef.current += audioBuffer.duration;
              
              sourcesRef.current.add(source);
              source.onended = () => sourcesRef.current.delete(source);
            }

            if (msg.serverContent?.interrupted) {
              sourcesRef.current.forEach(s => s.stop());
              sourcesRef.current.clear();
              nextStartTimeRef.current = 0;
            }
          },
          onclose: () => {
            setStatus('Disconnected');
            setIsActive(false);
          },
          onerror: (e) => {
            console.error(e);
            setStatus('Error');
            setIsActive(false);
          }
        },
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } }
          },
          systemInstruction: "You are a witty, intelligent AI assistant in a mobile operating system demo.",
        }
      });
      sessionPromiseRef.current = sessionPromise;

    } catch (err: any) {
      console.error(err);
      setStatus(`Failed: ${err.message}`);
      setIsActive(false);
    }
  };

  const toggleSession = () => {
    if (isActive) {
      cleanup();
    } else {
      connect();
    }
  };

  return (
    <div className="h-full bg-black text-white flex flex-col items-center justify-between p-12 relative overflow-hidden">
      {/* Background Ambience */}
      <div className={`absolute inset-0 bg-gradient-to-b from-blue-900/20 to-purple-900/20 transition-opacity duration-1000 ${isActive ? 'opacity-100' : 'opacity-0'}`} />
      
      {/* Header */}
      <div className="z-10 w-full flex justify-between items-center">
         <div className="flex items-center gap-2">
           <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
           <span className="text-sm font-medium tracking-wide text-gray-400 uppercase">{status}</span>
         </div>
      </div>

      {/* Visualizer */}
      <div className="z-10 flex items-center justify-center flex-1 w-full relative">
        <div className={`w-64 h-64 rounded-full bg-gradient-to-tr from-blue-500 to-purple-600 blur-[60px] transition-all duration-100 ease-out`}
             style={{ transform: `scale(${1 + (volume / 50)})`, opacity: isActive ? 0.6 : 0.1 }} />
        
        <div className="absolute text-center">
            <h2 className="text-3xl font-bold mb-2">Gemini Live</h2>
            <p className="text-gray-400">Real-time conversational AI</p>
        </div>
      </div>

      {/* Controls */}
      <div className="z-10 w-full flex justify-center gap-6">
        <button 
          onClick={toggleSession}
          className={`h-20 w-20 rounded-full flex items-center justify-center transition-all duration-300 shadow-lg ${isActive ? 'bg-red-500 hover:bg-red-600' : 'bg-white hover:bg-gray-200'}`}
        >
          {isActive ? <MicOff className="text-white" size={32} /> : <Mic className="text-black" size={32} />}
        </button>
      </div>
    </div>
  );
};

export default GeminiLive;
