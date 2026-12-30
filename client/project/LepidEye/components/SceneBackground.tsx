import styles from "./SceneBackground.module.css";

export default function SceneBackground({ isDarkMode }: { isDarkMode: boolean }) {
  return <div className={styles.background} data-day={!isDarkMode} aria-hidden="true" />;
}
