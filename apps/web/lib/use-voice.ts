'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

// The browser's speech recognition is not in TypeScript's DOM types.
interface Recognition {
  lang: string;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}

function recognitionClass(): (new () => Recognition) | undefined {
  const scope = window as unknown as Record<string, (new () => Recognition) | undefined>;
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

const PROBLEMS: Record<string, string> = {
  'not-allowed': 'Allow the microphone for this site to order by voice.',
  'no-speech': 'I did not hear anything. Tap the microphone and try again.',
  'audio-capture': 'No microphone was found.',
};

/** What is read aloud: the reply without markup and without the long order id. */
export function speakable(text: string): string {
  return text
    .replace(/\*\*/g, '')
    .replace(/\s*Order id:\s*[0-9a-f-]{36}\.?/gi, '')
    .replace(/₹\s?([\d,]+(?:\.\d+)?)/g, '$1 rupees')
    .replace(/(\d)\s*×/g, '$1 of')
    .replace(/^\s*-\s+/gm, '')
    .trim();
}

/** Speech in and out with what the browser already has; no audio passes through our servers. */
export function useVoice(onDraft: (text: string) => void, onSpoken: (text: string) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [problem, setProblem] = useState('');
  const recognition = useRef<Recognition>(undefined);
  const callbacks = useRef({ onDraft, onSpoken });
  callbacks.current = { onDraft, onSpoken };

  useEffect(() => {
    setSupported(Boolean(recognitionClass()));
    return () => {
      recognition.current?.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const hush = useCallback(() => window.speechSynthesis?.cancel(), []);

  const speak = useCallback((text: string) => {
    const words = speakable(text);
    if (!words || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(words);
    utterance.lang = 'en-IN';
    window.speechSynthesis.speak(utterance);
  }, []);

  const toggle = useCallback(() => {
    if (recognition.current) {
      recognition.current.abort();
      return;
    }
    const Speech = recognitionClass();
    if (!Speech) return;
    hush();
    setProblem('');
    let heard = '';
    let failed = false;
    const session = new Speech();
    session.lang = 'en-IN';
    session.interimResults = true;
    session.onresult = (event) => {
      heard = Array.from(event.results, (result) => result[0]?.transcript ?? '').join(' ');
      callbacks.current.onDraft(heard);
    };
    session.onerror = (event) => {
      failed = true;
      if (event.error !== 'aborted') {
        setProblem(PROBLEMS[event.error] ?? 'Voice did not work. You can type instead.');
      }
    };
    session.onend = () => {
      recognition.current = undefined;
      setListening(false);
      if (!failed && heard.trim()) callbacks.current.onSpoken(heard.trim());
    };
    recognition.current = session;
    setListening(true);
    session.start();
  }, [hush]);

  return { supported, listening, problem, toggle, speak, hush };
}
