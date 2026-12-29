import { useEffect } from "react";

type KredenceCursorStyle = "blob" | "sticker" | "marker" | "rajma" | "frame";

declare global {
  interface Window {
    KredenceCursor?: {
      set: (style: KredenceCursorStyle) => void;
      off: () => void;
    };
  }
}

export function KredenceCursorLoader({ style = "blob" }: { style?: KredenceCursorStyle }) {
  useEffect(() => {
    if (window.KredenceCursor) {
      window.KredenceCursor.set(style);
      return () => {
        window.KredenceCursor?.off();
      };
    }

    const existing = document.querySelector<HTMLScriptElement>('script[src="/kredence-cursor.js"]');
    if (existing) {
      const onLoad = () => window.KredenceCursor?.set(style);
      existing.addEventListener("load", onLoad);
      return () => {
        existing.removeEventListener("load", onLoad);
        window.KredenceCursor?.off();
      };
    }

    const script = document.createElement("script");
    script.src = "/kredence-cursor.js";
    script.dataset["style"] = style;
    script.defer = true;
    document.body.appendChild(script);

    return () => {
      window.KredenceCursor?.off();
    };
  }, [style]);

  return null;
}
