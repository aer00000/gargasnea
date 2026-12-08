import styles from './Subtext.module.css';

interface SubtextProps {
  children: React.ReactNode;
}

function Subtext({ children }: SubtextProps) {
  return <p className={styles.text}>{children}</p>;
}

export default Subtext;
