import { useCallback, useEffect, useRef, useState } from 'react';
import { Language } from '../types';

interface SpeakOptions {
  key: string;
  text: string;
  language: Language;
  phonetic?: string;
}

// Cache generated WAV data URLs in memory so repeated taps play instantly.
const audioCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 60;

function setCachedAudio(cacheKey: string, dataUrl: string) {
  if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) audioCache.delete(oldestKey);
  }
  audioCache.set(cacheKey, dataUrl);
}

export function useSpeech() {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const requestIdRef = useRef(0);

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setActiveKey(null);
    setLoadingKey(null);
  }, []);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const speak = useCallback(
    async ({ key, text, language, phonetic }: SpeakOptions) => {
      const cleanText = text.trim();
      const cleanPhonetic = phonetic?.trim() || '';
      if (!cleanText && !cleanPhonetic) return;

      // Toggle off if the user clicks the currently playing item
      if (activeKey === key) {
        stop();
        return;
      }

      stop();
      setError(null);
      const reqId = requestIdRef.current;

      const cacheKey = `${language}::${cleanText}::${cleanPhonetic}`;
      let audioUrl = audioCache.get(cacheKey);

      if (!audioUrl) {
        setLoadingKey(key);
        try {
          const response = await fetch('/api/tts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: cleanText || cleanPhonetic,
              language,
              phonetic: cleanPhonetic || undefined,
            }),
          });
          const data = await response.json();

          // Abort playback if another request started or stop() was called
          if (reqId !== requestIdRef.current) return;

          if (!response.ok || !data?.audioBase64) {
            setLoadingKey(null);
            setError(data?.error || 'Could not generate pronunciation audio.');
            return;
          }

          const mimeType = typeof data.mimeType === 'string' ? data.mimeType : 'audio/wav';
          audioUrl = `data:${mimeType};base64,${data.audioBase64}`;
          setCachedAudio(cacheKey, audioUrl);
        } catch {
          if (reqId !== requestIdRef.current) return;
          setLoadingKey(null);
          setError('Network error while loading pronunciation audio.');
          return;
        }
      }

      if (reqId !== requestIdRef.current) return;

      try {
        const audio = new Audio(audioUrl);
        audioRef.current = audio;
        setLoadingKey(null);
        setActiveKey(key);

        audio.onended = () => {
          if (audioRef.current === audio) {
            audioRef.current = null;
            setActiveKey(null);
          }
        };
        audio.onerror = () => {
          if (audioRef.current === audio) {
            audioRef.current = null;
            setActiveKey(null);
            setError('Audio playback failed on this browser.');
          }
        };

        await audio.play();
      } catch {
        setLoadingKey(null);
        setActiveKey(null);
        setError('Tap again to play audio pronunciation.');
      }
    },
    [activeKey, stop],
  );

  return { activeKey, loadingKey, error, clearError: () => setError(null), speak, stop };
}
