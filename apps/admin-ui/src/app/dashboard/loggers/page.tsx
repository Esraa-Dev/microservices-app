'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, Filter, Terminal, Trash2 } from 'lucide-react';

type LogType = 'success' | 'error' | 'warning' | 'info' | 'debug';

type LogItem = {
  type: LogType;
  message: string;
  timestamp: string;
  source: string;
};

type LogFilterMode = 'all' | 'error' | 'success';

const typeColor = (type: LogType): string => {
  switch (type) {
    case 'success':
      return 'text-green-600';
    case 'error':
      return 'text-red-500';
    case 'warning':
      return 'text-amber-600';
    case 'info':
      return 'text-blue-600';
    case 'debug':
      return 'text-gray-500';
    default:
      return 'text-secondary-text';
  }
};

const Page = () => {
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<LogItem[]>([]);
  const [filterMode, setFilterMode] = useState<LogFilterMode>('all');
  const logContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const socketUrl =
      process.env.NEXT_PUBLIC_SOCKET_URL || 'ws://localhost:6008';
    const socket = new WebSocket(socketUrl);

    socket.onmessage = (event: MessageEvent) => {
      try {
        const parsed = JSON.parse(String(event.data)) as LogItem;
        if (!parsed || !parsed.type || !parsed.message) {
          console.log('Invalid log format');
          return;
        }

        const normalizedLog: LogItem = {
          type: parsed.type,
          message: parsed.message,
          timestamp: parsed.timestamp || new Date().toISOString(),
          source: parsed.source || 'system',
        };

        setLogs((prev) => [...prev, normalizedLog]);
      } catch {
        console.log('Invalid log format');
      }
    };

    socket.onerror = () => {
      console.log('Invalid log format');
    };

    return () => {
      socket.close();
    };
  }, []);

  useEffect(() => {
    if (filterMode === 'error') {
      setFilteredLogs(logs.filter((item) => item.type === 'error'));
    } else if (filterMode === 'success') {
      setFilteredLogs(logs.filter((item) => item.type === 'success'));
    } else {
      setFilteredLogs(logs);
    }
  }, [logs, filterMode]);

  useEffect(() => {
    const container = logContainerRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }, [filteredLogs]);

  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === '1') {
        setFilterMode('error');
        setFilteredLogs(logs.filter((item) => item.type === 'error'));
      } else if (e.key === '2') {
        setFilterMode('success');
        setFilteredLogs(logs.filter((item) => item.type === 'success'));
      } else if (e.key === '0') {
        setFilterMode('all');
        setFilteredLogs(logs);
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => {
      window.removeEventListener('keydown', handleKeyPress);
    };
  }, [logs]);

  const downloadLogs = () => {
    const content = filteredLogs
      .map((log) => {
        const formattedDate = new Date(log.timestamp).toLocaleString();
        return `[${formattedDate}] [${log.type.toUpperCase()}] [${log.source}] ${log.message}`;
      })
      .join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `logs-${filterMode}-${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-background py-6 text-primary-text sm:py-8">
      <div className="page-container space-y-5">
        <div className="flex-between flex-col gap-4 rounded-2xl border border-border bg-surface p-5 lg:flex-row">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl border border-border bg-background text-primary">
              <Terminal className="size-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-primary-text sm:text-xl">
                System Logs Console
              </h1>
              <p className="text-xs text-secondary-text">
                Shortcuts: <span className="font-mono text-primary-text">0</span> All ·{' '}
                <span className="font-mono text-primary-text">1</span> Error ·{' '}
                <span className="font-mono text-primary-text">2</span> Success
              </p>
            </div>
          </div>

          <div className="flex-end flex-wrap gap-2">
            <div className="inline-flex items-center rounded-xl border border-border bg-background p-1">
              <span className="px-2 text-muted-text">
                <Filter className="size-4" />
              </span>
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  filterMode === 'all'
                    ? 'bg-primary text-white'
                    : 'text-secondary-text hover:bg-surface hover:text-primary-text'
                }`}
              >
                All (0)
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('error')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  filterMode === 'error'
                    ? 'bg-red-500 text-white'
                    : 'text-secondary-text hover:bg-surface hover:text-primary-text'
                }`}
              >
                Errors (1)
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('success')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  filterMode === 'success'
                    ? 'bg-green-600 text-white'
                    : 'text-secondary-text hover:bg-surface hover:text-primary-text'
                }`}
              >
                Success (2)
              </button>
            </div>

            <button
              type="button"
              onClick={downloadLogs}
              disabled={filteredLogs.length === 0}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-border bg-background px-3.5 py-2 text-xs font-medium text-primary-text transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download className="size-4" />
              Export
            </button>

            <button
              type="button"
              onClick={() => setLogs([])}
              disabled={logs.length === 0}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-600 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="size-4" />
              Clear
            </button>
          </div>
        </div>

        <div
          ref={logContainerRef}
          className="h-[68vh] overflow-y-auto rounded-2xl border border-border bg-surface p-4 font-mono text-xs leading-6 sm:text-sm"
        >
          {filteredLogs.length === 0 ? (
            <div className="flex h-full items-center justify-center text-muted-text">
              Waiting for live logs...
            </div>
          ) : (
            <div className="space-y-2">
              {filteredLogs.map((log, index) => (
                <div
                  key={`${log.timestamp}-${index}`}
                  className="flex flex-wrap items-baseline gap-2.5 rounded-xl border border-border bg-background px-3.5 py-2.5"
                >
                  <span className="shrink-0 text-xs text-muted-text">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>

                  <span className="shrink-0 rounded-md border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-secondary-text">
                    {log.source}
                  </span>

                  <span
                    className={`shrink-0 text-xs font-semibold ${typeColor(log.type)}`}
                  >
                    {log.type.toUpperCase()}
                  </span>

                  <span className="min-w-0 flex-1 break-words text-primary-text">
                    {log.message}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Page;