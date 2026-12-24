"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Smile, ImagePlus, Send, X, Loader2 } from "lucide-react";
import axiosInstance from "@/utils/axiosInstance";

const EmojiPicker = dynamic(
  () => import("emoji-picker-react").then((mod) => mod.default),
  { ssr: false }
);

interface ChatInputProps {
  onSendMessage: (e?: React.FormEvent) => void;
  message: string;
  setMessage: React.Dispatch<React.SetStateAction<string>>;
  attachments?: string[];
  setAttachments?: React.Dispatch<React.SetStateAction<string[]>>;
}

export default function ChatInput({
  onSendMessage,
  message,
  setMessage,
  attachments = [],
  setAttachments,
}: ChatInputProps) {
  const [showEmoji, setShowEmoji] = useState<boolean>(false);
  const [isUploading, setIsUploading] = useState<boolean>(false);

  const pickerContainerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const canSend =
    !isUploading && (message.trim().length > 0 || attachments.length > 0);

  useEffect(() => {
    if (!showEmoji) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (
        pickerContainerRef.current &&
        !pickerContainerRef.current.contains(event.target as Node)
      ) {
        setShowEmoji(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [showEmoji]);

  const handleEmojiClick = (emojiData: { emoji: string }) => {
    setMessage((prev) => `${prev}${emojiData.emoji}`);
    setShowEmoji(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !setAttachments) {
      e.target.value = "";
      return;
    }

    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await axiosInstance.post(
        "/chatting/upload-attachment",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      const uploadedUrl =
        res.data?.url ?? res.data?.fileUrl ?? res.data?.attachmentUrl ?? "";
      if (uploadedUrl) {
        setAttachments((prev) => [...prev, uploadedUrl]);
      }
    } catch (error) {
      console.error("Error uploading attachment:", error);
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const handleRemoveAttachment = (indexToRemove: number) => {
    if (!setAttachments) return;
    setAttachments((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      if (!canSend) {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      onSendMessage();
    }
  };

  return (
    <div ref={pickerContainerRef} className="relative">
      {showEmoji ? (
        <div className="absolute bottom-full left-0 z-30 mb-2 overflow-hidden rounded-2xl border border-border bg-white shadow-lg">
          <EmojiPicker onEmojiClick={handleEmojiClick} />
        </div>
      ) : null}

      {attachments.length > 0 ? (
        <div className="mb-2.5 flex flex-wrap gap-2.5 rounded-xl border border-border bg-surface p-2">
          {attachments.map((url, idx) => (
            <div key={`${url}-${idx}`} className="group relative">
              <img
                src={url}
                alt={`Attachment ${idx + 1}`}
                className="h-16 w-16 rounded-lg border border-border object-cover"
              />
              <button
                type="button"
                aria-label={`Remove attachment ${idx + 1}`}
                onClick={() => handleRemoveAttachment(idx)}
                className="absolute -right-1.5 -top-1.5 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full bg-primary-text text-white shadow-xs transition hover:bg-red-600"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      ) : null}

      <form
        onSubmit={onSendMessage}
        className="flex items-center gap-2 rounded-2xl border border-border bg-surface px-2.5 py-2 transition focus-within:border-primary focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/20"
      >
        <label
          title="Attach image"
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-secondary-text transition ${
            isUploading
              ? "cursor-not-allowed opacity-50"
              : "cursor-pointer hover:bg-primary/10 hover:text-primary"
          }`}
        >
          <input
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            disabled={isUploading}
            className="hidden"
          />
          {isUploading ? (
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
          ) : (
            <ImagePlus className="h-5 w-5" />
          )}
        </label>

        <button
          type="button"
          title="Add emoji"
          aria-label="Add emoji"
          onClick={() => setShowEmoji((prev) => !prev)}
          className={`flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl transition ${
            showEmoji
              ? "bg-primary/15 text-primary"
              : "text-secondary-text hover:bg-primary/10 hover:text-primary"
          }`}
        >
          <Smile className="h-5 w-5" />
        </button>

        <input
          ref={inputRef}
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Type your message..."
          className="min-w-0 flex-1 bg-transparent px-1.5 text-sm text-primary-text placeholder:text-muted-text focus:outline-none"
        />

        <button
          type="submit"
          disabled={!canSend}
          className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-xl px-4 text-sm font-medium transition ${
            canSend
              ? "cursor-pointer bg-primary text-white shadow-xs hover:bg-primary-hover active:scale-[0.98]"
              : "cursor-not-allowed bg-border/70 text-muted-text"
          }`}
        >
          {isUploading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Uploading</span>
            </>
          ) : (
            <>
              <span>Send</span>
              <Send className="h-4 w-4" />
            </>
          )}
        </button>
      </form>
    </div>
  );
}