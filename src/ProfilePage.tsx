import { type ChangeEvent, type ReactNode, useEffect, useState } from 'react';
import { FaPen } from 'react-icons/fa';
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

/*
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
});*/

interface ProfilePostRow {
  id: string;
  image_urls: string[] | null;
  description: string | null;
}

interface ProfilePost {
  id: string;
  thumbnail_url: string;
  description: string | null;
  likes_count: number;
  comments_count: number;
}

interface ProfilePostsState {
  targetId: string | null;
  posts: ProfilePost[];
}

async function uploadAvatar(file: File, targetUserId: string): Promise<string> {
  const extension = file.type.split('/')[1] ?? 'jpg';
  const filePath = `${targetUserId}/avatar-${crypto.randomUUID()}.${extension}`;

  const { error } = await supabase.storage.from('avatars').upload(filePath, file, {
    contentType: file.type,
    upsert: true
  });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
  return data.publicUrl;
}

export function ProfilePage() {
  const navigate = useNavigate();
  const { userId } = useParams<{ userId?: string }>();

  // Hämtar användardata från hooken
  const { userData, loading, setUserData, authUser } = useUserData(userId);

  // Edit & settings state
  const [isEditing, setIsEditing] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [editUsername, setEditUsername] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editBio, setEditBio] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editError, setEditError] = useState('');

  // Following states
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [isFollowing, setIsFollowing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);

  // Övriga UI states
  const [activeTab, setActiveTab] = useState<'posts' | 'saved'>('posts');
  const [postsState, setPostsState] = useState<ProfilePostsState>({targetId: null, posts: []});

  const isOwnProfile = !userId || (authUser !== null && userId === authUser.id);

  const metadata = (authUser?.user_metadata ?? {}) as Record<string, unknown>;
  const metaUsername =
    typeof metadata.username === 'string' && metadata.username.length > 0
      ? metadata.username
      : null;
  const metaDisplayName =
    typeof metadata.display_name === 'string' && metadata.display_name.length > 0
      ? metadata.display_name
      : null;
  const emailUsername = authUser?.email?.split('@')[0] ?? null;
  const ownFallbackUsername = isOwnProfile
    ? (metaUsername ?? metaDisplayName ?? emailUsername)
    : null;
  const dbUsername =
    typeof userData?.username === 'string' && userData.username.length > 0
      ? userData.username
      : null;
  const displayUsername = dbUsername ?? ownFallbackUsername ?? 'Spelare';

  // Frigör temporär preview-URL när den byts ut eller komponenten avmonteras
  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  // Skicka ut oinloggade + hämta följare
  useEffect(() => {
    if (loading) {
      return;
    }

    if (!authUser) {
      void navigate('/');
      return;
    }

    let isCurrent = true;
    const checkCurrent = () => isCurrent;
    const currentAuthId = authUser.id;
    const targetId = userId ?? currentAuthId;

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
        targetId !== currentAuthId
          ? supabase
              .from('follows')
              .select('follower_id')
              .eq('follower_id', currentAuthId)
              .eq('following_id', targetId)
              .maybeSingle()
          : Promise.resolve({ data: null })
      ]);

      if (!checkCurrent()) {
        return;
      }

      setFollowersCount(followersRes.count ?? 0);
      setFollowingCount(followingRes.count ?? 0);
      setIsFollowing(Boolean(isFollowingRes.data));
    }

    async function loadProfilePosts() {
      const { data, error } = await supabase
        .from('posts')
        .select('id, image_urls, description')
        .eq('user_id', targetId)
        .order('timestamp', { ascending: false })
        .overrideTypes<ProfilePostRow[]>();

      if (!checkCurrent()) {
        return;
      }

      if (error) {
        console.error(error);
        setPostsState({ targetId, posts: [] });
        return;
      }

      const postIds = data.map((p) => p.id);
      const likesByPost = new Map<string, number>();
      const commentsByPost = new Map<string, number>();

      if (postIds.length > 0) {
        const [likesRes, commentsRes] = await Promise.all([
          supabase
            .from('post_likes')
            .select('post_id')
            .in('post_id', postIds)
            .overrideTypes<{ post_id: string }[]>(),
          supabase
            .from('post_comments')
            .select('post_id')
            .in('post_id', postIds)
            .overrideTypes<{ post_id: string }[]>()
        ]);

        if (!checkCurrent()) {
          return;
        }

        if (!likesRes.error) {
          for (const row of likesRes.data) {
            likesByPost.set(row.post_id, (likesByPost.get(row.post_id) ?? 0) + 1);
          }
        }

        if (!commentsRes.error) {
          for (const row of commentsRes.data) {
            commentsByPost.set(
              row.post_id,
              (commentsByPost.get(row.post_id) ?? 0) + 1
            );
          }
        }
      }

      const mapped: ProfilePost[] = data.map((post) => ({
        id: post.id,
        thumbnail_url: post.image_urls?.find((url) => url.length > 0) ?? placeholderImg,
        description: post.description,
        likes_count: likesByPost.get(post.id) ?? 0,
        comments_count: commentsByPost.get(post.id) ?? 0
      }));

      setPostsState({ targetId, posts: mapped });
    }

    void loadFollowStats();
    void loadProfilePosts();

    return () => {
      isCurrent = false;
    };
  }, [loading, authUser, userId, navigate]);

  function openEditScreen() {
    setEditUsername(userData?.username ?? displayUsername);
    setEditLocation(userData?.location ?? '');
    setEditBio(userData?.bio ?? '');
    setAvatarFile(null);
    setAvatarPreview(null);
    setEditError('');
    setIsEditing(true);
  }

  function handleAvatarChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) {
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];

    if (!allowedTypes.includes(file.type)) {
      setEditError('Filtyper som stöds: JPG, PNG och WebP.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setEditError('Bilden får inte vara större än 2 MB.');
      return;
    }

    setEditError('');
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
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
    if (!userData || !authUser || !isOwnProfile || saving) {
      return;
    }

    const trimmedUsername = editUsername.trim();
    const trimmedLocation = editLocation.trim().length > 0 ? editLocation.trim() : null;
    const trimmedBio = editBio.trim().length > 0 ? editBio.trim() : null;

    if (!trimmedUsername) {
      setEditError('Användarnamn kan inte vara tomt.');
      return;
    }

    setSaving(true);
    setEditError('');

    let nextAvatarUrl = userData.avatar_url;

    if (avatarFile) {
      try {
        nextAvatarUrl = await uploadAvatar(avatarFile, userData.id);
      } catch (err) {
        console.error(err);
        setSaving(false);
        setEditError('Kunde inte ladda upp profilbilden.');
        return;
      }
    }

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
          ? 'Användarnamnet är redan taget.'
          : 'Kunde inte spara profilen.'
      );
      return;
    }

    await supabase.auth.updateUser({
      data: { username: trimmedUsername, display_name: trimmedUsername }
    });

    setUserData({
      ...userData,
      username: trimmedUsername,
      location: trimmedLocation,
      bio: trimmedBio,
      avatar_url: nextAvatarUrl
    });
    setAvatarFile(null);
    setAvatarPreview(null);
    setSaving(false);
    setIsEditing(false);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    void navigate('/');
  }

  const currentTargetId = userId ?? authUser?.id ?? null;
  const postsLoading = loading || postsState.targetId !== currentTargetId;
  const visiblePosts = activeTab === 'posts' ? postsState.posts : [];

  let postsSection: ReactNode;
  if (postsLoading) {
    postsSection = <p className={styles.emptyPosts}>Laddar rundor...</p>;
  } else if (visiblePosts.length === 0) {
    postsSection = (
      <p className={styles.emptyPosts}>
        {activeTab === 'posts'
          ? 'Inga rundor upplagda ännu.'
          : 'Inga sparade rundor ännu.'}
      </p>
    );
  } else {
    postsSection = (
      <section className={styles.grid}>
        {visiblePosts.map((post) => (
          <button
            key={post.id}
            type="button"
            className={styles.tile}
            onClick={() => {
              void navigate(`/post/${post.id}`);
            }}
          >
            <img
              src={post.thumbnail_url}
              alt={post.description ?? 'Inlägg'}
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
    );
  }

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
                {userData?.location && (
                  <p className={styles.location}>{userData.location}</p>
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
          
          {postsSection}

          {/* Redigera profil */}
          {isEditing && (
            <div
              className={styles.modalBackdrop}
              onClick={() => setIsEditing(false)}
              role="dialog"
              aria-modal="true"
            >
              <div className={styles.editModal} onClick={(e) => e.stopPropagation()}>
                <h2 className={styles.editTitle}>Redigera Profil</h2>

                <label className={styles.avatarUpload}>
                  <img
                    src={avatarPreview ?? userData?.avatar_url ?? placeholderImg}
                    alt="Ändra profilbild"
                    className={styles.avatarPreview}
                  />
                  <FaPen className={styles.avatarEditIcon} />
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className={styles.avatarInput}
                  />
                </label>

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
            onLogout={() => {
              void handleLogout();
            }}
          />
          
        </main>
      </BackgroundGradient>
    </NavbarWrapper>
  );
}

export default ProfilePage;
