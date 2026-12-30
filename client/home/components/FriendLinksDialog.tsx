import type { components } from "@/client/api/generated/schema";
import ContentDialog from "@/client/shared/components/ContentDialog";
import styles from "./FriendLinksDialog.module.css";

type Links = components["schemas"]["Home"]["selfIntroduce"]["friendLinks"];
const colors = ["#f0f7ff", "#fff7f0", "#f5f0ff", "#f0fff7", "#fcfff0", "#fff0f5", "#f0f4ff", "#ddd9f0", "#e7e4ff", "#fff0f4"];

export default function FriendLinksDialog({ links, onClose, isMobile, isDarkMode }: {
  links: Links; onClose: () => void; isMobile: boolean; isDarkMode: boolean;
}) {
  return <ContentDialog title="友情链接" closeLabel="关闭友链" {...{ onClose, isMobile, isDarkMode }}>
    <div className={styles.list}>
      {links.items.map(({ title, href, avatar, avatarAlt }, index) =>
        <a key={href} href={href} target="_blank" rel="noopener noreferrer" className={styles.anchor}>
          <div className={styles.card} style={{ "--friend-card-bg": colors[index % colors.length] }}>
            <img className={styles.avatar} src={avatar} alt={avatarAlt} />
            <div className={styles.body}>
              <div className={styles.title}>{title}</div>
              <div className={styles.domain}>{new URL(href).hostname}</div>
            </div>
          </div>
        </a>
      )}
    </div>
  </ContentDialog>;
}
