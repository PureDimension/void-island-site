"use client";

import { useState, useEffect, useRef } from "react";
import MarkdownContent from "./MarkdownContent";
import { useTheme } from "@/client/shared/state/theme";

type Heading = { level: number; text: string | null; id: string };
type HeadingNode = Heading & { children: HeadingNode[] };
function buildTree(headings: Heading[]) {
  const relevantHeadings = headings.filter(h => h.level > 1);
  if (relevantHeadings.length === 0) return [];

  const root: { children: HeadingNode[] } = { children: [] };
  const stack: { children: HeadingNode[]; level: number }[] = [{ ...root, level: 1 }]; // 把 h1 当作虚拟的第 1 级

  for (const heading of relevantHeadings) {
    let parent = stack[stack.length - 1];
    while (heading.level <= parent.level) {
      stack.pop();
      parent = stack[stack.length - 1];
    }

    const node = { ...heading, children: [] };
    parent.children.push(node);
    stack.push(node);
  }

  return root.children;
}

const TocNode = ({ node, isLast, parentPrefix = "" }: { node: HeadingNode; isLast: boolean; parentPrefix?: string }) => {
  const { isDarkMode } = useTheme();
  
  const currentPrefix = isLast ? "└─" : "├─";
  const fullPrefix = `${parentPrefix}${currentPrefix}`;

  const childParentPrefix = `${parentPrefix}${isLast ? "    " : "│   "}`;

  return (
    <li>
      <a
        href={`#${node.id}`}
        className={`transition-colors duration-200 ${isDarkMode ? "text-gray-300 hover:text-white" : "text-gray-800 hover:text-black"}`}
        style={{ fontWeight: 500,textShadow: isDarkMode ? 'none' : '1px 1px 3px rgba(0,0,0,0.15)'}}
        
      >
        {/* 将前缀和标题文本放在一行，并用等宽字体保证对齐 */}
        <span className="prefix" style={{ whiteSpace: 'pre' }}>{fullPrefix}</span>
        {node.text}
      </a>
      {/* 如果有子节点，则递归渲染 */}
      {node.children.length > 0 && (
        <ul className="toc-list">
          {node.children.map((child, index) => (
            <TocNode
              key={`${child.id}-${index}`}
              node={child}
              isLast={index === node.children.length - 1}
              parentPrefix={childParentPrefix}
            />
          ))}
        </ul>
      )}
    </li>
  );
};

const TableOfContents = ({ headings }: { headings: Heading[] }) => {
  const { isDarkMode } = useTheme();
  
  const h1Headings = headings.filter(h => h.level === 1);
  const headingTree = buildTree(headings);

  return (
    <nav className="hidden md:block w-64 pr-8 text-sm sticky top-10 self-start"
      style={{ flex: "0 0 240px" }}
    >
      <h3 className={`font-bold mb-4 text-lg ${isDarkMode ? "text-gray-200" : "text-gray-800"}`}>
        目录
      </h3>
      <ul className="toc-list">
        {/* 先渲染所有一级标题 */}
        {h1Headings.map(h1 => (
          <li key={h1.id}>
            <a href={`#${h1.id}`} className={`font-bold transition-colors duration-200 ${isDarkMode ? "text-gray-200 hover:text-white" : "text-gray-800 hover:text-black"}`}>{h1.text}</a>
          </li>
        ))}
        {/* 然后渲染由 h2 及以下组成的树 */}
          {headingTree.map((node, index) => (
            <TocNode
              key={`${node.id}-${index}`}
              node={node}
              isLast={index === headingTree.length - 1}
            />
          ))}
      </ul>
      <style jsx>{`
        .toc-list {
          list-style: none;
          padding-left: 0;
        }
        .toc-list li {
          padding-top: 0.125rem;
          padding-bottom: 0.125rem;
        }
        .prefix {
          font-family: monospace;
          color: ${isDarkMode ? "rgba(255, 255, 255, 0.4)" : "rgba(0, 0, 0, 0.4)"};
          margin-right: 0.5rem;
        }
      `}</style>
    </nav>
  );
};


export default function ProjectContent({ content }: { content: string }) {
  const { isDarkMode } = useTheme();
  const [headings, setHeadings] = useState<Heading[]>([]);
  const article = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setHeadings([...article.current!.querySelectorAll("h1, h2, h3, h4, h5, h6")].map(heading => ({
      level: Number(heading.tagName.slice(1)),
      text: heading.textContent,
      id: heading.id,
    })));
  }, [content]);

  return (
    <div className="flex w-full max-w-6xl px-4 py-8">
      {headings.length > 0 && <TableOfContents headings={headings} />}
      <div
        className="flex-grow markdown-body min-w-0"
        style={{ scrollBehavior: 'smooth' }}
      >
        <div
          className="relative rounded shadow-lg"
          style={{
            width: "100%",
            border: `5px solid ${isDarkMode ? "#4a4a4a" : "#b0b0b0"}`,
            backgroundColor: isDarkMode ? "rgba(30, 30, 30, 0.3)" : "rgba(245, 245, 245, 0.3)",
          }}
        >
          <div ref={article} className={`${isDarkMode ? "text-white" : "text-black"} p-6`}>
            <MarkdownContent content={content} />
          </div>
        </div>
      </div>
    </div>
  );
}
