import styles from "./SceneBackground.module.css";
export default function SceneBackground({
  isDarkMode
}) {
  return <div className={`${styles.background} ${isDarkMode ? "" : styles.light}`} aria-hidden="true">
    <div className={styles.day} style={{
      opacity: isDarkMode ? 0 : 1
    }} />
    <div className={styles.night} style={{
      opacity: isDarkMode ? 1 : 0
    }} />
    <div className={styles.texture} />
  </div>;
}
