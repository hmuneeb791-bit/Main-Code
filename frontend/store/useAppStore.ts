import { create } from "zustand";
import { persist } from "zustand/middleware";

interface Message {
  role: "user" | "assistant";
  content: string;
  imageUrl?: string;
}

interface AppState {
  // --- Content Page State ---
  contentTopic: string;
  contentSnippet: string;
  contentSource: string;
  contentPlatform: string;
  contentImageUrl: string;
  contentCaption: string;

  // --- Studio Page State ---
  studioMessages: Message[];
  studioInput: string;
  studioStyle: string;
  studioLogoUrls: string[];
  studioLastImage: string;

  // --- Caption Page State ---
  captionMediaUrls: string[];
  captionUrlInput: string;
  captionPlatform: string[];
  captionResults: any[];

  // --- News Page State ---
  newsTopic: string;
  newsNumResults: number;
  newsResults: any[];
  newsRadarTopic: string;
  newsRadarDuration: number;

  // Universal updater
  setStore: (data: Partial<AppState>) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      // Default initial states
      contentTopic: "",
      contentSnippet: "",
      contentSource: "",
      contentPlatform: "instagram",
      contentImageUrl: "",
      contentCaption: "",

      studioMessages: [
        {
          role: "assistant",
          content: "Hello! I'm your AI Design Agent. Describe the post you want to create and I'll generate it. You can also upload logos to integrate into the design.",
        },
      ],
      studioInput: "",
      studioStyle: "modern",
      studioLogoUrls: [],
      studioLastImage: "",

      captionMediaUrls: [],
      captionUrlInput: "",
      captionPlatform: ["instagram"],
      captionResults: [],

      newsTopic: "",
      newsNumResults: 5,
      newsResults: [],
      newsRadarTopic: "",
      newsRadarDuration: 60,

      setStore: (data) => set((state) => ({ ...state, ...data })),
    }),
    {
      name: "social-media-saas-store",
    }
  )
);
