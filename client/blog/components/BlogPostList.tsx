import type { components } from "@/client/api/generated/schema";
import { useTheme } from "@/client/shared/state/theme";

export default function BlogPostList({
	posts,
	selectedTag,
	setSelectedTag,
	setModalSlug,
	postBackground
}: { posts: components["schemas"]["PostSummary"][]; selectedTag: string | null; setSelectedTag: (tag: string | null) => void; setModalSlug: (slug: string) => void; postBackground: string }) {
	const { isDarkMode } = useTheme();

	return (
		<div className="flex flex-col gap-6 max-w-3xl mx-auto relative z-2">
		{posts.map((post) => (
		  <div
			key={post.slug}
			className="p-4 border border-gray-600 rounded shadow-xl hover:shadow-2xl hover:scale-103 transition-all duration-300 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-400"
			style={{
				background: isDarkMode ? `#1f2937` : postBackground,
			}}
			onClick={() => setModalSlug(post.slug)}
            onKeyDown={event => { if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); setModalSlug(post.slug); } }}
			tabIndex={0}
			role="button"
		  >
			<h3 className="text-2xl font-bold mb-1 flex items-center gap-2">
			{post.title}
			{post.pinOrder !== null && (
				<span
				className={`text-xs px-2 py-0.5 rounded transition-colors duration-300 ${
					isDarkMode
					? "bg-gray-600 text-white"
					: "bg-yellow-400 text-black"
				}`}
				>
				📌 置顶
				</span>
			)}
			</h3>

			<p className={`text-sm ${isDarkMode ? "text-gray-400" : "text-gray-200"} mb-2`}>
				{post.publishedDate || ""}
				{post.updatedAt && (
					<span className="ml-4 italic text-sm">
					（最后编辑于{' '}
					{new Intl.DateTimeFormat('zh-CN', {
						year: 'numeric',
						month: '2-digit',
						day: '2-digit',
						hour: '2-digit',
						minute: '2-digit',
						second: '2-digit',
						hour12: false,
						timeZone: 'Asia/Shanghai'
					}).format(new Date(post.updatedAt))}
					）
					</span>
				)}
			</p>

			<p className="text-base text-white line-clamp-3 mb-2">
				{post.excerpt}
			</p>
			<div className="flex flex-wrap gap-2 mb-2">
				{post.tags.map((kw, idx) => (
					<button
						key={idx}
						onClick={(e) => {
							e.stopPropagation();
							setSelectedTag(kw === selectedTag ? null : kw);
						}}
						className={`text-sm font-bold px-2 py-1 rounded border ${
							kw === selectedTag
								? "bg-white text-black"
								: "bg-gray-700 border-white text-white"
						} hover:bg-gray-200 transition`}
					>
						{kw}
					</button>
				))}
			</div>
		</div>
			))}

		</div>
	);
}
