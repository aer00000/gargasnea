import { useState } from 'react';
import { useNavigate } from 'react-router';

import BackgroundGradient from './components/BackgroundGradient';
import Bubbles from './components/Bubbles';
import styles from './login.module.css';
import { supabase } from './supabaseClient';

interface LoginProps {
  inputLabel: string;
  placeholderText: string;
  type?: string;
  autoComplete?: string;
  value?: string;
  onChange: (value: string) => void;
}

// const bubbligabubblor = [
//   { id: 1, left: '7%', duration: '6s', delay: '0s' },
//   { id: 2, left: '20%', duration: '8s', delay: '2s' },
//   { id: 3, left: '27%', duration: '5.5s', delay: '1s' },
//   { id: 4, left: '38%', duration: '7.5s', delay: '3.5s' },
//   { id: 5, left: '50%', duration: '6.7s', delay: '0.5s' },
//   { id: 6, left: '58%', duration: '8.5s', delay: '2.5s' },
//   { id: 7, left: '67%', duration: '5.8s', delay: '4s' },
//   { id: 8, left: '76%', duration: '7.2s', delay: '1.5s' },
//   { id: 9, left: '83%', duration: '6.2s', delay: '3s' },
//   { id: 10, left: '92%', duration: '7.8s', delay: '0.67s' }
// ];

type pages = 'login' | 'signup' | 'password';

// Huvudsida för inloggning / skapa konton
function Login() {
  const [currentView, setCurrentView] = useState<pages>('login');

  return (
    <BackgroundGradient>
      <div className={styles.page}>
        {/* bubbligabubblor hälsningar ttssa */}
        {/* <div className={styles.bubbles}>
          {bubbligabubblor.map((bubble) => (
            <span
              key={bubble.id}
              className={styles.bubble}
              style={{
                left: bubble.left,
                animationDuration: bubble.duration,
                animationDelay: bubble.delay
              }}
            />
          ))}
        </div> */}

        {/* Ännu bubbligare bubblor hälsningar neoma */}
        <Bubbles />

        <div className={styles.middle}>
          <h1 className={styles.title}>🍻 GARGASNEA 🍻</h1>

          {/* 3. Rendera rätt komponent baserat på state */}
          {currentView === 'login' && <LoginPage onNavigate={setCurrentView} />}
          {currentView === 'signup' && <SignupPage onNavigate={setCurrentView} />}
          {currentView === 'password' && <PasswordPage onNavigate={setCurrentView} />}
        </div>
      </div>
    </BackgroundGradient>
  );
}

// Prop-typ för de sidor som ska kunna byta vy
interface PageProps {
  onNavigate: (view: pages) => void;
}

// För existerande användare
function LoginPage({ onNavigate }: PageProps) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleLogin() {
    setErrorMsg('');

    if (!email || !password) {
      setErrorMsg('Fyll i alla fält.');
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    setLoading(false);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    void navigate('/home');
  }

  return (
    <>
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          void handleLogin();
        }}
      >
        <TextField
          inputLabel={'Email'}

          placeholderText={' gargasnea@gmail.com'}
          autoComplete="email"
          type="email"

          value={email}

          onChange={setEmail}
        />
        <TextField
          inputLabel={'Lösenord'}
          autoComplete="password"
          placeholderText={' ******'}

          type="current-password"

          value={password}

          onChange={setPassword}
        />

        {errorMsg && <p className={styles.errorText}>{errorMsg}</p>}

        <Buttons
          type="submit"
          textLabel={loading ? 'Loggar in...' : 'Logga in'}
          disabled={loading}
        />
      </form>

      <div className={styles.linksGroup}>
        <button
          type="button"
          className={styles.linkButton}
          onClick={() => onNavigate('password')}
        >
          Glömt lösenordet?
        </button>
      </div>

      <div className={styles.divider}>Inget konto än?</div>

      <Buttons
        variant="secondary"
        textLabel="Skapa konto"
        onClick={() => onNavigate('signup')}
      />
    </>
  );
}

// För nya användare
function SignupPage({ onNavigate }: PageProps) {
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedTos, setAcceptedTos] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSignup() {
    setErrorMsg('');

    if (!username.trim() || !email.trim() || !password) {
      setErrorMsg('Fyll i alla fält.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Lösenordet måste vara minst 6 tecken långt.');
      return;
    }

    if (!acceptedTos) {
      setErrorMsg('Du måste acceptera TOS.');
      return;
    }

    setLoading(true);

    // Skapar ettkonto i supabase auth
    const { data, error: authError } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { username: username.trim(), display_name: username.trim() } }
    });

    if (authError) {
      setLoading(false);
      setErrorMsg(authError.message);
      return;
    }

    // sparar användaren i public.users tabellen
    if (data.user) {
      const { error: dbError } = await supabase.from('users').insert({
        id: data.user.id,
        username: username.trim()
      });

      if (dbError) {
        setLoading(false);
        if (dbError.code === '23505') {
          setErrorMsg('Användarnamnet är redan taget.');
        } else {
          setErrorMsg(dbError.message);
        }
        return;
      }
    }

    setLoading(false);
    void navigate('/home');
  }

  return (
    <>
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          void handleSignup();
        }}
      >
        <TextField
          inputLabel={'Användarnamn'}
          placeholderText={'Användarnamn '}
          autoComplete="username"
          value={username}
          onChange={setUsername}
        />
        <TextField
          inputLabel={'Email'}
          placeholderText={'gargasnea@gmail.com'}
          autoComplete="email"
          value={email}
          onChange={setEmail}
        />
        <TextField
          inputLabel={'Lösenord'}
          autoComplete="password"
          placeholderText={'Minst 6 tecken'}
          type="new-password"
          value={password}
          onChange={setPassword}
        />

        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            className={styles.checkbox}
            checked={acceptedTos}
            onChange={(e) => setAcceptedTos(e.target.checked)}
          />
          LÄS TOS(det finns ingen)
        </label>

        {errorMsg && <p className={styles.errorText}>{errorMsg}</p>}

        <Buttons
          type="submit"
          textLabel={loading ? 'Skapar konto...' : 'Skapa konto'}
          disabled={loading}
        />
      </form>

      <div className={styles.divider}>Har du redan ett konto?</div>

      <Buttons
        variant="secondary"
        textLabel="Logga in"
        onClick={() => onNavigate('login')}
      />
    </>
  );
}

function PasswordPage({ onNavigate }: PageProps) {
  return (
    <>
      <p className={styles.signuptext}>Skulle inte ha glömt lösenordet dumhuvud!</p>

      <Buttons textLabel={'Gå tillbaka'} onClick={() => onNavigate('login')} />
    </>
  );
}

// User input för inloggning
function TextField({
  inputLabel,
  placeholderText,
  type = 'text',
  autoComplete,
  value,
  onChange
}: LoginProps) {
  return (
    <div className={styles.field}>
      <label className={styles.label}>{inputLabel}</label>
      <input
        className={styles.input}
        type={type}
        autoComplete={autoComplete}
        placeholder={placeholderText}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

// Övriga knappar
function Buttons({
  textLabel,
  type = 'button',
  variant = 'primary',
  onClick,
  disabled = false
}: {
  textLabel: string;
  type?: 'button' | 'submit';
  variant?: 'primary' | 'secondary';
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type={type}
      className={variant === 'secondary' ? styles.secondaryButton : styles.button}
      onClick={onClick}
      disabled={disabled}
    >
      {textLabel}
    </button>
  );
}

export default Login;
