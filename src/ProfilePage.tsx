import { useEffect, useState } from 'react';
import { MdArrowBack, MdOutlineSettings } from 'react-icons/md';
import { useNavigate, useParams } from 'react-router';

import placeholderImg from './assets/placeholder.jpg';
import BackgroundGradient from './components/BackgroundGradient';
import NavbarWrapper from './components/NavbarWrapper';
import Settings from './components/profile/Settings';
import topNavStyles from './components/TopNav.module.css';
import { useUserData } from './hooks/useUserData';
import styles from './ProfilePage.module.css';
import { supabase } from './supabaseClient';

interface Profile {
  id: string;
  username: string;
  times_won: number;
  followers: number;
  following: number;
  location: string | null;
  bio: string | null;
  avatar_url: string | null;
}

interface UserRow {
  username: string | null;
  times_won: number | null;
}

function parseUserRow(data: unknown): UserRow | null {
  if (typeof data !== 'object' || data === null) {
    return null;
  }
  const username =
    'username' in data && typeof data.username === 'string' && data.username.length > 0
      ? data.username
      : null;
  const timesWon =
    'times_won' in data && typeof data.times_won === 'number' ? data.times_won : null;
  return { username, times_won: timesWon };
}

interface Post {
  id: string;
  image_url: string;
  caption: string | null;
  likes_count: number;
  comments_count: number;
  is_private: boolean;
}

const MOCK_POSTS: Post[] = Array.from({ length: 12 }, (_, i) => {
  const num = String(i + 1);
  return {
    id: `post-${num}`,
    image_url: `https://picsum.photos/seed/pubgolf-${num}/600/600`,
    caption: `Fett med en öl på pubgolfen #${num}`,
    likes_count: Math.floor(Math.random() * 200) + 10,
    comments_count: Math.floor(Math.random() * 30),
    is_private: false
  };
});

export function ProfilePage() {
  const navigate = useNavigate();
  const { userId } = useParams<{ userId?: string }>();

  // Hämtar användardata från hooken
  const { userData, loading, setUserData, authUser } = useUserData(userId);

  // edit & settings state
  const [isEditing, setIsEditing] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editUsername, setEditUsername] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editBio, setEditBio] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState('');

  // Following states
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  // Andra grajor
  const [activeTab, setActiveTab] = useState<'posts' | 'saved'>('posts');
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  const isOwnProfile = !userId || (authUser ? userId === authUser.id : false);

  const displayUsername =
    userData?.username ||
    (isOwnProfile
      ? authUser?.user_metadata?.username ||
        authUser?.user_metadata?.display_name ||
        authUser?.email?.split('@')[0]
      : null) ||
    'Spelare';

  // lägger udername i edit rutan när det laddat klart
  useEffect(() => {
    if (userData?.username) {
      setEditUsername(userData.username);
    }
  }, [userData?.username]);

  // skicka ut oinloggade + hämta följare
  useEffect(() => {
    if (loading) {
      return;
    }

    if (!authUser) {
      void navigate('/');
      return;
    }
    let isCurrent = true;
    const targetId = userId ?? authUser.id;

    async function loadFollowStats() {
      const [followersRes, followingRes, isFollowingRes] = await Promise.all([
        supabase
          .from('follows')
          .select('*', { count: 'exact', head: true })
          .eq('following_id', targetId),
        supabase
          .from('follows')
          .select('*', { count: 'exact', head: true })
          .eq('follower_id', targetId),
        targetId !== authUser!.id
          ? supabase
              .from('follows')
              .select('follower_id')
              .eq('follower_id', authUser!.id)
              .eq('following_id', targetId)
              .maybeSingle()
          : Promise.resolve({ data: null })
      ]);

      if (!isCurrent) {
        return;
      }

      setFollowersCount(followersRes.count ?? 0);
      setFollowingCount(followingRes.count ?? 0);
      setIsFollowing(Boolean(isFollowingRes.data));
    }

    void loadFollowStats();

    return () => {
      cancelled = true;
    };
  }, [loading, authUser, userId, navigate]);

  function openEditScreen() {
    setEditUsername(userData?.username ?? displayUsername);
    setEditLocation(userData?.location ?? '');
    setEditBio(userData?.bio ?? '');
    setAvatarFile(null);
    setEditError('');
    setIsEditing(true);
  }

  async function handleToggleFollow() {
    const targetId = userData?.id ?? userId;
    if (!authUser || !targetId || isOwnProfile || followLoading) {
      return;
    }

    setFollowLoading(true);

    if (isFollowing) {
      const { error } = await supabase
        .from('follows')
        .delete()
        .eq('follower_id', authUser.id)
        .eq('following_id', targetId);

      if (!error) {
        setIsFollowing(false);
        setFollowersCount((prev) => Math.max(0, prev - 1));
      }
    } else {
      const { error } = await supabase.from('follows').insert({
        follower_id: authUser.id,
        following_id: targetId
      });

      if (!error) {
        setIsFollowing(true);
        setFollowersCount((prev) => prev + 1);
      }
    }

    setFollowLoading(false);
  }

  async function handleSaveProfile() {
    if (!userData) {
      return;
    }
    const trimmedUsername = editUsername.trim();
    const trimmedLocation = editLocation.trim() || null;
    const trimmedBio = editBio.trim() || null;

    if (!trimmedUsername) {
      setEditError('Användarnamn kan inte vara tomt.');
      return;
    }

    setSaving(true);
    setEditError('');

    let nextAvatarUrl = userData.avatar_url;

    // Ladda upp nya profilbilder
    if (avatarFile) {
      const fileExt = avatarFile.name.split('.').pop() || 'jpg';
      const filePath = `${userData.id}/avatar-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, avatarFile, { upsert: true });

      if (uploadError) {
        setSaving(false);
        setEditError('Kunde inte ladda upp profilbilden.');
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);

      nextAvatarUrl = publicUrlData.publicUrl;
    }

    // spara username, location, bio coh avatar_url i supabase
    const { error } = await supabase
      .from('users')
      .update({
        username: trimmedUsername,
        location: trimmedLocation,
        bio: trimmedBio,
        avatar_url: nextAvatarUrl
      })
      .eq('id', userData.id);

    if (error) {
      setSaving(false);
      setEditError(
        error.code === '23505'
          ? 'Användarnamn är redan taget'
          : 'Kunde inte spara profilen'
      );
      return;
    }

    await supabase.auth.updateUser({
      data: { username: trimmedUsername, display_name: trimmedUsername }
    });

    // Uppdaterar hookens state direkt utan omladdning
    setUserData({
      ...userData,
      username: trimmedUsername,
      location: trimmedLocation,
      bio: trimmedBio,
      avatar_url: nextAvatarUrl
    });
    setSaving(false);
    setIsEditing(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    void navigate('/');
  }

  const visiblePosts = (
    activeTab === 'posts' ? MOCK_POSTS : MOCK_POSTS.slice(0, 3)
  ).filter((post) => !post.is_private);

  const backButton = (
    <button
      type="button"
      className={topNavStyles.iconButton}
      aria-label="Go back"
      onClick={() => {
        void navigate(-1);
      }}
    >
      <MdArrowBack />
    </button>
  );

  const settingsButton = isOwnProfile ? (
    <button
      type="button"
      className={topNavStyles.iconButton}
      aria-label="Settings"
      onClick={() => {
        setIsSettingsOpen(true);
      }}
    >
      <MdOutlineSettings />
    </button>
  ) : null;

  return (
    <NavbarWrapper topLeft={backButton} topRight={settingsButton}>
      <BackgroundGradient>
        <main className={styles.page}>
          <header className={styles.header}>
            <div>
              <div className={styles.avatar}>
                <img
                  src={userData?.avatar_url ?? placeholderImg}
                  alt={`${displayUsername}s profilbild`}
                />
              </div>
            </div>

            <div className={styles.actions}>
              <div className={styles.identity}>
                <h1 className={styles.username}>
                  {loading ? 'Laddar...' : displayUsername}
                </h1>
                {profile?.location && (
                  <p className={styles.location}>{profile?.location}</p>
                )}
              </div>

              {isOwnProfile ? (
                <button
                  type="button"
                  className={styles.btnSecondary}
                  onClick={openEditScreen}
                >
                  Edit profile
                </button>
              ) : (
                <button
                  type="button"
                  className={isFollowing ? styles.btnSecondary : styles.btnPrimary}
                  onClick={() => {
                    void handleToggleFollow();
                  }}
                  disabled={followLoading}
                >
                  {isFollowing ? 'Unfollow' : 'Follow'}
                </button>
              )}
            </div>

            <ul className={styles.stats}>
              <li>
                <strong>{userData?.times_won ?? 0}</strong>
                <span>Wins</span>
              </li>
              <li>
                <strong>{followersCount}</strong>
                <span>Followers</span>
              </li>
              <li>
                <strong>{followingCount}</strong>
                <span>Following</span>
              </li>
            </ul>

            <div className={styles.bio}>
              {userData?.bio && <p className={styles.bioText}>{userData.bio}</p>}
            </div>
          </header>

          <nav className={styles.tabs} aria-label="Profilsektioner">
            <button
              type="button"
              className={`${styles.tab} ${activeTab === 'posts' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('posts')}
            >
              Rounds
            </button>
            {isOwnProfile && (
              <button
                type="button"
                className={`${styles.tab} ${activeTab === 'saved' ? styles.tabActive : ''}`}
                onClick={() => setActiveTab('saved')}
              >
                Saved
              </button>
            )}
          </nav>

          <section className={styles.grid}>
            {visiblePosts.map((post) => (
              <button
                key={post.id}
                type="button"
                className={styles.tile}
                onClick={() => setSelectedPost(post)}
              >
                <img
                  src={post.image_url}
                  alt={post.caption ?? 'Inlägg'}
                  loading="lazy"
                  decoding="async"
                />
                <div className={styles.overlay}>
                  <span>♥ {post.likes_count}</span>
                  <span>💬 {post.comments_count}</span>
                </div>
              </button>
            ))}
          </section>

          {/* redigera profil */}
          {isEditing && (
            <div
              className={styles.modalBackdrop}
              onClick={() => setIsEditing(false)}
              role="dialog"
              aria-modal="true"
            >
              <div className={styles.editModal} onClick={(e) => e.stopPropagation()}>
                <h2 className={styles.editTitle}> Redigera Profil</h2>

                <label className={styles.editLabel}>
                  Användarnamn
                  <input
                    className={styles.editInput}
                    type="text"
                    value={editUsername}
                    onChange={(e) => setEditUsername(e.target.value)}
                  />
                </label>

                <label className={styles.editLabel}>
                  Plats
                  <input
                    className={styles.editInput}
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                  />
                </label>

                <label className={styles.editLabel}>
                  Bio
                  <textarea
                    className={styles.editTextarea}
                    rows={3}
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                  />
                </label>

                {editError && <p className={styles.editError}>{editError}</p>}

                <div className={styles.editButtons}>
                  <button
                    type="button"
                    className={styles.btnSecondary}
                    onClick={() => setIsEditing(false)}
                  >
                    Avbryt
                  </button>
                  <button
                    type="button"
                    className={styles.btnPrimary}
                    onClick={() => {
                      void handleSaveProfile();
                    }}
                    disabled={saving}
                  >
                    {saving ? 'Sparar...' : 'Spara'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Inställningar ruta */}
          <Settings
            isOpen={isSettingsOpen}
            onClose={() => setIsSettingsOpen(false)}
            email={authUser?.email ?? ''}
            onLogout={handleLogout}
          />

          {selectedPost && (
            <div
              className={styles.modalBackdrop}
              onClick={() => setSelectedPost(null)}
              role="dialog"
              aria-modal="true"
            >
              <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                <img
                  src={selectedPost.image_url}
                  alt={selectedPost.caption ?? 'Inläggsdetalj'}
                  className={styles.modalImage}
                />
                <div className={styles.modalSidebar}>
                  <div>
                    <p className={styles.modalAuthor}>{displayUsername}</p>
                    {userData?.location && (
                      <p className={styles.modalLocation}>{userData.location}</p>
                    )}
                    <p className={styles.modalCaption}>{selectedPost.caption}</p>
                  </div>
                  <div className={styles.modalFooter}>
                    <span className={styles.likesLabel}>
                      ♥ {selectedPost.likes_count} Likes
                    </span>
                    <button
                      type="button"
                      className={styles.btnSecondary}
                      onClick={() => setSelectedPost(null)}
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </BackgroundGradient>
    </NavbarWrapper>
  );
}

export default ProfilePage;
