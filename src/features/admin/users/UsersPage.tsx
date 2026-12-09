import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth';
import {
  AlertIcon,
  Avatar,
  Button,
  Dialog,
  SearchIcon,
  TextField,
  TrashIcon,
  UserIcon,
} from '@/shared/components';
import defaultAvatar from '@/shared/assets/default-user.svg';
import { env } from '@/config/env';
import { createHttpUserManagementService } from './services/httpUserManagementService';
import { createMockUserManagementService } from './services/mockUserManagementService';
import type { UserManagementService } from './services/userManagementService';
import { UserManagementError, type UserManagementErrorKind } from './userManagementError';
import type { AdminUser, SaveAdminUser } from './types';
import { UserEditorDialog } from './UserEditorDialog';
import styles from './UsersPage.module.css';

const EMPTY_USERS: AdminUser[] = [];

function createService(token?: string, currentUserId?: string): UserManagementService {
  if (env.authMode === 'http') {
    if (!env.apiUrl || !token)
      throw new Error('VITE_API_URL and an authenticated token are required for user management');
    return createHttpUserManagementService(env.apiUrl, token);
  }
  return createMockUserManagementService({ currentUserId });
}

export function UsersPage({ service }: { service?: UserManagementService }) {
  const { t, i18n } = useTranslation('admin');
  const { session } = useAuth();
  const token = session?.token;
  const currentUser = session?.user;
  const userService = useMemo(
    () => service ?? createService(token, currentUser?.id),
    [service, token, currentUser],
  );
  const [query, setQuery] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [loadResult, setLoadResult] = useState<{
    service: UserManagementService;
    attempt: number;
    users?: AdminUser[];
    error?: UserManagementErrorKind;
  } | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [deleteError, setDeleteError] = useState<UserManagementErrorKind | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    userService.list().then(
      (users) => {
        if (!cancelled) setLoadResult({ service: userService, attempt, users });
      },
      (error: unknown) => {
        if (!cancelled) {
          setLoadResult({
            service: userService,
            attempt,
            error: error instanceof UserManagementError ? error.kind : 'unknown',
          });
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [userService, attempt]);

  const currentResult =
    loadResult?.service === userService && loadResult.attempt === attempt ? loadResult : null;
  const loading = currentResult === null;
  const users = currentResult?.users ?? EMPTY_USERS;
  const loadError = currentResult?.error ?? null;

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase(i18n.language);
    if (!needle) return users;
    return users.filter((user) =>
      `${user.firstName} ${user.lastName} ${user.email}`
        .toLocaleLowerCase(i18n.language)
        .includes(needle),
    );
  }, [i18n.language, query, users]);

  const startCreate = () => {
    setEditingUser(null);
    setEditorOpen(true);
  };

  const startEdit = (user: AdminUser) => {
    setEditingUser(user);
    setEditorOpen(true);
  };

  const saveUser = async (input: SaveAdminUser) => {
    try {
      const saved = editingUser
        ? await userService.update(editingUser.id, input)
        : await userService.create(input);
      setLoadResult((current) => {
        if (!current?.users) return current;
        const next = editingUser
          ? current.users.map((item) => (item.id === saved.id ? saved : item))
          : [...current.users, saved];
        return {
          ...current,
          users: next.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)),
        };
      });
      setEditorOpen(false);
      setEditingUser(null);
    } catch (error) {
      throw error instanceof UserManagementError
        ? error
        : new UserManagementError('unknown', { cause: error });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await userService.delete(deleteTarget.id);
      setLoadResult((current) =>
        current?.users
          ? { ...current, users: current.users.filter((user) => user.id !== deleteTarget.id) }
          : current,
      );
      setDeleteTarget(null);
    } catch (error) {
      setDeleteError(error instanceof UserManagementError ? error.kind : 'unknown');
    } finally {
      setDeleting(false);
    }
  };

  const dateFormat = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' });

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>{t('users.title')}</h1>
          <p className={styles.subtitle}>{t('users.description')}</p>
        </div>
        <Button onClick={startCreate}>
          <UserIcon />
          {t('users.create')}
        </Button>
      </header>

      <div className={styles.toolbar}>
        <TextField
          label={t('users.searchLabel')}
          type="search"
          value={query}
          placeholder={t('users.searchPlaceholder')}
          onChange={(event) => setQuery(event.target.value)}
          endAdornment={<SearchIcon />}
        />
      </div>

      {loading && (
        <p role="status" className={styles.muted}>
          {t('users.loading')}
        </p>
      )}
      {loadError && (
        <div className={styles.error}>
          <AlertIcon />
          <p role="alert">{t(`users.errors.${loadError}`)}</p>
          <Button variant="ghost" onClick={() => setAttempt((current) => current + 1)}>
            {t('users.retry')}
          </Button>
        </div>
      )}
      {!loading && !loadError && users.length === 0 && (
        <p className={styles.empty}>{t('users.empty')}</p>
      )}
      {!loading && !loadError && users.length > 0 && filtered.length === 0 && (
        <p className={styles.empty}>{t('users.noResults')}</p>
      )}
      {!loading && !loadError && filtered.length > 0 && (
        <div
          className={styles.tableRegion}
          role="region"
          aria-label={t('users.title')}
          tabIndex={0}
        >
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">{t('users.columns.photo')}</th>
                <th scope="col">{t('users.columns.name')}</th>
                <th scope="col">{t('users.columns.email')}</th>
                <th scope="col">{t('users.columns.phone')}</th>
                <th scope="col">{t('users.columns.role')}</th>
                <th scope="col">{t('users.columns.createdAt')}</th>
                <th scope="col">{t('users.columns.actions')}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((user) => {
                const name = `${user.firstName} ${user.lastName}`.trim();
                const isSelf = user.id === session?.user.id;
                return (
                  <tr key={user.id}>
                    <td>
                      <Avatar name={name} src={user.avatarUrl || defaultAvatar} size={44} />
                    </td>
                    <th scope="row">{name || t('users.nameUnavailable')}</th>
                    <td>{user.email}</td>
                    <td>
                      {user.phone || (
                        <span className={styles.muted}>{t('users.notConfigured')}</span>
                      )}
                    </td>
                    <td>{t(`users.roles.${user.role}`)}</td>
                    <td>{dateFormat.format(new Date(user.createdAt))}</td>
                    <td className={styles.actions}>
                      <Button variant="ghost" onClick={() => startEdit(user)}>
                        {t('users.edit')}
                      </Button>
                      {isSelf ? (
                        <span className={styles.muted}>{t('users.self')}</span>
                      ) : (
                        <Button
                          variant="danger"
                          aria-label={t('users.deleteAria', { name })}
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteTarget(user);
                          }}
                        >
                          <TrashIcon />
                          {t('users.delete')}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {editorOpen && (
        <UserEditorDialog
          key={editingUser?.id ?? 'new-user'}
          open
          user={editingUser}
          onClose={() => setEditorOpen(false)}
          onSave={saveUser}
        />
      )}

      <Dialog
        open={deleteTarget !== null}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        title={t('users.deleteConfirm.title')}
        description={
          deleteTarget
            ? t('users.deleteConfirm.message', {
                name: `${deleteTarget.firstName} ${deleteTarget.lastName}`.trim(),
              })
            : undefined
        }
      >
        {deleteError && (
          <p role="alert" className={styles.errorText}>
            {t(
              deleteError === 'blocked'
                ? 'users.deleteConfirm.blocked'
                : `users.errors.${deleteError}`,
            )}
          </p>
        )}
        <p className={styles.warning}>{t('users.deleteConfirm.irreversible')}</p>
        <div className={styles.actions}>
          <Button variant="ghost" disabled={deleting} onClick={() => setDeleteTarget(null)}>
            {t('users.deleteConfirm.cancel')}
          </Button>
          <Button variant="danger" loading={deleting} onClick={() => void confirmDelete()}>
            {t('users.deleteConfirm.confirm')}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
