import React, { useState, useEffect } from 'react';
import { 
  Phone, PhoneOff, Mic, MicOff, MessageSquare, 
  Sparkles, CheckCircle2, Clock, AlertTriangle,
  Loader2, Play, Volume2
} from 'lucide-react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

export default function VoiceDemo() {
  const [isCalling, setIsCalling] = useState(false);
  const [callStatus, setCallStatus] = useState('idle'); // idle, connecting, active, thinking, completed
  const [transcript, setTranscript] = useState('');
  const [result, setResult] = useState(null);
  const [latency, setLatency] = useState(0);

  const mockScenarios = [
    {
      title: "Burst Pipe (Emergency)",
      transcript: "Hi, I'm a tenant at 123 Maple St. There's water spraying everywhere from under the kitchen sink, it's a total flood!",
    },
    {
      title: "Leasing Inquiry (Scheduling)",
      transcript: "Hello, I saw the listing for the 2-bedroom apartment and I'd like to schedule a tour for this Friday afternoon.",
    },
    {
      title: "General Question",
      transcript: "I'm just calling to ask what the policy is for guest parking during the weekends.",
    }
  ];

  const startCall = async (scenario) => {
    setIsCalling(true);
    setCallStatus('connecting');
    setTranscript('');
    setResult(null);
    
    // Simulate connection delay
    await new Promise(r => setTimeout(r, 1000));
    setCallStatus('active');
    
    // Simulate real-time transcription
    const words = scenario.transcript.split(' ');
    let currentText = '';
    for (let i = 0; i < words.length; i++) {
      currentText += words[i] + ' ';
      setTranscript(currentText);
      await new Promise(r => setTimeout(r, 100)); // 100ms per word
    }
    
    // Finished speaking
    setCallStatus('thinking');
    const start = Date.now();
    
    try {
      const res = await axios.post(`${API_URL}/voice/process`, {
        transcript: scenario.transcript,
        simulate_latency: true
      });
      
      setLatency(Date.now() - start);
      setResult(res.data.decision);
      setCallStatus('completed');
    } catch (err) {
      console.error('Voice processing error:', err);
      setCallStatus('idle');
      setIsCalling(false);
    }
  };

  const endCall = () => {
    setIsCalling(false);
    setCallStatus('idle');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Sparkles className="text-blue-600" /> Premium Feature: AI Voice Desk
        </h2>
        <p className="text-gray-500 mt-1">Prototype of our 24/7 AI Maintenance Coordinator handling inbound calls.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Scenario Selection */}
        <div className="md:col-span-1 space-y-4">
          <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Select Scenario</h3>
          <div className="space-y-2">
            {mockScenarios.map((s, idx) => (
              <button
                key={idx}
                disabled={isCalling}
                onClick={() => startCall(s)}
                className="w-full text-left p-4 rounded-xl border border-gray-200 bg-white hover:border-blue-500 hover:shadow-md transition-all disabled:opacity-50 group"
              >
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-gray-900">{s.title}</span>
                  <Play size={14} className="text-gray-400 group-hover:text-blue-500" />
                </div>
              </button>
            ))}
          </div>
          
          <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
            <h4 className="text-xs font-bold text-blue-700 uppercase mb-2">Tech Stack (Premium)</h4>
            <ul className="text-xs text-blue-600 space-y-1">
              <li>• Telephony: Vapi / Twilio</li>
              <li>• STT: Deepgram Nova-2</li>
              <li>• LLM: GPT-4o-mini</li>
              <li>• TTS: ElevenLabs Turbo</li>
            </ul>
          </div>
        </div>

        {/* Call Interface */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-gray-900 rounded-3xl p-8 min-h-[400px] flex flex-col items-center justify-center relative overflow-hidden shadow-2xl">
            {/* Background Animation */}
            {isCalling && (
              <div className="absolute inset-0 flex items-center justify-center opacity-20">
                <div className="w-64 h-64 bg-blue-500 rounded-full animate-ping" />
              </div>
            )}

            {!isCalling ? (
              <div className="text-center space-y-4 z-10">
                <div className="w-20 h-20 bg-gray-800 rounded-full flex items-center justify-center mx-auto">
                  <Phone size={32} className="text-gray-400" />
                </div>
                <p className="text-gray-400 font-medium">System Standby</p>
                <p className="text-xs text-gray-600">Click a scenario to simulate an incoming call</p>
              </div>
            ) : (
              <div className="w-full flex flex-col items-center z-10">
                {/* Caller Info */}
                <div className="text-center mb-12">
                  <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-pulse">
                    <Volume2 size={24} className="text-white" />
                  </div>
                  <h3 className="text-white text-xl font-bold tracking-tight">Incoming Tenant Call</h3>
                  <p className="text-blue-400 text-sm uppercase font-bold tracking-widest mt-1">
                    {callStatus === 'connecting' ? 'Connecting...' : 
                     callStatus === 'active' ? 'Tenant Speaking...' : 
                     callStatus === 'thinking' ? 'AI Processing...' : 'Call Completed'}
                  </p>
                </div>

                {/* Live Transcript */}
                <div className="w-full bg-white/5 backdrop-blur-md rounded-2xl p-6 border border-white/10 mb-8 max-h-32 overflow-y-auto">
                  <p className="text-gray-300 italic text-center">
                    "{transcript || 'Waiting for audio...'}"
                  </p>
                </div>

                {/* Result Indicator */}
                {result && (
                  <div className={`w-full p-4 rounded-xl border flex items-center gap-3 animate-in fade-in slide-in-from-bottom-4 duration-500 ${
                    result.type === 'maintenance_request' ? 'bg-red-500/20 border-red-500/50 text-red-100' :
                    result.type === 'scheduling_request' ? 'bg-green-500/20 border-green-500/50 text-green-100' :
                    'bg-blue-500/20 border-blue-500/50 text-blue-100'
                  }`}>
                    {result.type === 'maintenance_request' ? <AlertTriangle /> : <CheckCircle2 />}
                    <div>
                      <p className="text-sm font-bold uppercase">{result.type.replace('_', ' ')}</p>
                      <p className="text-xs opacity-80">{result.ai_reasoning}</p>
                    </div>
                  </div>
                )}

                {/* Controls */}
                <div className="mt-12 flex gap-4">
                  <button className="p-4 bg-gray-800 rounded-full text-white hover:bg-gray-700 transition">
                    <MicOff size={20} />
                  </button>
                  <button 
                    onClick={endCall}
                    className="p-4 bg-red-600 rounded-full text-white hover:bg-red-700 transition"
                  >
                    <PhoneOff size={24} />
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Metadata */}
          {result && (
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white p-4 rounded-xl border border-gray-100">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-1 flex items-center gap-1">
                  <Clock size={10} /> AI Latency
                </p>
                <p className="text-lg font-bold text-gray-900">{latency}ms</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-gray-100">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-1 flex items-center gap-1">
                  <Sparkles size={10} /> Confidence
                </p>
                <p className="text-lg font-bold text-gray-900">{(result.confidence * 100).toFixed(0)}%</p>
              </div>
              <div className="bg-white p-4 rounded-xl border border-gray-100">
                <p className="text-[10px] text-gray-400 uppercase font-bold mb-1 flex items-center gap-1">
                  <MessageSquare size={10} /> Integration
                </p>
                <p className="text-lg font-bold text-gray-900">Webhook Sent</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
