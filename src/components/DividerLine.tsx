import styles from './DividerLine.module.css';

function DividerLine() {
  return (
    <div className={styles.divider}>
      <div className={styles.line} />
    </div>
  );
}

export default DividerLine;
