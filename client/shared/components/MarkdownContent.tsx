"use client";

import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";
import { useTheme } from "../state/theme";

// Content is authored in the repository; embedded HTML is part of that format.
export default function MarkdownContent({ content, isDarkMode: themeOverride }: { content: string; isDarkMode?: boolean }) {
  const { isDarkMode: globalTheme } = useTheme();
  const isDarkMode = themeOverride ?? globalTheme;
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      rehypePlugins={[rehypeRaw, rehypeSlug]}
      components={{
        h1: ({ id, children }) => <h1 id={id} className="text-2xl font-bold mb-4">{children}</h1>,
        h2: ({ id, children }) => <h2 id={id} className="text-xl font-semibold mb-3">{children}</h2>,
        h3: ({ id, children }) => <h3 id={id} className="text-lg font-semibold mb-2">{children}</h3>,
        h4: ({ id, children }) => <h4 id={id} className="text-base font-semibold mb-1.5">{children}</h4>,
        h5: ({ id, children }) => <h5 id={id} className="text-sm font-semibold mb-1">{children}</h5>,
        h6: ({ id, children }) => (
          <h6 id={id} className="text-xs font-semibold mb-1 text-gray-600 uppercase tracking-wider">
            {children}
          </h6>
        ),
        p: ({ children }) => <p className="mb-3 leading-relaxed">{children}</p>,
        ul: ({ children }) => <ul className="list-disc ml-5 mb-3">{children}</ul>,
        ol: ({ children }) => <ol className="list-decimal ml-5 mb-3">{children}</ol>,
        li: ({ children }) => <li className="mb-1">{children}</li>,
        code: ({ children, className }) => {
          const isInline = !className;
          return isInline ? (
            <code className="bg-gray-100 text-black px-1 py-0.5 rounded text-sm font-mono">
              {children}
            </code>
          ) : (
            <code className={className}>{children}</code>
          );
        },
        pre: ({ children }) => (
          <pre className="bg-gray-900 text-white p-4 rounded overflow-x-auto mb-4">
            {children}
          </pre>
        ),
        blockquote: ({ children }) => (
          <blockquote
            className={`border-l-4 border-gray-400 pl-4 italic ${
              isDarkMode ? "text-gray-300" : "text-gray-700"
            } mb-3`}
          >
            {children}
          </blockquote>
        ),
        a: ({ node, href, children, ...props }) => (
          <a
            {...props}
            href={href}
            target={href?.startsWith("#") ? undefined : "_blank"}
            rel="noopener noreferrer"
            className={props.className ? props.className : "text-blue-600 underline"}
          >
            {children}
          </a>
        ),
        ...{ font: ({ color, children }: { color?: string; children?: React.ReactNode }) => <span style={{ color }}>{children}</span> },
        table: ({ children }) => (
          <table className="table-auto border-collapse border border-gray-400 w-full mb-4">
            {children}
          </table>
        ),
        thead: ({ children }) => <thead className="bg-gray-200">{children}</thead>,
        tr: ({ children }) => <tr className="border-b border-gray-300">{children}</tr>,
        th: ({ children }) => (
          <th className="px-4 py-2 border border-gray-400 text-left font-semibold">
            {children}
          </th>
        ),
        td: ({ children }) => (
          <td className="px-4 py-2 border border-gray-400">{children}</td>
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
