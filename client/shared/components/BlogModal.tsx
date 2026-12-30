"use client";

import { useState, useEffect } from "react";
import { useTheme } from "@/client/shared/state/theme";
import EncryptedBlogContent from "./EncryptedBlogContent";
import MarkdownContent from "./MarkdownContent";
import ContentDialog from "./ContentDialog";

export default function BlogModal({
  title, excerpt, content, onClose, isMobile, forceTheme = null, encrypted = false,
  verify = null, salt = null, iv = null, iterations = null,
}: { title?: string; excerpt?: string | null; content: string; onClose: () => void; isMobile?: boolean;
  forceTheme?: boolean | null; encrypted?: boolean; verify?: string | null; salt?: string | null; iv?: string | null;
  iterations?: number | null;
}) {
  const [markdown, setMarkdown] = useState(encrypted ? "" : content || "");
  const { isDarkMode: globalTheme } = useTheme();
  const isDarkMode = forceTheme ?? globalTheme;
  useEffect(() => {
    setMarkdown(encrypted ? "" : content || "");
  }, [content, encrypted]);

  return <ContentDialog {...{ title, excerpt, onClose, isMobile, isDarkMode }} closeLabel="关闭文章">
    {encrypted && !markdown ? <EncryptedBlogContent
      ciphertext={content} {...{ verify, salt, iv, iterations, isDarkMode, isMobile }} onUnlock={setMarkdown}
    /> : <div className="w-full"><MarkdownContent content={markdown} isDarkMode={isDarkMode} /></div>}
  </ContentDialog>;
}
